import { call, put, takeLatest } from 'typed-redux-saga';
import { actions } from './slice';
import { Api } from '@shared/api/instance';
import { toError } from '@shared/utils/isHandledError';

function* fetchListWorker() {
  try {
    const list = yield* call(Api.lectures.list);
    yield* put(actions.fetchListSuccess(list));
  } catch (error: unknown) {
    yield* put(actions.fetchListFailure(toError(error)));
  }
}

export function* lecturesListSaga() {
  yield* takeLatest(actions.fetchListRequest, fetchListWorker);
}
