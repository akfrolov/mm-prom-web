# SPEC — news-cms: админка новостей (Sveltia CMS) и автодеплой прода

| Параметр | Значение |
|----------|----------|
| **Фича** | `news-cms` (коллекция «Новости» в Sveltia CMS, предпросмотр в редакторе, прямая публикация в `main`, статус прод-деплоя, SEO-поля статьи, автодеплой прода из GitHub Actions) |
| **Версия** | 1.3.0 |
| **Статус** | реализация |
| **Бриф** | [2026-12-25-sveltia-cms-novosti.md](../../change-requests/briefs/2026-12-25-sveltia-cms-novosti.md) |
| **План** | `.kilo/plans/1798207248534-sveltia-cms-news.md` (редакция 3) |
| **Дата** | 2026-12-25 |

## История

| Версия | Дата | Что изменилось |
|--------|------|----------------|
| v1.0 | 2026-12-25 | Первая редакция по плану и постановке владельца |
| v1.1 | 2026-12-29 | Убраны подтверждения деплоя: push в `main` всегда выкатывает прод без ревьюеров; задание «Что изменилось» и среда `production-reviewed` удалены |
| v1.2 | 2026-12-29 | Рубрики вынесены в редактируемую коллекцию `categories` (название, порядок, цвет); статья выбирает рубрику через relation; вкладки `/blog/` строятся только по рубрикам со статьями |
| v1.3 | 2026-12-30 | Прямая публикация (`publish_mode: simple`): «Сохранить» сразу создаёт коммит в `main`; задание деплоя объявляет среду `production` — CMS показывает состояние прода; `draft.yml` удалён, `preview.mm-prom.ru` — необновляемый остаток и аварийный резерв |

## Цель

Маркетолог создаёт и публикует новости через `/admin/` (Sveltia CMS, вход по
токену GitHub). В предпросмотре редактора она видит карточку ленты и страницу
новости со шрифтами и стилями сайта, заполняет SEO-блок, который попадает в
`<head>` с фолбэком на поля новости. «Сохранить» сразу создаёт коммит в `main`,
после чего прод обновляется автоматически, без человека.

Границы: язык контента и интерфейса — русский; редактор один, публикует сам;
новый редактор — аккаунт GitHub с ролью Write и свой токен; веток и PR CMS не
создаёт; сайт GitHub Pages — необновляемый остаток и аварийный резерв;
откат — через конвейер.

## Модель данных

Коллекция `articles` (`src/content/articles/*.mdx`, id = имя файла = слаг
маршрута `/blog/<slug>/`). Схема `src/content.config.ts` и `public/admin/config.yml`
повторяют друг друга — при изменении полей правятся оба файла.

| Поле | Тип в схеме | В CMS | Назначение |
|------|-------------|-------|------------|
| `title` | `z.string()` | `string`, обязательно | H1 новости; из заголовка получается слаг |
| `category` | `z.string()` — id рубрики из коллекции `categories` | `relation` на коллекцию `categories`, обязательно | Рубрика статьи; название и цвет берутся из файла рубрики, вкладка на `/blog/` появляется только при наличии статей в рубрике |
| `date` | строка или дата YAML → `YYYY-MM-DD`, необязательно | `datetime` с `type: date`, `input_timezone: utc` | Дата на карточке и в шапке; без даты — материал в конце ленты |
| `lead` | `z.string()` | `text`, обязательно | Анонс: текст карточки и вводный абзац |
| `cover` | `image()` | `image`, обязательно | Обложка; файл в `src/assets/articles/`, путь `../../assets/articles/<файл>` |
| `coverAlt` | `z.string().optional()` | `string`, необязательно | Alt обложки; пусто — «Обложка: <заголовок>» |
| `cardTitle` | `z.string().optional()` | `string`, необязательно | Заголовок карточки в ленте `/blog/`; пусто — `title`. На странице и в SEO не используется |
| `cardImage` | `image().optional()` | `image`, необязательно | Картинка карточки в ленте `/blog/`; пусто — `cover`. Alt берётся из `coverAlt`. На странице и в SEO не используется |
| `coverPosition` | enum `top, center, bottom`, необязательно | `select`, обязательно, по умолчанию `center` | Кадрирование в карточке; классов `--center` в CSS нет |
| `coverFit` | enum `cover, contain`, необязательно | `select`, обязательно, по умолчанию `cover` | Показ обложки на странице: кадр заполняет рамку или целиком |
| `source` | `{ label, url }`, необязательно | `object` со свёрткой | Первоисточник для публикаций в СМИ |
| `body` | тело MDX | `richtext`, режимы `rich_text` и `raw` | Текст новости; кнопки: жирный, курсив, ссылка, `##`, списки; компонент `image`, без блока кода |
| `seo` | `{ metaTitle?, metaDescription?, canonical?, ogImage?, noindex? }`, необязательно | `widget: seo` из `fieldsets.seo` | SEO-блок; ключи: `metaTitle` (property `title`), `metaDescription` (`description`, fallback `lead`), `ogImage` (`image`), `canonical`, `noindex` |

