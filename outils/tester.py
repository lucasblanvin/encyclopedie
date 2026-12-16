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
    f = RACINE / "js" / "styles.json"
    if f.exists():
        return [s["id"] for s in json.loads(f.read_text(encoding="utf-8"))]
    return ["livre", "magazine", "carnet"]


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
    pages += ["recherche?q=beurre", "outils", "carnet", "reglages", "reglages/apparence"]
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
                        "{reglages:{style:arguments[0],mode:arguments[1],taille:100,niveau:'chef',animations:false}})));"
                        "sessionStorage.setItem('ouvert','1');", style, mode)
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
                            n = f"{nom_ecran}-{style}-{mode}-{p.replace('/', '_').replace('?', '_') or 'accueil'}.png"
                            d.switch_to.default_content()
                            cadre.screenshot(f"/tmp/captures/{n}")
    finally:
        d.quit()
        srv.shutdown()
    return problemes


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--rapide", action="store_true")
    a.add_argument("--captures", action="store_true")
    a.add_argument("--pages", nargs="*")
    a.add_argument("--styles", nargs="*")
    a.add_argument("--modes", nargs="*")
    a.add_argument("--ecrans", nargs="*")
    x = a.parse_args()
    styles = x.styles or (styles_de_l_appli()[:1] if x.rapide else styles_de_l_appli())
    modes = x.modes or (["clair"] if x.rapide else MODES)
    ecrans = x.ecrans or list(ECRANS)
    pages = x.pages if x.pages is not None else pages_par_defaut()
    t = time.time()
    pb = tester(pages, styles, modes, ecrans, x.captures)
    n = len(pages) * len(styles) * len(modes) * len(ecrans)
    print(f"{n} pages testées en {time.time() - t:.0f} s (Firefox)")
    for p in pb:
        print("  PROBLÈME", p)
    print("OK" if not pb else f"{len(pb)} problème(s)")
    sys.exit(1 if pb else 0)


if __name__ == "__main__":
    main()
