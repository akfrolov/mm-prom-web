(function () {
  'use strict';

  if (!window.CMS || !window.html) return;

  var html = window.html;
  var useState = window.CMS.React.useState;

  // Источник: src/lib/articles.ts — синхронизировать при изменении.
  var CATEGORY_LABELS = {
    media: 'СМИ о нас',
    cases: 'Кейсы',
    analytics: 'Рынок',
    news: 'Новости компании',
    guides: 'Гайды и инструкции',
  };
  var MONTHS = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
  ];

  function categoryLabel(id) {
    return CATEGORY_LABELS[id] || id || 'Новости компании';
  }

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

    var state = useState('both');
    var view = state[0];
    var setView = state[1];
    var verticalState = useState(false);
    var coverVertical = verticalState[0];
    var setCoverVertical = verticalState[1];

    var title = data('title') || '';
    var cardTitle = data('cardTitle') || '';
    var lead = data('lead') || '';
    var date = normalizeDate(data('date'));
    var category = data('category');
    var categoryText = categoryLabel(category);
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
        <div class="cms-preview__toggle" role="group" aria-label="Состав предпросмотра">
          <button
            type="button"
            aria-pressed=${view === 'both' ? 'true' : 'false'}
            onClick=${function () {
              setView('both');
            }}
          >
            Карточка и страница
          </button>
          <button
            type="button"
            aria-pressed=${view === 'article' ? 'true' : 'false'}
            onClick=${function () {
              setView('article');
            }}
          >
            Только страница
          </button>
        </div>
        <p class="cms-preview__hint">Клик по элементу фокусирует поле</p>
      </div>
    `;

    var feed =
      view === 'both'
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
                        class=${'post-card__badge post-card__badge--' + category}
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
            <div class="cms-preview__divider" aria-hidden="true">Страница новости</div>
          `
        : null;

    var articleHead = html`
      <section class="b-article-head">
        <div class="container">
          <div class="article-head__inner">
            <div class="article-head__tags">
              <span
                class=${'tag tag--' + category}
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

    return html`<div class="cms-preview">
      ${bar} ${feed} ${articleHead} ${articleBody}
    </div>`;
  }

  window.CMS.registerPreviewStyle('/admin/preview.css', { collection: 'articles' });
  window.CMS.registerPreviewTemplate('articles', ArticlePreview);
  window.CMS.init();
})();
