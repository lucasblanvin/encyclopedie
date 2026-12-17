#!/usr/bin/env python3
"""
Teste l'appli dans Firefox (le navigateur de Lucas), comme sur le Fold plié et déplié.

Pour chaque style, en clair et en sombre, plié et déplié, le script ouvre une série de pages et vérifie :
  - aucune erreur du code (window.__erreurs, rempli par index.html) ;
  - aucune page « pas disponible » ;
  - aucun texte cassé à l'écran : « undefined », « NaN », « [[ », « null ».
Il peut aussi prendre des captures d'écran (option --captures) dans /tmp/captures.

Prérequis (installés une fois dans l'espace de travail de Claude, pas dans le dépôt) :
  Firefox et geckodriver dans /opt/ff/bin (conda-forge), et `pip install selenium`.

Usage :
  python3 outils/tester.py                 # tout tester
  python3 outils/tester.py --rapide        # un style, clair, plié et déplié
  python3 outils/tester.py --pages fiche/blanquette-de-veau --captures
"""
import argparse
import functools
import http.server
import json
import os
import socketserver
import sys
import threading
import time
from pathlib import Path

from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service

RACINE = Path(__file__).resolve().parent.parent
FF = Path("/opt/ff/bin")
PORT = 8799

# Tailles d'écran (en pixels CSS) : Fold plié et Fold déplié.
ECRANS = {"plie": (412, 900), "deplie": (884, 1000)}
MODES = ["clair", "sombre"]


def styles_de_l_appli():
    """Les styles proposés par l'appli (liste tenue dans js/styles.json si elle existe)."""
    import re
    return re.findall(r'\{ id: "([a-z]+)", fond:', (RACINE / "js" / "noyau" / "styles.js").read_text(encoding="utf-8"))


def variantes_de_l_appli():
    """Chaque style avec chacune de ses variantes, écrits « style:variante »."""
    import re
    texte = (RACINE / "js" / "noyau" / "styles.js").read_text(encoding="utf-8")
    res = []
    for bloc in re.split(r'\n  \{ id: ', texte)[1:]:
        st = re.match(r'"([a-z]+)"', bloc).group(1)
        res += [f"{st}:{v}" for v in re.findall(r'\{ id: "([a-z]+)", nom:', bloc)]
    return res


def pages_par_defaut():
    """Accueil, un livre, une partie, une fiche de chaque type, recherche, outils, carnet, réglages."""
    som = json.loads((RACINE / "data" / "sommaire.json").read_text(encoding="utf-8"))
    idx = json.loads((RACINE / "data" / "recherche.json").read_text(encoding="utf-8"))
    pages = ["", "livre/" + som["livres"][1]["id"], "partie/" + som["parties"][0]["id"]]
    vus = set()
    for f in idx:
        if f["type"] not in vus and not f["id"].startswith("dictionnaire-"):
            vus.add(f["type"])
            pages.append("fiche/" + f["id"])
    pages += ["recherche?q=beurre", "outils", "avec", "prix", "coeur", "salaison", "index?vue=mots", "saisons", "menus", "convertisseur", "favoris",
              "mes-recettes", "carnet", "reglages", "reglages/apparence"]
    return pages


def serveur():
    class Gestion(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def do_GET(self):
            # /__cadre?l=412&h=900 : une page qui contient l'appli dans un cadre de cette taille.
            # Firefox sans écran refuse les fenêtres de moins de 500 px ; le cadre donne à l'appli
            # exactement la largeur du Fold plié.
            if self.path.startswith("/__cadre"):
                q = dict(x.split("=") for x in self.path.split("?", 1)[1].split("&"))
                html = (f'<!doctype html><body style="margin:0;background:#888">'
                        f'<iframe id="app" src="/" style="border:0;display:block;width:{q["l"]}px;height:{q["h"]}px"></iframe>')
                corps = html.encode()
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(corps)))
                self.end_headers()
                self.wfile.write(corps)
                return
            super().do_GET()

    gestion = functools.partial(Gestion, directory=str(RACINE))
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", PORT), gestion)
    srv.handle_error = lambda *a: None  # page rechargée avant la fin : sans importance
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def navigateur():
    o = Options()
    o.binary_location = str(FF / "firefox")
    o.add_argument("-headless")
    o.set_preference("dom.serviceWorkers.enabled", False)  # tester les fichiers du dépôt, pas un cache
    # Couper les connexions automatiques de Firefox (mises à jour, listes de sécurité) : inutiles ici.
    for cle, val in [("services.settings.server", "http://127.0.0.1:9/"), ("app.update.disabledForTesting", True),
                     ("browser.safebrowsing.malware.enabled", False), ("browser.safebrowsing.phishing.enabled", False),
                     ("network.connectivity-service.enabled", False), ("network.captive-portal-service.enabled", False),
                     ("extensions.getAddons.cache.enabled", False), ("toolkit.telemetry.enabled", False)]:
        o.set_preference(cle, val)
    d = webdriver.Firefox(options=o, service=Service(str(FF / "geckodriver")))
    d.set_window_size(1100, 1200)
    return d


