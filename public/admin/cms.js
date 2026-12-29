(function () {
  'use strict';

  if (!window.CMS || !window.html) return;

  var html = window.html;
  var useState = window.CMS.React.useState;
  var useEffect = window.CMS.React.useEffect;
  var adminDocument = document;
  // Фавиконка сайта (как <link rel="icon"> в BaseLayout) для сниппета Яндекса.
  var siteOrigin =
    window.location.origin && /^https?:/.test(window.location.origin)
      ? window.location.origin
      : 'https://mm-prom.ru';
  var faviconUrl = siteOrigin + '/mm-logo.png';

  // Активная вкладка редактора (field_groups): Sveltia выводит её в
  // [role=tab][aria-selected=true] с id вида field-group-tab-…-<group>.
  // Кастомный шаблон предпросмотра получает запись целиком и вкладку не знает,
  // поэтому следим за DOM админки и показываем превью выбранной вкладки.
  function getActiveFieldGroup() {
    var tab = adminDocument.querySelector('[id^="field-group-tab"][aria-selected="true"]');
    if (!tab) return 'page';
    var id = tab.id || '';
    if (/-card$/.test(id)) return 'card';
    if (/-seo$/.test(id)) return 'seo';
    if (/-page$/.test(id)) return 'page';
    var label = (tab.getAttribute('data-label') || tab.textContent || '').trim().toLowerCase();
    if (label.indexOf('карточк') !== -1) return 'card';
    if (label.indexOf('seo') !== -1) return 'seo';
    return 'page';
  }

  function useActiveFieldGroup() {
    var state = useState(getActiveFieldGroup);
    var group = state[0];
    var setGroup = state[1];
    useEffect(function () {
      var update = function () {
        setGroup(getActiveFieldGroup());
      };
      var observer = new MutationObserver(update);
      observer.observe(adminDocument.documentElement, {
        subtree: true,
        attributes: true,
        attributeFilter: ['aria-selected'],
      });
      var onClick = function () {
        setTimeout(update, 0);
      };
      adminDocument.addEventListener('click', onClick, true);
      update();
      return function () {
        observer.disconnect();
        adminDocument.removeEventListener('click', onClick, true);
      };
    }, []);
    return group;
  }

  var MONTHS = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
  ];

  function normalizeDate(raw) {
    if (!raw) return '';
    if (raw instanceof Date) return raw.toISOString().slice(0, 10);
    return String(raw).slice(0, 10);
  }

  // Источник: src/lib/articles.ts (formatArticleDate).
  function formatArticleDate(iso) {
    var parts = iso.split('-').map(Number);
    if (parts.length < 3 || parts.some(isNaN)) return iso;
    return parts[2] + ' ' + MONTHS[parts[1] - 1] + ' ' + parts[0];
  }

  // Источник: src/lib/articles.ts (readingMinutes): max(1, ceil(слов / 200)).
  function readingMinutes(body) {
    var plain = String(body || '').replace(/[#*_>`~\-]/g, ' ');
    var words = plain.split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 200));
  }

  function renderBody(body, getAsset) {
    if (!body) return '';
    var clean = '';
    try {
      clean = window.DOMPurify.sanitize(window.marked.parse(body));
    } catch (e) {
      return '';
    }
    // Санитизация до подмены путей: DOMPurify пропускает относительные пути
    // и режет blob:-адреса несохранённых файлов; после подмены — доверенный url.
    var doc = new DOMParser().parseFromString(clean, 'text/html');
    var images = doc.querySelectorAll('img[src]');
    for (var i = 0; i < images.length; i++) {
      var img = images[i];
      var src = img.getAttribute('src');
      var asset = src ? getAsset(src) : null;
      if (asset && asset.url) img.setAttribute('src', asset.url);
    }
    return doc.body.innerHTML;
  }

  function ArticlePreview(props) {
    var entry = props.entry;
    var getAsset = props.getAsset;
    var data = function (key) {
      return entry.getIn(['data', key]);
    };

    var group = useActiveFieldGroup();
    var verticalState = useState(false);
    var coverVertical = verticalState[0];
    var setCoverVertical = verticalState[1];

    var title = data('title') || '';
    var cardTitle = data('cardTitle') || '';
    var lead = data('lead') || '';
    var date = normalizeDate(data('date'));
    var category = data('category');
    // Название и цвет рубрики берём из связанной записи коллекции categories
    // (relation-поле category); так предпросмотр видит и новые рубрики.
    var categoryMeta = null;
    if (category && props.fieldsMetaData && typeof props.fieldsMetaData.getIn === 'function') {
      var rawMeta = props.fieldsMetaData.getIn(['category', 'categories', category]);
      categoryMeta = rawMeta && typeof rawMeta.toJS === 'function' ? rawMeta.toJS() : rawMeta;
    }
    var categoryText = (categoryMeta && categoryMeta.title) || category || 'Без рубрики';
    var categoryColor = (categoryMeta && categoryMeta.color) || 'purple';
    var body = data('body') || '';
    var coverAlt = data('coverAlt') || 'Обложка: ' + title;
    var coverPosition = data('coverPosition');
    var coverFit = data('coverFit');
    var coverValue = data('cover');
    var coverAsset = coverValue ? getAsset(coverValue) : null;
    var coverUrl = coverAsset && coverAsset.url ? coverAsset.url : '';
    var cardImageValue = data('cardImage');
    var cardImageAsset = cardImageValue ? getAsset(cardImageValue) : null;
    var cardImageUrl =
      cardImageAsset && cardImageAsset.url ? cardImageAsset.url : coverUrl;
    var minutes = readingMinutes(body);
    var bodyHtml = renderBody(body, getAsset);

    var seo = entry.getIn(['data', 'seo']);
    var seoValue = function (key) {
      if (!seo) return undefined;
      if (typeof seo.get === 'function') return seo.get(key);
      if (typeof seo === 'object') return seo[key];
      return undefined;
    };
    var seoTitle = seoValue('metaTitle') || '';
    var seoDescription = seoValue('metaDescription') || '';
    var seoCanonical = seoValue('canonical') || '';
    var seoNoindex = Boolean(seoValue('noindex'));
    var seoOgImageValue = seoValue('ogImage');
    var seoOgAsset = seoOgImageValue ? getAsset(seoOgImageValue) : null;
    var ogImageUrl = seoOgAsset && seoOgAsset.url ? seoOgAsset.url : coverUrl;
    // Как в src/pages/blog/[slug].astro: metaTitle без суффикса, фолбэк с ним.
    var pageTitle = seoTitle || (title ? title + ' — публикации ГК «ММ ПРОМ»' : '');
    var metaDescription = seoDescription || lead;
    var slug = entry.get('slug') || '';
    var canonicalUrl = seoCanonical || 'https://mm-prom.ru/blog/' + (slug ? slug + '/' : '');
    var displayUrl = canonicalUrl.replace(/^https?:\/\//i, '').replace(/\/$/, '');
    var viewLabel =
      group === 'card' ? 'Карточка в ленте' : group === 'seo' ? 'SEO и соцсети' : 'Страница новости';

    var coverClasses = [
      'article-cover',
      coverPosition && 'article-cover--' + coverPosition,
      coverFit === 'contain' && 'article-cover--contain',
      coverVertical && 'article-cover--vertical',
    ]
      .filter(Boolean)
      .join(' ');
    var mediaClasses = [
      'post-card__media',
      coverPosition && 'post-card__media--' + coverPosition,
    ]
      .filter(Boolean)
      .join(' ');

    var onCoverLoad = function (event) {
      var img = event.currentTarget;
      setCoverVertical(img.naturalHeight > img.naturalWidth);
    };

    var bar = html`
      <div class="cms-preview__bar">
        <span class="cms-preview__view">${viewLabel}</span>
        <p class="cms-preview__hint">Клик по элементу фокусирует поле</p>
      </div>
    `;

    var feed =
      group === 'card'
        ? html`
            <section class="section section--tint cms-preview__feed-section">
              <div class="container">
                <div class="grid grid--3 cms-preview__feed">
                  <article class="post-card">
                    <div class=${mediaClasses} data-key-path="cardImage">
                      ${cardImageUrl
                        ? html`<img src=${cardImageUrl} alt=${coverAlt} onLoad=${onCoverLoad} />`
                        : html`<div class="cms-preview__placeholder cms-preview__placeholder--card">
                            Обложка не загружена
                          </div>`}
                      <span
                        class=${'post-card__badge post-card__badge--' + categoryColor}
                        data-key-path="category"
                        >${categoryText}</span
                      >
                    </div>
                    <div class="post-card__body">
                      <div class="post-card__meta">
                        ${date &&
                        html`<time datetime=${date} data-key-path="date"
                          >${formatArticleDate(date)}</time
                        >`}
                        <span class="post-card__read">${minutes} мин чтения</span>
                      </div>
                      <h3><a data-key-path="cardTitle" tabindex="0">${cardTitle || title}</a></h3>
                      <p class="post-card__excerpt" data-key-path="lead">${lead}</p>
                      <span class="post-card__more" aria-hidden="true">
                        Читать далее
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        >
                          <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                      </span>
                    </div>
                  </article>
                </div>
              </div>
            </section>
          `
        : null;

    var articleHead = html`
      <section class="b-article-head">
        <div class="container">
          <div class="article-head__inner">
            <div class="article-head__tags">
              <span
                class=${'tag tag--' + categoryColor}
                data-key-path="category"
                >${categoryText}</span
              >
            </div>
            <h1 data-key-path="title" tabindex="0">${title}</h1>
            <p class="article-lead" data-key-path="lead">${lead}</p>
            <div class="article-meta">
              ${date &&
              html`<span class="article-meta__item" data-key-path="date"
                ><span class="material-symbols-outlined" aria-hidden="true"
                  >calendar_today</span
                >${formatArticleDate(date)}</span
              >`}
              <span class="article-meta__item"
                ><span class="material-symbols-outlined" aria-hidden="true">schedule</span
                >${minutes} мин чтения</span
              >
            </div>
          </div>
          <figure class=${coverClasses} data-key-path="cover">
            ${coverUrl
              ? html`<img src=${coverUrl} alt=${coverAlt} onLoad=${onCoverLoad} />`
              : html`<div class="cms-preview__placeholder cms-preview__placeholder--cover">
                  Обложка не загружена
                </div>`}
          </figure>
        </div>
      </section>
    `;

    var articleBody = html`
      <section class="b-article">
        <div class="container">
          <div class="article-body" data-key-path="body" dangerouslySetInnerHTML=${{ __html: bodyHtml }}></div>
        </div>
      </section>
    `;

    var pagePreview =
      group === 'page' ? html`${articleHead}${articleBody}` : null;

    var seoPreview =
      group === 'seo'
        ? html`
            <section class="cms-seo">
              <div class="cms-seo__section">
                <h2 class="cms-seo__heading">Яндекс</h2>
                ${seoNoindex
                  ? html`<div class="cms-serp cms-serp--closed">
                      <span class="material-symbols-outlined" aria-hidden="true">search_off</span>
                      <p>Страница закрыта от поисковиков: в выдаче не появится.</p>
                    </div>`
                  : html`<div class="cms-serp">
                      <div class="cms-serp__site">
                        <img class="cms-serp__favicon" src=${faviconUrl} alt="" width="24" height="24" />
                        <div class="cms-serp__site-text">
                          <span class="cms-serp__site-name">ММ ПРОМ</span>
                          <span class="cms-serp__url" data-key-path="seo.canonical" tabindex="0"
                            >${displayUrl}</span
                          >
                        </div>
                      </div>
                      <a
                        class="cms-serp__title"
                        data-key-path="seo.metaTitle"
                        tabindex="0"
                        >${pageTitle}</a
                      >
                      <p class="cms-serp__desc" data-key-path="seo.metaDescription" tabindex="0">
                        ${metaDescription}
                      </p>
                    </div>`}
              </div>
              <div class="cms-seo__section">
                <h2 class="cms-seo__heading">Telegram и соцсети</h2>
                <div class="cms-tg">
                  <div class="cms-tg__bubble">
                    <div class="cms-tg__card">
                      <div class="cms-tg__text">
                        <span class="cms-tg__site">ГК «ММ ПРОМ»</span>
                        <span class="cms-tg__title" data-key-path="seo.metaTitle"
                          >${pageTitle}</span
                        >
                        <span class="cms-tg__desc" data-key-path="seo.metaDescription"
                          >${metaDescription}</span
                        >
                      </div>
                      <div class="cms-tg__media" data-key-path="seo.ogImage">
                        ${ogImageUrl
                          ? html`<img src=${ogImageUrl} alt=${coverAlt} />`
                          : html`<div class="cms-preview__placeholder cms-preview__placeholder--card">
                              Картинка не загружена
                            </div>`}
                        <span class="cms-tg__time">12:00</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          `
        : null;

    return html`<div class="cms-preview">
      ${bar} ${feed} ${pagePreview} ${seoPreview}
    </div>`;
  }

  window.CMS.registerPreviewStyle('/admin/preview.css', { collection: 'articles' });
  window.CMS.registerPreviewTemplate('articles', ArticlePreview);
  window.CMS.init();
})();
