/* Page Contact · formulaire maquette (aucun envoi).
   Validation accessible : erreurs liées par aria-describedby, alerte role="alert",
   focus sur le premier champ fautif. Pot de miel + case anti-robot (D5). */
(function () {
  "use strict";
  var form = document.getElementById("form-contact");
  if (!form) return;
  var alerte = form.querySelector(".form-contact__alerte");
  var fin = form.querySelector(".form-contact__fin");
  var groupeProfil = document.getElementById("ct-profil");

  function $(id) { return document.getElementById(id); }
  function poser(champ, idErr, msg) {
    var err = $(idErr);
    if (err) err.textContent = msg;
    if (champ) champ.setAttribute("aria-invalid", "true");
  }
  function effacer() {
    Array.prototype.forEach.call(form.querySelectorAll(".champ__erreur"), function (p) { p.textContent = ""; });
    Array.prototype.forEach.call(form.querySelectorAll("[aria-invalid]"), function (el) { el.removeAttribute("aria-invalid"); });
    alerte.textContent = "";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    effacer();
    fin.hidden = true;
    var erreurs = [];
    var nom = $("ct-nom"), mail = $("ct-courriel"), objet = $("ct-objet"), msg = $("ct-message"),
        robot = $("ct-robot"), donnees = $("ct-donnees");
    var profil = form.querySelector("input[name=profil]:checked");

    if (!nom.value.trim()) { poser(nom, "ct-err-nom", "Indiquez votre nom et votre prénom."); erreurs.push(nom); }
    if (!mail.value.trim()) { poser(mail, "ct-err-courriel", "Indiquez votre adresse de courriel."); erreurs.push(mail); }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail.value.trim())) { poser(mail, "ct-err-courriel", "L'adresse semble incomplète, par exemple il manque le @ ou le domaine."); erreurs.push(mail); }
    if (!objet.value) { poser(objet, "ct-err-objet", "Choisissez l'objet de votre message."); erreurs.push(objet); }
    if (!profil) { poser(groupeProfil, "ct-err-profil", "Indiquez si vous êtes un particulier ou un professionnel."); erreurs.push(form.querySelector("input[name=profil]")); }
    if (!msg.value.trim()) { poser(msg, "ct-err-message", "Écrivez votre message."); erreurs.push(msg); }
    if (!robot.checked) { poser(robot, "ct-err-robot", "Cochez la case pour confirmer que vous n'êtes pas un robot."); erreurs.push(robot); }
    if (!donnees.checked) { poser(donnees, "ct-err-donnees", "Votre accord est nécessaire pour que nous puissions vous répondre."); erreurs.push(donnees); }

    if (erreurs.length) {
      alerte.textContent = erreurs.length === 1
        ? "Un champ est à compléter avant de préparer le message."
        : erreurs.length + " champs sont à compléter avant de préparer le message.";
      erreurs[0].focus();
      return;
    }
    // Maquette : aucun envoi. Le pot de miel (#ct-site) serait contrôlé ici côté serveur.
    fin.hidden = false;
    fin.focus();
  });

  // Le groupe radio perd son état d'erreur dès qu'un choix est fait
  form.addEventListener("change", function (e) {
    if (e.target.name === "profil") { groupeProfil.removeAttribute("aria-invalid"); $("ct-err-profil").textContent = ""; }
  });
})();
