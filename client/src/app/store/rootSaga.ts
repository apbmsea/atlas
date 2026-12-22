import { all, fork } from 'typed-redux-saga';
import { buildRenderWsUrl } from '@app/const/ws';
import { RenderFeature } from '@features/render-preview';
import { store } from './store';
import { wsInstance } from '@shared/api/wsInstance';
import { ModelsListFeature } from '@features/models-list';
import { ModelViewFeature } from '@features/model-view';
import { ModelUploadFeature } from '@features/model-upload';
import { ModelDeleteFeature } from '@features/model-delete';
import { SlicesViewFeature } from '@features/slices-view';
import { ModelAreasFeature } from '@features/model-areas';
import { LecturesListFeature } from '@features/lectures-list';


export function* rootSaga() {

	yield all([
		fork(RenderFeature.sagas.init, {
			buildWsUrl: buildRenderWsUrl,
			ws: wsInstance,
			dispatch: store.dispatch,
		}),

		fork(SlicesViewFeature.sagas.init),
		fork(ModelAreasFeature.sagas.init),
		fork(ModelsListFeature.sagas.init),
		fork(ModelViewFeature.sagas.init),
		fork(ModelUploadFeature.sagas.init),
		fork(ModelDeleteFeature.sagas.init),
		fork(LecturesListFeature.sagas.init),
	]);
}
