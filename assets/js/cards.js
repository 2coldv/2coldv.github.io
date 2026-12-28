/* Home: the project cards. They drift by slowly and without end, sideways, or down on a phone. They ease to a stop under
   the pointer, and wait for a while after a touch or an arrow. While they drift the cards are shifted by transforms, which
   move by fractions of a pixel; a finger, a trackpad or the keyboard gets an ordinary scrolling row, at the same place.
   Readers who ask for less motion have that row from the start. */
(function () {
  "use strict";
  var row = document.querySelector(".pc"), b = document.querySelectorAll(".pc-b");
  if (!row || b.length < 2) return;
  var card = Array.prototype.slice.call(row.children), N = card.length;
  var phone = window.matchMedia("(max-width: 720px)");
  var first = 0; // the card that stands first now

  function side() {
    return phone.matches ? "scrollTop" : "scrollLeft";
  }
  function step() {
    var a = card[first].getBoundingClientRect(), n = card[(first + 1) % N].getBoundingClientRect();
    return phone.matches ? n.top - a.top : n.left - a.left;
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
    var mark = function () {
      var end = phone.matches ? row.scrollHeight - row.clientHeight : row.scrollWidth - row.clientWidth;
      b[0].disabled = row[side()] < 4;
      b[1].disabled = row[side()] > end - 4;
    };
    [-1, 1].forEach(function (d, i) {
      b[i].addEventListener("click", function () {
        row[side()] += d * step();
      });
    });
    row.addEventListener("scroll", mark, { passive: true });
    window.addEventListener("resize", mark);
    mark();
    return;
  }

  var HOLD = 5000; // the wait after a touch or an arrow, in ms
  var x = 0, v = 0, last = 0, frame = 0, timer = 0, glide = null;
  var free = true; // false while the reader scrolls the row
  var seen = false, over = false, held = false, width = window.innerWidth;

  function put() {
    card.forEach(function (c) {
      c.style.transform = x ? "translate3d(" + (phone.matches ? "0," + -x + "px" : -x + "px,0") + ",0)" : "";
    });
  }
  function turn(n) {
    first = (first + n + N) % N;
    card.forEach(function (c, i) {
      c.style.order = (i - first + N) % N;
    });
  }
  /* Cards that have left go to the end of the row, so that it never runs out. */
  function wrap(s) {
    while (x > s - 0.01) {
      turn(1);
      x -= s;
    }
  }
  function grab() {
    glide = null;
    v = 0;
    if (!free) return;
    free = false;
    var at = x;
    x = 0;
    put();
    row[side()] = at;
  }
  function release() {
    if (free) return;
    free = true;
    x = row[side()];
    wrap(step());
    row[side()] = 0;
    put();
  }
  function tick(t) {
    var dt = Math.min(50, t - (last || t)), s = step(), k;
    last = t;
    if (glide) {
      glide.t += dt;
      k = Math.min(1, glide.t / 650);
      x = glide.from + (glide.to - glide.from) * (0.5 - Math.cos(Math.PI * k) / 2);
      if (k === 1) glide = null;
    } else {
      k = seen && !over && !held ? (phone.matches ? 30 : 70) : 0; // px per second
      v += (k - v) * (1 - Math.exp(-dt / 300));
      if (!k && v < 1.5) {
        v = 0;
        x = Math.round(x);
      }
      x += (v * dt) / 1000;
    }
    if (!glide) wrap(s);
    put();
    frame = glide || v || k ? requestAnimationFrame(tick) : 0;
  }
  function run() {
    if (!free && (over || held || !seen)) return;
    release();
    if (!frame) {
      last = 0;
      frame = requestAnimationFrame(tick);
    }
  }
  function hold() {
    held = true;
    clearTimeout(timer);
    timer = setTimeout(function () {
      held = false;
      run();
    }, HOLD);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  function take() {
    stop();
    grab();
    hold();
  }

  row.style.scrollSnapType = "none";
  row.style.overflowAnchor = "none";
  b[0].disabled = b[1].disabled = false;
  [-1, 1].forEach(function (d, i) {
    b[i].addEventListener("click", function () {
      release();
      hold();
      var s = step(), to;
      if (glide) to = glide.to + d * s; // pressed again on the way
      else to = x > s / 2 ? s + d * s : d * s;
      if (to < 0) {
        turn(-1);
        x += s;
        to += s;
      } else if (to > s && x >= s) {
        turn(1);
        x -= s;
        to -= s;
      }
      glide = { from: x, to: Math.min(to, 2 * s), t: 0 };
      v = 0;
      if (!frame) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    });
  });

  row.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "mouse") take();
  });
  row.addEventListener("touchmove", hold, { passive: true });
  row.addEventListener("scroll", function () {
    if (!free) hold();
  }, { passive: true });
  row.addEventListener("wheel", function (e) {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) take();
  }, { passive: true });
  var box = row.parentNode;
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
    stop();
    grab();
    e.target.scrollIntoView({ block: "nearest", inline: "nearest" });
  });
  row.addEventListener("focusout", function () {
    over = box.matches(":hover");
    hold();
  });
  window.addEventListener("resize", function () {
    if (window.innerWidth === width) return;
    width = window.innerWidth;
    stop();
    glide = null;
    x = v = 0;
    put();
    row.scrollTop = row.scrollLeft = 0;
    free = true;
    run();
  });
  new IntersectionObserver(function (e) {
    seen = e[e.length - 1].intersectionRatio >= 0.35;
    if (seen) run();
  }, { threshold: [0, 0.35] }).observe(row);
})();
