// Visitor counter (GoatCounter, site code "chanseunglee"): the counter the earlier one-page site used, so the number carries on.
// Every page reports as "/", as that site did, so a visitor counts once however many pages they open.
// The number goes in the footer after the copyright line; if the counter cannot be reached the footer stays as it is.
(function () {
  var base = "https://chanseunglee.goatcounter.com";
  window.goatcounter = { path: "/", title: "Chanseung Lee" };
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://gc.zgo.at/count.js";
  s.setAttribute("data-goatcounter", base + "/count");
  document.head.appendChild(s);

  if (!window.fetch) return;
  fetch(base + "/counter/TOTAL.json")
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d || d.count == null) return;
      var box = document.querySelector("footer[role='contentinfo'] .container");
      if (!box || box.querySelector(".ft-visits")) return;
      // "© Copyright 2026 Chanseung Lee." becomes "© Copyright 2026 Chanseung Lee · 1,234 visitors"
      var last = box.lastChild;
      if (last && last.nodeType === 3) last.nodeValue = last.nodeValue.replace(/\.?\s*$/, "");
      var span = document.createElement("span");
      span.className = "ft-visits";
      span.textContent = " · " + d.count + " visitors";
      box.appendChild(span);
    })
    .catch(function () {});
})();
