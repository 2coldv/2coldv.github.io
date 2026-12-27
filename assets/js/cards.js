/* Home: the project cards slide sideways, one card at a time, by the two buttons, a trackpad or a finger. */
(function () {
  "use strict";
  var row = document.querySelector(".pc"), b = document.querySelectorAll(".pc-b");
  if (!row || b.length < 2) return;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function step() { return row.children[1].offsetLeft - row.children[0].offsetLeft; }
  function mark() {
    var end = row.scrollWidth - row.clientWidth;
    b[0].disabled = row.scrollLeft < 4;
    b[1].disabled = row.scrollLeft > end - 4;
  }
  [-1, 1].forEach(function (d, i) {
    b[i].addEventListener("click", function () { row.scrollBy({ left: d * step(), behavior: still ? "auto" : "smooth" }); });
  });
  row.addEventListener("scroll", mark, { passive: true });
  window.addEventListener("resize", mark);
  mark();
})();
