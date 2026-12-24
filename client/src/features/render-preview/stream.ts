import { ModelAreasFeature } from '@features/model-areas';
import { revokeBlob } from '@shared/utils/revorkeBlob';
import { toFrame } from '@shared/utils/toFrame';
import type { WsData } from '@shared/types/ws';
import { actions, type RotateRequestPayload } from './slice';
import type { Deps } from './saga';
import {
  RENDER_VIEWER_ELEVATION_MAX_DEG,
  RENDER_VIEWER_ELEVATION_MIN_DEG,
  RENDER_VIEWER_ZOOM_MAX,
  RENDER_VIEWER_ZOOM_MIN,
  RENDER_ROTATE_MESSAGE_ANGLE_ROUND_MULTIPLIER,
  RENDER_ROTATE_MESSAGE_ZOOM_ROUND_MULTIPLIER,
} from '@shared/constants/renderPreview';

type Rotation = RotateRequestPayload & { highlight: number[]; colorize: boolean };
type PickRequest = ReturnType<typeof ModelAreasFeature.actions.pickRequest>['payload'];
const initial: Rotation = { azimuth: 0, elevation: 0, zoom: 1, final: false, highlight: [], colorize: false };
const timeoutMs = 15000;

function camera({ azimuth, elevation, zoom }: Rotation, step: number | null) {
  const scale = step ? 1 / step : RENDER_ROTATE_MESSAGE_ANGLE_ROUND_MULTIPLIER;
  const round = (angle: number) => Number((Math.round(angle * scale) / scale).toFixed(6));
  const min = Math.ceil(RENDER_VIEWER_ELEVATION_MIN_DEG * scale) / scale;
  const max = Math.floor(RENDER_VIEWER_ELEVATION_MAX_DEG * scale) / scale;
  const boundedZoom = Math.min(RENDER_VIEWER_ZOOM_MAX, Math.max(RENDER_VIEWER_ZOOM_MIN, zoom));
  return {
    azimuth: round(azimuth) % 360,
    elevation: round(Math.min(max, Math.max(min, elevation))),
    zoom: Math.round(boundedZoom * RENDER_ROTATE_MESSAGE_ZOOM_ROUND_MULTIPLIER) / RENDER_ROTATE_MESSAGE_ZOOM_ROUND_MULTIPLIER,
  };
}