def tester(pages, styles, modes, ecrans, captures):
    srv = serveur()
    base = f"http://127.0.0.1:{PORT}/"
    problemes = []
    if captures:
        Path("/tmp/captures").mkdir(exist_ok=True)
    d = navigateur()
    try:
        for nom_ecran in ecrans:
            l, h = ECRANS[nom_ecran]
            d.switch_to.default_content()
            d.get(f"{base}__cadre?l={l}&h={h}")
            cadre = d.find_element("id", "app")
            for style in styles:
                for mode in modes:
                    d.switch_to.default_content()
                    d.switch_to.frame(cadre)
                    d.execute_script(
                        "localStorage.setItem('encyclopedie.v1', JSON.stringify(Object.assign("
                        "JSON.parse(localStorage.getItem('encyclopedie.v1')||'{}'),"
                        "{reglages:{style:arguments[0],variante:arguments[2],mode:arguments[1],taille:100,niveau:'chef',animations:false}})));"
                        "sessionStorage.setItem('ouvert','1');", style.split(":")[0], mode, style.split(":")[1] if ":" in style else None)
                    for p in pages:
                        d.switch_to.default_content()
                        d.switch_to.frame(cadre)
                        d.execute_script("location.hash = '#/' + arguments[0]; location.reload();", p)
                        time.sleep(1.0)
                        err = d.execute_script("return window.__erreurs || []")
                        texte = d.execute_script("return document.body.innerText")
                        ou = f"{nom_ecran} · {style} · {mode} · #/{p}"
                        for e in err:
                            problemes.append(f"{ou} : erreur du code : {e}")
                        if "n'est pas disponible" in texte:
                            problemes.append(f"{ou} : page « pas disponible »")
                        for mot in ("undefined", "NaN", "[[", "null"):
                            if mot in texte:
                                problemes.append(f"{ou} : texte cassé « {mot} »")
                        if captures:
                            n = f"{nom_ecran}-{style.replace(':', '-')}-{mode}-{p.replace('/', '_').replace('?', '_') or 'accueil'}.png"
                            d.switch_to.default_content()
                            cadre.screenshot(f"/tmp/captures/{n}")
    finally:
        d.quit()
        srv.shutdown()
    return problemes


SCENARIO = [
    # (description, page à ouvrir ou None, code JavaScript à exécuter dans l'appli)
    ("ouvrir une recette", "fiche/blanquette-de-veau", ""),
    ("couverts +1", None, "document.querySelector('[data-pas=\"1\"]').click()"),
    ("onglet Étapes", None, "document.querySelector('[data-onglet-choix=\"etapes\"]').click()"),
    ("PDF d'une fiche", None, "document.querySelector('[data-act=\"plus\"]').click(); setTimeout(() => { document.querySelector('[data-m=\"pdf\"]').click(); setTimeout(() => document.querySelector('dialog [value=\"oui\"]').click(), 300); }, 300)"),
    ("onglet Savoir", None, "document.querySelector('[data-onglet-choix=\"savoir\"]').click()"),
    ("replier une section", None, "document.querySelector('.sec-titre').click()"),
    ("table des matières de la fiche", None, "document.querySelector('[data-toc]').click()"),
    ("cocher une étape", None, "document.querySelector('input[data-etape]').click()"),
    ("lancer un minuteur", None, "document.querySelector('.minut').click()"),
    ("arrêter le minuteur", None, "document.querySelector('#minuteurs [data-stop]').click()"),
    ("favori", None, "document.querySelector('[data-act=\"favori\"]').click()"),
    ("menu ⋯ → courses", None, "document.querySelector('[data-act=\"plus\"]').click(); setTimeout(() => document.querySelector('[data-m=\"courses\"]').click(), 200)"),
    ("mode cuisine", None, "document.querySelector('[data-act=\"cuisine\"]').click()"),
    ("étape suivante", None, "document.querySelector('.cuisine [data-c=\"suiv\"]').click()"),
    ("toucher la moitié droite de l'étape", None, "var z = document.querySelector('.cu-corps'), r = z.getBoundingClientRect(); z.dispatchEvent(new MouseEvent('click', {bubbles: true, clientX: r.right - 10, clientY: r.top + 20}))"),
    ("toucher la moitié gauche de l'étape", None, "var z = document.querySelector('.cu-corps'), r = z.getBoundingClientRect(); z.dispatchEvent(new MouseEvent('click', {bubbles: true, clientX: r.left + 10, clientY: r.top + 20}))"),
    ("ajouter une recette en mode cuisine", None, "document.querySelector('.cuisine [data-c=\"ajouter\"]').click(); setTimeout(() => document.querySelector('dialog').close(), 300)"),
    ("ingrédients en mode cuisine", None, "document.querySelector('.cuisine [data-c=\"ingredients\"]').click(); setTimeout(() => document.querySelector('dialog').close(), 200)"),
    ("quitter le mode cuisine", None, "document.querySelector('.cuisine [data-c=\"quitter\"]').click()"),
    ("fiche technique", None, "document.querySelector('[data-onglet-choix=\"ft\"]').click()"),
    ("liste de courses", "courses", ""),
    ("favoris", "favoris", ""),
    ("réglages : style carnet", "reglages/apparence", "[...document.querySelectorAll('[data-reg=\"style\"]')].find((b) => b.dataset.val.includes('carnet')).click()"),
    ("réglages : retour au style livre", None, "document.querySelector('[data-reg=\"style\"]').click()"),
    ("réglages : mode sombre", None, "document.querySelectorAll('[data-reg=\"mode\"]')[2].click()"),
    ("convertisseur", "convertisseur", ""),
    ("menus", "menus", ""),
    ("index", "index", ""),
    ("saisons", "saisons", ""),
    ("nouvelle entrée de carnet", "carnet-entree/nouveau?type=essai", ""),
    ("réglages : mes données", "reglages/donnees", ""),
    ("réglages : l'appli", "reglages/appli", ""),
    ("recherche avec filtre", "recherche?q=sauce", "document.querySelectorAll('.filtres button')[1].click()"),
    ("lien vers le dictionnaire", "dico/ciseler", ""),
    ("minuteur libre", "outils", "document.querySelector('a[href=\"#/minuteur\"]').click(); setTimeout(() => document.querySelector('dialog').close(), 300)"),
]


