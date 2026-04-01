import { StartSessionHandler } from './start-session.handler';
import { StartSessionCommand } from '../start-session.command';
import {
  AuthMethod,
  ILocationRepository,
  ITariffRepository,
} from '@app/domain';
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
const mockTariffRepo = {
  findByKey: jest.fn(),
  getAllTariffs: jest.fn(),
};

const validCommand = new StartSessionCommand(
  'NL',
  'TNM',
  'AMS-001',
  'AMS-001-E1',
  'C1',
  'TOKEN-001',
  AuthMethod.WHITELIST,
);

describe('StartSessionHandler', () => {
  let handler: StartSessionHandler;

  beforeEach(() => {
    jest.clearAllMocks();
    jest
      .spyOn(crypto, 'randomUUID')
      .mockReturnValue(
        'test-session-id-1234' as `${string}-${string}-${string}-${string}-${string}`,
      );
    handler = new StartSessionHandler(
      mockEventStore as unknown as EventStoreService,
      mockEventBus as unknown as EventBus,
      mockLocationRepo as unknown as ILocationRepository,
      mockTariffRepo as unknown as ITariffRepository,
    );
    // Default happy-path setup
    mockLocationRepo.findLocation.mockResolvedValue({ id: 'AMS-001' });
    mockLocationRepo.findEvse.mockResolvedValue({ uid: 'AMS-001-E1' });
    mockLocationRepo.findConnector.mockResolvedValue({
      id: 'C1',
      tariff_id: null,
    });
    mockLocationRepo.lockEvse.mockResolvedValue(true);
    mockEventStore.save.mockResolvedValue({});
  });

  it('returns the generated session ID on success', async () => {
    const sessionId = await handler.execute(validCommand);

    expect(sessionId).toBe('test-session-id-1234');
  });

  it('saves SessionStartedEvent to event store with version 0', async () => {
    await handler.execute(validCommand);

    expect(mockEventStore.save).toHaveBeenCalledWith(
      expect.any(String),
      'Session',
      'SessionStartedEvent',
      expect.objectContaining({ status: 'ACTIVE', kwh: 0, total_cost: 0 }),
      0,
    );
  });

  it('publishes SessionStartedEvent to event bus', async () => {
    await handler.execute(validCommand);

    expect(mockEventBus.publish).toHaveBeenCalledTimes(1);
  });

  it('locks the EVSE with the new session ID', async () => {
    await handler.execute(validCommand);

    expect(mockLocationRepo.lockEvse).toHaveBeenCalledWith(
      'NL',
      'TNM',
      'AMS-001',
      'AMS-001-E1',
      'test-session-id-1234',
    );
  });

  describe('validation failures', () => {
    it('throws if location is not found', async () => {
      mockLocationRepo.findLocation.mockResolvedValue(null);

      await expect(handler.execute(validCommand)).rejects.toThrow(
        'Location AMS-001 not found',
      );
    });

    it('throws if EVSE is not found', async () => {
      mockLocationRepo.findEvse.mockResolvedValue(null);

      await expect(handler.execute(validCommand)).rejects.toThrow(
        'EVSE AMS-001-E1 not found',
      );
    });

    it('throws if connector is not found', async () => {
      mockLocationRepo.findConnector.mockResolvedValue(null);

      await expect(handler.execute(validCommand)).rejects.toThrow(
        'Connector C1 not found',
      );
    });

    it('throws if EVSE cannot be locked', async () => {
      mockLocationRepo.lockEvse.mockResolvedValue(false);

      await expect(handler.execute(validCommand)).rejects.toThrow(
        'not available for charging',
      );
    });
  });

  describe('currency resolution', () => {
    it('uses tariff currency when connector has a tariff_id', async () => {
      mockLocationRepo.findConnector.mockResolvedValue({
        id: 'C1',
        tariff_id: 'TARIFF-AC',
      });
      mockTariffRepo.findByKey.mockResolvedValue({ currency: 'GBP' });

      await handler.execute(validCommand);

      const saveArgs = mockEventStore.save.mock.calls[0] as unknown[];
      const savedData = saveArgs[3] as Record<string, unknown>;
      expect(savedData.currency).toBe('GBP');
    });

    it('defaults to EUR when connector has no tariff_id', async () => {
      await handler.execute(validCommand); // connector has tariff_id: null

      const saveArgs = mockEventStore.save.mock.calls[0] as unknown[];
      const savedData = saveArgs[3] as Record<string, unknown>;
      expect(savedData.currency).toBe('EUR');
    });

    it('defaults to EUR when tariff_id present but tariff not found', async () => {
      mockLocationRepo.findConnector.mockResolvedValue({
        id: 'C1',
        tariff_id: 'MISSING',
      });
      mockTariffRepo.findByKey.mockResolvedValue(null);

      await handler.execute(validCommand);

      const saveArgs = mockEventStore.save.mock.calls[0] as unknown[];
      const savedData = saveArgs[3] as Record<string, unknown>;
      expect(savedData.currency).toBe('EUR');
    });
  });
});
