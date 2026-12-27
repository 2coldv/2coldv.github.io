/* Home: the project cards slide one card at a time, by the buttons, a trackpad or a finger: sideways, or down on a phone. */
(function () {
  "use strict";
  var row = document.querySelector(".pc"), b = document.querySelectorAll(".pc-b");
  if (!row || b.length < 2) return;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var phone = window.matchMedia("(max-width: 720px)");
  function step() {
    var a = row.children[0], n = row.children[1];
    return phone.matches ? n.offsetTop - a.offsetTop : n.offsetLeft - a.offsetLeft;
  }
  function mark() {
    var at = phone.matches ? row.scrollTop : row.scrollLeft;
    var end = phone.matches ? row.scrollHeight - row.clientHeight : row.scrollWidth - row.clientWidth;
    b[0].disabled = at < 4;
    b[1].disabled = at > end - 4;
  }
  [-1, 1].forEach(function (d, i) {
    b[i].addEventListener("click", function () {
      row.scrollBy({ left: phone.matches ? 0 : d * step(), top: phone.matches ? d * step() : 0, behavior: still ? "auto" : "smooth" });
    });
  });
  row.addEventListener("scroll", mark, { passive: true });
  window.addEventListener("resize", mark);
  mark();
})();
