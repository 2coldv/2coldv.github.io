/* nav-menu.js: two small behaviours of the top menu, on wide screens.

   1. The thin blue line. It rests under the link of the page you are on and glides to
      whichever link the pointer (or keyboard focus) is on, then back. A page inside a
      menu's folder, such as a project page under Projects, counts as that menu
      (_plugins/nav_section.rb). On a page outside the menu the line only shows while a
      link is pointed at. Styles: ".nav-ink" in assets/css/custom.css.

   2. Projects opens when the mouse is over it, and closes shortly after the mouse leaves
      the link and its list. A mouse click on "Projects" itself goes to the first page in
      its list (Research projects). A tap or the keyboard still opens the list (the theme's
      nav-toggle.js), so Academic projects stays reachable without a mouse.

   Neither does anything while the menu is folded into the phone button. */
(function () {
  'use strict';

  var nav = document.getElementById('navbar');
  var list = nav && nav.querySelector('ul.navbar-nav');
  if (!list) return;

  var toggler = nav.querySelector('.navbar-toggler'); // the phone menu button
  function folded() {
    return !!toggler && window.getComputedStyle(toggler).display !== 'none';
  }

  /* ---- 1. the line under the menu ---- */

  var GAP = 2; // px between the bottom of the link text and the line

  var home = list.querySelector('li.nav-item.active'); // the current page's item, if it is in the menu
  var target = home;
  var ink = document.createElement('span');
  ink.className = 'nav-ink';
  ink.setAttribute('aria-hidden', 'true');
  nav.appendChild(ink);

  // Put the line under an item's link text; with no item, fade it out where it is.
  function place(item) {
    target = item;
    if (!item || folded()) {
      ink.style.opacity = '0';
      return;
    }
    var link = item.querySelector('a');
    var box = link.getBoundingClientRect();
    var frame = nav.getBoundingClientRect();
    var style = window.getComputedStyle(link);
    var left = box.left + parseFloat(style.paddingLeft) - frame.left;
    var width = box.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    var top = box.bottom - parseFloat(style.paddingBottom) + GAP - frame.top;
    ink.style.width = width.toFixed(1) + 'px';
    ink.style.transform = 'translate(' + left.toFixed(1) + 'px, ' + top.toFixed(1) + 'px)';
    ink.style.opacity = '1';
  }
  // The same, without the glide: for the first placement and after the layout changes.
  function snap(item) {
    ink.classList.remove('nav-ink--glide');
    place(item);
    void ink.offsetWidth; // apply now, so the next move glides from here
    ink.classList.add('nav-ink--glide');
  }

  function itemOf(node) {
    var item = node && node.closest ? node.closest('li.nav-item') : null;
    return item && item.parentNode === list ? item : null;
  }

  list.addEventListener('mouseover', function (e) {
    var item = itemOf(e.target);
    if (item && item !== target) {
      // Coming from nowhere (a page outside the menu): appear in place instead of flying in.
      if (ink.style.opacity === '0' || !ink.style.opacity) snap(item); else place(item);
    }
  });
  list.addEventListener('mouseleave', function () { place(home); });
  list.addEventListener('focusin', function (e) {
    var item = itemOf(e.target);
    if (item) place(item);
  });
  list.addEventListener('focusout', function (e) {
    if (!list.contains(e.relatedTarget)) place(home);
  });

  snap(home);

  // Link widths change when the web font arrives or the window is resized.
  function settle() { snap(target); }
  window.addEventListener('resize', settle);
  window.addEventListener('load', settle);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(settle);

  /* ---- 2. dropdowns open under the mouse ---- */

  var CLOSE_DELAY = 180; // ms: time to cross the small gap between the link and its list

  Array.prototype.forEach.call(list.querySelectorAll('li.nav-item.dropdown'), function (item) {
    var label = item.querySelector('[data-nav-dropdown-toggle]');
    var menu = item.querySelector('.dropdown-menu');
    if (!label || !menu) return;
    var openedByMouse = false;
    var closeTimer = 0;

    // The same three marks the theme sets when the label is clicked.
    function show(open) {
      item.classList.toggle('show', open);
      menu.classList.toggle('show', open);
      label.setAttribute('aria-expanded', String(open));
    }

    item.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse' || folded()) return; // a finger opens it by tapping, as before
      window.clearTimeout(closeTimer);
      if (!menu.classList.contains('show')) {
        show(true);
        openedByMouse = true;
      }
    });
    item.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'mouse' || !openedByMouse) return; // one opened by a click stays until the next click
      window.clearTimeout(closeTimer);
      closeTimer = window.setTimeout(function () {
        show(false);
        openedByMouse = false;
      }, CLOSE_DELAY);
    });
    // A mouse click on the label goes to the first page in the list. The label becomes a real
    // link to it, so the browser follows it (and Cmd/Ctrl-click opens a new tab); stopping the
    // event here keeps the theme's handler from cancelling it to open the list. Taps and the
    // keyboard are left to the theme, which opens the list. (Capture phase: runs first.)
    var first = menu.querySelector('a.dropdown-item[href]');
    var lastPointer = '';
    if (first) label.setAttribute('href', first.getAttribute('href'));
    item.addEventListener('pointerdown', function (e) { lastPointer = e.pointerType; }, true);
    item.addEventListener('click', function (e) {
      if (!first || folded() || !label.contains(e.target)) return;
      if (e.detail === 0 || lastPointer !== 'mouse') return; // keyboard or touch: open the list as before
      e.stopPropagation();
    }, true);
    // If something else closed it (a click elsewhere on the page), forget that the mouse opened it.
    document.addEventListener('click', function () {
      if (!menu.classList.contains('show')) openedByMouse = false;
    });
  });
})();
