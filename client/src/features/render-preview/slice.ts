import { createAction, createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { RenderStreamState } from './types';

const initialState: RenderStreamState = {
  connection: 'closed',
  busy: false,
  retryAfterMs: null,
  angleStepDeg: null,

  modelId: null,

  frameUrl: null,
  lastFrameAt: null,

  bytesReceived: 0,
  dropped: 0,
};

export const { name, reducer, actions: RenderActions } = createSlice({
  name: 'render',
  initialState,
  reducers: {
    connectRequest: (_state, action: PayloadAction<{ modelId: string }>) => {
      return { ...initialState, connection: 'connecting' as const, modelId: action.payload.modelId };
    },
    connectionChanged(state, action: PayloadAction<RenderStreamState['connection']>) {
      state.connection = action.payload;
      state.busy = false;
      state.retryAfterMs = null;
      state.angleStepDeg = null;
    },
    configured(state, action: PayloadAction<number>) {
      state.angleStepDeg = action.payload;
    },
    busyChanged(state, action: PayloadAction<number | null>) {
      state.busy = action.payload !== null;
      state.retryAfterMs = action.payload;
    },
    disconnected: () => initialState,
    frameReceived(state, action: PayloadAction<{ url: string; ts: number; bytes: number }>) {
      state.frameUrl = action.payload.url;
      state.lastFrameAt = action.payload.ts;
      state.bytesReceived += action.payload.bytes;
    },
    frameDropped(state) {
      state.dropped += 1;
    },
    clearFrame(state) {
      state.frameUrl = null;
      state.lastFrameAt = null;
    },
  },
});

export type RotateRequestPayload = {
  azimuth: number;
  elevation: number;
  zoom: number;
  final?: boolean;
};

export const actions = {
  ...RenderActions,
  retryRequest: createAction(name + '/retryRequest'),
  disconnectRequest: createAction(`${name}/disconnectRequest`),
  rotateRequest: createAction<RotateRequestPayload>(`${name}/rotateRequest`),
};