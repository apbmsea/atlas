import { createBrowserRouter } from 'react-router-dom';
import {Layout} from '@app/Layout';
import { HomePage } from '@pages/Home';
import { MenuPage } from '@pages/Menu';
import { ModelsListPage } from '@pages/ModelListPage';
import { LecturePage } from '@pages/Lecture';
import { loadLecture } from '@features/lecture-view';
import { ProfilePage } from '@pages/Profile';
import { AuthPage } from '@pages/Auth';
import { RegisterPage } from '@pages/Register';
import { NotFoundPage } from '@pages/NotFound';

export const router = createBrowserRouter([
	{
		path: '/',
		element: <Layout />,
		children: [
			{ index: true, element: <HomePage /> },
			{ path: 'home', element: <HomePage /> },
			{ path: 'menu', element: <MenuPage /> },
			{
				path: 'slices/:modelKey?',
				lazy: async () => ({ Component: (await import('@pages/Slices')).SlicesPage }),
			},
			{ path: 'modelList', element: <ModelsListPage /> },
			{ path: 'auth', element: <AuthPage /> },
			{ path: 'register', element: <RegisterPage /> },
			{ path: 'lectures/:modelKey/:videoId', loader: loadLecture, element: <LecturePage />, hydrateFallbackElement: <p role="status">Загружаем лекцию…</p> },
			{ path: 'profile', element: <ProfilePage /> },
			{ path: '*', element: <NotFoundPage /> },

		]
	}
]);
