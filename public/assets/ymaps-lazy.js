/* Ленивая загрузка API Яндекс.Карт (PageSpeed: full.js ~692 КиБ).
   Карта инициализируется только когда её контейнер приблизился к вьюпорту
   или пользователь переключил вид «карта» — до этого внешний скрипт не
   запрашивается вовсе.

   Согласие (CR-2026-003): без действующего согласия на аналитику API не
   загружается. В контейнере показывается заглушка «Показать карту»; клик по
   ней или событие согласия на странице (mmprom:pd-accept) запускает загрузку.

   Использование:
      window.mmEnsureYmaps(function () { ... }, container);
    Колбэк вызывается после загрузки API и ymaps.ready. Повторные вызовы
    для одного контейнера не дублируют <script> и заглушку.

   iframe-карты: вместо <iframe src> в разметке ставится
      <div data-mm-map-frame data-src="..." data-title="..."></div>
    Скрипт сам создаёт iframe после согласия или по клику.

   Временный режим (CR-2026-004): при window.MMPROM_CONSENT_GATE_ENABLED === false
   карты грузятся без согласия, заглушка не показывается. */
(function () {
  var API = 'https://api-maps.yandex.ru/2.1/?apikey=2ae53810-6967-43df-9165-4003eeb71cbf&lang=ru_RU&ver=2.1.0';
  var waiting = [];
  var loading = false;
  var pending = [];
  var userOpened = false;

  function accepted() {
    if (window.MMPROM_CONSENT_GATE_ENABLED === false) return true;
    return !!(window.MMPROM_PD_CONSENT && window.MMPROM_PD_CONSENT.accepted());
  }

  function flush() {
    if (!window.ymaps) return;
    window.ymaps.ready(function () {
      var queue = waiting;
      waiting = [];
      queue.forEach(function (cb) {
        try {
          cb();
        } catch (err) {
          setTimeout(function () { throw err; }, 0);
        }
      });
    });
  }

  function request(cb) {
    if (window.ymaps) {
      window.ymaps.ready(cb);
      return;
    }
    waiting.push(cb);
    if (loading) return;
    loading = true;
    var script = document.createElement('script');
    script.src = API;
    script.async = true;
    script.onload = flush;
    script.onerror = function () {
      loading = false;
      waiting = [];
    };
    document.head.appendChild(script);
  }

  function removeGate(container) {
    var gate = container ? container.querySelector('[data-mm-map-gate]') : null;
    if (gate && gate.parentNode) gate.parentNode.removeChild(gate);
  }

  function showGate(container, onClick) {
    if (!container || container.querySelector('[data-mm-map-gate]')) return;
    container.classList.add('mm-map-gate-host');
    var gate = document.createElement('div');
    gate.className = 'mm-map-gate';
    gate.setAttribute('data-mm-map-gate', '');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mm-map-gate__btn';
    btn.textContent = 'Показать карту';
    btn.addEventListener('click', onClick);
    var note = document.createElement('p');
    note.className = 'mm-map-gate__note';
    note.textContent = 'Карта загрузится с серверов Яндекса';
    gate.appendChild(btn);
    gate.appendChild(note);
    container.appendChild(gate);
  }

  function resolve(entry) {
    if (entry.resolved) return;
    entry.resolved = true;
    removeGate(entry.container);
    request(entry.cb);
  }

  window.mmEnsureYmaps = function (cb, container) {
    if (typeof cb !== 'function') return;
    if (accepted() || userOpened) {
      request(cb);
      return;
    }
    var held = pending.some(function (p) {
      return !p.resolved && p.container === (container || null);
    });
    if (held) return;
    var entry = { cb: cb, container: container || null, resolved: false };
    pending.push(entry);
    showGate(container, function () {
      userOpened = true;
      pending.forEach(resolve);
      pending = [];
    });
  };

  document.addEventListener('mmprom:pd-accept', function () {
    userOpened = true;
    pending.forEach(resolve);
    pending = [];
  });

  function loadFrame(el) {
    if (el.getAttribute('data-mm-map-loaded')) return;
    el.setAttribute('data-mm-map-loaded', '1');
    removeGate(el);
    var frame = document.createElement('iframe');
    frame.src = el.getAttribute('data-src');
    frame.title = el.getAttribute('data-title') || 'Карта';
    frame.loading = 'lazy';
    frame.allowFullscreen = true;
    el.appendChild(frame);
  }

  function initFrames() {
    var frames = document.querySelectorAll('[data-mm-map-frame]');
    if (!frames.length) return;
    Array.prototype.forEach.call(frames, function (el) {
      if (accepted() || userOpened) {
        loadFrame(el);
        return;
      }
      showGate(el, function () { loadFrame(el); });
    });
    document.addEventListener('mmprom:pd-accept', function () {
      Array.prototype.forEach.call(frames, loadFrame);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFrames);
  } else {
    initFrames();
  }
})();
