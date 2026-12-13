/* wave-lines.js: on Home, the divider under the introduction moves like a plucked string.
   Decoration only.

   The straight rule above the first section heading is replaced by a few thin lines,
   held at both ends of the text column. They are scaled copies of one slowly changing
   waveform, so they open and close a little. The pointer pushes nearby lines aside;
   the bend then travels along each line and dies out.

   Wide screens only: on phones (the site's phone layout, up to 576px) the straight rule
   stays and nothing moves.

   Loaded only on pages with "wave_lines: true" in their front matter
   (see _plugins/custom_css.rb). Styles: ".wave-lines" in assets/css/custom.css. */
(function () {
  'use strict';

  var heading = document.querySelector('.post article h2'); // the rule is this heading's top border
  if (!heading || !document.querySelector('.post .profile') || !window.requestAnimationFrame) return;

  var LINES = 5;             // number of lines
  var HALF = 11;             // px, how far the outer lines swing from the rule at most
  var STRENGTH = 0.3;        // opacity of the outer lines; inner ones are lighter
  var COLOR = '31, 95, 209'; // the site's blue, as r, g, b
  var STEP = 10;             // px between the points a line is drawn through
  var SPEED = 460;           // px/s, how fast a bend travels along a line
  var SPRING = 9;            // 1/s², pull of a line back to its place
  var DAMPING = 2.4;         // 1/s, how quickly a bend dies out
  var PUSH = 900;            // px/s², how hard the pointer pushes a line
  var DRAG = 6;              // 1/s, how much a moving pointer carries a line along
  var REACH_X = 110;         // px, how far along a line the pointer is felt
  var REACH_Y = 26;          // px, how far above and below

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var phone = window.matchMedia('(max-width: 576px)'); // same limit as the phone layout in custom.css
  var canvas = document.createElement('canvas');
  canvas.className = 'wave-lines';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(canvas, document.body.firstChild);
  var ctx = canvas.getContext('2d');
  heading.classList.add('wave-rule'); // hides the straight rule; the lines take its place

  var width = 0, top = 0, height = 128;       // the canvas, in page coordinates
  var x0 = 0, x1 = 0, centerY = 0, half = 0;  // where the lines run and how far they swing
  var points = 0, dx = STEP, lambda = 0;
  var u = [], v = [];   // per line: how far each point is bent, and how fast it moves
  var pointer = {x: 0, y: 0, vy: 0, active: false, last: 0};
  var running = false, visible = true, lastTime = 0, time = 40, frames = 0;

  function measure() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rule = heading.getBoundingClientRect();
    width = document.documentElement.clientWidth;
    x0 = rule.left; x1 = rule.right;
    centerY = rule.top + window.scrollY + 0.5;
    half = Math.min(HALF, (x1 - x0) * 0.03);
    lambda = (x1 - x0) * 0.8;
    top = Math.round(centerY - height / 2);
    canvas.style.top = top + 'px';
    canvas.style.height = height + 'px';
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, -top * dpr);
    var count = Math.max(8, Math.round((x1 - x0) / STEP) + 1);
    dx = (x1 - x0) / (count - 1);
    if (count !== points) { // a new width: start from unbent lines
      points = count;
      u = []; v = [];
      for (var i = 0; i < LINES; i++) {
        u.push(new Float32Array(points));
        v.push(new Float32Array(points));
      }
    }
  }
  // Has the rule moved since it was measured? Anything above it can shift it:
  // the photo or a font arriving, the links moving under the photo on phones.
  function ruleMoved() {
    var rule = heading.getBoundingClientRect();
    return Math.abs(rule.top + window.scrollY + 0.5 - centerY) > 0.5 ||
      Math.abs(rule.left - x0) > 0.5 || Math.abs(rule.right - x1) > 0.5 ||
      document.documentElement.clientWidth !== width;
  }

  // The shared waveform, between -1 and 1: a long swell plus a shorter one
  // drifting the other way, so the shape never quite repeats.
  function swell(x, t) {
    var k = (2 * Math.PI) / lambda;
    return 0.72 * Math.sin(k * x - 0.1 * t + 0.6) + 0.28 * Math.sin(1.9 * k * x + 0.07 * t + 2.1);
  }
  // The same waves a quarter turn on: keeps the lines slightly apart where the swell is zero.
  function quarter(x, t) {
    var k = (2 * Math.PI) / lambda;
    return 0.72 * Math.cos(k * x - 0.1 * t + 0.6) + 0.28 * Math.cos(1.9 * k * x + 0.07 * t + 2.1);
  }
  // Where line i rests at x, before any bend. s runs from -1 (one outer line) to 1 (the other).
  // "hold" is 0 at both ends and 1 in the middle, so the lines meet the ends of the rule exactly.
  function rest(i, x, t) {
    var s = (i / (LINES - 1)) * 2 - 1;
    var hold = Math.pow(Math.max(0, Math.sin((Math.PI * (x - x0)) / (x1 - x0))), 0.85);
    return centerY + half * s * hold * (swell(x, t) + 0.25 * quarter(x, t));
  }

  function step(h, t) {
    var c2 = (SPEED * SPEED) / (dx * dx);
    var j0 = 0, j1 = -1;
    if (pointer.active) {
      j0 = Math.max(1, Math.floor((pointer.x - 3 * REACH_X - x0) / dx));
      j1 = Math.min(points - 2, Math.ceil((pointer.x + 3 * REACH_X - x0) / dx));
    }
    for (var i = 0; i < LINES; i++) {
      var ui = u[i], vi = v[i];
      for (var j = 1; j < points - 1; j++) {
        var a = c2 * (ui[j - 1] - 2 * ui[j] + ui[j + 1]) - SPRING * ui[j] - DAMPING * vi[j];
        if (j >= j0 && j <= j1) {
          var x = x0 + j * dx;
          var d = rest(i, x, t) + ui[j] - pointer.y;
          var ax = x - pointer.x;
          var near = Math.exp(-(ax * ax) / (2 * REACH_X * REACH_X) - (d * d) / (2 * REACH_Y * REACH_Y));
          a += PUSH * near * (d / (Math.abs(d) + 8)) + DRAG * near * (pointer.vy - vi[j]);
        }
        vi[j] += a * h;
      }
      for (var m = 1; m < points - 1; m++) ui[m] += vi[m] * h;
    }
  }

  function draw(t) {
    ctx.clearRect(0, top, width, height);
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    for (var i = 0; i < LINES; i++) {
      var s = (i / (LINES - 1)) * 2 - 1;
      ctx.strokeStyle = 'rgba(' + COLOR + ', ' + (STRENGTH * (0.6 + 0.4 * Math.abs(s))).toFixed(3) + ')';
      ctx.beginPath();
      var px = x0, py = rest(i, x0, t) + u[i][0];
      ctx.moveTo(px, py);
      for (var j = 1; j < points; j++) {
        var x = x0 + j * dx, y = rest(i, x, t) + u[i][j];
        ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2); // smooth through the midpoints
        px = x; py = y;
      }
      ctx.lineTo(px, py);
      ctx.stroke();
    }
  }

  function frame(now) {
    if (!running) return;
    var dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
    lastTime = now;
    time += dt;
    pointer.vy *= Math.exp(-8 * dt); // once the pointer stops, it only pushes; it no longer carries the line along
    var steps = Math.max(1, Math.min(6, Math.round(dt * 120)));
    for (var n = 0; n < steps; n++) step(dt / steps, time);
    if (++frames % 30 === 0 && ruleMoved()) measure(); // follow the rule if the page shifts
    draw(time);
    window.requestAnimationFrame(frame);
  }
  function start() {
    if (running || reduceMotion || phone.matches || !visible || document.hidden) return;
    running = true;
    lastTime = performance.now();
    window.requestAnimationFrame(frame);
  }
  function stop() { running = false; }

  function onMove(e) {
    var y = e.clientY + window.scrollY;
    var now = performance.now();
    var dt = Math.max(8, now - pointer.last) / 1000;
    if (pointer.active) pointer.vy = 0.6 * pointer.vy + 0.4 * Math.max(-900, Math.min(900, (y - pointer.y) / dt));
    pointer.x = e.clientX; pointer.y = y; pointer.last = now;
    pointer.active = !phone.matches && Math.abs(y - centerY) < half + 4 * REACH_Y;
  }
  function onLeave() { pointer.active = false; pointer.vy = 0; }

  function refresh() {
    if (phone.matches) return; // nothing is shown on phones
    measure();
    draw(time);
  }

  refresh();

  // With "reduce motion" on, the lines are drawn once and stay still.
  if (!reduceMotion) {
    window.addEventListener('pointermove', onMove, {passive: true});
    window.addEventListener('pointerdown', onMove, {passive: true});
    window.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') onLeave(); }, {passive: true});
    window.addEventListener('pointercancel', onLeave, {passive: true});
    document.documentElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) start(); else stop();
      }).observe(canvas);
    }
    start();
  }

  // Follow the rule when the page changes size. While the lines are moving, frame() also
  // checks its position twice a second; these cover the still (reduced-motion) case.
  var refreshTimer = 0;
  function refreshSoon() {
    window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(function () { if (ruleMoved()) refresh(); }, 120);
  }
  window.addEventListener('resize', refreshSoon);
  // Crossing the phone limit, e.g. a window dragged narrower or a tablet turned.
  phone.addEventListener('change', function () {
    if (phone.matches) stop(); else { refresh(); start(); }
  });
  window.addEventListener('load', function () { refreshSoon(); window.setTimeout(refreshSoon, 1500); });
  if ('ResizeObserver' in window) new ResizeObserver(refreshSoon).observe(document.body);
})();
