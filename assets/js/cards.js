/* Home: the project cards. They drift by slowly, sideways, or down on a phone, and come to rest at the last one. On the way
   they ease to a stop under the pointer, and wait for a while after a touch or an arrow. While they drift the cards are
   shifted by transforms, which move by fractions of a pixel; a finger, a trackpad, the arrows and the keyboard get an
   ordinary scrolling row, at the same place. Readers who ask for less motion have only that row. */
(function () {
  "use strict";
  var row = document.querySelector(".pc"), b = document.querySelectorAll(".pc-b");
  if (!row || b.length < 2) return;
  var card = Array.prototype.slice.call(row.children), box = row.parentNode;
  var phone = window.matchMedia("(max-width: 720px)");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var START = 2000, HOLD = 5000; // the wait before they set off, and after a touch or an arrow, in ms
  var done = still || !("IntersectionObserver" in window); // true once the last card has been reached
  var free = false; // true while the cards drift, false while the row scrolls
  var x = 0, v = 0, end = 0, last = 0, frame = 0, timer = 0;
  var seen = false, over = false, held = false, width = window.innerWidth;

  function side() {
    return phone.matches ? "scrollTop" : "scrollLeft";
  }
  function step() {
    var a = card[0].getBoundingClientRect(), n = card[1].getBoundingClientRect();
    return phone.matches ? n.top - a.top : n.left - a.left;
  }
  function measure() {
    end = phone.matches ? row.scrollHeight - row.clientHeight : row.scrollWidth - row.clientWidth;
  }
  function mark() {
    var at = free ? x : row[side()];
    b[0].disabled = at < 4;
    b[1].disabled = at > end - 4;
  }
  function put(at) {
    card.forEach(function (c) {
      c.style.transform = at ? "translate3d(" + (phone.matches ? "0," + -at + "px" : -at + "px,0") + ",0)" : "";
    });
  }
  /* From drifting to scrolling, and back, without a visible change. */
  function grab() {
    cancelAnimationFrame(frame);
    frame = v = 0;
    if (!free) return;
    free = false;
    put(0);
    row[side()] = x;
    mark();
  }
  function release() {
    if (free) return;
    measure();
    x = row[side()];
    free = true;
    row.style.scrollSnapType = "none";
    row[side()] = 0;
    put(x);
  }
  function rest() {
    done = true;
    x = end;
    grab();
    row.style.scrollSnapType = "";
  }
  function tick(t) {
    var dt = Math.min(50, t - (last || t)), go = seen && !over && !held;
    last = t;
    v += ((go ? (phone.matches ? 30 : 70) : 0) - v) * (1 - Math.exp(-dt / 300)); // px per second
    v = Math.min(v, (end - x) * 1.6 + 3); // slows down before the last card
    if (!go && v < 1.5) {
      v = 0;
      x = Math.round(x);
    }
    x += (v * dt) / 1000;
    if (x > end - 0.4) return rest();
    put(x);
    mark();
    frame = go || v ? requestAnimationFrame(tick) : 0;
  }
  function run() {
    if (done || over || held || !seen) return;
    release();
    if (end < 4 || x > end - 4) return rest();
    if (!frame) {
      last = 0;
      frame = requestAnimationFrame(tick);
    }
  }
  function hold(ms) {
    if (done) return;
    held = true;
    clearTimeout(timer);
    timer = setTimeout(function () {
      held = false;
      run();
    }, ms > 0 ? ms : HOLD);
  }
  function take() {
    grab();
    hold();
  }

  measure();
  mark();
  [-1, 1].forEach(function (d, i) {
    b[i].addEventListener("click", function () {
      take();
      var s = step(), at = row[side()] / s, to = d < 0 ? Math.ceil(at - 0.1) - 1 : Math.floor(at + 0.1) + 1;
      row.scrollTo({ left: phone.matches ? 0 : to * s, top: phone.matches ? to * s : 0, behavior: still ? "auto" : "smooth" });
    });
  });
  row.addEventListener("scroll", function () {
    if (free) return;
    mark();
    hold();
  }, { passive: true });
  window.addEventListener("resize", function () {
    if (window.innerWidth !== width) {
      width = window.innerWidth;
      grab();
      hold();
    }
    if (!free) {
      measure();
      mark();
    }
  });
  if (done) return;

  row.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "mouse") take();
  });
  row.addEventListener("touchmove", hold, { passive: true });
  row.addEventListener("wheel", function (e) {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) take();
  }, { passive: true });
  box.addEventListener("pointerenter", function (e) {
    if (e.pointerType === "mouse") over = true;
  });
  box.addEventListener("pointerleave", function (e) {
    if (e.pointerType !== "mouse") return;
    over = false;
    run();
  });
  row.addEventListener("focusin", function (e) {
    if (!e.target.matches(":focus-visible")) return;
    over = true;
    grab();
    e.target.scrollIntoView({ block: "nearest", inline: "nearest" });
  });
  row.addEventListener("focusout", function () {
    over = box.matches(":hover");
    hold();
  });
  new IntersectionObserver(function (e) {
    var first = !seen && !free;
    seen = e[e.length - 1].intersectionRatio >= 0.35;
    if (seen && first && !held) hold(START);
    else run();
  }, { threshold: [0, 0.35] }).observe(row);
})();