Даты Sveltia пишет без кавычек (`YYYY-MM-DD` → YAML-дата, `Date`), существующие
статьи хранят строку; схема принимает оба варианта и приводит к `YYYY-MM-DD`.
Пустые необязательные поля не пишутся (`output.omit_empty_optional_fields: true`).

Коллекция `categories` (`src/content/categories/*.json`, id = имя файла = значение
`category` статьи): `title` — название на вкладке и бейдже; `order` — порядок
вкладок (меньше — левее); `color` — цвет бейджа/плашки из палитры `purple`,
`gold`, `navy`, `navy-3`, `purple-dark`. Существующие рубрики перенесены
файлами с прежними id: `media` (10, purple), `cases` (20, gold),
`analytics` (30, navy-3), `news` (40, navy), `guides` (50, purple-dark).
Вкладки на `/blog/` строятся из коллекции: «Все материалы» + рубрики, в которых
есть хотя бы одна статья; скрыть рубрику флагом нельзя. Удаление рубрики,
используемой в статьях, CMS блокирует, пока статьи не переназначены.

## Состав CMS

Админка — три файла в `public/admin/`: `index.html` (классический скрипт
`@sveltia/cms@^5` с unpkg, `window.CMS_MANUAL_INIT = true`, `noindex`, без
стилей, метрики и favicon), `config.yml` (схема коллекции), `cms.js`
(предпросмотр и `CMS.init()`). `media_folder` верхнего уровня —
`/public/assets/cms` (запас для будущих коллекций), `public_folder` —
`/assets/cms`.

Коллекция «Рубрики»: `folder: src/content/categories`, `extension: json`,
поля `title`, `order` (number, min 0, по умолчанию 100), `color` (select из
палитры); слаг файла задаётся в панели слага.

Коллекция «Новости»: `folder: src/content/articles`, `extension: mdx`,
`media_folder: /src/assets/articles`, `public_folder: ../../assets/articles`,
`preview_path: /blog/{{slug}}/`, сортировка по дате и заголовку, группировка по
рубрике. Загруженные картинки обрабатываются на клиенте: WebP, quality 85,
максимум 1920×1920, SVG-оптимизация, имена латиницей, лимит 25 МБ.

Поля сгруппированы в три вкладки (`field_groups`, только Sveltia CMS):
«Страница» (`title`, `lead`, `category` — relation на «Рубрики», `date`,
`cover`, `coverAlt`, `coverPosition`, `coverFit`, `source`, `body`),
«Карточка» (`cardTitle`, `cardImage` — только переопределения карточки ленты)
и «SEO» (виджет `seo` из `fieldsets.seo`).
Название и цвет рубрики в предпросмотре берутся из связанной записи через
`fieldsMetaData`; неизвестный id даёт фолбэк «Без рубрики» и цвет `purple`.
Первой открывается «Страница» —
обязательные поля и текст; имена полей уникальны между вкладками, значения
сохраняются в порядке групп. Переопределения `cardTitle` и `cardImage` влияют
только на карточку ленты `/blog/`; если пусто, берутся `title` и `cover`.
Alt карточки — `coverAlt || "Обложка: <заголовок>"`; если карточка показывает
другую картинку, её описывают в `coverAlt`.

