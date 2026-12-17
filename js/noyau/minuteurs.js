// L'Encyclopédie — module noyau/minuteurs.js (découpé de l'ancien app.js le 16/12/2026).
import { S, sauver } from "./etat.js";
import { $, esc, toast } from "./base.js";

// ───────────── Minuteurs ─────────────
let audio;
function bip() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = 880; o.connect(g); g.connect(audio.destination);
    g.gain.setValueAtTime(0.25, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.5);
    o.start(); o.stop(audio.currentTime + 0.5);
  } catch (e) {}
}
function lancerMinuteur(label, sec) {
  S.minuteurs.push({ id: Date.now(), label, fin: Date.now() + sec * 1000, sec });
  sauver(); dessinerMinuteurs();
  toast("Minuteur lancé : " + label);
  demanderNotifications();
}
// Alerte appli en arrière-plan (décision 2-66) : une notification Firefox à la fin du minuteur.
// Limite : si Firefox a complètement fermé l'appli, il ne peut plus rien prévenir.
function demanderNotifications() {
  if (S.reglages.notifications === false || !("Notification" in window)) return;
  if (Notification.permission === "default") Notification.requestPermission().catch(() => {});
}
async function notifier(m) {
  if (S.reglages.notifications === false || !("Notification" in window) || Notification.permission !== "granted") return;
  const options = { body: m.label, tag: "minuteur-" + m.id, icon: "assets/icones/icone-192.png", requireInteraction: true, vibrate: [300, 100, 300] };
  try {
    const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
    if (reg) await reg.showNotification("Minuteur terminé", options); else new Notification("Minuteur terminé", options);
  } catch (e) {}
}
// Minuteur libre, sans recette
function minuteurLibre() {
  const d = $("#dialogue");
  d.className = "";
  d.innerHTML = `<form method="dialog" class="dlg"><h3>Minuteur libre</h3>
    <div class="ml-duree"><label>Heures <input type="number" id="ml-h" min="0" max="48" value="0" inputmode="numeric"></label>
      <label>Minutes <input type="number" id="ml-m" min="0" max="59" value="10" inputmode="numeric"></label></div>
    <div class="ml-vite">${[1, 3, 5, 10, 15, 20, 30, 45, 60].map((n) => `<button type="button" class="chip-btn" data-ml="${n}">${n} min</button>`).join("")}</div>
    <label class="ml-nom">Nom <input type="text" id="ml-nom" placeholder="Ex. : pâte au repos"></label>
    <div class="dlg-actions"><button class="btn btn-discret" value="annuler">Annuler</button><button class="btn btn-plein" value="ok">Lancer</button></div></form>`;
  d.showModal();
  d.querySelectorAll("[data-ml]").forEach((b) => b.onclick = () => { $("#ml-h").value = Math.floor(+b.dataset.ml / 60); $("#ml-m").value = +b.dataset.ml % 60; });
  d.addEventListener("close", () => {
    if (d.returnValue !== "ok") return;
    const sec = ((+$("#ml-h").value || 0) * 60 + (+$("#ml-m").value || 0)) * 60;
    if (sec > 0) lancerMinuteur($("#ml-nom").value.trim() || "Minuteur", sec);
  }, { once: true });
}
function dessinerMinuteurs() {
  const b = $("#minuteurs");
  if (!S.minuteurs.length) { b.hidden = true; b.innerHTML = ""; return; }
  b.hidden = false;
  const now = Date.now();
  let sonne = false;
  b.innerHTML = S.minuteurs.map((m) => {
    const reste = Math.max(0, Math.round((m.fin - now) / 1000));
    if (!reste) { sonne = true; if (!m.notifie) { m.notifie = true; sauver(); if (document.hidden) notifier(m); } }
    const t = Math.floor(reste / 3600) ? `${Math.floor(reste / 3600)}:${String(Math.floor(reste % 3600 / 60)).padStart(2, "0")}:${String(reste % 60).padStart(2, "0")}`
      : `${Math.floor(reste / 60)}:${String(reste % 60).padStart(2, "0")}`;
    return `<div class="minuteur ${reste ? "" : "sonne"}"><span class="m-label">${esc(m.label)}</span>
      <span class="m-temps">${reste ? t : "Terminé !"}</span>
      <button data-stop="${m.id}" aria-label="Arrêter">${reste ? "✕" : "OK"}</button></div>`;
  }).join("");
  if (sonne) { if (S.reglages.son !== false) bip(); if (S.reglages.vibration !== false && navigator.vibrate) navigator.vibrate(200); }
}
$("#minuteurs").addEventListener("click", (e) => {
  const id = e.target.dataset.stop;
  if (!id) return;
  S.minuteurs = S.minuteurs.filter((m) => String(m.id) !== id);
  sauver(); dessinerMinuteurs();
});
setInterval(() => S.minuteurs.length && dessinerMinuteurs(), 1000);

// ───────────── Écran toujours allumé ─────────────
let verrou = null;
async function ecranAllume(oui) {
  try {
    if (oui && S.reglages.ecran === false) return;
    if (oui && "wakeLock" in navigator) verrou = await navigator.wakeLock.request("screen");
    else if (!oui && verrou) { await verrou.release(); verrou = null; }
  } catch (e) { if (oui) toast("Ton navigateur refuse de garder l'écran allumé"); }
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && document.body.classList.contains("en-cuisine")) ecranAllume(true);
});

export { audio, bip, demanderNotifications, dessinerMinuteurs, ecranAllume, lancerMinuteur, minuteurLibre, verrou };