def scenario():
    """Clique partout comme Lucas : les boutons doivent marcher sans erreur du code."""
    srv = serveur()
    base = f"http://127.0.0.1:{PORT}/"
    d = navigateur()
    pb = []
    try:
        for nom_ecran in ECRANS:
            l, h = ECRANS[nom_ecran]
            d.switch_to.default_content()
            d.get(f"{base}__cadre?l={l}&h={h}")
            cadre = d.find_element("id", "app")
            d.switch_to.frame(cadre)
            d.execute_script("localStorage.clear(); sessionStorage.setItem('ouvert','1');"
                             "localStorage.setItem('encyclopedie.v1', JSON.stringify({reglages:{animations:false}}))")
            for desc, page, js in SCENARIO:
                if page is not None:
                    d.execute_script("location.hash = '#/' + arguments[0];", page)
                    time.sleep(0.8)
                if js:
                    try:
                        d.execute_script(js)
                    except Exception as e:
                        pb.append(f"{nom_ecran} · {desc} : impossible ({str(e).splitlines()[0][:120]})")
                    time.sleep(0.6)
                for e in d.execute_script("const e = window.__erreurs.slice(); window.__erreurs.length = 0; return e"):
                    pb.append(f"{nom_ecran} · {desc} : erreur du code : {e}")
                if "n'est pas disponible" in d.execute_script("return document.body.innerText"):
                    pb.append(f"{nom_ecran} · {desc} : page « pas disponible »")
    finally:
        d.quit()
        srv.shutdown()
    return pb


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--rapide", action="store_true")
    a.add_argument("--captures", action="store_true")
    a.add_argument("--pages", nargs="*")
    a.add_argument("--styles", nargs="*")
    a.add_argument("--variantes", action="store_true", help="tester chaque variante de chaque style")
    a.add_argument("--modes", nargs="*")
    a.add_argument("--ecrans", nargs="*")
    x = a.parse_args()
    styles = x.styles or (styles_de_l_appli()[:1] if x.rapide else variantes_de_l_appli() if x.variantes else styles_de_l_appli())
    modes = x.modes or (["clair"] if x.rapide else MODES)
    ecrans = x.ecrans or list(ECRANS)
    pages = x.pages if x.pages is not None else pages_par_defaut()
    t = time.time()
    pb = tester(pages, styles, modes, ecrans, x.captures)
    n = len(pages) * len(styles) * len(modes) * len(ecrans)
    print(f"{n} pages testées en {time.time() - t:.0f} s (Firefox)")
    if x.pages is None:
        pb += scenario()
        print(f"Scénario d'utilisation : {len(SCENARIO)} actions, plié et déplié")
    for p in pb:
        print("  PROBLÈME", p)
    print("OK" if not pb else f"{len(pb)} problème(s)")
    sys.exit(1 if pb else 0)


if __name__ == "__main__":
    main()
