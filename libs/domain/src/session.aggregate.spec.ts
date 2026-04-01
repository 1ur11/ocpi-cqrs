import { SessionAggregate } from './session.aggregate';
import { SessionStatus, AuthMethod } from './enums/index';

const validStartParams = {
  session_id: 'sess-1',
  country_code: 'NL',
  party_id: 'TNM',
  location_id: 'AMS-001',
  evse_uid: 'AMS-001-E1',
  connector_id: 'C1',
  token_uid: 'TOKEN-001',
  auth_method: AuthMethod.WHITELIST,
};

describe('SessionAggregate', () => {
  describe('start()', () => {
    it('returns ACTIVE session data with zeroed meter values', () => {
      const agg = new SessionAggregate();
      const data = agg.start(validStartParams);

      expect(data.status).toBe(SessionStatus.ACTIVE);
      expect(data.kwh).toBe(0);
      expect(data.total_cost).toBe(0);
      expect(data.session_id).toBe('sess-1');
      expect(data.currency).toBe('EUR');
      expect(data.start_date_time).toBeDefined();
    });

    it('throws if session is already started', () => {
      const agg = new SessionAggregate();
      agg.applyStarted(agg.start(validStartParams));

      expect(() => agg.start(validStartParams)).toThrow(
        'Session already exists',
      );
    });

    it('throws if location_id is empty', () => {
      const agg = new SessionAggregate();
      expect(() => agg.start({ ...validStartParams, location_id: '' })).toThrow(
        'location_id is required',
      );
    });

    it('throws if evse_uid is empty', () => {
      const agg = new SessionAggregate();
      expect(() => agg.start({ ...validStartParams, evse_uid: '' })).toThrow(
        'evse_uid is required',
      );
    });

    it('throws if connector_id is empty', () => {
      const agg = new SessionAggregate();
      expect(() =>
        agg.start({ ...validStartParams, connector_id: '' }),
      ).toThrow('connector_id is required');
    });

    it('throws if token_uid is empty', () => {
      const agg = new SessionAggregate();
      expect(() => agg.start({ ...validStartParams, token_uid: '' })).toThrow(
        'token_uid is required',
      );
    });

    it('uses provided currency when specified', () => {
      const agg = new SessionAggregate();
      const data = agg.start({ ...validStartParams, currency: 'USD' });
      expect(data.currency).toBe('USD');
    });

    it('defaults currency to EUR when not specified', () => {
      const agg = new SessionAggregate();
      const data = agg.start(validStartParams);
      expect(data.currency).toBe('EUR');
    });
  });

  describe('update()', () => {
    it('returns updated data with new charging period appended', () => {
      const agg = new SessionAggregate();
      agg.applyStarted(agg.start(validStartParams));

      const data = agg.update({ kwh: 10, total_cost: 5 });

      expect(data.kwh).toBe(10);
      expect(data.total_cost).toBe(5);
      expect(data.charging_periods).toHaveLength(1);
      expect(data.charging_periods[0].dimensions[0].volume).toBe(10); // full delta from 0
    });

    it('throws if session is not ACTIVE', () => {
      const agg = new SessionAggregate();
      expect(() => agg.update({ kwh: 10, total_cost: 5 })).toThrow(
        'Cannot update session with status null',
      );
    });

    it('throws if kwh decreases', () => {
      const agg = new SessionAggregate();
      agg.applyStarted(agg.start(validStartParams));
      agg.applyUpdated(agg.update({ kwh: 20, total_cost: 10 }));

      expect(() => agg.update({ kwh: 10, total_cost: 10 })).toThrow(
        'kwh cannot decrease',
      );
    });

    it('throws if total_cost decreases', () => {
      const agg = new SessionAggregate();
      agg.applyStarted(agg.start(validStartParams));
      agg.applyUpdated(agg.update({ kwh: 10, total_cost: 20 }));

      expect(() => agg.update({ kwh: 15, total_cost: 5 })).toThrow(
        'total_cost cannot decrease',
      );
    });

    it('accumulates charging periods across multiple updates', () => {
      const agg = new SessionAggregate();
      agg.applyStarted(agg.start(validStartParams));
      agg.applyUpdated(agg.update({ kwh: 10, total_cost: 5 }));

      const data = agg.update({ kwh: 25, total_cost: 12 });

      expect(data.charging_periods).toHaveLength(2);
      expect(data.charging_periods[1].dimensions[0].volume).toBeCloseTo(15); // 25 - 10
    });

    it('throws if called on a completed session', () => {
      const agg = new SessionAggregate();
      agg.applyStarted(agg.start(validStartParams));
      agg.applyCompleted(agg.complete());

      expect(() => agg.update({ kwh: 10, total_cost: 5 })).toThrow(
        'Cannot update session',
      );
    });
  });

  describe('complete()', () => {
    it('returns COMPLETED session data with end timestamp', () => {
      const agg = new SessionAggregate();
      agg.applyStarted(agg.start(validStartParams));
      agg.applyUpdated(agg.update({ kwh: 15, total_cost: 7.5 }));

      const data = agg.complete();

      expect(data.status).toBe(SessionStatus.COMPLETED);
      expect(data.kwh).toBe(15);
      expect(data.total_cost).toBe(7.5);
      expect(data.end_date_time).toBeDefined();
      expect(data.charging_periods).toHaveLength(1);
    });

    it('throws if session is not ACTIVE (null status)', () => {
      const agg = new SessionAggregate();
      expect(() => agg.complete()).toThrow(
        'Cannot complete session with status null',
      );
    });

    it('throws if session is already completed', () => {
      const agg = new SessionAggregate();
      agg.applyStarted(agg.start(validStartParams));
      agg.applyCompleted(agg.complete());

      expect(() => agg.complete()).toThrow('Cannot complete session');
    });
  });

  describe('version tracking', () => {
    it('starts at version 0', () => {
      expect(new SessionAggregate().version).toBe(0);
    });

    it('increments version for each applied event', () => {
      const agg = new SessionAggregate();

      agg.applyStarted(agg.start(validStartParams));
      expect(agg.version).toBe(1);

      agg.applyUpdated(agg.update({ kwh: 10, total_cost: 5 }));
      expect(agg.version).toBe(2);

      agg.applyCompleted(agg.complete());
      expect(agg.version).toBe(3);
    });
  });

  describe('event sourcing rehydration', () => {
    it('correctly rebuilds final state from replayed events', () => {
      // Build the event log
      const source = new SessionAggregate();
      const startData = source.start(validStartParams);
      source.applyStarted(startData);
      const updateData = source.update({ kwh: 30, total_cost: 15 });
      source.applyUpdated(updateData);
      const completeData = source.complete();
      source.applyCompleted(completeData);

      // Rehydrate from scratch using the same event payloads
      const rehydrated = new SessionAggregate();
      rehydrated.applyStarted(startData);
      rehydrated.applyUpdated(updateData);
      rehydrated.applyCompleted(completeData);

      expect(rehydrated.status).toBe(SessionStatus.COMPLETED);
      expect(rehydrated.version).toBe(3);
    });

    it('is ACTIVE after replaying only the start event', () => {
      const agg = new SessionAggregate();
      const data = agg.start(validStartParams);

      const rehydrated = new SessionAggregate();
      rehydrated.applyStarted(data);

      expect(rehydrated.status).toBe(SessionStatus.ACTIVE);
      expect(rehydrated.version).toBe(1);
    });
  });
});
