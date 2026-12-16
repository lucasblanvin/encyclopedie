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
}
function dessinerMinuteurs() {
  const b = $("#minuteurs");
  if (!S.minuteurs.length) { b.hidden = true; b.innerHTML = ""; return; }
  b.hidden = false;
  const now = Date.now();
  let sonne = false;
  b.innerHTML = S.minuteurs.map((m) => {
    const reste = Math.max(0, Math.round((m.fin - now) / 1000));
    if (!reste) sonne = true;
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

export { audio, bip, dessinerMinuteurs, ecranAllume, lancerMinuteur, verrou };
