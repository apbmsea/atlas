import { actions, name, reducer } from './slice';
import { selectors } from './selectors';
import { slicesSaga } from './saga';

export const SlicesViewFeature = {
  actions,
  selectors,
  reducer: { [name]: reducer },
  sagas: { init: slicesSaga },
} as const;
