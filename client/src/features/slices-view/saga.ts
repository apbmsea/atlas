import { call, put, takeLatest } from 'typed-redux-saga';
import { Api } from '@shared/api/instance';
import { actions } from './slice';
import type { SliceMeta } from '@shared/types/slices';

/** Пока нет каталога серий, ищем срезы по ключам файлов из /files. */
async function discoverSlices(): Promise<SliceMeta> {
  const files = await Api.files.list();
  const models = files.filter(({ objectKey }) => objectKey && !objectKey.startsWith('media/') && !/\.mp4$/i.test(objectKey));
  const results = await Promise.allSettled(models.map(file => Api.files.slices(file.objectKey)));
  const parts: NonNullable<SliceMeta['bodyParts']> = [];
  let first: SliceMeta | undefined;
  results.forEach((result, index) => {
    if (result.status !== 'fulfilled') return;
    const meta = result.value;
    if (!meta.slices.length && !meta.bodyParts?.length) return;
    first ??= meta;
    const modelKey = models[index].objectKey;
    parts.push({ modelKey, name: modelKey });
  });
  if (!first && results.some(result => result.status === 'rejected')) {
    throw new Error('Не удалось получить список срезов');
  }
  return { slices: first?.slices ?? [], axes: first?.axes, bodyParts: first?.bodyParts?.length ? first.bodyParts : parts };
}

function* loadSlices({ payload }: ReturnType<typeof actions.load>) {
  try {
    const key = payload.bodyPart || payload.modelKey;
    const meta = key ? yield* call(Api.files.slices, key) : yield* call(discoverSlices);
    yield* put(actions.loaded(meta));
  } catch (error) {
    const missing = error && typeof error === 'object' && 'status' in error && error.status === 404;
    yield* put(actions.failed(missing ? 'Модель не найдена' : 'Не удалось загрузить срезы'));
  }
}

export function* slicesSaga() {
  yield* takeLatest(actions.load, loadSlices);
}
