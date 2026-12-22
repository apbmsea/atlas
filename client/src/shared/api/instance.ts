import type { HandledError } from '@shared/types/handledError';
import axios from 'axios';
import type { SliceMeta } from '@shared/types/slices';
import type { ModelArea } from '@shared/types/modelArea';
import type { FileInfo } from '@shared/types/file';
import type { LectureListItem } from '@shared/types/lecture';
import { API_BASE_URL } from '@app/const/ws';
import { readLectureProgress } from '@shared/utils/lectureProgress';
import type { LectureVideo } from '@shared/types/lecture';

type BackendFileDTO = {
	// backend (Spring) returns FileDTO with these field names:
	// s3ObjectKey, fileType, fileName, size
	s3ObjectKey?: string;
	fileType?: string;
	fileName?: string;
	size?: number;
	// in case of future backend changes
	objectKey?: string;
	contentType?: string;
	createdAt?: string;
};



const mapBackendFileDtoToFileInfo = (dto: BackendFileDTO): FileInfo => {
	// our UI expects: objectKey, contentType, size, createdAt
	return {
		objectKey: dto.s3ObjectKey ?? dto.objectKey ?? dto.fileName ?? '',
		contentType: dto.fileType ?? dto.contentType,
		size: dto.size,
		createdAt: dto.createdAt,
	};
};

export const $api = axios.create({
	baseURL: API_BASE_URL.replace(/\/+$/, ''),
	// baseURL: import.meta.env.VITE_SERVER_URL,
	// withCredentials: true,
	timeout: 15000
});

$api.interceptors.request.use(config => {
	const token = localStorage.getItem('accessToken');
	if (token) {
		config.headers.Authorization = `Bearer ${token}`;
	}
	return config;
});

$api.interceptors.response.use(
	response => response,
	async error => {
		const originalRequest = error.config;

		if (!error.response) {
			switch (error.code) {
				case 'ERR_NETWORK':
					console.error('ERR_NETWORK');
					break;
				case 'ECONNABORTED':
					console.error('ECONNABORTED');
					break;
				case 'ERR_CANCELED':
					console.error('ERR_CANCELED');
					break;
			}

			return Promise.reject(error);
		}

		const handledError: HandledError = {
			status: error.response.status,
			data: error.response.data
		};

		switch (handledError.status) {
			case 400:
				return Promise.reject(handledError);

			case 401:
				if (!originalRequest._isRetry) {
					originalRequest._isRetry = true;
					console.log('refresh');
				}
				break;

			case 403:
				console.warn('Доступ запрещён');
				break;

			case 404:
				console.warn('Ресурс не найден');
				break;

			case 500:
				console.error('Ошибка сервера');
				break;

			default:
				console.error('Необработанная ошибка', handledError);
		}
		return Promise.reject(handledError);
	}
);



type SkullRegion = {
  name_ru: string;
  name_lat: string;
  group_name: string;
  color: string;
  display_order: number;
};

const FilesAPI = {
  async areas(objectKey: string): Promise<ModelArea[]> {
    try {
      const { data } = await $api.get<ModelArea[]>(`/files/${encodeURIComponent(objectKey)}/areas`);
      return data;
    } catch (error) {
      if (!error || typeof error !== 'object' || !('status' in error) || error.status !== 404) throw error;
      if (objectKey !== 'Череп2.obj') return [];
      // В тестовом справочнике черепа пока есть только порядковые номера.
      const { data } = await $api.get<SkullRegion[]>('/models/skull-2.regions.json');
      return data.map(region => ({
        id: region.display_order,
        name: region.name_ru,
        nameLatin: region.name_lat,
        group: region.group_name,
        color: region.color,
      }));
    }
  },

	async upload(file: File): Promise<FileInfo> {
		const form = new FormData();
		form.append('file', file);
		const r = await $api.post<BackendFileDTO>('/files/upload', form, {
			headers: { 'Content-Type': 'multipart/form-data' },
		});
		return mapBackendFileDtoToFileInfo(r.data);
	},

	async list() {
		const r = await $api.get<BackendFileDTO[]>('/files');
		return r.data.map(mapBackendFileDtoToFileInfo);
	},

	async slices(objectKey: string): Promise<SliceMeta> {
		const key = encodeURIComponent(objectKey);
		const { data } = await $api.get<SliceMeta>(`/files/${key}/meta`);
		if (!Array.isArray(data.slices)) throw new Error('Нет списка срезов');
		return data;
	},

	async videos(objectKey: string): Promise<LectureVideo[]> {
		const key = encodeURIComponent(objectKey);
		const { data } = await $api.get<{ videos: LectureVideo[] }>(`/files/${key}/meta`);
		return [...data.videos].sort((a, b) => a.displayOrder - b.displayOrder);
	},

	async info(objectKey: string): Promise<FileInfo> {
		const key = encodeURIComponent(objectKey);
		const r = await $api.get<BackendFileDTO>(`/files/${key}`);
		return mapBackendFileDtoToFileInfo(r.data);
	},

	// glTF (JSON) с embedded base64. Увеличенный таймаут.
	async gltf(objectKey: string): Promise<string> {
		const key = encodeURIComponent(objectKey);
		const r = await $api.get<string>(`/files/${key}/gltf`, {
			responseType: 'text',
			timeout: 120_000,
		});
		return r.data;
	},

	async remove(objectKey: string): Promise<unknown> {
		const key = encodeURIComponent(objectKey);
		return await $api.delete(`/files/${key}`);
	},
};

const LecturesAPI = {
	async list(): Promise<LectureListItem[]> {
		const files = await FilesAPI.list();
		const models = files.filter(({ objectKey }) => !objectKey.startsWith('media/') && !/\.mp4$/i.test(objectKey));
		const groups = await Promise.all(models.map(async ({ objectKey }) => {
			const videos = await FilesAPI.videos(objectKey);
			return videos.map((video, index) => {
				const id = String(video.id);
				const progress = readLectureProgress(objectKey, id);
				return {
					id, modelKey: objectKey, title: `Лекция ${index + 1}`, sectionLabel: objectKey,
					progressPercent: progress ? Math.round(100 * progress.time / progress.duration) : null,
				};
			});
		}));
		return groups.flat();
	},
};

export const Api = {
	files: FilesAPI,
	lectures: LecturesAPI,
};
