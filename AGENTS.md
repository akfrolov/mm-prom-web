# AGENTS.md — ГК «ММ ПРОМ»

## Проект

Сайт ГК «ММ ПРОМ» (промышленная недвижимость): услуги, каталог объектов,
роли аудиторий, брендбуки объектов. Стек: **Astro 7 (static)** + ванильные
CSS/JS; данные объектов — content collection; админка новостей — **Sveltia CMS**
(`public/admin/`, вход по токену GitHub, «Сохранить» сразу создаёт коммит в `main`);
Яндекс.Карты JS
API (два ключа); шрифты Inter/Manrope и сабсет Material Symbols — self-host
(Astro Fonts API). История миграции с чистого HTML:
`docs/change-requests/CR-2026-001-astro-migration.md`.

Требование «работает по file://» снято решением владельца: разработка через
`astro dev`/`preview`, деплой — статика из `dist/` (прод — автодеплой на tessa
из GitHub Actions; GitHub Pages `preview.mm-prom.ru` — необновляемый остаток и
аварийный резерв, см. «Деплой»).

## Команды

| Действие | Команда |
|----------|---------|
| Установить зависимости | `npm install` (Node ≥ 24) |
| Дев-сервер | `npm run dev` |
| Сборка | `npm run build` (`ASTRO_SITE=…`, `MMPROM_ENV=staging\|prod`) |
| Локальный просмотр сборки | `npm run preview` (http://localhost:4321) |
| Проверка типов | `npx astro check` |
| Проверка страниц | Playwright по `astro preview` — `skill('webapp-testing')` |
| Деплой прода | автодеплой из GitHub Actions (`.github/workflows/deploy-prod.yml`); локально — только аварийно: `tessa-infra/kamal deploy -c config/deploy.yml` |

Сборка окружений: прод (дефолт) — canonical/OG + Метрика №109764749 + robots с
Sitemap; staging (`MMPROM_ENV=staging`, `ASTRO_SITE=<staging>`) — noindex, без
Метрики, robots без Sitemap.

## Критические правила

1. Страницы = `src/pages/<slug>.astro` на `BaseLayout` (шапка/подвал/head/SEO
   живут в `src/layouts/BaseLayout.astro` — ЕДИНСТВО изменения: правка шапки
   один раз, grep-контроль не нужен). Стили и скрипты страницы — inline
   (`is:inline`) в самой странице; общие блоки страниц лежат в `src/styles/*.css`
   и встраиваются в страницу через `?raw` (`<style is:inline set:html={css}>`),
   чтобы те же файлы брал предпросмотр CMS (карточка и статья —
   `post-card.css`, `article.css`); общий CSS сайта — в `src/styles/` (в проде —
   бандл `common.css` одним запросом, в dev — inline через `?raw`), общий JS —
   в `public/assets/`.
2. Каноническая таблица URL — источник правды маршрутов
   (`docs/change-requests/CR-2026-001-astro-migration.md`): directory-формат,
   слэш на конце, короткие слаги в духе WP-набора. Новые ссылки — только
   корневые `/slug/`.
3. Карточки объектов — только `src/components/ObjectCard.astro` (канон
   `.obj-card`); данные — только content collection `src/content/objects/`
   (id = имя файла; zod-схема в `src/content.config.ts`).
4. Анимации — CSS `src/styles/site-anim.css` + JS
   `public/assets/site-anim.js`; уважать `prefers-reduced-motion: reduce`.
5. Новые секреты в git не заводить: ключи Яндекс.Карт уже встроены
   (согласованное решение проекта).
6. Фото объектов — прямые ссылки на invest-platforma.com / mm-prom.ru;
   картинки страниц (atlas, avrora, consalting) — в `src/assets/images/` через
   `astro:assets` (srcset); URL из content JSON и прочие локальные ассеты — в
   `public/` (cache-busting `?v=`).
7. Битых ссылок нет: CTA заявок открывают Bitrix24-попапы
   (`src/lib/b24.ts`), бейдж «Презентация» в `ObjectCard` — форму 34
   «Свяжитесь с нами». Целей `/modalka-zayavki/`, `/kartochka-obekta/`,
   `/gejt-broshury/`, `/gejt-tz/` в выводе быть не должно.
8. После завершения каждой задачи — коммит: задача не считается
   завершённой, пока изменения не закоммичены. В коммит — только
   предназначенные файлы (без секретов, `.kilo/` и прочего мусора),
   сообщение в стиле репозитория. Исключение — только явный запрет
   владельца на коммит.
9. Схему `public/admin/config.yml` менять вместе с `src/content.config.ts`:
   поля, типы и значения enum в обоих файлах совпадают. При правке
   `public/admin/cms.js` поднимать `?v=` у его подключения в
   `public/admin/index.html`.

## Принципы

- Astro static, без клиентских JS-фреймворков и islands: интерактив —
  ванильные скрипты из `public/assets/*.js` (defer, ждут
  `DOMContentLoaded`; карты — `window.mmEnsureYmaps` из
  `public/assets/ymaps-lazy.js`), данные — `window.MMPROM_*` через
  `define:vars`.
- Шрифты — только через `fonts` в `astro.config.mjs`; внешние
  `fonts.googleapis.com`/`fonts.gstatic.com` в head не подключать. Иконки —
  self-host сабсет `public/assets/fonts/material-symbols-outlined.woff2`;
  новый icon-глиф добавлять в `docs/features/perf/material-symbols-list.txt`
  и пересобирать сабсет.
- Инлайн `<style>`/`<script>` в страницах — всегда `is:inline` (не бандлится,
  не scoped).
- `compressHTML: false` обязателен: выход механически близок к исходнику.
- Дизайн по брендбуку: палитра в `:root` страницы (navy `#0E0028`, purple
  `#5A3994`, gold `#EBB81E`), типографика Inter, фирменный мотив —
  геометрические квадраты (`.sq-*`).
- Контекст развивается итеративно: правила добавляются после наблюдения
  ошибок (`skill('context-engineering')`).

## Headless-запуски

Правила шагов, исполняемых без человека (kilo-шаги раннера, конвейер):

- Вопросы и HOLD в шаге не задавать; расхождение с постановкой — пометка
  «решение агента — на ревью владельца», шаг продолжается.
- Конфликт постановок или механическая блокировка (нет файла/зависимости) —
  красный шаг; ревью пост-фактум на приёмке, вопросы конвейер не блокируют.

## Конвейер правок (облегчённый)

Итерации правок владельца: `/write-cr` → мини-SPEC + `/write-acceptance` →
`/make-sprint-plan` → `/supervise-pipeline` → `/accept-sprint`. НЕ
использовать: `/write-delta`, `/implement-delta`, `/test-cr`, шаги
build/deploy; рабочие шаги — `pipeline-task`. Документы:
`docs/change-requests/CR-YYYY-NNN-*.md`; фича = перерабатываемая страница →
`docs/features/<slug>/` (SPEC.md, ACCEPTANCE.md, ACCEPTANCE-ISSUES.md,
mockup/); сквозной smoke — `docs/REGRESSION.md`.

Отступления глобальных команд (всегда, все команды):

- поиск фич не по `src/**/SPEC.md`, а по `docs/features/**`;
- таблицу «Затронутые спецификации» CR заполнять явными путями;
- шаблонов `docs/templates/CR.template.md` и `ACCEPTANCE.template.md` нет —
  структура документов по тексту самих команд;
- verify-шаг: glob `docs/features/**/ACCEPTANCE.md`, финал = verify;
- верификация воркеров: `npm run build` + `npx astro check` + grep DOM-якорей
  из SPEC + открытие страницы по `astro preview` (Playwright) для UI-правок;
- `/audit-feature` как есть не применяется; его Блок 1.5 (сверка rendered DOM
  с эталоном через Playwright) — метод visual-шага (контекст
  `reducedMotion:'reduce'`, ожидание `document.fonts.ready`).

`pipeline.conf` при первом прогоне: `MODELS` — дефолты владельца; `VERIFY_CMD`
пустой — осознанно (качество через пост-чеки шагов и visual-цепь);
`WORKTREE_BOOTSTRAP` — `npm ci` (нужен node_modules для build/check);
`WORKTREE_LINKS` пустые; `RESOLVE_PROMPT_FILE` — минимальный или пусто.

Коммит-дисциплина: документы фич/CR, `docs/REGRESSION.md`, `docs/SPRINTS.md` —
tracked и закоммичены ДО прогона (kilo-шаги исполняются в worktree от HEAD
main; untracked туда не попадают); `.kilo/` (планы/stейт) — игнорируется
через `.gitignore`.

### Канон plan.tsv

Ровно 6 таб-колонок (id, deps, тип, команда, пост-чек, commit-msg); шаги
правок — `page-*`/`<домен>-*` без префиксов `imp-*` (барьер раннера на imp-*
потребует tests); депсы — только явные id через запятую (wildcard в deps
запрещён); gate = сама команда-проверка; commit-msg обязателен каждому шагу,
пишущему файлы; build/deploy-шаги не добавляются (финал = verify). Пример
строк: см. `docs/change-requests/CR-2026-001-astro-migration.md` (шаги →
строки tsv один-к-одному).

## Слои и ответственность (куда класть)

| Куда | Что |
|------|-----|
| `src/layouts/BaseLayout.astro` | Шапка/подвал, head: meta/canonical/OG/Метрика/env-режимы |
| `src/pages/<slug>.astro` | Разметка и inline-стили/скрипты одной страницы (слоты `head`/`tail`) |
| `src/components/ObjectCard.astro` | Каноническая карточка объекта (ленты + каталог `showMap`) |
| `src/content/objects/<id>.json` | Данные 27 объектов (id = имя файла; поля id в JSON нет) |
| `src/content/categories/<id>.json` | Рубрики новостей: `title`, `order`, `color` (id = значение `category` статьи; правятся в CMS) |
| `src/content/articles/<id>.mdx` | Статьи/новости: frontmatter + MDX; `category` — id рубрики; `seo`, `cardTitle`, `cardImage` |
| `src/lib/articles.ts` | Рубрики (`getArticleCategories`, `resolveArticleCategory`), формат даты, время чтения |
| `src/content.config.ts` | zod-схемы коллекций objects, categories, articles |
| `src/pages/robots.txt.ts` | robots с env-разводкой (Sitemap — только прод) |
| `src/pages/admin/preview.css.ts` | Эндпоинт `/admin/preview.css`: CSS шрифтов Astro + файлы стилей для фрейма предпросмотра CMS |
| `src/styles/` | Общий CSS: `base.css`, `blocks.css`, `site-anim.css` (бандл `common.css`), `hero.css`, `site-mobile.css` (inline после `slot=head`); общие блоки страниц `post-card.css`, `article.css` (через `?raw` на странице и в предпросмотре); `cms-preview.css` (только предпросмотр) |
| `src/assets/images/` | Картинки страниц для `astro:assets` (atlas, avrora, consalting) |
| `public/admin/` | Админка Sveltia CMS: `index.html`, `config.yml` (коллекции «Новости» и «Рубрики»), `cms.js` (предпросмотр и `CMS.init()`) |
| `public/assets/` | Общий JS: `site-anim.js`, `ymaps-lazy.js`, `catalog.js`, `svc-map.js`; `object-card.css`, шрифт иконок |
| `public/` | Логотип (1x/2x), локальные фото объектов и content JSON, CNAME |
| `.github/workflows/` | `deploy-prod.yml` — автодеплой прода (Deployment `production`); `deploy.yml` — прод на Pages вручную; `gitleaks.yml` |
| `deploy/kamal/role.rb` | Копия патча Kamal из tessa-infra (монтируется в контейнер при деплое) |
| `docs/` | Проектные документы (см. «Документация»); инструкция редактора — `docs/features/news-cms/EDITORS.md` |

## Именование

| Сущность | Стиль | Пример |
|----------|-------|--------|
| Маршруты (`src/pages/<slug>.astro`) | короткие kebab-слаги в духе WP (канон-таблица URL) | `about.astro` → `/about/` |
| id объектов коллекции | kebab-case, стабильные | `voyskovitsy-park` |
| CSS-классы | kebab-case, модификаторы BEM `--` | `obj-card--cat`, `sq-float--1` |
| JS-переменные/функции | camelCase | `revealOnScroll` |
| Глобальные данные окна | `window.MMPROM_*` | `MMPROM_OBJECTS`, `MMPROM_MAP_OBJECTS` |

## TypeScript

Astro-шаблоны + `astro check`; серверный код — типы из коллекции
(`CollectionEntry<'objects'>`). Клиентские скрипты — ванильный JS
(без транспиляции и внешних библиотек: jQuery, Bootstrap — нет).

## Запрещённые технологии

| Запрет | Альтернатива |
|--------|-------------|
| Клиентские JS-фреймворки (React/Vue/jQuery), islands | Ванильные скрипты `public/assets/*.js` |
| ClientRouter (View Transitions) | Конфликт с reveal site-anim.js — отложено CR-2026-001 |
| Tailwind, препроцессоры | Inline-CSS страницы с переменными `:root` / `object-card.css` |
| Бэкенд, серверная CMS | Статические страницы; данные — content collection; админка — Sveltia CMS в `public/admin/` (Git-based, без сервера) |

## Деплой

- **Prod (mm-prom.ru) — автодеплой на tessa из GitHub Actions**:
  `.github/workflows/deploy-prod.yml` (push в `main` и ручной запуск) собирает
  образ и деплоит Kamal v2.12.0 с патчем `deploy/kamal/role.rb` (копия
  `tessa-infra/patches/role.rb`, источник истины — tessa-infra). Хост
  `deploy@193.178.170.179`, образ `cr.selcloud.ru/buro/mm-prom`, kamal-proxy +
  Let's Encrypt. Секреты — `KAMAL_REGISTRY_USER`, `KAMAL_REGISTRY_PASSWORD`,
  `KAMAL_SSH_PRIVATE_KEY`. Сборка — `Dockerfile`: node 24 → `astro build`
  (prod-режим) → nginx:alpine; раздача — `deploy/nginx.conf` (www → apex, кэш
  `/_astro`, admin без кэша, 404.html, robots). Локальный
  `tessa-infra/kamal deploy -c config/deploy.yml` — только аварийно.
- **Подтверждений деплоя нет**: любой push в `main` сразу запускает сборку и
  деплой на tessa; среда с ревьюерами и таймером ожидания не используется.
  Задание объявляет среду GitHub `production` с URL `https://mm-prom.ru`:
  по её Deployment CMS Sveltia показывает состояние прода (сборка / обновлён /
  ошибка). Кнопка Run workflow запускает деплой только с `main` (с другой
  ветки задание пропускается). Очередь одна (`concurrency`,
  `cancel-in-progress: false`), история запусков хранится 90 дней.
  Ориентир от сохранения до прода — около 1,5–2 минут при свободной очереди;
  несколько сохранений подряд ждут своей очереди. Если сборка или health-gate
  упали, Deployment получает ошибку, прежний контейнер остаётся активным.
- **Откат**: плохой код — `git revert` в `main` и push (уезжает автоматически);
  ошибка в новости — исправление в CMS и повторное сохранение (или `git revert`
  контентного коммита); локальный `kamal rollback` — только аварийно (после него
  обязательно `git revert`, иначе следующая новость вернёт плохой код). Полный
  порядок — SPEC `docs/features/news-cms/SPEC.md`, «Откат и переезд».
- **Новости в CMS публикуются напрямую**: `publish_mode: simple`, «Сохранить»
  сразу создаёт коммит в `main`, без ветки, PR и авто-слияния. Статус
  «Сохранено» означает только коммит в GitHub; состояние прода CMS берёт из
  Deployment среды `production` (`preview_context: production` в бэкенде).
- **GitHub Pages — необновляемый остаток `preview.mm-prom.ru`**: автоматический
  `.github/workflows/draft.yml` удалён (решение владельца 2026-12-30). Последняя
  копия предпросмотра с `noindex` остаётся доступной, но не обновляется и из CMS
  не связана с записями. `.github/workflows/deploy.yml` — только ручной запуск
  (`workflow_dispatch`), нужен для аварийного переезда по обмену доменами:
  при публикации через Actions файл `CNAME` игнорируется — домен задаётся в
  настройках Pages; `CNAME` в корне и `public/` — `mm-prom.ru`.
- **Uptime**: GlitchTip (`errors.burofrolova.ru`, org `buro`, проект `mm-prom`),
  монитор `https://mm-prom.ru/` (60 с, порог 3); конфиг —
  `tessa-infra/apps/glitchtip/monitors-seed.sh`, алерт «Падение приложений
  (uptime)» → Telegram.
- **DNS (reg.ru)**: apex `mm-prom.ru` — A на `193.178.170.179`; `www` — CNAME
  на `mm-prom.ru` (kamal-proxy выпускает сертификаты на оба имени).
- **Staging**: отдельного публичного staging-домена нет; staging-режим
  (`MMPROM_ENV=staging`, `ASTRO_SITE=https://preview.mm-prom.ru`) остаётся для
  аварийной сборки Pages и локальной проверки: noindex, без Метрики, robots без
  Sitemap. Рабочий предпросмотр черновиков больше не ведётся — редактор видит
  предпросмотр в самой админке.
- **Beget — легаси**: стенд `mm-prom-astro` и `deploy/beget/sync.py` после
  переезда не используются; реквизиты остаются в `deploy/beget/secrets.env`
  (chmod 600, в git не коммитить).

## Исследование и документация

| Инструмент | Назначение |
|------------|------------|
| `context7_query-docs` | Документация API (Astro, Яндекс.Карты, CSS) |
| `deepwiki_ask_wiki_question` | Вопросы по open-source репозиториям |
| `tavily_tavily_search` | Поиск в интернете |

## Навыки (загружай через skill tool)

| Навык | Когда | Тип |
|-------|-------|-----|
| `context-engineering` | AGENTS.md/навыки/команды/структура контекста | Глобальный |
| `sveltia-cms` | Настройка и правка `public/admin/` (config.yml, cms.js, предпросмотр) | Глобальный |
| `webapp-testing` | Проверка страниц по `astro preview` (снимки, скриншоты, консоль) | Глобальный |
| `skill-rfc` | Сбор RFC в конце code/audit/fix/write-integration-tests | Глобальный |

## Документация (читай по необходимости)

| Документ | Когда | Путь |
|----------|-------|------|
| Как устроен сайт | Страницы, файлы, тех-заметки | `README.txt` |
| Дизайн-система | Токены, канон карточки, кнопки/бейджи, анимации | `docs/DESIGN.md` |
| Карта спринтов | Что в каком спринте, статус | `docs/SPRINTS.md` |
| Регресс-сценарий сайта | Сквозной smoke перед приёмкой спринта | `docs/REGRESSION.md` |
| Фичи страниц | SPEC/ACCEPTANCE переработок страниц | `docs/features/<slug>/` |
| Админка новостей | Спецификация, приёмка и инструкция редактора | `docs/features/news-cms/{SPEC,ACCEPTANCE,EDITORS}.md` |
| Change-requests | CR владельца на правки (канон URL — в CR-2026-001) | `docs/change-requests/` |
