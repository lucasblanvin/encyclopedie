#!/usr/bin/env python3
"""
Construit les données de L'Encyclopédie à partir des sources.

Sources (écrites à la main) :
  contenu/sommaire.yaml      le plan du manuel (parties, chapitres, fiches)
  contenu/fiches/*.md        une fiche par fichier : en-tête YAML + sections Markdown
  contenu/nouveautes.yaml    le journal des nouveautés affiché dans l'appli

Résultats (générés, ne pas modifier à la main) :
  data/sommaire.json, data/fiches/<id>.json, data/recherche.json, data/version.json
  sw.js                      service worker avec la liste des fichiers à garder hors ligne

Usage : python3 outils/construire.py
"""
import datetime
import hashlib
import json
import re
import sys
import unicodedata
from pathlib import Path

import yaml

RACINE = Path(__file__).resolve().parent.parent
CONTENU = RACINE / "contenu"
DATA = RACINE / "data"

TYPES = {
    "recette", "technique", "produit", "epice", "pays", "chef", "carnet",
    "region", "style", "fromage", "vin", "dictionnaire", "article", "histoire",
}
NIVEAUX = {"CAP", "BP", "Chef"}
CLASSES_SECTION = {
    "science", "hygiene", "histoire", "critique", "astuce", "bp", "chef", "examen", "retenir",
    "temperatures", "adaptations", "sources",
    # charte du 16/12/2026
    "erreurs", "criteres", "jury", "dressage", "variantes", "versions", "complements", "conservation", "accords",
    "antigaspi", "application", "videos", "voir", "durabilite",
}

erreurs = []
avertissements = []


