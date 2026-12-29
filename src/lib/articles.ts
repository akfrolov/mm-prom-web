// Общие помощники раздела «Публикации» (/blog/, /blog/<slug>/).
// Формат даты и формула времени чтения едины для списка и страницы статьи
// (SPEC articles, §2.4 п. 4 и §2.5 п. 10).

import { getCollection } from 'astro:content';

// Цвета бейджа рубрики: значения совпадают с enum в src/content.config.ts
// и классами post-card__badge--* / tag--* в CSS.
export const ARTICLE_CATEGORY_COLORS = ['purple', 'gold', 'navy', 'navy-3', 'purple-dark'] as const;

export type ArticleCategoryColor = (typeof ARTICLE_CATEGORY_COLORS)[number];

export interface ArticleCategory {
  id: string;
  title: string;
  order: number;
  color: ArticleCategoryColor;
}

/** Рубрики из коллекции categories, по порядку вкладок. */
export async function getArticleCategories(): Promise<ArticleCategory[]> {
  const entries = await getCollection('categories');
  return entries
    .map((entry) => ({
      id: entry.id,
      title: entry.data.title,
      order: entry.data.order,
      color: entry.data.color,
    }))
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'ru'));
}

/** Рубрика статьи по id; неизвестный id не роняет сборку. */
export function resolveArticleCategory(categories: ArticleCategory[], id: string): ArticleCategory {
  return (
    categories.find((category) => category.id === id) ?? {
      id,
      title: id || 'Без рубрики',
      order: Number.MAX_SAFE_INTEGER,
      color: 'purple',
    }
  );
}

const MONTHS = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

/** ISO-дата → «14 июля 2026» (день без ведущего нуля). */
export function formatArticleDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** Время чтения по объёму тела: max(1, ceil(слов / 200)). */
export function readingMinutes(body: string | undefined): number {
  const plain = (body ?? '').replace(/[#*_>`~\-]/g, ' ');
  const words = plain.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}
