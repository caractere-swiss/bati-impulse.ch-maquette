/* Page « Notre démarche » : un état du dessin par étape, posé par la bande médiane de l'écran.
   Chaque zone du bâtiment est un lien vers son étape : le clic, Entrée ou Espace rend l'étape active,
   l'amène à l'écran et joue l'animation de la zone.
   Sans bibliothèque. Mouvement réduit ou navigateur ancien : l'état final est montré tout de suite,
   rien ne bouge, les zones restent des liens. */
(function () {
  "use strict";
  var scene = document.querySelector(".demarche__scene");
  var etapes = Array.prototype.slice.call(document.querySelectorAll(".demarche__etape"));
  if (!scene || !etapes.length) return;
  var points = scene.querySelectorAll(".demarche__points a");
  var zones = Array.prototype.slice.call(scene.querySelectorAll(".zone"));
  var reduit = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  var fige = !!(reduit && reduit.matches) || !("IntersectionObserver" in window);
  var courante = null;

  function marquer(n) {
    etapes.forEach(function (el) { el.classList.toggle("est-active", el.getAttribute("data-etape") === n); });
    Array.prototype.forEach.call(points, function (a, i) {
      if (i + 1 === Number(n)) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current");
    });
  }

  /* Rejoue l'animation des zones liées à l'étape n : la classe est retirée, le rendu forcé, la classe reposée. */
  function jouer(n) {
    zones.forEach(function (z) {
      z.classList.remove("est-jouee");
      if (fige || z.getAttribute("data-etape") !== n) return;
      void z.getBoundingClientRect();
      z.classList.add("est-jouee");
    });
  }

  function activer(n, rejouer) {
    n = String(n);
    var change = n !== courante;
    courante = n;
    if (!fige) scene.setAttribute("data-etape", n);
    marquer(n);
    if (change || rejouer) jouer(n);
  }

  zones.forEach(function (z) {
    var n = z.getAttribute("data-etape");
    /* Clic ou Entrée : le lien interne fait défiler, on pose seulement l'état. */
    z.addEventListener("click", function () { activer(n, true); });
    /* Espace : un lien ne l'entend pas de lui-même, on fait le même trajet à la main. */
    z.addEventListener("keydown", function (e) {
      if (e.key !== " " && e.key !== "Spacebar") return;
      e.preventDefault();
      var cible = document.getElementById("etape-" + n);
      if (!cible) return;
      activer(n, true);
      cible.scrollIntoView();
      if (window.history && history.replaceState) history.replaceState(null, "", "#etape-" + n);
    });
  });

  if (fige) { scene.setAttribute("data-etape", etapes.length); marquer(String(etapes.length)); return; }

  /* Bande d'observation. Dessin à côté du texte (grand écran, téléphone couché) : la bande médiane.
     Dessin collant au-dessus du texte : il couvre le haut, la ligne se place donc au quart de la hauteur
     restante sous le dessin, là où l'étape se lit. */
  var obs = null;
  function observer() {
    if (obs) obs.disconnect();
    var marge = "-45% 0px -45% 0px";
    var empile = etapes[0].getBoundingClientRect().left < scene.getBoundingClientRect().right;
    if (empile) {
      var vh = window.innerHeight;
      var bas = Math.min(scene.getBoundingClientRect().height + (parseFloat(getComputedStyle(scene).top) || 0), vh * .7);
      var ligne = Math.round(bas + (vh - bas) * .25);
      marge = "-" + ligne + "px 0px -" + Math.max(0, vh - ligne - 2) + "px 0px";
    }
    obs = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) { if (e.isIntersecting) activer(e.target.getAttribute("data-etape")); });
    }, { rootMargin: marge, threshold: 0 });
    etapes.forEach(function (el) { obs.observe(el); });
  }
  var attente = null;
  window.addEventListener("resize", function () { clearTimeout(attente); attente = setTimeout(observer, 150); });
  observer();
  activer(1);
})();
