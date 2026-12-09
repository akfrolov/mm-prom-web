import { existsSync } from 'node:fs';
import { readFile, writeFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * @astrojs/sitemap выдаёт sitemap-index.xml + sitemap-0.xml; ТЗ требует один
 * плоский sitemap-index.xml. Хук после сборки переписывает индекс содержимым
 * чанка sitemap-0.xml и удаляет чанк. Если появился sitemap-1.xml (>50k URL),
 * ничего не делаем — чанкованный индекс остаётся рабочим.
 */
export default function flattenSitemap() {
  return {
    name: 'flatten-sitemap',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const outDir = fileURLToPath(dir);
        if (existsSync(join(outDir, 'sitemap-1.xml'))) return;
        const chunk = join(outDir, 'sitemap-0.xml');
        if (!existsSync(chunk)) return;
        const xml = await readFile(chunk, 'utf8');
        await writeFile(join(outDir, 'sitemap-index.xml'), xml, 'utf8');
        await unlink(chunk);
      },
    },
  };
}
