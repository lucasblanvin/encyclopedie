"""Génère les fiches du dictionnaire (annexe) : contenu/fiches/dictionnaire-*.md.

Sources, dans l'ordre de priorité pour la définition :
  1. la fiche vocabulaire-professionnel (tableaux « Terme | Sens ») ;
  2. contenu/dictionnaire-complements.yaml (mots de base écrits pour le dictionnaire) ;
  3. les sections « ## Vocabulaire » de toutes les fiches (listes « **Mot** : sens » ou tableaux).
Chaque terme renvoie vers toutes les fiches qui le définissent ou le traitent.
Appelé automatiquement par construire.py : ne jamais modifier les fiches dictionnaire-* à la main.
"""
import re
import unicodedata
from collections import OrderedDict
from pathlib import Path

import yaml

RACINE = Path(__file__).resolve().parent.parent
FICHES = RACINE / "contenu" / "fiches"
COMPLEMENTS = RACINE / "contenu" / "dictionnaire-complements.yaml"

# Groupes de lettres : une fiche par groupe (pages de taille raisonnable sur téléphone).
GROUPES = ["a", "b", "c", "d", "e", "f-g", "h-l", "m", "n-o", "p", "q-r", "s", "t-z"]
LIEN_MAX = 4


def cle(t):
    t = unicodedata.normalize("NFD", t.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    t = re.sub(r"^[^a-z0-9]+", "", t)
    return t.strip()


def lettre_groupe(t):
    l = cle(t)[:1] or "a"
    if not l.isalpha():
        return GROUPES[0]
    for g in GROUPES:
        a, _, b = g.partition("-")
        if a <= l <= (b or a):
            return g
    return GROUPES[-1]


def lire(f):
    s = f.read_text(encoding="utf-8")
    fid = re.search(r"^id:\s*(\S+)", s, re.M).group(1)
    titre = re.search(r'^titre:\s*"?(.*?)"?\s*$', s, re.M).group(1)
    return s, fid, titre


def main():
    titres = {}
    entrees = OrderedDict()  # cle -> {terme, defs:[(prio, def)], fiches:[]}

    def ajouter(terme, d, prio, fiche=None, en=None):
        terme = terme.strip().strip("*").strip()
        k = cle(terme)
        if not k:
            return
        e = entrees.setdefault(k, {"terme": terme, "defs": [], "fiches": [], "en": None})
        if en and not e["en"]:
            e["en"] = en.strip().strip("*").strip()
        if d:
            e["defs"].append((prio, terme, d.strip()))
        if fiche and fiche not in e["fiches"]:
            e["fiches"].append(fiche)

    fichiers = sorted(f for f in FICHES.glob("*.md") if not f.name.startswith("dictionnaire-"))
    for f in fichiers:
        s, fid, titre = lire(f)
        titres[fid] = titre
        if fid == "vocabulaire-professionnel":
            for m in re.finditer(r"^\|\s*\*\*(.+?)\*\*\s*\|\s*(.+?)\s*\|\s*$", s, re.M):
                ajouter(m.group(1), m.group(2), 0)
            continue
        sec = re.search(r"^## Vocabulaire[^\n]*\n(.*?)(?=^## |\Z)", s, re.M | re.S)
        if not sec:
            continue
        for l in sec.group(1).splitlines():
            # Format de la charte : « - **Terme** (en : *english*) : définition. » (l'anglais est facultatif)
            m = re.match(r"^[-*] \*\*(.+?)\*\*\s*(?:\(en\s*:\s*(.+?)\)\s*)?:\s*(.+)$", l)
            if m:
                ajouter(m.group(1), m.group(3), 2, fid, m.group(2))
                continue
            if not m:
                m = re.match(r"^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*$", l)
                if m and (m.group(1).strip("* ") in ("Mot", "Terme") or set(m.group(1)) <= set("-: ")):
                    m = None
            if m:
                ajouter(m.group(1), m.group(2), 2, fid)

    for c in yaml.safe_load(COMPLEMENTS.read_text(encoding="utf-8")) or []:
        ajouter(c["terme"], c["def"], 1)
        for fid in c.get("fiches") or []:
            if fid not in titres:
                raise SystemExit(f"dictionnaire-complements : fiche inconnue {fid} ({c['terme']})")
            ajouter(c["terme"], None, 1, fid)

    # Écriture
    for vieux in FICHES.glob("dictionnaire-*.md"):
        vieux.unlink()
    par_groupe = {g: [] for g in GROUPES}
    for k, e in entrees.items():
        if not e["defs"]:
            continue
        par_groupe[lettre_groupe(e["terme"])].append((k, e))

    total = 0
    for g in GROUPES:
        items = sorted(par_groupe[g], key=lambda x: x[0])
        total += len(items)
        lettres = g.upper().replace("-", " à ")
        lignes = [
            "---",
            f"id: dictionnaire-{g}",
            "type: article",
            f'titre: "Dictionnaire : {lettres}"',
            "niveau: CAP",
            f'resume: "Les termes de cuisine de {lettres} : {len(items)} définitions courtes, '
            'chacune avec un lien vers la fiche qui en parle."',
            "saisons: [toute-annee]",
            "allergenes: []",
            "tags: [dictionnaire, vocabulaire, lexique, annexe]",
            "# Fiche générée par outils/dictionnaire.py : ne pas modifier à la main.",
            "---",
            "",
            "Définitions courtes ; le détail est dans la fiche indiquée par la flèche. "
            "Lexique de base de l'examen : [vocabulaire professionnel](fiche:vocabulaire-professionnel).",
            "",
        ]
        courante = None
        for k, e in items:
            l = k[:1].upper() if k[:1].isalpha() else "#"
            if l != courante:
                lignes += [f"## {l}", ""]
                courante = l
            _, terme, d = sorted(e["defs"], key=lambda x: x[0])[0]
            d = d.strip()
            if d[:1].islower():
                d = d[0].upper() + d[1:]
            if d[-1:] not in ".!?…":
                d += "."
            liens = [f"[{titres[f]}](fiche:{f})" for f in e["fiches"][:LIEN_MAX]]
            en = f" (en : *{e['en']}*)" if e.get("en") else ""
            ligne = f"- **{terme}**{en} : {d.rstrip()}"
            if liens:
                ligne += " → " + ", ".join(liens)
            lignes.append(ligne)
        if courante:
            lignes.append("")
        lignes += [
            "## Sources {.sources}",
            "",
            "- Sections Vocabulaire des fiches du manuel (chaque terme renvoie à sa fiche, où figurent les sources).",
            "- Fiche [Vocabulaire professionnel de cuisine](fiche:vocabulaire-professionnel) et définitions de base du manuel.",
            "",
        ]
        (FICHES / f"dictionnaire-{g}.md").write_text("\n".join(lignes), encoding="utf-8")
    print(f"Dictionnaire : {total} termes en {len(GROUPES)} fiches")
    # Index des termes pour les liens [mot](dico:cle) : cle -> (fiche du dictionnaire, terme affiché)
    index = {}
    for g in GROUPES:
        for k, e in par_groupe[g]:
            _, terme, _ = sorted(e["defs"], key=lambda x: x[0])[0]
            index[cle_lien(terme)] = [f"dictionnaire-{g}", terme]
    return index


def cle_lien(terme):
    """Clé d'un terme dans un lien : « Beurre manié » -> beurre-manie."""
    return re.sub(r"[^a-z0-9]+", "-", cle(terme)).strip("-")


if __name__ == "__main__":
    main()
