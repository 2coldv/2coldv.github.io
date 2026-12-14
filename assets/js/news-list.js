/* Home, News: at most four items show at once. With more, the list becomes a small scrolling area
   whose height ends just past the fourth item, so the top of the fifth shows (faded by the styles in
   assets/css/custom.css) as a sign that there is more. With four or fewer nothing changes. */
(function () {
  var list = document.querySelector('.nw-list');
  if (!list) return;

  var SHOW = 4; // items in full view
  var PEEK = 20; // px of the next item left showing

  function mark() {
    var more = list.scrollTop + list.clientHeight < list.scrollHeight - 2;
    list.classList.toggle('nw-list--below', more);
  }

  function fit() {
    var rows = list.querySelectorAll('.nw');
    if (rows.length <= SHOW) {
      list.style.maxHeight = '';
      list.classList.remove('nw-list--more', 'nw-list--below');
      list.removeAttribute('tabindex');
      list.removeAttribute('role');
      list.removeAttribute('aria-label');
      return;
    }
    var height = rows[SHOW].getBoundingClientRect().top - rows[0].getBoundingClientRect().top + PEEK;
    list.style.maxHeight = height + 'px';
    list.classList.add('nw-list--more');
    // A scrolling area has to be reachable from the keyboard.
    list.setAttribute('tabindex', '0');
    list.setAttribute('role', 'region');
    list.setAttribute('aria-label', 'News');
    mark();
  }

  list.addEventListener('scroll', mark, { passive: true });
  window.addEventListener('resize', fit);
  window.addEventListener('load', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  fit();
})();
