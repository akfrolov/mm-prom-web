/* Ленивая загрузка лоадеров Bitrix24: click-формы — по явному клику,
   inline-формы — по кнопке «Открыть форму», без предзагрузки по hover/focus
   и без автоматической загрузки при приближении к вьюпорту. */
(function () {
  'use strict';

  var injected = {};
  var clickLoaders = [];
  var inlineAnchors = [];
  var pendingClick = null;
  var pendingTimer = null;
  var statusTimer = null;

  var READY_LIMIT = 200;
  var RETRY_DELAY = 1500;
  var GATE_TIMEOUT = 15000;

  function showStatus(text) {
    var el = document.getElementById('b24-form-status');
    if (!el) {
      el = document.createElement('div');
      el.id = 'b24-form-status';
      el.className = 'b24-form-status';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.hidden = false;
    if (statusTimer) clearTimeout(statusTimer);
    statusTimer = setTimeout(function () {
      el.hidden = true;
    }, 10000);
  }

  function hideStatus() {
    var el = document.getElementById('b24-form-status');
    if (el) el.hidden = true;
    if (statusTimer) {
      clearTimeout(statusTimer);
      statusTimer = null;
    }
  }

  function clearPending() {
    pendingClick = null;
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      pendingTimer = null;
    }
  }

  function inject(url, onError) {
    if (!url || injected[url]) return false;
    injected[url] = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = url + '?' + (Date.now() / 180000 | 0);
    s.onerror = function () {
      delete injected[url];
      if (onError) onError();
    };
    var h = document.getElementsByTagName('script')[0];
    if (h && h.parentNode) h.parentNode.insertBefore(s, h);
    else document.head.appendChild(s);
    return true;
  }

  var anchors = document.querySelectorAll('[data-b24-loader][data-b24-form]');
  Array.prototype.forEach.call(anchors, function (el) {
    var id = el.getAttribute('data-b24-form') || '';
    var url = el.getAttribute('data-b24-loader');
    if (!url) return;
    if (id.indexOf('inline/') === 0) {
      inlineAnchors.push(el);
    } else if (id.indexOf('click/') === 0) {
      if (clickLoaders.indexOf(url) === -1) clickLoaders.push(url);
    }
  });

  function isReady(formId) {
    var list = document.querySelectorAll('script[data-b24-form="' + formId + '"]');
    if (!list.length) return true;
    for (var i = 0; i < list.length; i++) {
      if (list[i].hasAttribute('data-b24-loaded')) return true;
    }
    return false;
  }

  var replay = function (tries) {
    if (!pendingClick) return;
    var p = pendingClick;
    if (!isReady(p.formId) && tries < READY_LIMIT) {
      pendingTimer = setTimeout(function () { replay(tries + 1); }, 50);
      return;
    }
    pendingTimer = null;
    if (!isReady(p.formId)) {
      clearPending();
      showStatus('Не удалось открыть форму. Попробуйте ещё раз или позвоните по телефону 8 800 333 10 10.');
      return;
    }
    pendingClick = null;
    hideStatus();
    p.target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
  };

  var onLoaderError = function (btn, formId, retried) {
    if (!pendingClick || pendingClick.target !== btn) return;
    clearPending();
    if (retried) {
      showStatus('Не удалось загрузить форму. Проверьте соединение и попробуйте ещё раз или позвоните по телефону 8 800 333 10 10.');
      return;
    }
    pendingTimer = setTimeout(function () {
      requestClick(btn, formId, true);
    }, RETRY_DELAY);
  };

  var requestClick = function (btn, formId, retried) {
    clearPending();
    hideStatus();
    pendingClick = { target: btn, formId: formId };
    var url = btn.getAttribute('data-b24-loader');
    if (url) {
      inject(url, function () { onLoaderError(btn, formId, retried); });
    } else {
      for (var i = 0; i < clickLoaders.length; i++) inject(clickLoaders[i]);
    }
    pendingTimer = setTimeout(function () { replay(0); }, 50);
  };

  if (clickLoaders.length) {
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var btn = t.closest('[data-b24-form^="click"]');
      if (!btn) return;
      var formId = btn.getAttribute('data-b24-form');
      if (isReady(formId)) {
        if (pendingClick && pendingClick.target === btn) clearPending();
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      requestClick(btn, formId, false);
    }, true);
  }

  function makeInlineGate(anchor) {
    var url = anchor.getAttribute('data-b24-loader');
    var parent = anchor.parentElement;
    if (!url || !parent || parent.querySelector('[data-b24-gate]')) return;
    if (parent.querySelector('.b24-form')) return;
    var gate = document.createElement('div');
    gate.className = 'b24-form-gate';
    gate.setAttribute('data-b24-gate', '');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'b24-form-gate__btn';
    btn.textContent = 'Открыть форму';
    var note = document.createElement('p');
    note.className = 'b24-form-gate__note';
    note.textContent = 'Форма загрузится с серверов Битрикс24';
    var timer = null;
    var observer = null;
    var removeGate = function () {
      if (timer) { clearTimeout(timer); timer = null; }
      if (observer) { observer.disconnect(); observer = null; }
      if (gate.parentNode) gate.parentNode.removeChild(gate);
    };
    var restoreGate = function (message) {
      if (timer) { clearTimeout(timer); timer = null; }
      btn.disabled = false;
      btn.textContent = 'Повторить';
      note.textContent = message;
    };
    if (window.MutationObserver) {
      observer = new MutationObserver(function () {
        if (parent.querySelector('.b24-form')) removeGate();
      });
      observer.observe(parent, { childList: true, subtree: true });
    }
    btn.addEventListener('click', function () {
      hideStatus();
      btn.disabled = true;
      btn.textContent = 'Загрузка…';
      note.textContent = 'Загружаем форму с серверов Битрикс24…';
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () {
        if (gate.parentNode) {
          delete injected[url];
          restoreGate('Форма не загрузилась. Попробуйте ещё раз.');
        }
      }, GATE_TIMEOUT);
      inject(url, function () {
        if (gate.parentNode) restoreGate('Не удалось загрузить форму. Проверьте соединение и попробуйте ещё раз.');
      });
    });
    gate.appendChild(btn);
    gate.appendChild(note);
    parent.insertBefore(gate, anchor);
  }

  function markBitrixPii(root) {
    if (!root || root.nodeType !== 1) return;
    var selector = '.b24-form, .b24-form-wrapper, .b24-form-wrap, .obj-contact__form';
    var forms = [];
    if (root.matches && root.matches(selector)) forms.push(root);
    if (root.querySelectorAll) {
      var nested = root.querySelectorAll(selector);
      for (var i = 0; i < nested.length; i++) forms.push(nested[i]);
    }
    var host = root.closest ? root.closest(selector) : null;
    if (host && forms.indexOf(host) === -1) forms.push(host);
    for (var j = 0; j < forms.length; j++) {
      var form = forms[j];
      form.classList.add('ym-disable-keys');
      var fields = form.querySelectorAll('input, textarea, select');
      for (var k = 0; k < fields.length; k++) fields[k].classList.add('ym-disable-keys');
    }
    if (host && root.matches && root.matches('input, textarea, select')) {
      root.classList.add('ym-disable-keys');
    }
  }

  markBitrixPii(document.documentElement);
  if (window.MutationObserver) {
    new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i++) {
        var added = mutations[i].addedNodes;
        for (var j = 0; j < added.length; j++) {
          if (added[j].nodeType === 1) markBitrixPii(added[j]);
        }
      }
    }).observe(document.body, { childList: true, subtree: true });
  }

  Array.prototype.forEach.call(inlineAnchors, makeInlineGate);
})();
