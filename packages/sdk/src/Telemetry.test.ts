import {
  LibraryTraces_Library,
  LibraryTraces_TraceId,
  LibraryTraces_Trace_EvaluationTrace_EvaluationErrorCode,
  LibraryTraces_Trace_EvaluationTrace_EvaluationReason,
  LibraryTraces_Trace_RequestTrace_Status,
  Monitoring,
} from './generated/confidence/telemetry/v1/telemetry';
import { Telemetry } from './Telemetry';

describe('Telemetry', () => {
  it('registerLibraryTraces and increment counter', () => {
    const telemetry = new Telemetry({ disabled: false, environment: 'backend' });
    const traceConsumer = telemetry.registerLibraryTraces({
      library: LibraryTraces_Library.LIBRARY_CONFIDENCE,
      version: '9.9.9',
      id: LibraryTraces_TraceId.TRACE_ID_STALE_FLAG,
    });
    // increment the registered counter 3 times
    traceConsumer({});
    traceConsumer({});
    traceConsumer({});
    const snapshot = telemetry.getSnapshot();
    expect(snapshot).toBeTruthy();
    expect(snapshot?.libraryTraces.length).toEqual(1);
    expect(snapshot?.libraryTraces[0].library).toEqual(LibraryTraces_Library.LIBRARY_CONFIDENCE);
    expect(snapshot?.libraryTraces[0].libraryVersion).toEqual('9.9.9');
    expect(snapshot?.libraryTraces[0].traces).toEqual([
      { id: LibraryTraces_TraceId.TRACE_ID_STALE_FLAG },
      { id: LibraryTraces_TraceId.TRACE_ID_STALE_FLAG },
      { id: LibraryTraces_TraceId.TRACE_ID_STALE_FLAG },
    ]);
  });

  it('registerLibraryTraces and add requestTrace', () => {
    const telemetry = new Telemetry({ disabled: false, environment: 'client' });
    const traceConsumer = telemetry.registerLibraryTraces({
      library: LibraryTraces_Library.LIBRARY_CONFIDENCE,
      version: '9.9.9',
      id: LibraryTraces_TraceId.TRACE_ID_RESOLVE_LATENCY,
    });
    // measure 3 times with different values
    traceConsumer({
      requestTrace: { millisecondDuration: 10, status: LibraryTraces_Trace_RequestTrace_Status.STATUS_SUCCESS },
    });
    traceConsumer({
      requestTrace: { millisecondDuration: 20, status: LibraryTraces_Trace_RequestTrace_Status.STATUS_SUCCESS },
    });
    traceConsumer({
      requestTrace: { millisecondDuration: 30, status: LibraryTraces_Trace_RequestTrace_Status.STATUS_ERROR },
    });
    const snapshot = telemetry.getSnapshot();
    expect(snapshot).toBeTruthy();
    expect(snapshot?.libraryTraces.length).toEqual(1);
    expect(snapshot?.libraryTraces[0].library).toEqual(LibraryTraces_Library.LIBRARY_CONFIDENCE);
    expect(snapshot?.libraryTraces[0].libraryVersion).toEqual('9.9.9');
    expect(snapshot?.libraryTraces[0].traces).toEqual([
      {
        id: LibraryTraces_TraceId.TRACE_ID_RESOLVE_LATENCY,
        requestTrace: { millisecondDuration: 10, status: LibraryTraces_Trace_RequestTrace_Status.STATUS_SUCCESS },
      },
      {
        id: LibraryTraces_TraceId.TRACE_ID_RESOLVE_LATENCY,
        requestTrace: { millisecondDuration: 20, status: LibraryTraces_Trace_RequestTrace_Status.STATUS_SUCCESS },
      },
      {
        id: LibraryTraces_TraceId.TRACE_ID_RESOLVE_LATENCY,
        requestTrace: { millisecondDuration: 30, status: LibraryTraces_Trace_RequestTrace_Status.STATUS_ERROR },
      },
    ]);
  });

  it('snapshot is empty when telemetry is disabled', () => {
    const telemetry = new Telemetry({ disabled: true, environment: 'client' });
    const traceConsumer = telemetry.registerLibraryTraces({
      library: LibraryTraces_Library.LIBRARY_CONFIDENCE,
      version: '9.9.9',
      id: LibraryTraces_TraceId.TRACE_ID_STALE_FLAG,
    });
    traceConsumer({});
    const snapshot = telemetry.getSnapshot();
    expect(snapshot.libraryTraces.length).toBe(0);
  });

  it('traceConsumer gets cleared after snapshot is obtained', () => {
    const telemetry = new Telemetry({ disabled: false, environment: 'client' });
    const traceConsumer = telemetry.registerLibraryTraces({
      library: LibraryTraces_Library.LIBRARY_CONFIDENCE,
      version: '9.9.9',
      id: LibraryTraces_TraceId.TRACE_ID_STALE_FLAG,
    });
    traceConsumer({});
    const snapshotFirst = telemetry.getSnapshot();
    expect(snapshotFirst).toBeTruthy();
    expect(snapshotFirst?.libraryTraces.length).toEqual(1);
    expect(snapshotFirst?.libraryTraces[0].traces).toEqual([{ id: LibraryTraces_TraceId.TRACE_ID_STALE_FLAG }]);
    const snapshotSecond = telemetry.getSnapshot();
    expect(snapshotSecond?.libraryTraces.length).toBe(0);
  });

  it('registerLibraryTraces and log cached requestTrace', () => {
    const telemetry = new Telemetry({ disabled: false, environment: 'client' });
    const traceConsumer = telemetry.registerLibraryTraces({
      library: LibraryTraces_Library.LIBRARY_CONFIDENCE,
      version: '9.9.9',
      id: LibraryTraces_TraceId.TRACE_ID_RESOLVE_LATENCY,
    });

    traceConsumer({
      requestTrace: {
        millisecondDuration: 5,
        status: LibraryTraces_Trace_RequestTrace_Status.STATUS_CACHED,
      },
    });

    const snapshot = telemetry.getSnapshot();
    expect(snapshot).toBeTruthy();
    expect(snapshot?.libraryTraces.length).toEqual(1);
    expect(snapshot?.libraryTraces[0].library).toEqual(LibraryTraces_Library.LIBRARY_CONFIDENCE);
    expect(snapshot?.libraryTraces[0].libraryVersion).toEqual('9.9.9');
    expect(snapshot?.libraryTraces[0].traces).toEqual([
      {
        id: LibraryTraces_TraceId.TRACE_ID_RESOLVE_LATENCY,
        requestTrace: {
          millisecondDuration: 5,
          status: LibraryTraces_Trace_RequestTrace_Status.STATUS_CACHED,
        },
      },
    ]);
  });

  it('defaults library to LIBRARY_CONFIDENCE when not specified', () => {
    const telemetry = new Telemetry({ disabled: false, environment: 'client' });
    const traceConsumer = telemetry.registerLibraryTraces({
      library: LibraryTraces_Library.LIBRARY_CONFIDENCE,
      version: '1.0.0',
      id: LibraryTraces_TraceId.TRACE_ID_STALE_FLAG,
    });
    traceConsumer({});
    const snapshot = telemetry.getSnapshot();
    expect(snapshot.libraryTraces[0].library).toBe(LibraryTraces_Library.LIBRARY_CONFIDENCE);
  });

  it('overrides library in snapshot when library option is LIBRARY_OPEN_FEATURE', () => {
    const telemetry = new Telemetry({
      disabled: false,
      environment: 'client',
      library: LibraryTraces_Library.LIBRARY_OPEN_FEATURE,
    });
    const traceConsumer = telemetry.registerLibraryTraces({
      library: LibraryTraces_Library.LIBRARY_CONFIDENCE,
      version: '1.0.0',
      id: LibraryTraces_TraceId.TRACE_ID_STALE_FLAG,
    });
    traceConsumer({});
    const snapshot = telemetry.getSnapshot();
    expect(snapshot.libraryTraces[0].library).toBe(LibraryTraces_Library.LIBRARY_OPEN_FEATURE);
  });

  it('overrides library in snapshot when library option is LIBRARY_REACT', () => {
    const telemetry = new Telemetry({
      disabled: false,
      environment: 'client',
      library: LibraryTraces_Library.LIBRARY_REACT,
    });
    const traceConsumer = telemetry.registerLibraryTraces({
      library: LibraryTraces_Library.LIBRARY_CONFIDENCE,
      version: '1.0.0',
      id: LibraryTraces_TraceId.TRACE_ID_STALE_FLAG,
    });
    traceConsumer({});
    const snapshot = telemetry.getSnapshot();
    expect(snapshot.libraryTraces[0].library).toBe(LibraryTraces_Library.LIBRARY_REACT);
  });

  it('calls onFlush when buffer size reaches threshold', () => {
    const onFlush = jest.fn();
    const telemetry = new Telemetry({ disabled: false, environment: 'client', maxBufferBytes: 150 });
    telemetry.onFlush = onFlush;
    const traceConsumer = telemetry.registerLibraryTraces({
      library: LibraryTraces_Library.LIBRARY_CONFIDENCE,
      version: '1.0.0',
      id: LibraryTraces_TraceId.TRACE_ID_FLAG_EVALUATION,
    });

    traceConsumer({});
    expect(onFlush).not.toHaveBeenCalled();

    traceConsumer({});
    traceConsumer({});
    traceConsumer({});
    traceConsumer({});
    expect(onFlush).toHaveBeenCalledTimes(1);
  });

  it('flushes before the uploaded JSON exceeds the 64KB keepalive limit', () => {
    const telemetry = new Telemetry({ disabled: false, environment: 'backend' });
    let snapshot: Monitoring | undefined;
    telemetry.onFlush = () => {
      snapshot = telemetry.getSnapshot();
    };
    const traceConsumer = telemetry.registerLibraryTraces({
      library: LibraryTraces_Library.LIBRARY_CONFIDENCE,
      version: '1.0.0',
      id: LibraryTraces_TraceId.TRACE_ID_FLAG_EVALUATION,
    });

    while (!snapshot) {
      traceConsumer({
        evaluationTrace: {
          reason: LibraryTraces_Trace_EvaluationTrace_EvaluationReason.EVALUATION_REASON_TARGETING_MATCH,
          errorCode: LibraryTraces_Trace_EvaluationTrace_EvaluationErrorCode.EVALUATION_ERROR_CODE_UNSPECIFIED,
        },
      });
    }
    expect(JSON.stringify(Monitoring.toJSON(snapshot)).length).toBeLessThan(64 * 1024);
  });

  it('resets buffer size after getSnapshot', () => {
    const onFlush = jest.fn();
    const telemetry = new Telemetry({ disabled: false, environment: 'client', maxBufferBytes: 150 });
    telemetry.onFlush = onFlush;
    const traceConsumer = telemetry.registerLibraryTraces({
      library: LibraryTraces_Library.LIBRARY_CONFIDENCE,
      version: '1.0.0',
      id: LibraryTraces_TraceId.TRACE_ID_FLAG_EVALUATION,
    });

    while (onFlush.mock.calls.length === 0) {
      traceConsumer({});
    }
    onFlush.mockClear();

    telemetry.getSnapshot();
    traceConsumer({});
    expect(onFlush).not.toHaveBeenCalled();

    while (onFlush.mock.calls.length === 0) {
      traceConsumer({});
    }
    expect(onFlush).toHaveBeenCalledTimes(1);
  });
});
