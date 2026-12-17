"""
Contrôle qualité des fiches, selon la charte (docs/charte.md, section 10).

- Une fiche **reprise** porte `charte: 2` dans son en-tête : tout manquement BLOQUE la publication.
- Une fiche **ancienne** (pas encore reprise) est seulement comptée dans le bilan : elle reste visible
  telle quelle jusqu'à sa reprise (décision du 16/12/2026).

Appelé par construire.py. `python3 outils/construire.py --qualite` affiche le détail fiche par fiche.
"""
import re
from collections import Counter
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent

NIVEAUX = {"CAP", "BP", "Chef"}
SAISONS = {"printemps", "ete", "automne", "hiver", "toute-annee"}
ALLERGENES = {"gluten", "crustaces", "oeufs", "poissons", "arachides", "soja", "lait", "fruits-a-coque",
              "celeri", "moutarde", "sesame", "sulfites", "lupin", "mollusques"}
BADGES = {"examen", "classique"}
FIDELITES = {"fidele", "reference", "traditionnelle", "esprit"}

# Sources interdites (charte, section 3). Les recettes d'offices de tourisme et d'interprofessions
# se repèrent à la relecture ; ici, les sites qu'on reconnaît à coup sûr.
INTERDITES = [r"wikip[ée]dia", r"marmiton", r"750\s?g\b", r"cuisineaz", r"cuisine-?actuelle", r"journal ?des ?femmes",
              r"ptitchef", r"supertoinette", r"aufeminin", r"cuisine ?az\b"]

# Sections obligatoires par type (classes de section ; « titre: » = repérée par son titre).
FIN = ["voir", "retenir", "sources"]
OBLIGATOIRES = {
    "recette": ["histoire", "science", "hygiene", "erreurs", "dressage", "conservation", "adaptations", "antigaspi"] + FIN,
    "technique": ["science", "titre:Matériel", "criteres", "erreurs", "application", "titre:Vocabulaire"] + FIN,
    "produit": ["histoire", "hygiene", "antigaspi", "titre:Nutrition", "titre:Vocabulaire"] + FIN,
    "epice": ["histoire", "titre:Vocabulaire"] + FIN,
    "fromage": ["histoire", "titre:Vocabulaire"] + FIN,
    "vin": FIN,
    "pays": ["histoire", "titre:Vocabulaire"] + FIN,
    "region": ["histoire"] + FIN,
    "chef": ["titre:Vocabulaire"] + FIN,
    "histoire": FIN,
    "article": FIN,
}
# Parties dont les produits doivent avoir une section « Pêche responsable » {.durabilite}
PARTIES_DURABILITE = {"poissons", "fruits-de-mer"}
# Repères de longueur (en mots), pour un simple avertissement
REPERES = {"recette": 600, "technique": 900, "produit": 1000, "epice": 900, "fromage": 700, "pays": 2000,
           "region": 1200, "chef": 800, "histoire": 1000, "vin": 900, "article": 700}

RE_TON = re.compile(r"(?<![\w’'-])(je|j['’]|tu|nous|vous)(?![\w-])", re.I)


def _sans_citations(t):
    t = re.sub(r"«[^»]*»", " ", t)                 # citations entre guillemets
    t = re.sub(r"“[^”]*”|\"[^\"]*\"", " ", t)
    t = re.sub(r"^>.*$", " ", t, flags=re.M)        # blocs de citation
    t = re.sub(r"\*[^*\n]+\*", " ", t)              # titres d'œuvres en italique
    t = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", t)  # garder le texte des liens
    return t


def controler(fiches, place, dico, schemas):
    """Renvoie (erreurs bloquantes, bilan des anciennes fiches {id: [problèmes]}, avertissements)."""
    # Liens entrants (hors dictionnaire généré et bibliographie)
    entrants = Counter()
    for f in fiches.values():
        if f["id"].startswith("dictionnaire-"):
            continue
        tout = f["intro"] + " ".join(s["md"] for s in f["sections"]) + str(f.get("recette") or "")
        for ref in set(re.findall(r"\(fiche:([a-z0-9-]+)\)", tout)):
            if ref != f["id"]:
                entrants[ref] += 1

    bloquants, anciennes, avert = [], {}, []
    for fid, f in fiches.items():
        if fid.startswith("dictionnaire-"):
            continue
        pb = problemes(f, place.get(fid), fiches, dico, schemas, entrants)
        if f.get("charte") == 2:
            bloquants += [f"{fid} : {p}" for p in pb if not p.startswith("~")]
            avert += [f"{fid} : {p[1:]}" for p in pb if p.startswith("~")]
        elif pb:
            anciennes[fid] = [p.lstrip("~") for p in pb]
    return bloquants, anciennes, avert