Бэкенд — GitHub (`akfrolov/mm-prom-web`, ветка `main`), вход только по токену
(`auth_methods: [token]`), `preview_context: production` — CMS читает
Deployment среды `production` от прод-деплоя, а не старые Deployments Pages.
Токен — fine-grained PAT: Contents read/write и Deployments read; срок 1 год.
Право Pull requests read/write нужно было только для PR-черновиков и при
следующем перевыпуске токена его можно не выдавать.
Язык интерфейса задаёт браузер; при другом языке редактор один раз выбирает
русский в настройках — `locale` в конфиге игнорируется, `CMS.registerLocale`
ничего не делает.

## Прямая публикация и статус прода

`publish_mode: simple`:

- «Сохранить» сразу создаёт коммит в `main`, без ветки, PR и авто-слияния.
  Удаление записи тоже идёт коммитом в `main`.
- Локальные автосохранения и боковой предпросмотр в редакторе сохраняются.
  Удалённых черновиков и отдельной публикации через PR нет.
- Статусов два. «Сохранено» означает успешный коммит в GitHub, а не
  обновление сайта. Отдельно CMS показывает состояние прод-деплоя из
  Deployments среды `production`: сборка идёт / сайт обновлён / сборка упала.
- Ориентир от сохранения до прода — около 1,5–2 минут при свободной очереди.
  Несколько сохранений подряд идут по очереди (`concurrency`,
  `cancel-in-progress: false`) и ждут своего запуска; время увеличивается.
- Ошибка сборки может остаться в `main`, но старая версия сайта продолжает
  работать (health-gate не пропускает новый контейнер). Исправление публикуют
  следующим сохранением или `git revert`.
- Стадий проверки нет. Когда появится проверяющий — перейти на
  `publish_mode: { type: editorial_workflow }`; черновики сохранятся.
- Fine-grained PAT не читает check runs, но читает Deployments — по ним CMS
  показывает состояние прод-деплоя.

## SEO в `<head>`

`src/layouts/BaseLayout.astro` принимает проп `canonical?: string`; если задан —
используется `new URL(canonical, site).href`, иначе canonical строится из
pathname.

`src/pages/blog/[slug].astro`:

- `metaTitle = seo.metaTitle || "${title} — публикации ГК «ММ ПРОМ»"`;
- `metaDescription = seo.metaDescription || lead`;
- `ogImage`: если `seo.ogImage` — `getImage({ width: 1200, height: 630, fit: 'cover', format: 'jpg' })`,
  иначе JPEG из обложки, как раньше;
- `canonical` из `seo.canonical`, `noindex` из `seo.noindex ?? false`;
- `jsonLd`: `imageUrl` и `url` согласованы с OG и canonical;
- alt обложки: `coverAlt || "Обложка: " + title` (то же в карточке `blog.astro`).

Виджет `seo` в группе «SEO» показывает предпросмотр результата поиска и
фолбэки: `metaTitle` → `title`, `metaDescription` → `lead`, `ogImage` →
обложка (`cover`); карточные переопределения не используются.

В фильтр sitemap (`astro.config.mjs`) добавляется `!page.includes('/admin/')` —
страховка.

## Предпросмотр в редакторе

Шаблон `CMS.registerPreviewTemplate('articles', ArticlePreview)` и стили
`CMS.registerPreviewStyle('/admin/preview.css', { collection: 'articles' })`.
Предпросмотр следует активной вкладке редактора: шаблон получает запись целиком
и вкладку не знает, поэтому `cms.js` следит за `[id^="field-group-tab"][aria-selected="true"]`
в DOM админки (`MutationObserver` + клик) и показывает:

- «Страница» — страницу новости: шапка `.b-article-head`, обложка из `cover`,
  тело `.article-body`;
- «Карточка» — карточку ленты `.post-card` с переопределениями
  `cardTitle || title`, `cardImage || cover`, рубрикой и датой;
