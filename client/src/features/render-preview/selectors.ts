import { createSelector } from '@reduxjs/toolkit';
import { name} from './slice';
import { type RenderStreamState} from './types';

type State = { [name]: RenderStreamState };

const root = (state: State) => state[name]

const selectStatus = createSelector(
  [(state: State) => root(state).connection, (state: State) => root(state).busy],
  (connection, busy) => ({ connection, busy, connected: connection === 'open' })
)

const selectStats = createSelector([root], (rootData) => ({
  bytes: rootData.bytesReceived,
  dropped: rootData.dropped,
  last: rootData.lastFrameAt,
}))

export const selectors = {
  selectSlice: (s: State) => s[name],
  selectFrameUrl: (s: State) => s[name].frameUrl,
  selectStatus,
  selectStats,
} as const;