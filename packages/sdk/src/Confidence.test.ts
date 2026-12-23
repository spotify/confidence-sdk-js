import { AccessiblePromise } from './AccessiblePromise';
import { Closer } from './Closer';
import { Confidence } from './Confidence';
import { EventSenderEngine } from './EventSenderEngine';
import { FlagResolution } from './FlagResolution';
import { FlagResolverClient, PendingResolution, ResolveError } from './FlagResolverClient';
import { FlagEvaluation, State, StateObserver } from './flags';

const flagResolverClientMock: jest.Mocked<FlagResolverClient> = {
  resolve: jest.fn(),
};

const eventSenderEngineMock: jest.Mocked<EventSenderEngine> = {
  send: jest.fn(),
  flush: jest.fn(),
} as any; // TODO fix any by using an interface

describe('Confidence', () => {
  let confidence: Confidence;

  const matchedEvaluation: FlagEvaluation<any> = {
    reason: 'MATCH',
    value: 'mockValue',
    variant: 'mockVariant',
  };

  beforeEach(() => {
    confidence = new Confidence({
      clientSecret: 'secret',
      timeout: 10,
      environment: 'client',
      logger: {},
      eventSenderEngine: eventSenderEngineMock,
      flagResolverClient: flagResolverClientMock,
      cacheProvider: () => {
        throw new Error('Not implemented');
      },
      staleFlagTraceConsumer: jest.fn(),
      emitEvaluationTrace: jest.fn(),
    });
    flagResolverClientMock.resolve.mockImplementation((context, _flags) => {
      const flagResolution = new Promise<FlagResolution>(resolve => {
        setTimeout(() => {
          resolve({
            state: 'READY',
            context: context,
            evaluate: jest.fn().mockImplementation(() => matchedEvaluation),
          });
        }, 0);
      });

      return PendingResolution.create({}, () => flagResolution);
    });
  });

  describe('context', () => {
    it('returns immutable values', () => {
      const context = confidence.getContext();
      expect(() => {
        // @ts-expect-error
        context.pants = 'yellow';
      }).toThrow('Cannot add property pants, object is not extensible');
    });
  });
  describe('setContext', () => {
    it('defensively copies values', () => {
      const clothes = { pants: 'yellow' };
      confidence.setContext({ clothes });
      clothes.pants = 'blue';
      expect(confidence.getContext()).toEqual({ clothes: { pants: 'yellow' } });
    });

    it('sets context', () => {
      const newContext = {
        pants: 'yellow',
      };
      confidence.setContext(newContext);
      expect(confidence.getContext()).toEqual(newContext);
    });

    it('treats null values as undefined in context', () => {
      confidence.setContext({ pants: 'yellow' });
      // @ts-expect-error null is not a valid Value type
      confidence.setContext({ pants: null });
      expect(confidence.getContext()).toEqual({});
    });
  });
  describe('withContext', () => {
    it('creates a child context', () => {
      const parent = new Confidence({} as any);
      const additionalContext = {
        clothes: 'pants',
      };
      const child = parent.withContext(additionalContext);
      expect(child.getContext()).toEqual(additionalContext);
    });
    it('merge contexts', () => {
      const parent = new Confidence({} as any);
      parent.setContext({
        clothes: 'pants',
      });
      const child = parent.withContext({
        pants: 'blue',
      });
      expect(child.getContext()).toEqual({
        clothes: 'pants',
        pants: 'blue',
      });
    });
    it('remove entry from context', () => {
      const parent = new Confidence({} as any);
      parent.setContext({
        clothes: 'pants',
      });
      const child = parent.withContext({});
      child.setContext({ clothes: undefined });
      expect(child.getContext()).toEqual({});
      expect(parent.getContext()).toEqual({
        clothes: 'pants',
      });
      expect(Object.keys(child.getContext())).toEqual([]);
      child.clearContext();
      expect(child.getContext()).toEqual({
        clothes: 'pants',
      });
    });
  });
  describe('create', () => {
    it('creates a new confidence object', () => {
      const c = Confidence.create({
        clientSecret: 'secret',
        region: 'us',
        environment: 'client',
        fetchImplementation: {} as any,
        timeout: 10,
        baseUrl: 'https://proxy.example.com',
        resolveBaseUrl: 'https://resolve.example.com',
        applyBaseUrl: 'https://apply.example.com',
        eventBaseUrl: 'https://events.example.com',
      });
      expect(c.getContext()).toEqual({});
      expect(c.toOptions()).toMatchObject({
        baseUrl: 'https://proxy.example.com',
        resolveBaseUrl: 'https://resolve.example.com',
        applyBaseUrl: 'https://apply.example.com',
        eventBaseUrl: 'https://events.example.com',
      });
    });
  });

  describe('track', () => {
    it('tracks with child context without resolving flags', () => {
      confidence.setContext({ targeting_key: 'parent' });
      flagResolverClientMock.resolve.mockClear();

      confidence.withContext({ targeting_key: 'child' }).track('checkout', { value: 42 });

      expect(eventSenderEngineMock.send).toHaveBeenCalledWith({ targeting_key: 'child' }, 'checkout', { value: 42 });
      expect(flagResolverClientMock.resolve).not.toHaveBeenCalled();
    });

    it('leaves private context keys out of tracked events but uses them to resolve flags', () => {
      const privateConfidence = new Confidence({ ...confidence.config, privateContextKeys: ['email'] });
      privateConfidence.setContext({ targeting_key: 'user', email: 'user@example.com' });

      privateConfidence.withContext({ section: 'home' }).track('page-viewed');
      privateConfidence.subscribe(() => {});

      expect(eventSenderEngineMock.send).toHaveBeenCalledWith(
        { targeting_key: 'user', section: 'home' },
        'page-viewed',
        undefined,
      );
      expect(flagResolverClientMock.resolve).toHaveBeenCalledWith(
        { targeting_key: 'user', email: 'user@example.com' },
        expect.anything(),
      );
    });

    it('sets up a subscription that can be closed once', () => {
      const mockManager = jest.fn();
      const mockCloser = jest.fn();
      mockManager.mockReturnValue(mockCloser);

      const closer = confidence.track(mockManager);
      expect(mockManager).toHaveBeenCalled();
      expect(mockCloser).not.toHaveBeenCalled();
      // close
      closer();
      closer();

      expect(mockCloser).toHaveBeenCalledOnce();
    });
  });

  describe('flush', () => {
    it('flushes queued events with keepalive and returns the result', async () => {
      eventSenderEngineMock.flush.mockResolvedValue(true);

      await expect(confidence.withContext({ targeting_key: 'child' }).flush()).resolves.toBe(true);

      expect(eventSenderEngineMock.flush).toHaveBeenCalledWith({ keepalive: true });
    });
  });

  describe('contextChanges', () => {
    it('should emit one context change for each setContext call', () => {
      const observerMock = jest.fn();

      const close = confidence.contextChanges(observerMock);

      confidence.setContext({ pantsOn: true, pantsColor: 'yellow' });
      expect(observerMock).toHaveBeenCalledWith(['pantsOn', 'pantsColor']);

      confidence.setContext({ pantsOn: false, pantsColor: 'yellow', pantsPattern: 'striped' });
      expect(observerMock).toHaveBeenCalledWith(['pantsOn', 'pantsPattern']);

      close();
    });
    it('should emit context change for setContext calls in parent', () => {
      const parent = confidence;
      const child = parent.withContext({ pantsColor: 'blue' });

      const observerMock = jest.fn();

      const close = child.contextChanges(observerMock);

      parent.setContext({ pantsOn: true, pantsColor: 'yellow' });

      // child has pantsColor that shadows the update from parent
      expect(observerMock).toHaveBeenCalledWith(['pantsOn']);

      child.setContext({ pantsPattern: 'striped' });

      expect(observerMock).toHaveBeenCalledWith(['pantsPattern']);

      close();
    });

    it('should not emit context change from parent if all keys are overridden', () => {
      const parent = confidence;
      parent.setContext({ pants: 'red' });
      const child = parent.withContext({ pants: 'green' });

      const observerMock = jest.fn();

      const close = child.contextChanges(observerMock);

      parent.setContext({ pants: 'blue' });

      expect(observerMock).not.toHaveBeenCalled();

      close();
    });

    it('should only emit context change if the value actually changed', () => {
      const parent = confidence;
      parent.setContext({ pants: { color: 'red' } });
      const child = parent.withContext({});

      const observerMock = jest.fn();

      const close = child.contextChanges(observerMock);

      child.setContext({ pants: { color: 'red' } });

      expect(observerMock).not.toHaveBeenCalled();

      close();
    });
  });

  describe('subscribe', () => {
    const observer: jest.MockedFunction<StateObserver> = jest.fn();
    let close: Closer;
    beforeEach(() => {
      close = confidence.subscribe(observer);
    });

    afterEach(() => {
      close();
    });

    const expectState = (expectedState: State) =>
      new Promise<void>((resolve, reject) => {
        observer.mockImplementationOnce(state => {
          if (state === expectedState) {
            resolve();
          } else {
            reject(new Error(`Expected state ${expectState} but received ${state}`));
          }
        });
      });

    it('should start in state NOT_READY', () => {
      expect(observer).toHaveBeenCalledTimes(1);
      expect(observer).toHaveBeenCalledWith('NOT_READY');
    });

    it('should eventually become ready', async () => {
      await expectState('READY');
    });

    describe('NOT_READY state', () => {
      beforeEach(() => {
        expect(observer).toHaveBeenLastCalledWith('NOT_READY');
        observer.mockClear();
      });

      it('should remain NOT_READY when context is changed', () => {
        confidence.setContext({ pants: 'green' });
        expect(observer).not.toHaveBeenCalled();
      });

      it('should become READY', () => {
        return expectState('READY');
      });
    });

    describe('READY state', () => {
      beforeEach(async () => {
        await expectState('READY');
        observer.mockClear();
      });

      it('should immediately be STALE after context change', () => {
        confidence.setContext({ pants: 'orange' });
        expect(observer).toHaveBeenCalledWith('STALE');
      });

      it('should remain in READY if closed and reopened', () => {
        close();
        close = confidence.subscribe(observer);
        expect(observer).toHaveBeenCalledWith('READY');
      });
    });
    describe('STALE state', () => {
      beforeEach(async () => {
        await expectState('READY');
        confidence.setContext({ pants: 'blue' });
        expect(observer).toHaveBeenLastCalledWith('STALE');
        observer.mockClear();
      });

      it('should remain STALE after context change', () => {
        confidence.setContext({ pants: 'orange' });
        expect(observer).not.toHaveBeenCalled();
      });

      it('should remain STALE if closed and reopened', () => {
        close();
        close = confidence.subscribe(observer);
        expect(observer).toHaveBeenCalledTimes(1);
        expect(observer).toHaveBeenCalledWith('STALE');
      });
    });
  });

  describe('evaluateFlag', () => {
    it('should return an evaluation for a flag when awaiting', async () => {
      const result = await confidence.evaluateFlag('flag1', 'default');
      expect(flagResolverClientMock.resolve).toHaveBeenCalledWith({}, []);
      expect(result).toEqual({
        reason: 'MATCH',
        value: 'mockValue',
        variant: 'mockVariant',
      });
      expect(flagResolverClientMock.resolve).toHaveBeenCalledTimes(1);
    });

    it('should return provider not ready with defaults if no currentFlags and not awaiting', async () => {
      const result = confidence.evaluateFlag('flag1', 'default');
      expect(result).toEqual({
        reason: 'ERROR',
        value: 'default',
        errorCode: 'NOT_READY',
        errorMessage: 'Flags are not yet ready',
        then: expect.any(Function),
      });
      await Promise.resolve();
      expect(flagResolverClientMock.resolve).toHaveBeenCalledWith({}, []);
    });

    it('error evaluation should be awaitable', async () => {
      const result = confidence.evaluateFlag('flag1', 'default');
      expect(result).toEqual({
        reason: 'ERROR',
        value: 'default',
        errorCode: 'NOT_READY',
        errorMessage: 'Flags are not yet ready',
        then: expect.any(Function),
      });
      const awaited = await result;
      expect(flagResolverClientMock.resolve).toHaveBeenCalledWith({}, []);
      expect(awaited).toEqual({
        reason: 'MATCH',
        value: 'mockValue',
        variant: 'mockVariant',
      });
    });

    it('should write to currentFlags when awaiting', async () => {
      await confidence.evaluateFlag('flag1', 'default');
      expect(flagResolverClientMock.resolve).toHaveBeenCalledWith({}, []);
      confidence.evaluateFlag('flag1', 'default');
      // should not call resolve again
      expect(flagResolverClientMock.resolve).toHaveBeenCalledTimes(1);
    });

    it('should use cache when evaluating', async () => {
      await confidence.evaluateFlag('flag1', 'default');
      expect(flagResolverClientMock.resolve).toHaveBeenCalledWith({}, []);
      const result = confidence.evaluateFlag('flag1', 'default');
      // should not call resolve again
      expect(result).toEqual({
        reason: 'MATCH',
        value: 'mockValue',
        variant: 'mockVariant',
      });
      expect(flagResolverClientMock.resolve).toHaveBeenCalledTimes(1);
    });

    it('should handle a synchronously resolved promise', async () => {
      const mockFlagResolution: FlagResolution = {
        state: 'READY',
        context: {},
        evaluate: jest.fn().mockImplementation(() => matchedEvaluation),
      };
      const mockPendingResolution: PendingResolution = PendingResolution.create({}, () =>
        AccessiblePromise.resolve(mockFlagResolution),
      );
      flagResolverClientMock.resolve.mockReturnValueOnce(mockPendingResolution);
      const result = confidence.evaluateFlag('flag1', 'default');
      expect(await result).toEqual({
        reason: 'MATCH',
        value: 'mockValue',
        variant: 'mockVariant',
      });
    });

    it('should preserve the typed error code when resolve fails at the outer handler', async () => {
      flagResolverClientMock.resolve.mockReturnValueOnce(
        PendingResolution.create({}, () => Promise.reject(new ResolveError('TIMEOUT', 'Resolve timeout'))),
      );
      await confidence.evaluateFlag('flag1', 'default');

      const result = confidence.evaluateFlag('flag1', 'default');
      expect(result).toEqual({
        reason: 'ERROR',
        value: 'default',
        errorCode: 'TIMEOUT',
        errorMessage: 'Resolve timeout',
      });
    });

    it('does not throw when window is defined but TextEncoder is not (e.g. jsdom without polyfills)', async () => {
      const originalWindow = (global as any).window;
      const originalTextEncoder = (global as any).TextEncoder;
      (global as any).window = {};
      delete (global as any).TextEncoder;

      try {
        const info = jest.fn();
        const confidenceWithLogger = new Confidence({
          clientSecret: 'secret',
          timeout: 10,
          environment: 'client',
          logger: { info },
          eventSenderEngine: eventSenderEngineMock,
          flagResolverClient: flagResolverClientMock,
          cacheProvider: () => {
            throw new Error('Not implemented');
          },
          staleFlagTraceConsumer: jest.fn(),
          emitEvaluationTrace: jest.fn(),
        });

        await confidenceWithLogger.evaluateFlag('flag1', 'default');
        expect(() => confidenceWithLogger.evaluateFlag('flag1', 'default')).not.toThrow();
        expect(info).toHaveBeenCalledWith(expect.stringContaining('Resolve tester'));
      } finally {
        if (originalWindow === undefined) {
          delete (global as any).window;
        } else {
          (global as any).window = originalWindow;
        }
        if (originalTextEncoder === undefined) {
          delete (global as any).TextEncoder;
        } else {
          (global as any).TextEncoder = originalTextEncoder;
        }
      }
    });
  });
});
