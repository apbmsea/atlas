import { createSelector } from '@reduxjs/toolkit';
import { mmToIndex } from '@shared/utils/slicePosition';
import { name } from './slice';
import type { SlicesState } from './type';

type State = { [name]: SlicesState };

const selectView = (state: State) => state[name];
const selectIndices = createSelector(
  [(state: State) => selectView(state).meta, (state: State) => selectView(state).position],
  (meta, position) => meta && ({
    x: mmToIndex(position.x, meta.x),
    y: mmToIndex(position.y, meta.y),
    z: mmToIndex(position.z, meta.z),
  })
);

export const selectors = { selectView, selectIndices };