def problemes(f, place, fiches, dico, schemas, entrants):
    pb = []
    t = f.get("type")
    classes = {s["classe"] for s in f["sections"] if s["classe"]}
    titres = [s["titre"] for s in f["sections"]]
    texte = f["intro"] + "\n" + "\n".join(s["titre"] + "\n" + s["md"] for s in f["sections"])
    rec = f.get("recette") or {}
    texte_rec = " ".join(str(e) for ph in rec.get("phases", []) for e in ph.get("etapes", []))

    # 1. En-tête
    for champ in ("titre", "resume", "niveau", "saisons"):
        if not f.get(champ):
            pb.append(f"en-tête : champ « {champ} » absent")
    if f.get("niveau") and f["niveau"] not in NIVEAUX:
        pb.append(f"en-tête : niveau inconnu « {f['niveau']} »")
    for s in f.get("saisons") or []:
        if s not in SAISONS:
            pb.append(f"en-tête : saison inconnue « {s} »")
    for a in f.get("allergenes") or []:
        if a not in ALLERGENES:
            pb.append(f"en-tête : allergène inconnu « {a} »")
    for b in f.get("badges") or []:
        if b not in BADGES:
            pb.append(f"en-tête : badge inconnu « {b} »")
    if t in ("recette", "technique"):
        d = f.get("difficulte")
        if not isinstance(d, int) or not 1 <= d <= 5:
            pb.append("en-tête : difficulté de 1 à 5 absente")
    if t in ("recette", "produit") and "allergenes" not in f:
        pb.append("en-tête : liste des allergènes absente (mettre [] s'il n'y en a pas)")

    # 2. Sections obligatoires
    exig = list(OBLIGATOIRES.get(t, FIN))
    if "examen" in (f.get("badges") or []):
        exig += ["examen", "jury"]
    if t == "produit" and place and place[0]["id"] in PARTIES_DURABILITE:
        exig.append("durabilite")
    for e in exig:
        if e.startswith("titre:"):
            if not any(x.startswith(e[6:]) for x in titres):
                pb.append(f"section « {e[6:]} » absente")
        elif e not in classes:
            pb.append(f"section {{.{e}}} absente")
    for s in f["sections"]:
        if not s["md"].strip():
            pb.append(f"section « {s['titre']} » vide")

    # 3. Sources
    src = next((s["md"] for s in f["sections"] if s["classe"] == "sources"), "")
    if not src.strip():
        pb.append("aucune source")
    for motif in INTERDITES:
        if re.search(motif, src, re.I):
            pb.append(f"source interdite ({motif.replace(chr(92), '')})")

    # 4. Liens cassés
    tout = texte + " " + str(rec)
    for ref in re.findall(r"\(fiche:([a-z0-9-]+)\)", tout):
        if ref not in fiches:
            pb.append(f"lien cassé vers la fiche « {ref} »")
    for ref in re.findall(r"\(dico:([a-z0-9-]+)\)", tout):
        if ref not in dico:
            pb.append(f"lien cassé vers le dictionnaire « {ref} »")
    for ref in re.findall(r"\(schema:([a-z0-9-]+)\)", tout):
        if ref not in schemas:
            pb.append(f"schéma introuvable « {ref} »")

    # 5. Recette complète
    if t == "recette":
        if f.get("fidelite") not in FIDELITES:
            pb.append("recette : mention de fidélité absente (fidele, reference, traditionnelle, esprit)")
        if f.get("fidelite") in ("fidele", "esprit"):
            chef = f.get("chef")
            if not chef or chef not in fiches or fiches[chef].get("type") != "chef":
                pb.append("recette de chef : champ « chef » absent ou sans portrait")
        if not rec.get("rendement"):
            pb.append("recette : rendement absent")
        temps = rec.get("temps") or {}
        if not (temps.get("total") or rec.get("temps_total")):
            pb.append("recette : temps absents")
        if not rec.get("progression"):
            pb.append("recette : progression absente")
        for i, tp in enumerate(rec.get("progression") or []):
            if not (isinstance(tp, dict) and isinstance(tp.get("debut"), int) and isinstance(tp.get("duree"), int)
                    and tp["duree"] > 0 and isinstance(tp.get("tache"), str) and tp["tache"].strip()):
                pb.append(f"recette : progression, tâche {i + 1} mal écrite (debut et duree en minutes, tache)")
        for g in rec.get("ingredients", []):
            for it in g.get("items", []):
                if it.get("qte") is None and it.get("unite") != "PM":
                    pb.append(f"recette : ingrédient « {it.get('nom')} » sans quantité ni PM")

    # 6. Ton
    for m in RE_TON.finditer(_sans_citations(texte + "\n" + texte_rec)):
        pb.append(f"ton : « {m.group(0)} » (écrire à l'infinitif, sans je, tu, nous, vous)")
        break

    # 8. Fiche orpheline
    if not entrants[f["id"]] and f["id"] != "bibliographie":
        pb.append("fiche orpheline : aucune autre fiche n'y renvoie")

    # 9. Mentions de travail inachevé
    if re.search(r"à vérifier|\bTODO\b|non vérifié", texte + texte_rec, re.I):
        pb.append("mention « à vérifier », « TODO » ou « non vérifié »")

    # Avertissement : longueur (préfixe ~ = non bloquant)
    mots = len(re.sub(r"[|*#>-]", " ", texte).split())
    if t in REPERES and mots < REPERES[t] * 0.6:
        pb.append(f"~longueur : {mots} mots, repère du type {REPERES[t]}")
    return pb
