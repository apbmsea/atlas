import { createSelector } from '@reduxjs/toolkit';
import { name } from './slice';
import type { ModelAreasState } from './types';

const selectAreas = (state: { [name]: ModelAreasState }) => state[name];
const selectArea = createSelector(selectAreas, state =>
  state.list.find(area => area.id === state.selectedId)
);

export const selectors = { selectAreas, selectArea };
