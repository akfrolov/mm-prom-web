import type { APIRoute } from 'astro';
// Внутренний API Astro: публичный fontData не содержит unicode-range. При
// обновлении Astro сборка упадёт с понятной ошибкой импорта — тогда сверить
// экспорт в node_modules/astro/dist/assets/fonts/vite-plugin-fonts.js.
// @ts-ignore — виртуальный модуль Astro без декларации типов
import { componentDataByCssVariable } from 'virtual:astro:assets/fonts/internal';
import baseCss from '../../styles/base.css?raw';
import blocksCss from '../../styles/blocks.css?raw';
import postCardCss from '../../styles/post-card.css?raw';
import articleCss from '../../styles/article.css?raw';
import cmsPreviewCss from '../../styles/cms-preview.css?raw';

// CSS для фрейма предпросмотра Sveltia CMS: шрифты сайта (те же @font-face,
// что выводит <Font>) + общие файлы страниц + стили предпросмотра.
export const GET: APIRoute = () => {
  const fontCss = Array.from(
    (componentDataByCssVariable as Map<string, { css: string }>).values(),
    (item) => item.css,
  ).join('\n');
  const body = [fontCss, baseCss, blocksCss, postCardCss, articleCss, cmsPreviewCss].join('\n');
  return new Response(body, {
    headers: { 'Content-Type': 'text/css; charset=utf-8' },
  });
};
