import { CompleteSessionHandler } from './complete-session.handler';
import { CompleteSessionCommand } from '../complete-session.command';
import { ILocationRepository } from '@app/domain';
import { EventStoreService } from '@app/event-store';
import { EventBus } from '@nestjs/cqrs';

const mockEventStore = {
  save: jest.fn(),
  getEvents: jest.fn(),
};
const mockEventBus = { publish: jest.fn() };
const mockLocationRepo = {
  findLocation: jest.fn(),
  findEvse: jest.fn(),
  findConnector: jest.fn(),
  lockEvse: jest.fn(),
  releaseEvse: jest.fn(),
  getAllLocations: jest.fn(),
};

const SESSION_ID = 'sess-abc-123';

const startEvent = {
  event_type: 'SessionStartedEvent',
  data: {
    session_id: SESSION_ID,
    country_code: 'NL',
    party_id: 'TNM',
    location_id: 'AMS-001',
    evse_uid: 'AMS-001-E1',
    connector_id: 'C1',
    token_uid: 'TOKEN-001',
    auth_method: 'WHITELIST',
    currency: 'EUR',
    start_date_time: new Date().toISOString(),
    kwh: 0,
    total_cost: 0,
    status: 'ACTIVE',
  },
};

const updateEvent = {
  event_type: 'SessionUpdatedEvent',
  data: {
    session_id: SESSION_ID,
    kwh: 42.5,
    total_cost: 21.25,
    charging_periods: [],
    last_updated: new Date().toISOString(),
  },
};

describe('CompleteSessionHandler (lib)', () => {
  let handler: CompleteSessionHandler;

  beforeEach(() => {
    jest.clearAllMocks();
    handler = new CompleteSessionHandler(
      mockEventStore as unknown as EventStoreService,
      mockEventBus as unknown as EventBus,
      mockLocationRepo as unknown as ILocationRepository,
    );
    mockEventStore.save.mockResolvedValue({});
    mockLocationRepo.releaseEvse.mockResolvedValue(undefined);
  });

  it('saves SessionCompletedEvent with correct version', async () => {
    mockEventStore.getEvents.mockResolvedValue([startEvent]);

    await handler.execute(new CompleteSessionCommand(SESSION_ID));

    expect(mockEventStore.save).toHaveBeenCalledWith(
      SESSION_ID,
      'Session',
      'SessionCompletedEvent',
      expect.objectContaining({ status: 'COMPLETED', session_id: SESSION_ID }),
      1,
    );
  });

  it('publishes SessionCompletedEvent to event bus', async () => {
    mockEventStore.getEvents.mockResolvedValue([startEvent]);

    await handler.execute(new CompleteSessionCommand(SESSION_ID));

    expect(mockEventBus.publish).toHaveBeenCalledTimes(1);
  });

  it('releases the EVSE with location params from the start event', async () => {
    mockEventStore.getEvents.mockResolvedValue([startEvent]);

    await handler.execute(new CompleteSessionCommand(SESSION_ID));

    expect(mockLocationRepo.releaseEvse).toHaveBeenCalledWith(
      'NL',
      'TNM',
      'AMS-001',
      'AMS-001-E1',
    );
  });

  it('releases the EVSE before publishing the event', async () => {
    const callOrder: string[] = [];
    mockEventStore.getEvents.mockResolvedValue([startEvent]);
    mockLocationRepo.releaseEvse.mockImplementation(() => {
      callOrder.push('releaseEvse');
    });
    mockEventBus.publish.mockImplementation(() => {
      callOrder.push('publish');
    });

    await handler.execute(new CompleteSessionCommand(SESSION_ID));

    expect(callOrder).toEqual(['releaseEvse', 'publish']);
  });

  it('throws if session is not found (empty event log)', async () => {
    mockEventStore.getEvents.mockResolvedValue([]);

    await expect(
      handler.execute(new CompleteSessionCommand(SESSION_ID)),
    ).rejects.toThrow(`Session ${SESSION_ID} not found`);
  });

  it('throws if event log has no SessionStartedEvent', async () => {
    mockEventStore.getEvents.mockResolvedValue([updateEvent]);

    await expect(
      handler.execute(new CompleteSessionCommand(SESSION_ID)),
    ).rejects.toThrow('has no SessionStartedEvent');
  });

  it('does not publish the event if releaseEvse() throws', async () => {
    mockEventStore.getEvents.mockResolvedValue([startEvent]);
    mockLocationRepo.releaseEvse.mockRejectedValue(new Error('DB timeout'));

    await expect(
      handler.execute(new CompleteSessionCommand(SESSION_ID)),
    ).rejects.toThrow('DB timeout');

    expect(mockEventBus.publish).not.toHaveBeenCalled();
  });

  it('preserves final meter values from last update event', async () => {
    mockEventStore.getEvents.mockResolvedValue([startEvent, updateEvent]);

    await handler.execute(new CompleteSessionCommand(SESSION_ID));

    const saveArgs = mockEventStore.save.mock.calls[0] as unknown[];
    const savedData = saveArgs[3] as Record<string, unknown>;
    expect(savedData.kwh).toBe(42.5);
    expect(savedData.total_cost).toBe(21.25);
  });

  it('uses correct expectedVersion (number of stored events)', async () => {
    mockEventStore.getEvents.mockResolvedValue([startEvent, updateEvent]);

    await handler.execute(new CompleteSessionCommand(SESSION_ID));

    const saveArgs = mockEventStore.save.mock.calls[0] as unknown[];
    const expectedVersion = saveArgs[4] as number;
    expect(expectedVersion).toBe(2);
  });

  describe('idempotent retry (DLQ)', () => {
    const completedEvent = {
      event_type: 'SessionCompletedEvent',
      data: {
        session_id: SESSION_ID,
        status: 'COMPLETED',
        kwh: 42.5,
        total_cost: 21.25,
        end_date_time: new Date().toISOString(),
        charging_periods: [],
        last_updated: new Date().toISOString(),
      },
    };

    it('skips save if SessionCompletedEvent already exists', async () => {
      mockEventStore.getEvents.mockResolvedValue([
        startEvent,
        updateEvent,
        completedEvent,
      ]);

      await handler.execute(new CompleteSessionCommand(SESSION_ID));

      expect(mockEventStore.save).not.toHaveBeenCalled();
    });

    it('still releases the EVSE on idempotent retry', async () => {
      mockEventStore.getEvents.mockResolvedValue([
        startEvent,
        updateEvent,
        completedEvent,
      ]);

      await handler.execute(new CompleteSessionCommand(SESSION_ID));

      expect(mockLocationRepo.releaseEvse).toHaveBeenCalledWith(
        'NL',
        'TNM',
        'AMS-001',
        'AMS-001-E1',
      );
    });

    it('still publishes the event on idempotent retry', async () => {
      mockEventStore.getEvents.mockResolvedValue([
        startEvent,
        updateEvent,
        completedEvent,
      ]);

      await handler.execute(new CompleteSessionCommand(SESSION_ID));

      expect(mockEventBus.publish).toHaveBeenCalledTimes(1);
    });
  });
});
