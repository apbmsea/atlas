import React from 'react';
import style from './MenuPage.module.scss';
import { Link } from 'react-router-dom';

export const MenuPage: React.FC = () => {
	return (
		<main className={style['menu-page']}>
			<div className={style['bg-light']} />

			<div className={style['menu-page__content']}>
				<Link className={style['menu-page__block']} to="/modelList">
					<span className={style['menu-page__block-title']} >Объемная модель</span>
				</Link>
				<Link className={style['menu-page__block']} to="/slices">
					<span className={style['menu-page__block-title']}>Срезы</span>
				</Link>
			</div>
		</main>
	);
};