def normaliser(texte):
    """Minuscules sans accents, pour la recherche."""
    t = unicodedata.normalize("NFD", texte.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    t = t.replace("œ", "oe").replace("æ", "ae")
    return re.sub(r"\s+", " ", t).strip()


def lire_fiche(chemin):
    brut = chemin.read_text(encoding="utf-8")
    m = re.match(r"^---\n(.*?)\n---\n(.*)$", brut, re.S)
    if not m:
        erreurs.append(f"{chemin.name} : en-tête YAML manquant (bloc --- ... ---)")
        return None
    entete = yaml.safe_load(m.group(1)) or {}
    corps = m.group(2)

    fid = entete.get("id")
    if not fid or fid != chemin.stem:
        erreurs.append(f"{chemin.name} : l'id doit être identique au nom du fichier ({chemin.stem})")
    if entete.get("type") not in TYPES:
        erreurs.append(f"{chemin.name} : type inconnu « {entete.get('type')} »")
    if entete.get("niveau") and entete["niveau"] not in NIVEAUX:
        erreurs.append(f"{chemin.name} : niveau inconnu « {entete['niveau']} »")

    # Sections : « ## Titre {.classe} »
    sections = []
    intro = []
    courante = None
    for ligne in corps.splitlines():
        h = re.match(r"^##\s+(.+?)\s*(\{\.([a-z]+)\})?\s*$", ligne)
        if h:
            classe = h.group(3) or ""
            if classe and classe not in CLASSES_SECTION:
                avertissements.append(f"{chemin.name} : classe de section inconnue « {classe} »")
            courante = {"titre": h.group(1), "classe": classe, "md": []}
            sections.append(courante)
        elif courante is None:
            intro.append(ligne)
        else:
            courante["md"].append(ligne)
    for s in sections:
        s["md"] = "\n".join(s["md"]).strip()

    fiche = dict(entete)
    fiche["intro"] = "\n".join(intro).strip()
    fiche["sections"] = sections

    # Contrôles propres aux recettes
    rec = fiche.get("recette")
    if rec:
        ids = set()
        for g in rec.get("ingredients", []):
            for it in g.get("items", []):
                if "id" in it:
                    if it["id"] in ids:
                        erreurs.append(f"{chemin.name} : ingrédient en double « {it['id']} »")
                    ids.add(it["id"])
                if "nom" not in it:
                    erreurs.append(f"{chemin.name} : ingrédient sans nom dans « {g.get('groupe')} »")
                inconnues = set(it) - {"id", "nom", "qte", "unite", "note"}
                if inconnues:
                    erreurs.append(f"{chemin.name} : ingrédient « {it.get('id')} » mal écrit ({', '.join(map(str, inconnues))}) : "
                                   "mettre entre guillemets un nom ou une note qui contient une virgule")
        for ph in rec.get("phases", []):
            for e in ph.get("etapes", []):
                if not isinstance(e, str):
                    erreurs.append(f"{chemin.name} : étape mal écrite dans « {ph.get('titre')} » "
                                   "(mettre entre guillemets une étape qui contient « : »)")
                    continue
                for ref in re.findall(r"\[\[([a-z0-9-]+)\]\]", e):
                    if ref not in ids:
                        erreurs.append(f"{chemin.name} : l'étape cite [[{ref}]] qui n'existe pas")
    return fiche


def texte_recherche(f):
    morceaux = [f.get("titre", ""), f.get("nom_origine", ""), f.get("resume", ""), f.get("intro", "")]
    morceaux += f.get("tags", []) or []
    rec = f.get("recette") or {}
    for g in rec.get("ingredients", []):
        morceaux += [it.get("nom", "") for it in g.get("items", [])]
    for s in f.get("sections", []):
        morceaux += [s["titre"], s["md"]]
    t = " ".join(str(m) for m in morceaux)
    t = re.sub(r"[#*|\[\]()_>`-]", " ", t)
    return normaliser(t)


def main():
    # Le dictionnaire (annexe) est régénéré à partir des sections Vocabulaire des fiches.
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import dictionnaire
    import controle
    dico = dictionnaire.main()
    sommaire = yaml.safe_load((CONTENU / "sommaire.yaml").read_text(encoding="utf-8"))
    # Livres → parties : les parties sont numérotées dans l'ordre et gardent leur livre.
    parties, n = [], 0
    for l in sommaire.get("livres", []):
        for p in l.get("parties", []):
            n += 1
            p["numero"] = n
            p["livre"] = {"id": l["id"], "titre": l["titre"], "numero": l["numero"]}
            parties.append(p)
    sommaire["parties"] = parties
    vus = set()
    for p in parties:
        for c in p.get("chapitres", []):
            if c["id"] in vus:
                erreurs.append(f"sommaire : le chapitre « {c['id']} » apparaît deux fois")
            vus.add(c["id"])
    fiches = {}
    for chemin in sorted((CONTENU / "fiches").glob("*.md")):
        f = lire_fiche(chemin)
        if f:
            fiches[f["id"]] = f

    # Rattacher chaque fiche à sa place dans le sommaire
    place = {}
    for p in sommaire["parties"]:
        for c in p.get("chapitres", []):
            for fid in c.get("fiches", []) or []:
                if fid not in fiches:
                    erreurs.append(f"sommaire : la fiche « {fid} » n'existe pas")
                    continue
                place.setdefault(fid, (p, c))
    for fid in fiches:
        if fid not in place:
            avertissements.append(f"la fiche « {fid} » n'est rangée dans aucun chapitre")

    # Liens entre fiches : [texte](fiche:id)
    for f in fiches.values():
        tout = f["intro"] + " ".join(s["md"] for s in f["sections"])
        rec = f.get("recette") or {}
        tout += json.dumps(rec, ensure_ascii=False)
        for ref in re.findall(r"\(fiche:([a-z0-9-]+)\)", tout):
            if ref not in fiches:
                avertissements.append(f"{f['id']} : lien vers « {ref} », fiche pas encore écrite")

    # Numéros fixes (planche, folio) : attribués une fois pour toutes, dans contenu/numeros.yaml
    fnum = CONTENU / "numeros.yaml"
    numeros = yaml.safe_load(fnum.read_text(encoding="utf-8")) if fnum.exists() else {}
    numeros = numeros or {}
    nouveaux = [fid for fid in sorted(fiches) if fid not in numeros]
    suivant = max(numeros.values(), default=0) + 1
    for fid in nouveaux:
        numeros[fid] = suivant
        suivant += 1
    if nouveaux:
        lignes = ["# Numéros fixes des fiches (planche et folio). Attribués une fois pour toutes par construire.py :",
                  "# ne jamais modifier ni réutiliser un numéro, même si la fiche est supprimée."]
        lignes += [f"{k}: {v}" for k, v in sorted(numeros.items(), key=lambda x: x[1])]
        fnum.write_text("\n".join(lignes) + "\n", encoding="utf-8")
    for fid, f in fiches.items():
        f["numero"] = numeros[fid]

    # Dates de publication et de reprise (badges « Nouveau » et « Revu ») : contenu/dates.yaml, tenu à jour ici.
    # « avant-reprise » = fiche de la première version : pas de badge Nouveau.
    fdates = CONTENU / "dates.yaml"
    premiere_fois = not fdates.exists()
    dates = (yaml.safe_load(fdates.read_text(encoding="utf-8")) if fdates.exists() else {}) or {}
    dates = {k: {kk: str(vv) for kk, vv in (v or {}).items()} for k, v in dates.items()}
    aujourdhui = datetime.date.today().isoformat()
    change = premiere_fois
    for fid, f in fiches.items():
        d = dates.get(fid)
        if d is None:
            dates[fid] = d = {"publie": "avant-reprise" if premiere_fois else aujourdhui}
            change = True
        if f.get("charte") == 2 and not d.get("revu") and d.get("publie") != aujourdhui:
            d["revu"] = aujourdhui
            change = True
        for k in ("publie", "revu"):
            if d.get(k) and d[k] != "avant-reprise":
                f[k] = str(d[k])
    if change:
        lignes = ["# Dates de publication et de reprise des fiches, tenues par construire.py (badges Nouveau et Revu).",
                  "# Ne pas modifier à la main. « avant-reprise » = fiche de la première version."]
        for k in sorted(dates):
            d = dates[k]
            lignes.append(f"{k}: {{publie: {d.get('publie')}" + (f", revu: {d['revu']}" if d.get("revu") else "") + "}")
        fdates.write_text("\n".join(lignes) + "\n", encoding="utf-8")

    # Badges affichés (charte, section 5), calculés une fois ici pour l'appli.
    for f in fiches.values():
        m = []
        b = f.get("badges") or []
        if "examen" in b or (f.get("charte") != 2 and "examen" in (f.get("tags") or [])):
            m.append("examen")
        if f.get("fidelite") == "fidele":
            m.append("chefrec")
        if "classique" in b:
            m.append("classique")
        if f.get("niveau") in ("BP", "Chef"):
            m.append(f["niveau"])
        if m:
            f["marques"] = m

    # Contrôle qualité (charte, section 10) : bloquant pour les fiches reprises (charte: 2)
    schemas = {x.stem for x in (RACINE / "assets" / "schemas").glob("*.svg")}
    bloquants, anciennes, avert_q = controle.controler(fiches, place, dico, schemas)
    erreurs.extend(bloquants)
    avertissements.extend(avert_q)

    if erreurs:
        print("ERREURS :")
        for e in erreurs:
            print("  -", e)
        sys.exit(1)

    # Écriture
    (DATA / "fiches").mkdir(parents=True, exist_ok=True)
    for vieux in (DATA / "fiches").glob("*.json"):
        if vieux.stem not in fiches:
            vieux.unlink()
    for fid, f in fiches.items():
        if fid in place:
            p, c = place[fid]
            f["partie"] = {"id": p["id"], "titre": p["titre"], "numero": p["numero"], "livre": p["livre"]}
            f["chapitre"] = {"id": c["id"], "titre": c["titre"]}
        (DATA / "fiches" / f"{fid}.json").write_text(
            json.dumps(f, default=str, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    def resume(fid):
        f = fiches[fid]
        return {k: f.get(k) for k in ("id", "titre", "type", "niveau", "resume", "saisons", "nom_origine", "numero",
                                      "badges", "difficulte", "fidelite", "marques", "publie", "revu") if f.get(k)}

    som = {"titre": sommaire.get("titre", "L'Encyclopédie"), "parties": [],
           "livres": [{"id": l["id"], "numero": l["numero"], "titre": l["titre"], "description": l.get("description", ""),
                       "parties": [p["id"] for p in l.get("parties", [])]} for l in sommaire.get("livres", [])]}
    for p in sommaire["parties"]:
        pp = {k: p[k] for k in ("id", "numero", "titre", "description", "icone", "livre") if k in p}
        pp["chapitres"] = []
        for c in p.get("chapitres", []):
            pp["chapitres"].append({
                "id": c["id"], "titre": c["titre"],
                "fiches": [resume(fid) for fid in (c.get("fiches") or []) if fid in fiches],
            })
        som["parties"].append(pp)
    (DATA / "sommaire.json").write_text(json.dumps(som, default=str, ensure_ascii=False, indent=1), encoding="utf-8")

    rech = [dict(resume(fid), t=texte_recherche(f),
                 partie=f.get("partie", {}).get("titre", "")) for fid, f in fiches.items()]
    (DATA / "recherche.json").write_text(json.dumps(rech, default=str, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    (DATA / "dico.json").write_text(json.dumps(dico, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    # Ingrédients de chaque recette, pour l'outil « Que cuisiner avec… »
    ingr = {fid: [it["nom"] for g in f["recette"]["ingredients"] for it in g["items"] if it.get("nom")]
            for fid, f in sorted(fiches.items()) if f.get("recette")}
    (DATA / "ingredients.json").write_text(json.dumps(ingr, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    # Fichiers à garder hors ligne
    fichiers = ["./", "index.html", "manifest.webmanifest"]
    for dossier in ("css", "js", "assets", "data"):
        for fp in sorted((RACINE / dossier).rglob("*")):
            if fp.is_file() and not fp.name.startswith("."):
                fichiers.append(fp.relative_to(RACINE).as_posix())

    empreinte = hashlib.sha256()
    for fp in fichiers:
        chemin = RACINE / fp
        if chemin.is_file() and fp != "data/version.json":
            empreinte.update(chemin.read_bytes())
    nouv = yaml.safe_load((CONTENU / "nouveautes.yaml").read_text(encoding="utf-8")) or []
    version = {
        "version": empreinte.hexdigest()[:10],
        "nouveautes": nouv,
        "fiches": len(fiches),
    }
    (DATA / "version.json").write_text(json.dumps(version, default=str, ensure_ascii=False, indent=1), encoding="utf-8")

    # Le service worker reçoit chaque fichier avec l'empreinte de son contenu : à la mise à jour,
    # le téléphone ne retélécharge que les fichiers dont l'empreinte a changé.
    def empreinte_de(fp):
        chemin = RACINE / fp
        if fp == "./" or not chemin.is_file():
            chemin = RACINE / "index.html"
        return hashlib.sha256(chemin.read_bytes()).hexdigest()[:12]
    liste = [[fp, version["version"] if fp == "data/version.json" else empreinte_de(fp)] for fp in fichiers]
    gabarit = (RACINE / "outils" / "sw.gabarit.js").read_text(encoding="utf-8")
    sw = gabarit.replace("__VERSION__", version["version"]).replace(
        "__FICHIERS__", json.dumps(liste, ensure_ascii=False, separators=(",", ":")))
    (RACINE / "sw.js").write_text(sw, encoding="utf-8")

    for a in avertissements:
        print("  (à noter)", a)
    n_rep = sum(1 for f in fiches.values() if f.get("charte") == 2)
    print(f"Qualité : {n_rep} fiche(s) reprise(s), conformes à la charte ; "
          f"{len(anciennes)} ancienne(s) fiche(s) à reprendre ({sum(len(v) for v in anciennes.values())} manquements)")
    if "--qualite" in sys.argv:
        for fid, pbs in sorted(anciennes.items()):
            print(f"  {fid} : " + " ; ".join(pbs))
    print(f"OK : {len(fiches)} fiches, {len(fichiers)} fichiers hors ligne, version {version['version']}")


if __name__ == "__main__":
    main()