/** Одна сессия на модель. Пока ждём JPEG, храним только последний поворот. */
export function createRenderStream({ ws, dispatch, buildWsUrl }: Deps) {
  let modelId: string | null = null;
  let latest = initial;
  let queued = false;
  let pending: ReturnType<typeof camera> | null = null;
  let shown: ReturnType<typeof camera> | null = null;
  let step: number | null = null;
  let blob: string | null = null;
  let raf = 0;
  let busyTimer = 0;
  let reconnectTimer = 0;
  let watchdog = 0;
  let delay = 1000;
  let connectionId = 0;
  let connecting = false;

  function schedule() {
    if (!queued || raf || pending || busyTimer || !ws.isOpen()) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (busyTimer || !ws.isOpen()) return;
      queued = false;
      pending = camera(latest, step);
      watchdog = window.setTimeout(lost, timeoutMs);
      ws.send(JSON.stringify({ type: 'rotate', ...latest, ...pending }));
    });
  }

  function resetSocket() {
    connectionId++;
    connecting = false;
    cancelAnimationFrame(raf);
    clearTimeout(watchdog);
    clearTimeout(busyTimer);
    clearTimeout(reconnectTimer);
    raf = busyTimer = reconnectTimer = watchdog = 0;
    pending = null;
    ws.close();
  }

  function lost() {
    resetSocket();
    if (!modelId) return;
    dispatch(actions.connectionChanged('reconnecting'));
    if (!navigator.onLine) return;
    reconnectTimer = window.setTimeout(connect, delay);
    delay = Math.min(delay * 2, 30000);
  }

  function control(data: string) {
    let message: unknown;
    try {
      message = JSON.parse(data);
    } catch {
      return;
    }
    if (!message || typeof message !== 'object' || Array.isArray(message)) return;
    const { type, angleStepDeg, retryAfterMs, requestId, areaId } = message as Record<string, unknown>;
    if (type === 'config' && typeof angleStepDeg === 'number' && Number.isFinite(angleStepDeg) && angleStepDeg >= 0.000001 && angleStepDeg <= 360) {
      step = angleStepDeg;
      dispatch(actions.configured(angleStepDeg));
    } else if (type === 'busy' && (pending || busyTimer) && typeof retryAfterMs === 'number' && Number.isInteger(retryAfterMs) && retryAfterMs >= 0 && retryAfterMs <= 2147483647) {
      clearTimeout(watchdog);
      clearTimeout(busyTimer);
      pending = null;
      queued = true;
      dispatch(actions.busyChanged(retryAfterMs));
      busyTimer = window.setTimeout(() => {
        busyTimer = 0;
        dispatch(actions.busyChanged(null));
        schedule();
      }, retryAfterMs);
    } else if (type === 'pick' && typeof requestId === 'string' && (areaId === null || (typeof areaId === 'number' && Number.isSafeInteger(areaId)))) {
      dispatch(ModelAreasFeature.actions.pickReceived({ requestId, areaId }));
    }
  }

  async function receive(data: WsData) {
    if (typeof data === 'string' && (data.trimStart().startsWith('{') || data.trimStart().startsWith('['))) {
      control(data);
      return;
    }
    if (!pending) return;
    const request = pending;
    const id = connectionId;
    const frame = await toFrame(data);
    // Декодирование может завершиться после переключения модели или обрыва связи.
    if (id !== connectionId || pending !== request) return;
    if (!frame) {
      dispatch(actions.frameDropped());
      return;
    }

    clearTimeout(watchdog);
    watchdog = 0;
    delay = 1000;
    shown = request;
    pending = null;
    const url = URL.createObjectURL(frame);
    revokeBlob(blob);
    blob = url;
    dispatch(actions.frameReceived({ url, ts: Date.now(), bytes: frame.size }));
    schedule();
  }

  function connect() {
    if (!modelId) return;
    resetSocket();
    if (!navigator.onLine) return lost();
    const id = connectionId;
    connecting = true;
    watchdog = window.setTimeout(lost, timeoutMs);
    ws.connect(buildWsUrl(modelId), {
      onOpen: () => {
        if (id !== connectionId) return;
        connecting = false;
        clearTimeout(watchdog);
        watchdog = 0;
        dispatch(actions.connectionChanged('open'));
        if (step !== null) dispatch(actions.configured(step));
        queued = true;
        schedule();
      },
      onMessage: data => {
        if (id === connectionId) void receive(data);
      },
      onError: () => { if (id === connectionId) lost(); },
      onClose: () => { if (id === connectionId) lost(); },
    });
  }

  function retry() {
    if (!navigator.onLine) return;
    if (modelId && !connecting && !ws.isOpen()) {
      dispatch(actions.connectionChanged('connecting'));
      connect();
    }
  }

  function stop() {
    window.removeEventListener('offline', lost);
    window.removeEventListener('online', retry);
    resetSocket();
    revokeBlob(blob);
    blob = shown = modelId = null;
    latest = initial;
    step = null;
    delay = 1000;
    queued = false;
    dispatch(actions.disconnected());
  }

  return {
    start(id: string) {
      resetSocket();
      revokeBlob(blob);
      blob = shown = null;
      latest = initial;
      step = null;
      delay = 1000;
      queued = false;
      modelId = id;
      window.addEventListener('offline', lost);
      window.addEventListener('online', retry);
      connect();
    },
    stop,
    retry,
    rotate(rotation: Rotation) {
      if (!modelId) return;
      latest = rotation;
      queued = true;
      schedule();
    },
    pick(payload: PickRequest) {
      if (shown && !busyTimer && ws.isOpen()) ws.send(JSON.stringify({ type: 'pick', ...payload, ...shown }));
    },
  };
}
