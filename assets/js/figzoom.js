// Figures on phones: tap a figure to open it at its desktop size in a full-screen view that can be panned.
// The enlarged view is this same page in a wide frame, showing only that figure, so it is drawn exactly as on a computer.
(function () {
  var SELECTOR = ".post .pf, .post .cf, .post .ds-fig, .post .sv-fig, .post .lg .rp-figs, .post .ap-qo";
  var figures = Array.prototype.slice.call(document.querySelectorAll(SELECTOR));
  if (!figures.length) return;
  var root = document.documentElement;

  // Inside the frame: keep only the requested figure.
  var asked = /[?&]figzoom=(\d+)/.exec(location.search);
  if (asked) {
    var target = figures[parseInt(asked[1], 10)];
    if (!target) return;
    root.classList.add("fz-frame");
    target.classList.add("fz-target");
    for (var el = target.parentElement; el && el !== root; el = el.parentElement) el.classList.add("fz-path");
    return;
  }

  var phone = window.matchMedia("(max-width: 767px)");
  var overlay = null;

  function close() {
    if (!overlay) return;
    overlay.remove();
    overlay = null;
    root.classList.remove("fz-lock");
  }

  function open(index) {
    if (overlay) return;
    overlay = document.createElement("div");
    overlay.className = "fz-ov";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Enlarged figure");
    overlay.innerHTML =
      '<div class="fz-bar"><span>Swipe to move around, pinch to zoom</span>' +
      '<button type="button" class="fz-close" aria-label="Close"><svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button></div>' +
      '<div class="fz-scroll"><iframe title="Enlarged figure" scrolling="no"></iframe></div>';
    var frame = overlay.querySelector("iframe");
    function fit() {
      try {
        var t = frame.contentDocument.querySelector(".fz-target");
        if (t) frame.style.height = Math.ceil(t.getBoundingClientRect().bottom + 24) + "px";
      } catch (e) {}
      frame.style.opacity = "1";
    }
    frame.addEventListener("load", function () {
      fit();
      setTimeout(fit, 700);
    });
    frame.src = location.pathname + "?figzoom=" + index;
    overlay.querySelector(".fz-close").addEventListener("click", function () {
      history.back();
    });
    document.body.appendChild(overlay);
    root.classList.add("fz-lock");
    history.pushState({ figzoom: index }, "");
  }

  window.addEventListener("popstate", close);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && overlay) history.back();
  });

  figures.forEach(function (figure, index) {
    figure.classList.add("fz-able");
    var button = document.createElement("button");
    button.type = "button";
    button.className = "fz-btn";
    button.setAttribute("aria-label", "Enlarge figure");
    button.innerHTML = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14M7 5v4M5 7h4"/></svg><span>Enlarge</span>';
    figure.insertBefore(button, figure.firstChild);
    figure.addEventListener("click", function (e) {
      if (!phone.matches || e.target.closest("a")) return;
      open(index);
    });
  });
})();
