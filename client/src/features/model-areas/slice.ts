import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { ModelArea, PickResult } from '@shared/types/modelArea';
import type { ModelAreasState, PickRequest } from './types';

const initialState: ModelAreasState = {
  modelId: null,
  list: [],
  loading: false,
  error: null,
  selectedId: null,
  colorizeAll: false,
  pendingId: null,
  pickError: null,
};

export const { name, reducer, actions } = createSlice({
  name: 'modelAreas',
  initialState,
  reducers: {
    load: (_, { payload }: PayloadAction<string | null>) => ({
      ...initialState, modelId: payload, loading: !!payload,
    }),
    loaded(state, { payload }: PayloadAction<ModelArea[]>) {
      state.loading = false;
      state.list = payload;
    },
    failed(state) {
      state.loading = false;
      state.error = 'Не удалось загрузить области';
    },
    selectArea(state, { payload }: PayloadAction<number | null>) {
      state.selectedId = payload;
      state.pendingId = null;
      state.pickError = null;
    },
    setColorize(state, { payload }: PayloadAction<boolean>) {
      state.colorizeAll = payload;
    },
    pickRequest(state, { payload }: PayloadAction<PickRequest>) {
      state.pendingId = payload.requestId;
      state.pickError = null;
    },
    pickReceived(state, { payload }: PayloadAction<PickResult>) {
      // Новый клик или выбор из списка отменяет предыдущий запрос.
      if (state.pendingId !== payload.requestId) return;
      state.pendingId = null;
      if (payload.areaId !== null && !state.list.some(area => area.id === payload.areaId)) {
        state.pickError = 'Область отсутствует в списке';
        return;
      }
      state.selectedId = payload.areaId;
    },
    pickTimeout(state, { payload }: PayloadAction<string>) {
      if (state.pendingId !== payload) return;
      state.pendingId = null;
      state.pickError = 'Сервер не ответил. Выберите область в списке.';
    },
  },
});
