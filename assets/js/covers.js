/* Brings the project covers to life. A cover plays once when it first comes into view, and again under the pointer.
   QFC and InGaP: the wave packet drawn on the left travels into the chip, changes color along the waveguide and comes
   out as the packet drawn on the right. FinFET: the radiation tracks light up as particles arrive.
   All coordinates are those of the 1200 x 750 cover pictures; the packets are fitted to the drawn curves. */
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var SLOPE = Math.tan(Math.PI / 6);
  var X0 = 380.5; // where the light enters the chip
  var X1 = 819; // where it leaves
  var UP = [0, -1]; // polarization normal to the chip
  var FLAT = [-Math.cos(Math.PI / 6), -0.5]; // polarization in the plane of the chip

  var COVERS = {
    // periodically poled, x-cut: both photons are TE, so both fields swing in the plane of the chip; the periods keep 780 : 1300
    qfc: {
      y0: 471.8,
      stops: [[255, 84, 92], [255, 110, 84], [255, 168, 62], [255, 190, 78]],
      a: { x: 211.8, period: 32, width: 44.5, phase: 0, height: 62, dir: FLAT, color: "255,84,92", core: "255,190,190" },
      b: { x: 988.2, period: 53.333, width: 44.5, phase: 0, height: 62, dir: FLAT, color: "250,176,58", core: "255,228,170" }
    },
    ingap: {
      y0: 516.6,
      stops: [[255, 84, 96], [246, 74, 214], [96, 92, 255], [72, 208, 246]],
      a: { x: 211.82, period: 49.57, width: 44.48, phase: -0.01, height: 64.84, dir: FLAT, color: "255,84,96", core: "255,190,190" },
      b: { x: 987.88, period: 24.77, width: 44.18, phase: 3.13, height: 64.4, dir: UP, color: "82,206,240", core: "196,246,255" }
    },
    "finfet-tid": {
      tracks: [
        [1125, 93, 864, 289, 0],
        [1185, 236, 970, 396, 0.16],
        [1032, 187, 860, 316, 0.34],
        [1105, 306, 870, 482, 0.5]
      ]
    }
  };

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smooth(v) { v = clamp(v); return v * v * (3 - 2 * v); }

  /* Position along the path: sets off gently, crosses at a steady speed, settles gently. */
  function travel(t) {
    var r = 0.16, v = 1 / (1 - r);
    if (t < r) return (v * t * t) / (2 * r);
    if (t > 1 - r) return 1 - (v * (1 - t) * (1 - t)) / (2 * r);
    return v * (t - r / 2);
  }

  function stroke(g, w, style, blur, glow) {
    g.lineWidth = w; g.strokeStyle = style; g.shadowBlur = blur; g.shadowColor = glow || "transparent"; g.stroke();
  }

  function packet(g, p, y0, center, from, to, edge) {
    var x, e, first = true;
    if (to - from < 2) return;
    g.beginPath();
    for (x = from; x <= to; x += 1) {
      e = (x - center) / p.width;
      e = p.height * Math.exp((-e * e) / 2) * Math.sin((2 * Math.PI * (x - center)) / p.period + p.phase);
      e *= smooth(Math.abs(x - edge) / 34);
      var X = x + e * p.dir[0], Y = y0 - (x - X0) * SLOPE + e * p.dir[1];
      if (first) { g.moveTo(X, Y); first = false; } else g.lineTo(X, Y);
    }
    stroke(g, 5, "rgba(" + p.color + ",.95)", 14 * g.scaleNow, "rgba(" + p.color + ",.8)");
    stroke(g, 1.8, "rgba(" + p.core + ",.9)", 0);
  }

  function mix(stops, t) {
    var f = clamp(t) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(f)), a = stops[i], b = stops[i + 1];
    return [0, 1, 2].map(function (k) { return Math.round(a[k] + (b[k] - a[k]) * (f - i)); }).join(",");
  }

  /* Inside the waveguide: a bright stretch of the guided light, in the color it has reached there. */
  function guided(g, c, center) {
    var a = Math.max(X0, center - 120), b = Math.min(X1, center + 120), i, n = 16;
    if (b - a < 1) return;
    var y = function (x) { return c.y0 - (x - X0) * SLOPE; };
    var fill = function (peak, white) {
      var l = g.createLinearGradient(a, y(a), b, y(b));
      for (i = 0; i <= n; i++) {
        var x = a + ((b - a) * i) / n, e = (x - center) / 44;
        l.addColorStop(i / n, "rgba(" + (white ? "255,255,255" : mix(c.stops, (x - X0) / (X1 - X0))) + "," + (peak * Math.exp((-e * e) / 2)).toFixed(3) + ")");
      }
      return l;
    };
    g.save();
    g.globalCompositeOperation = "lighter";
    g.beginPath(); g.moveTo(a, y(a)); g.lineTo(b, y(b));
    stroke(g, 34, fill(0.16), 0); stroke(g, 20, fill(0.28), 0); stroke(g, 9, fill(0.7), 0); stroke(g, 3.5, fill(0.95, true), 0);
    g.restore();
  }

  function drawLight(g, c, t) {
    var x = c.a.x + (c.b.x - c.a.x) * travel(t);
    packet(g, c.a, c.y0, x, Math.max(47, x - 165), Math.min(X0, x + 170), X0);
    guided(g, c, x);
    packet(g, c.b, c.y0, x, Math.max(X1, x - 169), x + 149, X1);
  }

  function drawTracks(g, c, t) {
    g.save();
    g.globalCompositeOperation = "lighter";
    g.lineCap = "round";
    c.tracks.forEach(function (k) {
      var u = clamp((t - k[4]) / 0.34), after = clamp((t - k[4] - 0.34) / 0.16);
      if (u <= 0 || after >= 1) return;
      var hx = k[0] + (k[2] - k[0]) * u, hy = k[1] + (k[3] - k[1]) * u, w = Math.max(0, u - 0.4);
      if (u < 1) {
        var tx = k[0] + (k[2] - k[0]) * w, ty = k[1] + (k[3] - k[1]) * w, l = g.createLinearGradient(tx, ty, hx, hy);
        l.addColorStop(0, "rgba(206,190,255,0)"); l.addColorStop(1, "rgba(236,228,255,1)");
        g.beginPath(); g.moveTo(tx, ty); g.lineTo(hx, hy); stroke(g, 5, l, 10 * g.scaleNow, "rgba(190,170,255,.9)");
      } else {
        var r = 8 + 22 * after, f = g.createRadialGradient(hx, hy, 0, hx, hy, r);
        f.addColorStop(0, "rgba(255,255,255," + (1 - after) + ")"); f.addColorStop(1, "rgba(190,170,255,0)");
        g.fillStyle = f; g.beginPath(); g.arc(hx, hy, r, 0, 7); g.fill();
      }
    });
    g.restore();
  }

  function setup(link) {
    var m = /projects\/([\w-]+)\//.exec(link.getAttribute("href") || ""), name = m && m[1], c = COVERS[name], img = link.querySelector("img");
    if (!c || !img) return null;
    var canvas = document.createElement("canvas"), g = canvas.getContext("2d"), stage = null, busy = false;
    canvas.setAttribute("aria-hidden", "true");
    link.appendChild(canvas);
    if (c.y0) {
      stage = new Image();
      stage.src = link.getAttribute("data-stage") || "/assets/img/project-" + name + "-stage.webp";
    }
    function frame(t) {
      var w = canvas.width, h = canvas.height, s = Math.max(w / 1200, h / 750);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, w, h);
      g.setTransform(s, 0, 0, s, (w - 1200 * s) / 2, (h - 750 * s) / 2);
      g.scaleNow = s; // shadows ignore the transform
      g.lineCap = "round"; g.lineJoin = "round";
      if (stage) { g.drawImage(stage, 0, 0, 1200, 750); drawLight(g, c, t); } else drawTracks(g, c, t);
    }
    function play() {
      if (busy || (stage && !(stage.complete && stage.naturalWidth))) return;
      busy = true;
      var r = Math.min(2, window.devicePixelRatio || 1), start = 0, span = stage ? 2800 : 2300;
      canvas.width = Math.round(canvas.clientWidth * r); canvas.height = Math.round(canvas.clientHeight * r);
      frame(0);
      canvas.classList.add("on");
      window.requestAnimationFrame(function step(now) {
        start = start || now;
        var t = clamp((now - start) / span);
        frame(t);
        if (t < 1) window.requestAnimationFrame(step);
        else { canvas.classList.remove("on"); window.setTimeout(function () { busy = false; }, 380); }
      });
    }
    var card = link.closest(".pc-i, .pj-row") || link;
    card.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") play(); });
    link.addEventListener("focus", play);
    return { link: link, play: play, ready: function (f) { if (!stage || stage.complete) f(); else stage.addEventListener("load", f); } };
  }

  var covers = Array.prototype.map.call(document.querySelectorAll(".pj-imglink"), setup).filter(Boolean);
  if (!covers.length || !("IntersectionObserver" in window)) return;
  var queue = 0;
  var seen = new IntersectionObserver(function (list) {
    list.forEach(function (e) {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      var c = covers.filter(function (k) { return k.link === e.target; })[0], wait = 500 + 550 * queue++;
      c.ready(function () { window.setTimeout(function () { queue--; c.play(); }, wait); });
    });
  }, { threshold: 0.8 });
  covers.forEach(function (c) { seen.observe(c.link); });
})();
