import { actions, name, reducer } from './slice';
import { selectors } from './selectors';
import { modelAreasSaga } from './saga';

export const ModelAreasFeature = {
  actions,
  selectors,
  reducer: { [name]: reducer },
  sagas: { init: modelAreasSaga },
} as const;
