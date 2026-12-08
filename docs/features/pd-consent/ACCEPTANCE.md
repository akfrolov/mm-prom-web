# ACCEPTANCE: pd-consent — согласие на обработку персональных данных

| Параметр | Значение |
|----------|----------|
| **Фича** | pd-consent (SPEC: `docs/features/pd-consent/SPEC.md`) |
| **Версия** | 1.0.0 |
| **Статус** | draft |
| **CR** | `docs/change-requests/CR-2026-003-pd-consent.md` |

Общий порядок: `npm run build` + `npx astro check` зелёные → grep DOM-якорей →
`npm run preview`, Playwright (`skill('webapp-testing')`, контекст
`reducedMotion:'reduce'`, ожидание `document.fonts.ready`). Запросы к
`mc.yandex.ru/**` перехватывать `page.route` и считать, не отправлять в боевой
счётчик.

## Баннер и хранение

| ID | Проверка | Как |
|----|----------|-----|
| P-1 | Чистый профиль: `#pd-consent` виден, запросов к `mc.yandex.ru` — 0 | Playwright: route-счётчик |
| P-2 | Баннер краток и нейтрален: нет фраз про отказ; кнопки `[data-pd-consent-accept]` и `[data-pd-consent-reject]` одинаковой высоты (не меньше 44px); ссылки `/consent/` и `/privacy/` видны без дополнительных действий (`#pd-consent a[href="/consent/"]`) | Инспектор 1280 и 375 |
| P-3 | «Принять»: запись `{"v":"2026-12-08","a":"accept",...}`, один запрос `tag.js`, баннер скрыт | Playwright + localStorage |
| P-4 | После «Принять» на второй странице баннер скрыт, повторного запроса согласия нет; Метрика грузится штатно (один `tag.js` на загрузку страницы, в браузере — из кеша) | Playwright |
| P-5 | «Отклонить»: запись `a=reject`, запросов — 0, баннер скрыт без перезагрузки; вторая страница — баннер скрыт | Playwright |
| P-6 | Запись старше 12 месяцев, запись `1`, запись с другой `v`: баннер виден, запросов — 0; запись возрастом 7 месяцев действует | Playwright: подстановка localStorage |
| P-7 | `localStorage`/`sessionStorage` в `try/catch`; при недоступном хранилище баннер показан, Метрика не грузится | Grep + эмуляция |

## Отзыв

| ID | Проверка | Как |
|----|----------|-----|
| W-1 | Чистый профиль: `[data-pd-consent-withdraw]` на `/consent/` и `/privacy/` скрыт | Playwright |
| W-2 | После «Принять» на `/consent/` кнопка отзыва видима | Playwright |
| W-3 | Нажатие «Отозвать согласие»: перезагрузка, `[data-pd-consent-status]` видим и в фокусе, текст «Согласие отозвано. Метрика отключена.», cookie `_ym_*` нет, запросов к `mc.yandex.ru` — 0, кнопка отзыва скрыта | Playwright + document.cookie |
| W-4 | Клавиатура: Tab → Enter на «Принять»; после согласия Tab → Enter на «Отозвать согласие» | Playwright keyboard |

## Страницы и подвал

| ID | Проверка | Как |
|----|----------|-----|
| D-1 | `/consent/` — 200, есть `h1`, ссылка на PDF, все 10 разделов, блок отзыва | HTTP + DOM |
| D-2 | `/docs/pd-consent.pdf` — 200, `application/pdf`, до 200 КБ, открывается | HTTP + чтение |
| D-3 | `/privacy/` — 200; упомянуты cookie, Метрика, Карты, Mango Office, Bitrix24, отзыв кнопкой; блок отзыва есть | DOM |
| D-4 | `/sitemap-index.xml` содержит `/consent/` | HTTP |
| D-5 | Ссылки подвала `/privacy/` и `/consent/` ведут на 200 | Playwright |
| D-6 | В `dist/` нет `<noscript>` с `mc.yandex.ru` | Grep |

## Адаптив и доступность

| ID | Проверка | Как |
|----|----------|-----|
| A-1 | 375px: кнопки баннера в столбик на всю ширину, текст читается | Скриншот 375 |
| A-2 | `prefers-reduced-motion: reduce`: баннер без анимации, кнопки без трансформаций | Playwright reduce |
| A-3 | Консоль без ошибок, кроме ожидаемых внешних ресурсов | Playwright console |
