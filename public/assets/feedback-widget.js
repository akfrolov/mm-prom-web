(function () {
  'use strict';

  var root = document.getElementById('mm-feedback');
  if (!root) return;

  var toggle = root.querySelector('.mm-feedback__toggle');
  var panel = root.querySelector('.mm-feedback__panel');
  if (!toggle || !panel) return;

  function setOpen(open) {
    root.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Закрыть способы связи' : 'Открыть способы связи');
    panel.setAttribute('aria-hidden', open ? 'false' : 'true');
  }

  toggle.addEventListener('click', function () {
    setOpen(!root.classList.contains('is-open'));
  });

  document.addEventListener('click', function (event) {
    if (root.classList.contains('is-open') && !root.contains(event.target)) {
      setOpen(false);
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && root.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });
})();
