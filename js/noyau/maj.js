// L'Encyclopédie — module noyau/maj.js (découpé de l'ancien app.js le 16/12/2026).
import { S, sauver } from "./etat.js";
import { $, cache, toast } from "./base.js";
import { nouveautesHTML } from "../vues/reglages.js";
import { ENC } from "./enc.js";

// ───────────── Nouveautés et mises à jour ─────────────
async function verifierNouveautes() {
  try {
    const r = await fetch("data/version.json", { cache: "no-store" });
    const ver = await r.json();
    if (S.versionVue && S.versionVue !== ver.version && (ver.nouveautes || []).length) {
      const d = $("#dialogue");
      d.innerHTML = `<form method="dialog" class="dlg"><h3>Nouveautés</h3>${nouveautesHTML({ nouveautes: ver.nouveautes.slice(0, 1) })}
        <div class="dlg-actions"><button class="btn btn-plein">Super</button></div></form>`;
      d.showModal();
    }
    S.versionVue = ver.version; sauver();
  } catch (e) {}
}
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((reg) => {
    ENC.majReg = reg;
    // Une mise à jour déjà téléchargée attend : la proposer tout de suite.
    // Une nouvelle version téléchargée s'installe toute seule, sauf en mode cuisine (on ne recharge pas en pleine recette).
    const proposer = (sw) => {
      if (!document.body.classList.contains("en-cuisine")) { toast("Mise à jour du manuel…"); sw.postMessage("activer"); }
      else toast("Mise à jour du manuel disponible", { label: "Mettre à jour", fn: () => sw.postMessage("activer") });
    };
    if (reg.waiting && navigator.serviceWorker.controller) proposer(reg.waiting);
    reg.update().catch(() => {});
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); });
    reg.addEventListener("updatefound", () => {
      const nouveau = reg.installing;
      nouveau.addEventListener("statechange", () => {
        if (nouveau.state === "installed" && navigator.serviceWorker.controller) {
          proposer(nouveau);
        }
      });
    });
  }).catch(() => {});
  let recharge = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (!recharge) { recharge = true; location.reload(); } });
}

export { verifierNouveautes };
