import { ModelAreasFeature } from '@features/model-areas';
import { call, select, takeEvery } from 'typed-redux-saga';
import { actions } from './slice';
import type { Dispatch } from 'redux';
import type { WsApi } from '@shared/api/wsInstance';
import { createRenderStream } from './stream';

/** Юнион всех экшенов фичи (строгий тип для dispatch). */
type RenderAction = ReturnType<(typeof actions)[keyof typeof actions]>;

/** Зависимости, которые провайдятся из rootSaga. */
export type Deps = {
  /** Построить URL для конкретной модели. */
  buildWsUrl: (id: string) => string;
  /** Инстанс WS. */
  ws: WsApi;
  /** Redux-dispatch. Нужен для вызовов из колбэков WS. */
  dispatch: Dispatch<RenderAction | ReturnType<typeof ModelAreasFeature.actions.pickReceived>>;
};


export function* renderSaga(deps: Deps) {
  const stream = createRenderStream(deps);

  yield* takeEvery(actions.connectRequest, function* ({ payload }) {
    yield* call(stream.start, payload.modelId);
  });
  yield* takeEvery(actions.disconnectRequest, function* () { yield* call(stream.stop); });
  yield* takeEvery(actions.retryRequest, function* () { yield* call(stream.retry); });
  yield* takeEvery(ModelAreasFeature.actions.pickRequest, function* ({ payload }) {
    yield* call(stream.pick, payload);
  });
  yield* takeEvery(actions.rotateRequest, function* ({ payload }) {
    const areas = yield* select(ModelAreasFeature.selectors.selectAreas);
    yield* call(stream.rotate, {
      ...payload,
      highlight: areas.selectedId === null ? [] : [areas.selectedId],
      colorize: areas.colorizeAll,
    });
  });
}
