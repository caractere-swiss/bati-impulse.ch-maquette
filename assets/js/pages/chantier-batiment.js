/* Ressources · bâtiment cliquable par chantier : une zone choisie s'allume en vert et ouvre sa légende.
   Sans JavaScript : toutes les légendes sont lues à la suite (les boutons sont masqués par le CSS). */
(function () {
  "use strict";
  var fig = document.querySelector("[data-chantier-bat]");
  if (!fig) return;
  var boutons = Array.prototype.slice.call(fig.querySelectorAll("button[data-z]"));
  var legendes = Array.prototype.slice.call(fig.querySelectorAll(".zone-legende"));
  var invite = fig.querySelector(".zone-invite");
  var zonesSvg = Array.prototype.slice.call(fig.querySelectorAll("svg [data-z]"));

  function choisir(z) {
    fig.setAttribute("data-actif", z || "aucun");
    boutons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-z") === z)); });
    legendes.forEach(function (l) { l.classList.toggle("est-ouverte", l.getAttribute("data-z") === z); });
    if (invite) invite.hidden = !!z;
  }
  boutons.forEach(function (b) {
    b.addEventListener("click", function () {
      var z = b.getAttribute("data-z");
      choisir(fig.getAttribute("data-actif") === z ? null : z);
    });
  });
  zonesSvg.forEach(function (g) {
    g.addEventListener("click", function () { choisir(g.getAttribute("data-z")); });
  });
  choisir(null);
})();
