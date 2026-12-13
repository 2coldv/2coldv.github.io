/* nav-ink.js: the thin blue line under the top menu.

   It rests under the link of the page you are on and glides to whichever link the
   pointer (or keyboard focus) is on, then back. A page inside a menu's folder, such
   as a project page under Projects, counts as that menu (_plugins/nav_section.rb).
   On a page outside the menu the line only shows while a link is pointed at. Nothing
   is drawn while the menu is folded into the phone button.
   Styles: ".nav-ink" in assets/css/custom.css. */
(function () {
  'use strict';

  var nav = document.getElementById('navbar');
  var list = nav && nav.querySelector('ul.navbar-nav');
  if (!list) return;

  var GAP = 2; // px between the bottom of the link text and the line

  var toggler = nav.querySelector('.navbar-toggler'); // the phone menu button
  var home = list.querySelector('li.nav-item.active'); // the current page's item, if it is in the menu
  var target = home;
  var ink = document.createElement('span');
  ink.className = 'nav-ink';
  ink.setAttribute('aria-hidden', 'true');
  nav.appendChild(ink);

  function folded() {
    return !!toggler && window.getComputedStyle(toggler).display !== 'none';
  }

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
})();
