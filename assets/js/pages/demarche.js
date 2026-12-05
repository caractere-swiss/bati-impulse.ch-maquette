/* Page « Notre démarche » : un état du dessin par étape, posé par la bande médiane de l'écran.
   Sans bibliothèque. Mouvement réduit ou navigateur ancien : l'état final est montré tout de suite. */
(function () {
  "use strict";
  var scene = document.querySelector(".demarche__scene");
  var etapes = Array.prototype.slice.call(document.querySelectorAll(".demarche__etape"));
  if (!scene || !etapes.length) return;
  var points = scene.querySelectorAll(".demarche__points a");

  function activer(n) {
    scene.setAttribute("data-etape", n);
    etapes.forEach(function (el) { el.classList.toggle("est-active", el.getAttribute("data-etape") === String(n)); });
    points.forEach(function (a, i) {
      if (i + 1 === Number(n)) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current");
    });
  }

  var reduit = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  if ((reduit && reduit.matches) || !("IntersectionObserver" in window)) { activer(etapes.length); return; }

  var obs = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (e) { if (e.isIntersecting) activer(e.target.getAttribute("data-etape")); });
  }, { rootMargin: "-45% 0px -45% 0px", threshold: 0 });
  etapes.forEach(function (el) { obs.observe(el); });
  activer(1);
})();