- «SEO» — сниппет Яндекса (фавиконка, сайт и адрес, синий заголовок, описание;
  при `noindex` — пометка «закрыта от поисковиков») и карточку ссылки в
  Telegram (пузырь сообщения, `og:site_name`, заголовок, описание, картинка
  `seo.ogImage || cover`). Заголовок и описание — с теми же фолбэками, что в
  `<head>`: `metaTitle || "<title> — публикации ГК «ММ ПРОМ»"`,
  `metaDescription || lead`; адрес — `seo.canonical` или
  `https://mm-prom.ru/blog/<slug>/`.

Строка сверху показывает, какая вкладка открыта. Разметка на классах сайта; CSS
берётся из `src/styles/base.css`, `blocks.css`, `post-card.css`, `article.css` и
`cms-preview.css` (в том числе стили сниппета Яндекса и карточки Telegram, по
мотивам выдачи Яндекса и WebPage.scss Telegram Web) — при редизайне правится
одно место.

Эндпоинт `/admin/preview.css` (`src/pages/admin/preview.css.ts`) отдаёт
`text/css`: CSS шрифтов из `virtual:astro:assets/fonts/internal`
(`componentDataByCssVariable`, внутренний API Astro — при обновлении сборка
упадёт с понятной ошибкой импорта) + перечисленные файлы через `?raw`.

Тело рендерится `DOMPurify.sanitize(marked.parse(body))`, затем в каждом
`img[src]` путь подменяется на `getAsset(src)?.url`: санитизация идёт до
подмены, потому что DOMPurify не пропускает `blob:`-адреса несохранённых
файлов. `data-key-path` на карточке — `cardImage`, `category`, `date`,
`cardTitle`, `lead`; на странице — `category`, `title`, `lead`, `date`,
`cover`, `body`; в SEO-превью — `seo.metaTitle`, `seo.metaDescription`,
`seo.canonical`, `seo.ogImage`: клик по элементу фокусирует поле на его вкладке. Подписи рубрик, названия месяцев и
формула времени чтения дублируются в `cms.js` с комментарием о синхронизации с
`src/lib/articles.ts`.

## GitHub Pages: остаток `preview.mm-prom.ru` и аварийный резерв

Автоматический `.github/workflows/draft.yml` удалён (решение владельца
2026-12-30): `publish_mode: simple` не создаёт PR, а рабочий предпросмотр
черновиков больше не нужен — редактор видит его в админке. Последняя копия
предпросмотра на `preview.mm-prom.ru` (staging-сборка: noindex, без Метрики,
`robots.txt` без Sitemap) остаётся доступной, но не обновляется; из CMS на неё
нет ссылок и она не связана с записями.

- DNS, домен Pages, `CNAME` и правила staging-окружения не меняются.
- `.github/workflows/deploy.yml` (прод-сборка на Pages) — только ручной запуск
  (`workflow_dispatch`), нужен для аварийного переезда по обмену доменами. При
  публикации через Actions файл `CNAME` игнорируется, домен задаётся в
  настройках Pages.

## Автодеплой прода

`.github/workflows/deploy-prod.yml`: `push` в `main` и `workflow_dispatch`,
сборка и деплой на раннере GitHub контейнером Kamal v2.12.0 с патчем
`deploy/kamal/role.rb` (копия `tessa-infra/patches/role.rb`; источник истины —
tessa-infra). Секреты — `KAMAL_REGISTRY_USER`, `KAMAL_REGISTRY_PASSWORD`,
`KAMAL_SSH_PRIVATE_KEY`; ключ подаётся через ssh-agent, `known_hosts` не нужен.

Задание `deploy` объявляет среду GitHub `production` с URL
`https://mm-prom.ru`. Ревьюеров и таймера ожидания у среды нет: подтверждения
деплоя отключены, права и секреты workflow не расширены. По Deployment этой
среды CMS показывает состояние прода: сборка идёт / сайт обновлён / сборка
упала. Если сборка или health-gate упали, Deployment получает ошибку, прежний
контейнер остаётся активным.

