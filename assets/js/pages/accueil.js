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

  /* ------------------------------------------------------------------
     « Résultats » : échelle CECB interactive (clic, clavier, glissement du repère),
     barres et chiffres qui suivent la classe choisie. Sans JavaScript, l'état
     affiché est celui de la classe E (écrit dans le HTML).
     ------------------------------------------------------------------ */
  function resultats() {
    var sec = document.getElementById("resultats");
    if (!sec) return;
    var racine = sec.querySelector("[data-res]");
    var echelle = sec.querySelector("[data-res-echelle]");
    var repere = sec.querySelector("[data-res-repere]");
    if (!racine || !echelle || !repere) return;
    var reduit = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var ordre = ["A", "B", "C", "D", "E", "F", "G"];
    var conso = { A: 35, B: 55, C: 80, D: 110, E: 140, F: 175, G: 210 };
    var lignes = {};
    Array.prototype.forEach.call(sec.querySelectorAll(".res-rung"), function (b) { lignes[b.getAttribute("data-classe")] = b; });
    var el = {
      titre: document.getElementById("res-titre-classe"),
      legende: document.getElementById("res-legende-apres"),
      etiquette: repere.querySelector(".res-repere__etiquette"),
      kConso: document.getElementById("res-kpi-conso"),
      kCo2: document.getElementById("res-kpi-co2"),
      barre: { conso: sec.querySelector('[data-res-barre="conso"]'), co2: sec.querySelector('[data-res-barre="co2"]'), chg: sec.querySelector('[data-res-barre="chg"]') },
      num: { conso: sec.querySelector('[data-res-num="conso"]'), co2: sec.querySelector('[data-res-num="co2"]'), chg: sec.querySelector('[data-res-num="chg"]') }
    };
    function co2(c) { return Math.round(conso[c] * (0.10 + (ordre.indexOf(c) / 6) * 0.20)); }
    function chg(c) { return Math.round(20 + 80 * (conso[c] / conso.G)); }
    function haut(c) { var l = lignes[c]; return l.offsetTop + (l.offsetHeight - repere.offsetHeight) / 2; }
    var suivi = {};
    function compter(cle, el2, cible, avant, apres) {
      if (!el2) return;
      var depart = parseFloat(String(el2.textContent).replace(/[^0-9.\-]/g, "").replace("-", "")) || 0;
      function ecrire(v) { el2.textContent = avant + Math.round(v) + apres; }
      if (reduit) { ecrire(cible); return; }
      var id = (suivi[cle] = (suivi[cle] || 0) + 1), t0 = null;
      function pas(t) {
        if (suivi[cle] !== id) return;
        if (t0 === null) t0 = t;
        var p = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - p, 3);
        ecrire(depart + (cible - depart) * e);
        if (p < 1) window.requestAnimationFrame(pas);
      }
      window.requestAnimationFrame(pas);
    }
    var actuelle = "E";
    function choisir(c, sansRepere) {
      if (!lignes[c]) return;
      actuelle = c;
      if (!sansRepere) repere.style.top = haut(c) + "px";
      el.etiquette.textContent = "Après ▸ " + c;
      el.titre.textContent = c === "G" ? "Classe G : aucun changement." : "De la classe G à la classe " + c + ".";
      el.legende.textContent = "Après · " + c;
      ordre.forEach(function (k) { lignes[k].setAttribute("aria-pressed", k === c ? "true" : "false"); });
      var cc = conso[c], cg = conso.G, c2 = co2(c), c2g = co2("G"), ch = chg(c);
      el.barre.conso.style.width = Math.max(2, cc / cg * 100) + "%";
      el.barre.co2.style.width = Math.max(2, c2 / c2g * 100) + "%";
      el.barre.chg.style.width = Math.max(2, ch) + "%";
      compter("n1", el.num.conso, cc, "", "");
      compter("n2", el.num.co2, c2, "", "");
      compter("n3", el.num.chg, ch, "", "");
      var p1 = Math.round((1 - cc / cg) * 100), p2 = Math.round((1 - c2 / c2g) * 100);
      compter("k1", el.kConso, p1, p1 > 0 ? "−" : "", "\u00a0%");
      compter("k2", el.kCo2, p2, p2 > 0 ? "−" : "", "\u00a0%");
    }
    Object.keys(lignes).forEach(function (c) { lignes[c].addEventListener("click", function () { choisir(c); }); });

    /* Glissement du repère (souris, doigt, stylet) */
    var glisse = false;
    repere.addEventListener("pointerdown", function (e) {
      glisse = true; repere.classList.add("is-grab");
      if (repere.setPointerCapture) { try { repere.setPointerCapture(e.pointerId); } catch (x) { /* sans capture */ } }
      e.preventDefault();
    });
    repere.addEventListener("pointermove", function (e) {
      if (!glisse) return;
      var r = echelle.getBoundingClientRect();
      var y = Math.max(0, Math.min(r.height, e.clientY - r.top));
      repere.style.top = (y - repere.offsetHeight / 2) + "px";
      var proche = actuelle, meilleur = Infinity;
      ordre.forEach(function (c) {
        var d = Math.abs(lignes[c].offsetTop + lignes[c].offsetHeight / 2 - y);
        if (d < meilleur) { meilleur = d; proche = c; }
      });
      if (proche !== actuelle) choisir(proche, true);
    });
    function lacher() { if (!glisse) return; glisse = false; repere.classList.remove("is-grab"); choisir(actuelle); }
    repere.addEventListener("pointerup", lacher);
    repere.addEventListener("pointercancel", lacher);

    function placer() { repere.style.transition = "none"; repere.style.top = haut(actuelle) + "px"; window.requestAnimationFrame(function () { repere.style.transition = ""; }); }
    placer();
    window.addEventListener("resize", function () { if (!glisse) placer(); }, { passive: true });

    /* Mise en scène : quand la section approche, repartir de G ; à l'arrivée, descendre à E */
    if (reduit || !("IntersectionObserver" in window)) return;
    var amorce = new IntersectionObserver(function (es, ob) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        ob.disconnect();
        var r = e.target.getBoundingClientRect();
        if (r.top > window.innerHeight * 0.9) {   /* encore sous l'écran : on prépare le départ en G */
          repere.style.transition = "none"; barresSansAnim(true);
          choisir("G"); window.requestAnimationFrame(function () { barresSansAnim(false); repere.style.transition = ""; });
        }
      });
    }, { rootMargin: "0px 0px 60% 0px" });
    function barresSansAnim(oui) {
      ["conso", "co2", "chg"].forEach(function (k) { el.barre[k].style.transition = oui ? "none" : ""; });
    }
    amorce.observe(sec);
    var arrivee = new IntersectionObserver(function (es, ob) {
      es.forEach(function (e) { if (e.isIntersecting) { ob.disconnect(); window.setTimeout(function () { choisir("E"); }, 260); } });
    }, { threshold: 0.25 });
    arrivee.observe(sec);
  }

  /* Un bâtiment, quatre services : un étage et une ligne de la liste s'allument ensemble (survol, focus, clic au doigt). */
  function batiment() {
    var sec = document.getElementById("batiment");
    if (!sec) return;
    var items = [].slice.call(sec.querySelectorAll(".batiment__item"));
    var etages = [].slice.call(sec.querySelectorAll(".etage"));
    function allumer(i) {
      items.forEach(function (el, k) { el.classList.toggle("on", k === i); });
      etages.forEach(function (el, k) { el.classList.toggle("on", k === i); });
    }
    items.forEach(function (el, k) {
      var a = el.querySelector("a");
      el.addEventListener("mouseenter", function () { allumer(k); });
      a.addEventListener("focus", function () { allumer(k); });
    });
    etages.forEach(function (el, k) {
      el.addEventListener("mouseenter", function () { allumer(k); });
      el.addEventListener("focus", function () { allumer(k); });
      el.setAttribute("tabindex", "-1");
    });
    allumer(0);
  }

  function init() { zones(); resultats(); batiment(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
