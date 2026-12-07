/* ==========================================================================
   Bâti Impulse · comportements communs (vanilla, chargé avec defer)
   Menu mobile, sous-menu Services, apparition au défilement, compteurs,
   rotation des logos 4 par 4, lien actif, année, accordéon, curseur (option),
   crans de défilement.
   Aucune dépendance. Fonctionne servi en http comme ouvert en file://.
   ========================================================================== */
(function () {
  "use strict";

  var doc = document;
  var root = doc.documentElement;
  root.classList.add("js");

  var mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  function reduit() { return mqReduce.matches; }

  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }

  /* ---------- 1. Menu mobile ---------- */
  function initMenu() {
    var btn = doc.querySelector(".entete__menu-btn");
    var nav = doc.getElementById("nav-principale");
    if (!btn || !nav) return;
    var mqBureau = window.matchMedia("(min-width: 68.75em)");

    function reste(bloque) {
      Array.prototype.forEach.call(doc.querySelectorAll("main, .pied, .bandeau-previsualisation"), function (el) {
        if (bloque) el.setAttribute("inert", ""); else el.removeAttribute("inert");
      });
    }
    function ouvrir() {
      btn.setAttribute("aria-expanded", "true");
      nav.classList.add("is-ouvert");
      root.classList.add("menu-ouvert");
      reste(true);
      var premier = nav.querySelector("a, button");
      if (premier) premier.focus();
    }
    function fermer(rendreFocus) {
      btn.setAttribute("aria-expanded", "false");
      nav.classList.remove("is-ouvert");
      root.classList.remove("menu-ouvert");
      reste(false);
      if (rendreFocus) btn.focus();
    }
    btn.addEventListener("click", function () {
      if (btn.getAttribute("aria-expanded") === "true") fermer(false); else ouvrir();
    });
    doc.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true" && !mqBureau.matches) fermer(true);
    });
    // Un clic sur un lien du menu (ancre ou page) referme le panneau
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a") && !mqBureau.matches) fermer(false);
    });
    // Le bouton de commande ferme aussi le menu avant d'ouvrir la surcouche
    doc.addEventListener("click", function (e) {
      if (e.target.closest("[data-commande-cecb]") && nav.classList.contains("is-ouvert")) fermer(false);
    }, true);
    var surChangement = function () { if (mqBureau.matches) fermer(false); };
    if (mqBureau.addEventListener) mqBureau.addEventListener("change", surChangement);
  }

  /* ---------- 2. Sous-menu Services (bouton de divulgation) ---------- */
  function initSousMenus() {
    $all(".nav__sous-btn").forEach(function (btn) {
      var liste = doc.getElementById(btn.getAttribute("aria-controls"));
      if (!liste) return;
      var item = btn.closest(".nav__sous");
      function ouvrir() { btn.setAttribute("aria-expanded", "true"); liste.hidden = false; }
      function fermer() { btn.setAttribute("aria-expanded", "false"); liste.hidden = true; }
      fermer();
      btn.addEventListener("click", function () {
        if (btn.getAttribute("aria-expanded") === "true") fermer(); else ouvrir();
      });
      item.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") {
          e.stopPropagation();
          fermer();
          btn.focus();
        }
        if (e.key === "ArrowDown" && e.target === btn) {
          e.preventDefault();
          ouvrir();
          var a = liste.querySelector("a");
          if (a) a.focus();
        }
      });
      // Fermer en sortant du sous-menu (clavier ou clic ailleurs)
      item.addEventListener("focusout", function (e) {
        if (!item.contains(e.relatedTarget)) fermer();
      });
      doc.addEventListener("click", function (e) {
        if (!item.contains(e.target)) fermer();
      });
    });
  }

  /* ---------- 3. Lien actif (repli si la page n'a pas posé aria-current) ---------- */
  function initLienActif() {
    var nav = doc.getElementById("nav-principale");
    if (!nav || nav.querySelector("[aria-current='page']")) return;
    var fichier = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    $all("a[href]", nav).forEach(function (a) {
      var cible = (a.getAttribute("href") || "").split("#")[0].toLowerCase();
      if (cible && cible === fichier) {
        a.setAttribute("aria-current", "page");
        var sous = a.closest(".nav__sous");
        if (sous) sous.classList.add("is-actif");
      }
    });
  }

  /* ---------- 4. Apparition au défilement ---------- */
  function initReveal() {
    var els = $all(".reveal");
    if (!els.length) return;
    if (reduit() || !("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    els.forEach(function (el) { io.observe(el); });
    // Garde-fou : rien ne reste invisible (capture d'écran pleine page, impression)
    window.addEventListener("beforeprint", function () { els.forEach(function (el) { el.classList.add("is-in"); }); });
    setTimeout(function () { els.forEach(function (el) { el.classList.add("is-in"); }); }, 8000);
  }

  /* ---------- 5. Compteurs qui montent au défilement ----------
     <span class="count__num" data-count="4">4</span>
     Options : data-count-duree (ms), data-count-prefixe, data-count-suffixe.
     Le texte initial est la valeur finale (lisible sans JS et en mouvement réduit).
     Aucun chiffre inventé : une valeur non fournie reste une marque visible. */
  function formater(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "’"); }
  function initCompteurs() {
    var els = $all("[data-count]");
    if (!els.length) return;
    els.forEach(function (el) {
      var cible = parseFloat(el.getAttribute("data-count"));
      if (isNaN(cible)) return;
      el._cible = cible;
      el._pre = el.getAttribute("data-count-prefixe") || "";
      el._suf = el.getAttribute("data-count-suffixe") || "";
      el.textContent = el._pre + formater(cible) + el._suf;
    });
    if (reduit() || !("IntersectionObserver" in window)) return;
    els.forEach(function (el) { if (el._cible !== undefined) el.textContent = el._pre + "0" + el._suf; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        animer(en.target);
      });
    }, { threshold: 0.5 });
    els.forEach(function (el) { if (el._cible !== undefined) io.observe(el); });
  }
  function animer(el) {
    var duree = parseInt(el.getAttribute("data-count-duree"), 10) || 1400;
    var t0 = null;
    function pas(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / duree);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = el._pre + formater(el._cible * e) + el._suf;
      if (p < 1) requestAnimationFrame(pas);
    }
    requestAnimationFrame(pas);
  }

  /* ---------- 6. Logos en rotation, 4 à la fois ----------
     <div class="logos-rot" data-par="4" data-intervalle="5000">
       <ul class="logos-rot__liste" aria-live="off"> <li class="logos-rot__item">…</li> … </ul>
       <div class="logos-rot__controles"> (injecté par le script si plus de 4 logos) </div>
     </div>
     Pause au survol et au focus, bouton Pause/Lecture, aria-live poli à l'arrêt.
     Mouvement réduit : tous les logos sont affichés, aucune rotation. */
  function initLogos() {
    $all(".logos-rot").forEach(function (bloc) {
      var liste = bloc.querySelector(".logos-rot__liste");
      if (!liste) return;
      var items = $all(".logos-rot__item", liste);
      var par = parseInt(bloc.getAttribute("data-par"), 10) || 4;
      var intervalle = parseInt(bloc.getAttribute("data-intervalle"), 10) || 5000;
      if (items.length <= par || reduit()) return; // rien à faire tourner
      var groupes = Math.ceil(items.length / par);
      var courant = 0, minuterie = null, enPause = false, survol = false;

      var ctrl = bloc.querySelector(".logos-rot__controles");
      if (!ctrl) { ctrl = doc.createElement("div"); ctrl.className = "logos-rot__controles"; bloc.appendChild(ctrl); }
      ctrl.innerHTML = "";
      var bouton = doc.createElement("button");
      bouton.type = "button";
      bouton.className = "btn btn--ghost btn--petit";
      var etat = doc.createElement("span");
      etat.className = "logos-rot__etat";
      ctrl.appendChild(bouton);
      ctrl.appendChild(etat);
      liste.setAttribute("aria-live", "off");

      function afficher(g, anime) {
        var deb = g * par, fin = deb + par;
        items.forEach(function (it, i) {
          var visible = i >= deb && i < fin;
          if (visible) {
            it.hidden = false;
            if (anime) {
              it.classList.add("is-entrant");
              requestAnimationFrame(function () { requestAnimationFrame(function () { it.classList.remove("is-entrant"); }); });
            }
          } else {
            it.hidden = true;
          }
        });
        etat.textContent = "Groupe " + (g + 1) + " sur " + groupes;
      }
      function suivant() {
        var visibles = items.filter(function (it) { return !it.hidden; });
        visibles.forEach(function (it) { it.classList.add("is-sortant"); });
        setTimeout(function () {
          visibles.forEach(function (it) { it.classList.remove("is-sortant"); });
          courant = (courant + 1) % groupes;
          afficher(courant, true);
        }, 450);
      }
      function demarrer() {
        arreter();
        if (enPause || survol) return;
        minuterie = setInterval(suivant, intervalle);
      }
      function arreter() { if (minuterie) { clearInterval(minuterie); minuterie = null; } }
      function majBouton() {
        bouton.textContent = enPause ? "Reprendre la rotation" : "Mettre en pause";
        bouton.setAttribute("aria-pressed", enPause ? "true" : "false");
        liste.setAttribute("aria-live", enPause ? "polite" : "off");
      }
      bouton.addEventListener("click", function () { enPause = !enPause; majBouton(); if (enPause) arreter(); else demarrer(); });
      liste.addEventListener("mouseenter", function () { survol = true; arreter(); });
      liste.addEventListener("mouseleave", function () { survol = false; demarrer(); });
      liste.addEventListener("focusin", function () { survol = true; arreter(); liste.setAttribute("aria-live", "polite"); });
      liste.addEventListener("focusout", function (e) { if (!liste.contains(e.relatedTarget)) { survol = false; majBouton(); demarrer(); } });
      doc.addEventListener("visibilitychange", function () { if (doc.hidden) arreter(); else demarrer(); });

      afficher(0, false);
      majBouton();
      demarrer();
    });
  }

  /* ---------- 7. Année courante ---------- */
  function initAnnee() {
    $all("[data-annee]").forEach(function (el) { el.textContent = String(new Date().getFullYear()); });
  }

  /* ---------- 8. Accordéon : <details class="accordeon" name="faq"> ----------
     Comportement natif (clavier compris). Repli pour les navigateurs qui
     ignorent l'attribut name : un seul ouvert à la fois dans un même groupe. */
  function initAccordeons() {
    $all(".accordeon[name]").forEach(function (d) {
      d.addEventListener("toggle", function () {
        if (!d.open) return;
        var nom = d.getAttribute("name");
        $all('.accordeon[name="' + nom + '"]').forEach(function (autre) { if (autre !== d && autre.open) autre.open = false; });
      });
    });
  }

  /* ---------- 9. Curseur crayon : option, désactivé par défaut ---------- */
  function initCurseur() {
    var cle = "bi-curseur";
    var btn = doc.querySelector("[data-curseur-bascule]");
    var actif = false;
    try { actif = window.localStorage.getItem(cle) === "crayon"; } catch (e) { actif = false; }
    /* Essai par l'adresse : ?curseur=crayon ou ?curseur=normal (mémorisé comme la bascule) */
    var param = null;
    try { param = new URLSearchParams(window.location.search).get("curseur"); } catch (e) { param = null; }
    if (param === "crayon" || param === "normal") {
      actif = param === "crayon";
      try { window.localStorage.setItem(cle, param); } catch (e) { /* stockage indisponible */ }
    }
    function appliquer() {
      root.classList.toggle("curseur-crayon", actif);
      if (btn) {
        btn.setAttribute("aria-pressed", actif ? "true" : "false");
        btn.textContent = actif ? "Curseur crayon\u00A0: désactiver" : "Curseur crayon\u00A0: activer";
      }
    }
    appliquer();
    if (!btn) return;
    btn.addEventListener("click", function () {
      actif = !actif;
      try { window.localStorage.setItem(cle, actif ? "crayon" : "normal"); } catch (e) { /* stockage indisponible */ }
      appliquer();
    });
  }

  /* Curseur « énergie » : halo vert qui suit la souris et étincelles qui s'en détachent.
     Repris du premier concept (2607). Seulement souris ou trackpad (pointer: fine),
     jamais en mouvement réduit ; aucun effet sans JavaScript. Pose un canevas sans événement. */
  function initCurseurEnergie() {
    if (!window.matchMedia || !window.matchMedia("(pointer: fine)").matches) return;
    var mqR = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mqR.matches) return;
    var cv = doc.createElement("canvas");
    cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999";
    doc.body.appendChild(cv);
    var ctx = cv.getContext("2d");
    if (!ctx) { cv.remove(); return; }
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = 0, H = 0;
    function taille() {
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    taille();
    window.addEventListener("resize", taille, { passive: true });
    var mx = -100, my = -100, pmx = -100, pmy = -100, rx = -100, ry = -100;
    var actif = false, tourne = false, parts = [], VERT = "16,199,110";
    function surMouvement(e) {
      var nx = e.clientX, ny = e.clientY;
      if (!actif) { actif = true; rx = nx; ry = ny; pmx = nx; pmy = ny; }
      var dx = nx - pmx, dy = ny - pmy, sp = Math.sqrt(dx * dx + dy * dy);
      pmx = mx; pmy = my; mx = nx; my = ny;
      var n = Math.min(7, Math.floor(sp / 5));
      for (var i = 0; i < n; i++) {
        var a = Math.atan2(dy, dx) + Math.PI + (Math.random() - 0.5) * 1.3;
        var v = Math.random() * 1.4 + 0.4 + sp * 0.035;
        parts.push({ x: nx + (Math.random() - 0.5) * 7, y: ny + (Math.random() - 0.5) * 7,
          vx: Math.cos(a) * v, vy: Math.sin(a) * v, vie: 1, r: Math.random() * 2 + 1 });
      }
      demarrer();
    }
    function demarrer() { if (!tourne) { tourne = true; window.requestAnimationFrame(pas); } }
    function pas() {
      if (mqR.matches) { ctx.clearRect(0, 0, W, H); tourne = false; return; }
      ctx.clearRect(0, 0, W, H);
      rx += (mx - rx) * 0.2; ry += (my - ry) * 0.2;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      if (actif) {
        var g = ctx.createRadialGradient(rx, ry, 0, rx, ry, 30);
        g.addColorStop(0, "rgba(" + VERT + ",0.26)");
        g.addColorStop(1, "rgba(" + VERT + ",0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(rx, ry, 30, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = "rgba(" + VERT + ",0.85)";
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(mx, my, 5.5, 0, 6.2832); ctx.stroke();
      }
      for (var i = parts.length - 1; i >= 0; i--) {
        var q = parts[i];
        q.x += q.vx; q.y += q.vy; q.vx *= 0.92; q.vy *= 0.92; q.vy += 0.03; q.vie -= 0.045;
        if (q.vie <= 0) { parts.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, q.vie);
        ctx.fillStyle = "rgba(" + VERT + ",1)";
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r * q.vie, 0, 6.2832); ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
      if (actif || parts.length) window.requestAnimationFrame(pas); else tourne = false;
    }
    window.addEventListener("mousemove", surMouvement, { passive: true });
    doc.addEventListener("mouseleave", function () { actif = false; });
  }

  function initCrans() {
    var main = doc.querySelector("main.crans");
    if (!main) return;
    var mq = window.matchMedia("(min-width: 1024px) and (min-height: 780px) and (hover: hover) and (pointer: fine)");
    var actif = false, verrou = false, finGeste = null, cumul = 0, finCumul = null, anim = null;
    var SEUIL = 30, TOL = 6;

    function enteteH() { var h = doc.querySelector(".entete"); return h ? h.offsetHeight : 0; }
    function cibles() {
      var els = $all(":scope > .section, :scope > .page-hero", main);
      var pied = doc.querySelector(".pied");
      if (pied) els.push(pied);
      return els;
    }
    function maxY() { return Math.max(0, root.scrollHeight - window.innerHeight); }
    function bornes(el) {
      var r = el.getBoundingClientRect(), y = window.pageYOffset, h = enteteH();
      return { haut: Math.max(0, r.top + y - h), bas: r.bottom + y, hauteur: r.height };
    }
    function libre() {
      return actif && !reduit() && !doc.querySelector("dialog[open]") && !root.classList.contains("menu-ouvert");
    }
    function allerA(y) {
      y = Math.max(0, Math.min(maxY(), Math.round(y)));
      var depart = window.pageYOffset, dist = y - depart;
      if (anim) cancelAnimationFrame(anim);
      if (Math.abs(dist) < 2) { verrouiller(); return; }
      var duree = Math.min(800, 380 + Math.abs(dist) * 0.25), t0 = null;
      verrou = true;
      function pas(t) {
        if (t0 === null) t0 = t;
        var p = Math.min(1, (t - t0) / duree);
        var e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        window.scrollTo({ top: depart + dist * e, left: 0, behavior: "instant" });
        if (p < 1) anim = requestAnimationFrame(pas); else { anim = null; verrouiller(); }
      }
      anim = requestAnimationFrame(pas);
    }
    /* Le verrou absorbe l'inertie du pavé tactile : il tombe 180 ms après le dernier événement de molette. */
    function verrouiller() {
      verrou = true;
      clearTimeout(finGeste);
      finGeste = setTimeout(function () { if (!anim) verrou = false; }, 180);
    }
    function courante(liste) {
      var ligne = window.pageYOffset + enteteH() + TOL, idx = 0;
      liste.forEach(function (el, i) { if (bornes(el).haut + enteteH() <= ligne) idx = i; });
      return idx;
    }
    /* Retourne la position cible, ou null si le défilement libre doit continuer. */
    function decider(sens, delta) {
      var liste = cibles(); if (!liste.length) return null;
      var y = window.pageYOffset, vue = window.innerHeight;
      var i = courante(liste), b = bornes(liste[i]);
      if (sens > 0) {
        var finLecture = b.bas - vue;                 // bas de la section aligné en bas de l'écran
        if (finLecture > y + TOL) {                   // section haute : lecture libre jusqu'à son bas
          return (y + delta > finLecture) ? finLecture : null;
        }
        if (i + 1 < liste.length) return bornes(liste[i + 1]).haut;
        return null;                                  // dernier élément : laisser faire
      }
      if (b.haut < y - TOL) {                         // haut de la section courante caché
        var surHauteur = b.hauteur > vue - enteteH() + TOL;
        if (!surHauteur) return b.haut;               // section courte mal alignée : la recaler
        return (y + delta < b.haut) ? b.haut : null;  // section haute : lecture libre jusqu'à son haut
      }
      if (i === 0) return null;
      var p = bornes(liste[i - 1]);
      return (p.bas - p.haut > vue + TOL) ? p.bas - vue : p.haut; // section précédente haute : arriver par son bas
    }
    function defilable(el, sens) {
      for (; el && el !== doc.body && el !== root; el = el.parentElement) {
        var st = getComputedStyle(el);
        if (/(auto|scroll)/.test(st.overflowY) && el.scrollHeight > el.clientHeight + 1) {
          if (sens > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
        }
      }
      return false;
    }
    function surMolette(e) {
      if (!libre() || e.ctrlKey || e.defaultPrevented) return;
      var d = e.deltaY;
      if (e.deltaMode === 1) d *= 16; else if (e.deltaMode === 2) d *= window.innerHeight;
      if (!d || Math.abs(e.deltaX) > Math.abs(d)) return;
      if (defilable(e.target, d)) return;
      if (verrou) { e.preventDefault(); verrouiller(); return; }
      var sens = d > 0 ? 1 : -1;
      var cible = decider(sens, d);
      if (cible === null) { cumul = 0; return; }       // lecture libre dans une section haute
      e.preventDefault();
      if (cumul && (cumul > 0) !== (sens > 0)) cumul = 0;
      cumul += d;
      clearTimeout(finCumul);
      finCumul = setTimeout(function () { cumul = 0; }, 220);
      // Recalage au bord d'une section haute : immédiat, quel que soit le pas
      var bord = Math.abs(cible - window.pageYOffset) < Math.abs(d) + TOL;
      if (Math.abs(cumul) >= SEUIL || bord) { cumul = 0; allerA(cible); }
    }
    function surTouche(e) {
      if (!libre() || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY)$/.test(t.tagName))) {
        if (e.key === " " || t.tagName !== "BUTTON") return;
      }
      var sens = 0;
      if (e.key === "PageDown" || (e.key === " " && !e.shiftKey)) sens = 1;
      else if (e.key === "PageUp" || (e.key === " " && e.shiftKey)) sens = -1;
      if (!sens) return;                               // flèches, Début, Fin : comportement natif
      var cible = decider(sens, sens * (window.innerHeight - enteteH()) * 0.85);
      if (cible === null) return;
      e.preventDefault();
      allerA(cible);
    }
    function maj() {
      actif = mq.matches && !reduit();
      root.classList.toggle("crans-js", actif);
    }
    maj();
    if (mq.addEventListener) { mq.addEventListener("change", maj); mqReduce.addEventListener("change", maj); }
    window.addEventListener("wheel", surMolette, { passive: false });
    doc.addEventListener("keydown", surTouche);
    // Un défilement manuel (barre, clavier) annule une animation en cours
    window.addEventListener("mousedown", function () { if (anim) { cancelAnimationFrame(anim); anim = null; verrou = false; } });
  }

  function init() {
    initMenu();
    initSousMenus();
    initLienActif();
    initReveal();
    initCompteurs();
    initLogos();
    initAnnee();
    initAccordeons();
    initCurseur();
    initCurseurEnergie();
    initCrans();
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init); else init();
})();
