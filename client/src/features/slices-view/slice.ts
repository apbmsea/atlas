import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { axes, type Axis, type Position, type SliceMeta } from '@shared/types/slices';
import { center, groupSlices } from '@shared/utils/slicePosition';
import type { SlicesState } from './type';

const initialState: SlicesState = {
  modelKey: '', bodyPart: '', bodyParts: [], meta: null, loading: false, error: null,
  activeAxis: 'x', position: { x: 0, y: 0, z: 0 }, brightness: 100, imageScale: 1,
};

function resetView(state: SlicesState) {
  const { meta } = state;
  if (!meta) return;
  state.activeAxis = axes.find(axis => meta[axis].items.length) ?? 'x';
  state.position = { x: center(meta.x), y: center(meta.y), z: center(meta.z) };
  state.brightness = 100;
  state.imageScale = 1;
}

export const { actions, name, reducer } = createSlice({
  name: 'slicesView',
  initialState,
  reducers: {
    load(state, { payload }: PayloadAction<{ modelKey: string; bodyPart?: string }>) {
      if (!payload.bodyPart || payload.modelKey !== state.modelKey) state.bodyParts = [];
      state.modelKey = payload.modelKey;
      state.bodyPart = payload.bodyPart ?? payload.modelKey;
      state.meta = null;
      state.loading = true;
      state.error = null;
    },
    loaded(state, { payload }: PayloadAction<SliceMeta>) {
      state.meta = groupSlices(payload);
      if (payload.bodyParts?.length) state.bodyParts = payload.bodyParts;
      if (!state.bodyPart) state.bodyPart = state.bodyParts[0]?.modelKey ?? '';
      state.loading = false;
      resetView(state);
    },
    failed(state, { payload }: PayloadAction<string>) {
      state.loading = false;
      state.error = payload;
    },
    setAxis(state, { payload }: PayloadAction<Axis>) { state.activeAxis = payload; },
    move(state, { payload }: PayloadAction<Partial<Position>>) {
      Object.assign(state.position, payload);
    },
    setBrightness(state, { payload }: PayloadAction<number>) { state.brightness = payload; },
    setScale(state, { payload }: PayloadAction<number>) { state.imageScale = payload; },
    reset: resetView,
  },
});
