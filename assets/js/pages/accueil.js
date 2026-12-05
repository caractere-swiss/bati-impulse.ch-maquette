/* ==========================================================================
   Bâti Impulse · accueil (index.html)
   1. Pastilles du dessin du héros : mise en valeur de la zone au survol et au focus.
   (Le paramètre ?curseur=crayon / ?curseur=normal est géré par main.js sur toutes les pages.)
   Chargé avec defer après main.js.
   ========================================================================== */
(function () {
  "use strict";

  function zones() {
    var cadre = document.querySelector("[data-hero-dessin]");
    if (!cadre) return;
    var svg = cadre.querySelector(".hero-svg");
    if (!svg) return;
    var classes = ["z-tout", "z-enveloppe", "z-fenetres", "z-socle"];
    function vider() { classes.forEach(function (c) { svg.classList.remove(c); }); }
    Array.prototype.forEach.call(cadre.querySelectorAll("[data-zone]"), function (a) {
      var c = "z-" + a.getAttribute("data-zone");
      function allumer() { vider(); svg.classList.add(c); }
      a.addEventListener("mouseenter", allumer);
      a.addEventListener("focus", allumer);
      a.addEventListener("mouseleave", vider);
      a.addEventListener("blur", vider);
    });
  }

  function init() { zones(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