Любой push в `main` (в том числе сохранение в CMS) сразу собирает и выкатывает
прод. Кнопка Run workflow запускает деплой только с `main` — с другой ветки
задание пропускается. Запуски идут по очереди (`concurrency`,
`cancel-in-progress: false`); ориентир при свободной очереди — около 1,5–2
минут, несколько сохранений подряд ждут своей очереди. В `config/deploy.yml`
задан SSH-пользователь `ssh: user: deploy`, хосты в `servers` — без префикса
(Kamal не использует `deploy@`, а по умолчанию ходит root'ом); health-gate
`path: /`, при провале трафик остаётся на старой версии.

Кэш админки в `deploy/nginx.conf`: `location ^~ /admin/` с
`Cache-Control: no-cache`, чтобы после деплоя редактор сразу видел новую схему
и скрипт; `?v=` у `cms.js` повышается при каждой правке.

## Откат и переезд

1. Сломан код сайта — `git revert` плохого коммита в `main` и push; прежний
   код с текущими новостями уедет автоматически. Следующие новости не вернут
   плохой код.
2. Ошибка в новости — исправить в CMS и сохранить снова (контентный путь) или
   откатить коммит публикации кнопкой Revert — тоже контент. Контентные коммиты
   simple-режима отдельно не откатываются: они создаются сразу в `main`.
3. Новость ломает сборку — коммит уже в `main`, сборка или health-gate падают,
   Deployment получает ошибку, на сервере остаётся прежняя версия. Исправление
   публикуют следующим сохранением в CMS или `git revert`.
4. Конвейер недоступен — аварийно `kamal audit` и
   `kamal rollback <версия> -c config/deploy.yml`; затем `git revert` и push
   (деплой уедет автоматически). Локальный откат без `git revert` возвращает
   плохой код со следующей новостью.
5. Прод на tessa недоступен надолго — переезд на GitHub Pages: вручную запустить
   «Прод на GitHub Pages», в настройках Pages заменить домен на `mm-prom.ru` и
   `www.mm-prom.ru`, в reg.ru направить домены на Pages. Возврат — в обратном
   порядке: DNS на tessa, домен Pages — `preview.mm-prom.ru` (остаток не
   обновляется, автоматической сборки предпросмотра больше нет).

## Верификация

`npm run build` и `npx astro check` зелёные; `/blog/` и `/blog/<slug>/` без
визуальных изменений; временная статья с `seo` и датой без кавычек даёт
`<head>` из `seo`, пустой `seo` — прежний фолбэк; `dist/admin/preview.css`
содержит шрифты с `unicode-range` и классы карточки и статьи; `/admin/index.html`
по `astro preview` открывается без ошибок конфигурации; предпросмотр с
`test-repo` показывает карточку и страницу со шрифтами сайта, клик по заголовку
фокусирует поле; в записи доступно обычное «Сохранить» без кнопок черновика;
`deploy-prod.yml` создаёт Deployment `production` с URL `https://mm-prom.ru`
без подтверждений. Полный список — `ACCEPTANCE.md`.

## Вне рамок

- Вторая коллекция и недвижимость в CMS (задел: новый блок в `collections`,
  свой шаблон в `cms.js`, `CMS.registerEditorComponent`).
- Многоязычность и `i18n`.
- Роли и проверяющие в CMS (`editorial_workflow` — позже).
- ADR об автодеплое и статусе прода — отдельная задача.
- Обновление навыка `buro-ops` о секретах деплоя — отдельная задача через
  `skill-rfc`.

## Источники

- План `.kilo/plans/1798207248534-sveltia-cms-news.md` (редакция 3).
- Навык `sveltia-cms` и справочники: `api-previews.md`, `fields-structural.md`,
  `fields-richtext.md`, `media.md`, `media-internal.md`, `entries.md`,
  `workflows-editorial.md`, `config.md`.
- Документация Astro (изображения), GitHub Actions и Pages (проверено
  2026-12-25), GitHub Deployments и среды (проверено 2026-12-30), Kamal v2.12.0
  и обёртка `tessa-infra/kamal`.
- `src/content.config.ts`, `src/layouts/BaseLayout.astro`,
  `src/pages/blog.astro`, `src/pages/blog/[slug].astro`, `astro.config.mjs`,
  `deploy/nginx.conf`, `config/deploy.yml`, `.github/workflows/deploy-prod.yml`,
  `.github/workflows/deploy.yml`.
