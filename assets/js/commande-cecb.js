/* ==========================================================================
   Bâti Impulse · surcouche de commande CECB (D4 : accessible depuis toute page)
   Injectée sur toute page qui charge ce script (defer).

   CONTRAT
   - Ouverture : tout élément [data-commande-cecb] (bouton ou lien), ou l'ancre
     #commande dans l'adresse (lien direct, aussi au chargement).
     Présélection facultative : data-commande-cecb="cecb" | "cecb-plus" |
     "actualisation" | "chauffez-renouvelable".
   - <dialog> + showModal() : le reste de la page est inerte, Échap ferme,
     bouton Fermer, clic sur le fond ferme, le focus revient au déclencheur.
   - 4 étapes : 1 certificat, 2 bâtiment, 3 coordonnées (+ case anti-robot),
     4 récapitulatif. Indicateur d'étape avec aria-current="step".
   - Aucun envoi réel : c'est une maquette.
   - Aucun tarif : marque [TARIF À METTRE À JOUR PAR LE CLIENT] (D5).
   API : window.CommandeCECB.ouvrir(type?) / .fermer()
   ========================================================================== */
(function () {
  "use strict";

  var doc = document;
  var TARIF = "[TARIF À METTRE À JOUR PAR LE CLIENT]";

  /* Libellés des certificats : noms attestés (tunnel actuel, maquette 2608).
     Descriptions reprises de la maquette du 26.08, à valider par Frédéric. */
  var CERTIFICATS = [
    { id: "cecb", nom: "CECB", desc: "État des lieux de l'enveloppe et des installations, classe énergétique de A à G." },
    { id: "cecb-plus", nom: "CECB Plus", desc: "Le certificat, complété d'un rapport de conseil avec des variantes de rénovation." },
    { id: "actualisation", nom: "Actualisation CECB", desc: "Mise à jour d'un certificat existant après travaux ou changement d'installation." },
    { id: "chauffez-renouvelable", nom: "Chauffez renouvelable", desc: "Conseil pour le remplacement d'un chauffage fossile par une solution renouvelable." }
  ];
  var TYPES_BATIMENT = [
    "Maison individuelle (1 ou 2 logements)",
    "Immeuble collectif (3 à 10 logements)",
    "Immeuble collectif (11 à 20 logements)",
    "Immeuble collectif (21 à 30 logements)",
    "Immeuble collectif (plus de 31 logements)",
    "Autre (bâtiment administratif, école, hôtel, restaurant, commerce)"
  ];
  var SUBVENTION = [
    ["oui", "Oui, je souhaite que Bâti Impulse prenne en charge ces démarches administratives"],
    ["non", "Non, je prends en charge ces démarches administratives"]
  ];
  var PLANS = [
    ["oui", "Oui, j'ai des plans détaillés du bâtiment à remettre"],
    ["non", "Non, je n'ai aucun plan : Bâti Impulse réalise les relevés nécessaires"],
    ["doute", "J'ai un doute : mes plans sont peut-être incomplets"]
  ];
  var RAISONS = [
    "Une vente immobilière",
    "Un remplacement de chaudière",
    "Bénéficier d'une subvention",
    "Réaliser une rénovation",
    "Identifier des mesures d'amélioration"
  ];
  var ETAPES = ["Certificat", "Bâtiment", "Coordonnées", "Récapitulatif"];

  var dlg, form, corps, alerte, compteur, btnRetour, btnSuivant, etapesLi, sections;
  var etape = 0;
  var declencheur = null;
  var termine = false;

  function el(tag, attrs, html) {
    var n = doc.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (html !== undefined) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }

  /* ---------- Construction du balisage ---------- */
  function construire() {
    dlg = el("dialog", { id: "commande-cecb", "class": "cmd", "aria-labelledby": "cmd-titre", "aria-describedby": "cmd-maquette" });

    var optionsCert = CERTIFICATS.map(function (c) {
      return '<label class="choix">' +
        '<input type="radio" name="certificat" value="' + c.id + '" required>' +
        '<span><span class="choix__titre">' + esc(c.nom) + '</span>' +
        '<span class="choix__texte">' + esc(c.desc) + '</span>' +
        '<span class="choix__tarif"><span class="marque">' + TARIF + '</span></span></span>' +
        '</label>';
    }).join("");

    function opts(l){return '<option value="">Choisir…</option>' + l.map(function(x){var v=Array.isArray(x)?x[0]:x,t=Array.isArray(x)?x[1]:x;return '<option value="'+esc(v)+'">'+esc(t)+'</option>';}).join('');}
    var optionsType = '<option value="">Choisir…</option>' + TYPES_BATIMENT.map(function (t) {
      return '<option>' + esc(t) + '</option>';
    }).join("");

    dlg.innerHTML =
      '<div class="cmd__tete">' +
        '<div><p class="cmd__surtitre">Commande en ligne</p>' +
        '<h2 class="cmd__titre" id="cmd-titre">Commander un CECB</h2></div>' +
        '<button type="button" class="cmd__fermer" data-cmd-fermer>Fermer<span aria-hidden="true">&nbsp;✕</span></button>' +
      '</div>' +
      '<ol class="cmd__etapes" aria-label="Étapes de la commande">' +
        ETAPES.map(function (l) { return '<li><span>' + esc(l) + '</span></li>'; }).join("") +
      '</ol>' +
      '<form class="cmd__form form" novalidate>' +
        '<div class="cmd__corps">' +
          '<p class="cmd__maquette" id="cmd-maquette">Maquette de démonstration : aucune donnée n\'est envoyée ni enregistrée.</p>' +
          '<div class="cmd__alerte" role="alert" aria-live="assertive"></div>' +

          /* Étape 1 */
          '<section class="cmd__etape" data-etape="0" aria-labelledby="cmd-e1">' +
            '<h3 class="cmd__etape-titre" id="cmd-e1" tabindex="-1">Quel certificat vous faut-il ?</h3>' +
            '<p class="cmd__intro">En cas de doute, choisissez le CECB : nous vous dirons s\'il faut compléter.</p>' +
            '<fieldset class="choix-groupe" aria-describedby="cmd-err-certificat">' +
              '<legend class="sr-only">Type de certificat</legend>' +
              optionsCert +
            '</fieldset>' +
            '<p class="champ__erreur" id="cmd-err-certificat"></p>' +
          '</section>' +

          /* Étape 2 */
          '<section class="cmd__etape" data-etape="1" aria-labelledby="cmd-e2" hidden>' +
            '<h3 class="cmd__etape-titre" id="cmd-e2" tabindex="-1">Le bâtiment</h3>' +
            '<p class="cmd__intro">Quelques informations suffisent : nous complétons lors de la visite.</p>' +
            '<div class="champ">' +
              '<label class="champ__label" for="cmd-type">Type de bâtiment</label>' +
              '<select id="cmd-type" name="type" required aria-describedby="cmd-err-type">' + optionsType + '</select>' +
              '<p class="champ__erreur" id="cmd-err-type"></p>' +
            '</div>' +
            '<div class="champ">' +
              '<label class="champ__label" for="cmd-rue">Rue et numéro</label>' +
              '<input type="text" id="cmd-rue" name="rue" autocomplete="street-address" required aria-describedby="cmd-err-rue">' +
              '<p class="champ__erreur" id="cmd-err-rue"></p>' +
            '</div>' +
            '<div class="form__ligne form__ligne--npa">' +
              '<div class="champ">' +
                '<label class="champ__label" for="cmd-npa">NPA</label>' +
                '<input type="text" id="cmd-npa" name="npa" inputmode="numeric" autocomplete="postal-code" maxlength="4" pattern="[0-9]{4}" required aria-describedby="cmd-err-npa">' +
                '<p class="champ__erreur" id="cmd-err-npa"></p>' +
              '</div>' +
              '<div class="champ">' +
                '<label class="champ__label" for="cmd-localite">Localité</label>' +
                '<input type="text" id="cmd-localite" name="localite" autocomplete="address-level2" required aria-describedby="cmd-err-localite">' +
                '<p class="champ__erreur" id="cmd-err-localite"></p>' +
              '</div>' +
            '</div>' +
            '<div class="form__ligne">' +
              '<div class="champ">' +
                '<label class="champ__label" for="cmd-annee">Année de construction <span class="champ__facultatif">(facultatif)</span></label>' +
                '<input type="text" id="cmd-annee" name="annee" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" aria-describedby="cmd-aide-annee cmd-err-annee">' +
                '<p class="champ__aide" id="cmd-aide-annee">Approximative si besoin.</p>' +
                '<p class="champ__erreur" id="cmd-err-annee"></p>' +
              '</div>' +
              '<div class="champ">' +
                '<label class="champ__label" for="cmd-surface">Surface approximative <span class="champ__facultatif">(facultatif)</span></label>' +
                '<div class="suffixe"><input type="text" id="cmd-surface" name="surface" inputmode="numeric" aria-describedby="cmd-err-surface"><span class="suffixe__txt" aria-hidden="true">m²</span></div>' +
                '<p class="champ__erreur" id="cmd-err-surface"></p>' +
              '</div>' +
            '</div>' +
            '<div class="champ">' +
              '<label class="champ__label" for="cmd-subv">Demande de subvention</label>' +
              '<select id="cmd-subv" name="subvention" required aria-describedby="cmd-err-subv">' + opts(SUBVENTION) + '</select>' +
              '<p class="champ__erreur" id="cmd-err-subv"></p>' +
            '</div>' +
            '<div class="champ">' +
              '<label class="champ__label" for="cmd-plans">Plans détaillés du bâtiment</label>' +
              '<select id="cmd-plans" name="plans" required aria-describedby="cmd-err-plans">' + opts(PLANS) + '</select>' +
              '<p class="champ__erreur" id="cmd-err-plans"></p>' +
            '</div>' +
            '<div class="champ">' +
              '<label class="champ__label" for="cmd-raison">Raison de la commande <span class="champ__facultatif">(facultatif)</span></label>' +
              '<select id="cmd-raison" name="raison">' + opts(RAISONS) + '</select>' +
            '</div>' +
          '</section>' +

          /* Étape 3 */
          '<section class="cmd__etape" data-etape="2" aria-labelledby="cmd-e3" hidden>' +
            '<h3 class="cmd__etape-titre" id="cmd-e3" tabindex="-1">Vos coordonnées</h3>' +
            '<fieldset class="choix-groupe choix-groupe--ligne">' +
              '<legend>Vous êtes</legend>' +
              '<label class="choix choix--compact"><input type="radio" name="profil" value="Particulier" checked><span class="choix__titre">Particulier</span></label>' +
              '<label class="choix choix--compact"><input type="radio" name="profil" value="Professionnel"><span class="choix__titre">Professionnel (régie, PPE, architecte)</span></label>' +
            '</fieldset>' +
            '<div class="champ">' +
              '<label class="champ__label" for="cmd-nom">Nom et prénom</label>' +
              '<input type="text" id="cmd-nom" name="nom" autocomplete="name" required aria-describedby="cmd-err-nom">' +
              '<p class="champ__erreur" id="cmd-err-nom"></p>' +
            '</div>' +
            '<div class="form__ligne">' +
              '<div class="champ">' +
                '<label class="champ__label" for="cmd-courriel">Adresse électronique</label>' +
                '<input type="email" id="cmd-courriel" name="courriel" autocomplete="email" required aria-describedby="cmd-err-courriel">' +
                '<p class="champ__erreur" id="cmd-err-courriel"></p>' +
              '</div>' +
              '<div class="champ">' +
                '<label class="champ__label" for="cmd-tel">Téléphone <span class="champ__facultatif">(facultatif)</span></label>' +
                '<input type="tel" id="cmd-tel" name="tel" autocomplete="tel">' +
              '</div>' +
            '</div>' +
            '<div class="champ">' +
              '<label class="champ__label" for="cmd-message">Remarque <span class="champ__facultatif">(facultatif)</span></label>' +
              '<textarea id="cmd-message" name="message" rows="3"></textarea>' +
            '</div>' +
            /* Pot de miel : champ invisible, rempli seulement par les robots */
            '<div class="cmd__pot" aria-hidden="true"><label for="cmd-site">Ne pas remplir</label><input type="text" id="cmd-site" name="site" tabindex="-1" autocomplete="off"></div>' +
            '<label class="choix choix--compact" id="cmd-robot-choix">' +
              '<input type="checkbox" name="robot" id="cmd-robot" required aria-describedby="cmd-err-robot">' +
              '<span class="choix__titre">Je confirme être une personne et non un robot</span>' +
            '</label>' +
            '<p class="champ__erreur" id="cmd-err-robot"></p>' +
            '<p class="note-interne">Case anti-robot demandée le 28.08 (D5). En production : vérification côté serveur et service sans pistage à choisir (décision Ilias).</p>' +
          '</section>' +

          /* Étape 4 */
          '<section class="cmd__etape" data-etape="3" aria-labelledby="cmd-e4" hidden>' +
            '<h3 class="cmd__etape-titre" id="cmd-e4" tabindex="-1">Récapitulatif</h3>' +
            '<p class="cmd__intro">Vérifiez votre demande avant de l\'envoyer. Vous pouvez revenir en arrière pour la modifier.</p>' +
            '<dl class="cmd__recap" data-cmd-recap></dl>' +
            '<div class="tc tc--lignes" data-mots="25">' +
              '<p class="tc__marque">[TEXTE CLIENT]</p>' +
              '<span class="tc__lignes" aria-hidden="true"><i></i><i></i><i></i></span>' +
              '<p class="tc__intention">Mention amicale du délai de réponse : quand et comment Bâti Impulse revient vers la personne, et ce qui se passe ensuite (offre, visite). Sans slogan. · environ 25 mots</p>' +
            '</div>' +
            '<p class="petit texte-muet">Vos données servent uniquement à traiter cette demande. Voir les <a href="mentions-legales.html">mentions légales</a>.</p>' +
          '</section>' +

          /* Confirmation */
          '<section class="cmd__etape cmd__succes" data-etape="4" aria-labelledby="cmd-e5" hidden>' +
            '<span class="badge badge--accent">Maquette</span>' +
            '<h3 class="cmd__etape-titre" id="cmd-e5" tabindex="-1">Demande prête, aucun envoi effectué</h3>' +
            '<p>Ceci est une maquette : la demande n\'a été ni envoyée ni enregistrée. Dans le site final, elle arrivera par courriel à Bâti Impulse.</p>' +
            '<div class="tc tc--lignes" data-mots="25"><p class="tc__marque">[TEXTE CLIENT]</p><span class="tc__lignes" aria-hidden="true"><i></i><i></i><i></i></span><p class="tc__intention">Message de remerciement et rappel du délai de réponse. · environ 25 mots</p></div>' +
          '</section>' +
        '</div>' +
        '<div class="cmd__pied">' +
          '<span class="cmd__compteur" data-cmd-compteur></span>' +
          '<div class="rangee">' +
            '<button type="button" class="btn btn--ghost" data-cmd-retour>Retour</button>' +
            '<button type="submit" class="btn btn--primary" data-cmd-suivant>Continuer</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    doc.body.appendChild(dlg);

    form = dlg.querySelector("form");
    corps = dlg.querySelector(".cmd__corps");
    alerte = dlg.querySelector(".cmd__alerte");
    compteur = dlg.querySelector("[data-cmd-compteur]");
    btnRetour = dlg.querySelector("[data-cmd-retour]");
    btnSuivant = dlg.querySelector("[data-cmd-suivant]");
    etapesLi = Array.prototype.slice.call(dlg.querySelectorAll(".cmd__etapes li"));
    sections = Array.prototype.slice.call(dlg.querySelectorAll(".cmd__etape"));

    dlg.querySelector("[data-cmd-fermer]").addEventListener("click", fermer);
    btnRetour.addEventListener("click", function () { aller(etape - 1); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (termine) { fermer(); return; }
      if (!valider(etape)) return;
      if (etape === 2) remplirRecap();
      if (etape === 3) { envoyerFactice(); return; }
      aller(etape + 1);
    });
    // Clic sur le fond (hors du panneau) : fermeture
    dlg.addEventListener("click", function (e) {
      if (e.target !== dlg) return;
      var r = dlg.getBoundingClientRect();
      var dedans = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!dedans) fermer();
    });
    dlg.addEventListener("close", apresFermeture);
    // Effacer l'erreur d'un champ dès qu'il est corrigé
    form.addEventListener("input", function (e) { effacerErreur(e.target); });
    form.addEventListener("change", function (e) { effacerErreur(e.target); });
  }

  /* ---------- Navigation entre étapes ---------- */
  function aller(n, sansFocus) {
    if (n < 0) n = 0;
    etape = n;
    sections.forEach(function (s, i) { s.hidden = i !== n; });
    etapesLi.forEach(function (li, i) {
      if (i === n) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
      li.classList.toggle("is-fait", i < n);
    });
    alerte.textContent = "";
    btnRetour.hidden = n === 0 || n === 4;
    if (n === 4) {
      btnSuivant.textContent = "Fermer";
      compteur.textContent = "";
    } else {
      btnSuivant.textContent = n === 3 ? "Envoyer la demande" : "Continuer";
      compteur.textContent = "Étape " + (n + 1) + " sur 4";
    }
    corps.scrollTop = 0;
    if (!sansFocus) {
      var t = sections[n].querySelector(".cmd__etape-titre");
      if (t) t.focus();
    }
  }

  /* ---------- Validation accessible ---------- */
  function erreurPour(champ) {
    var id = champ.name === "certificat" ? "cmd-err-certificat" : "cmd-err-" + (champ.id || "").replace("cmd-", "");
    return doc.getElementById(id);
  }
  function poserErreur(champ, message) {
    var e = erreurPour(champ);
    if (e) e.textContent = message;
    if (champ.type === "radio") {
      champ.closest("fieldset").setAttribute("aria-invalid", "true");
    } else {
      champ.setAttribute("aria-invalid", "true");
    }
  }
  function effacerErreur(champ) {
    if (!champ || !champ.name) return;
    var e = erreurPour(champ);
    if (e) e.textContent = "";
    if (champ.type === "radio") {
      var fs = champ.closest("fieldset");
      if (fs) fs.removeAttribute("aria-invalid");
    } else {
      champ.removeAttribute("aria-invalid");
    }
  }
  function valider(n) {
    var erreurs = [];
    var s = sections[n];
    function v(sel) { return s.querySelector(sel); }
    if (n === 0) {
      if (!form.querySelector("input[name=certificat]:checked")) {
        erreurs.push([form.querySelector("input[name=certificat]"), "Choisissez un type de certificat."]);
      }
    }
    if (n === 1) {
      var type = v("#cmd-type"), rue = v("#cmd-rue"), npa = v("#cmd-npa"), loc = v("#cmd-localite"), an = v("#cmd-annee"), surf = v("#cmd-surface");
      if (!type.value) erreurs.push([type, "Indiquez le type de bâtiment."]);
      if (!rue.value.trim()) erreurs.push([rue, "Indiquez la rue et le numéro du bâtiment."]);
      if (!/^[0-9]{4}$/.test(npa.value.trim())) erreurs.push([npa, npa.value.trim() ? "Le NPA compte quatre chiffres." : "Indiquez le NPA."]);
      if (!loc.value.trim()) erreurs.push([loc, "Indiquez la localité."]);
      var sv = v("#cmd-subv"), pl = v("#cmd-plans");
      if (!sv.value) erreurs.push([sv, "Indiquez si vous souhaitez une demande de subvention."]);
      if (!pl.value) erreurs.push([pl, "Indiquez si vous avez des plans du bâtiment."]);
      if (an.value.trim() && !/^[0-9]{4}$/.test(an.value.trim())) erreurs.push([an, "L'année s'écrit avec quatre chiffres."]);
      if (surf.value.trim() && !/^[0-9\s'’.,]+$/.test(surf.value.trim())) erreurs.push([surf, "Indiquez la surface en chiffres."]);
    }
    if (n === 2) {
      var nom = v("#cmd-nom"), mail = v("#cmd-courriel"), robot = v("#cmd-robot");
      if (!nom.value.trim()) erreurs.push([nom, "Indiquez votre nom et votre prénom."]);
      if (!mail.value.trim()) erreurs.push([mail, "Indiquez votre adresse électronique."]);
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail.value.trim())) erreurs.push([mail, "L'adresse électronique semble incomplète, par exemple il manque le @ ou le domaine."]);
      if (!robot.checked) erreurs.push([robot, "Cochez la case pour confirmer que vous n'êtes pas un robot."]);
    }
    Array.prototype.slice.call(s.querySelectorAll("input, select, textarea")).forEach(effacerErreur);
    if (!erreurs.length) { alerte.textContent = ""; return true; }
    erreurs.forEach(function (e) { poserErreur(e[0], e[1]); });
    alerte.textContent = erreurs.length === 1
      ? "Un champ est à compléter avant de continuer."
      : erreurs.length + " champs sont à compléter avant de continuer.";
    var premier = erreurs[0][0];
    if (premier.type === "radio") premier = form.querySelector("input[name=certificat]");
    premier.focus();
    return false;
  }

  /* ---------- Récapitulatif ---------- */
  function remplirRecap() {
    var d = new FormData(form);
    var cert = CERTIFICATS.filter(function (c) { return c.id === d.get("certificat"); })[0];
    var lignes = [
      ["Certificat", cert ? cert.nom : ""],
      ["Type de bâtiment", d.get("type")],
      ["Adresse", [d.get("rue"), [d.get("npa"), d.get("localite")].join(" ")].join(", ")],
      ["Demande de subvention", d.get("subvention") === "oui" ? "Prise en charge par Bâti Impulse" : "À ma charge"],
      ["Plans du bâtiment", {oui:"Disponibles", non:"Aucun plan, relevés à faire", doute:"Peut-être incomplets"}[d.get("plans")] || ""],
      ["Raison de la commande", d.get("raison") || "Non indiquée"],
      ["Année de construction", d.get("annee") || "Non indiquée"],
      ["Surface approximative", d.get("surface") ? d.get("surface") + " m²" : "Non indiquée"],
      ["Vous êtes", d.get("profil")],
      ["Nom", d.get("nom")],
      ["Adresse électronique", d.get("courriel")],
      ["Téléphone", d.get("tel") || "Non indiqué"]
    ];
    if (d.get("message")) lignes.push(["Remarque", d.get("message")]);
    lignes.push(["Tarif", TARIF]);
    dlg.querySelector("[data-cmd-recap]").innerHTML = lignes.map(function (l) {
      return "<div><dt>" + esc(l[0]) + "</dt><dd>" + esc(l[1]) + "</dd></div>";
    }).join("");
  }

  function envoyerFactice() {
    // Maquette : aucun envoi. Le pot de miel serait contrôlé ici côté serveur.
    termine = true;
    aller(4);
  }

  /* ---------- Ouverture et fermeture ---------- */
  function ouvrir(type, source) {
    if (!dlg) construire();
    if (dlg.open) return;
    declencheur = source || (doc.activeElement !== doc.body ? doc.activeElement : null);
    if (termine) { form.reset(); termine = false; }
    if (type) {
      var r = form.querySelector('input[name=certificat][value="' + type + '"]');
      if (r) { r.checked = true; effacerErreur(r); }
    }
    aller(0, true);
    doc.documentElement.classList.add("cmd-ouverte");
    dlg.showModal();
    var t = sections[0].querySelector(".cmd__etape-titre");
    if (t) t.focus();
  }
  function fermer() {
    if (dlg && dlg.open) dlg.close();
  }
  function apresFermeture() {
    doc.documentElement.classList.remove("cmd-ouverte");
    if (location.hash === "#commande" && window.history && history.replaceState) {
      try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* file:// */ }
    }
    var cible = declencheur;
    declencheur = null;
    if (cible && doc.contains(cible) && typeof cible.focus === "function") {
      setTimeout(function () { cible.focus(); }, 0);
    }
  }

  /* ---------- Déclencheurs ---------- */
  doc.addEventListener("click", function (e) {
    var t = e.target.closest("[data-commande-cecb]");
    if (!t) return;
    e.preventDefault();
    ouvrir(t.getAttribute("data-commande-cecb") || "", t);
  });
  function depuisAncre() {
    if (location.hash === "#commande") ouvrir("", null);
  }
  window.addEventListener("hashchange", depuisAncre);

  function init() {
    // Les déclencheurs annoncent l'ouverture d'une fenêtre de dialogue
    Array.prototype.slice.call(doc.querySelectorAll("button[data-commande-cecb]")).forEach(function (b) {
      b.setAttribute("aria-haspopup", "dialog");
    });
    depuisAncre();
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init); else init();

  window.CommandeCECB = { ouvrir: function (type) { ouvrir(type || "", doc.activeElement); }, fermer: fermer };
})();
