import { call, delay, put, takeLatest } from 'typed-redux-saga';
import { Api } from '@shared/api/instance';
import { actions } from './slice';

function* loadAreas({ payload }: ReturnType<typeof actions.load>) {
  if (!payload) return;
  try {
    const list = yield* call(Api.files.areas, payload);
    yield* put(actions.loaded(list));
  } catch {
    yield* put(actions.failed());
  }
}

function* waitForPick({ payload }: ReturnType<typeof actions.pickRequest>) {
  yield* delay(3000);
  yield* put(actions.pickTimeout(payload.requestId));
}

export function* modelAreasSaga() {
  yield* takeLatest(actions.load, loadAreas);
  yield* takeLatest(actions.pickRequest, waitForPick);
}
