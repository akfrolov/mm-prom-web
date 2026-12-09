import { existsSync } from 'node:fs';
import { join } from 'node:path';

/** Абсолютный og:image: jpg-сиблинг, если он есть в public/, иначе исходный файл. */
export function resolveOgImage(raw: string | undefined, site: URL): string {
  const url = new URL(raw ?? '/mmprom-logo.png', site);
  if (url.origin !== site.origin) return url.href;
  if (!/\.(webp|avif)$/i.test(url.pathname)) return url.href;
  const jpgPath = url.pathname.replace(/\.(webp|avif)$/i, '.jpg');
  return existsSync(join(process.cwd(), 'public', jpgPath))
    ? new URL(jpgPath, site).href
    : url.href;
}
