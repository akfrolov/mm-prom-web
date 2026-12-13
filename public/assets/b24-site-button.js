/* Готовый виджет Битрикс24 (site button) вместо плавающего модуля связи. */
(function (d, u) {
  var s = d.createElement('script');
  s.async = true;
  s.src = u + '?' + (Date.now() / 60000 | 0);
  var h = d.getElementsByTagName('script')[0];
  h.parentNode.insertBefore(s, h);
})(document, 'https://cdn-ru.bitrix24.ru/b34096010/crm/site_button/loader_2_qf3rv1.js');
