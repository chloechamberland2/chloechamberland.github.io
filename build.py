#!/usr/bin/env python3
"""
Génère le site à partir des dossiers.

  python3 build.py                              -> régénère tout
  python3 build.py matiere "Bases de données"   -> crée une nouvelle matière
  python3 build.py projet programmation "Mon projet"  -> crée un squelette de projet

Aucune installation requise (Python 3 seulement).
Sur GitHub, ce script est lancé automatiquement à chaque push (voir .github/workflows).
"""
import html
import json
import re
import sys
import unicodedata
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent
NOM = "Chloe Chamberland"          # <- ton nom affiché en haut à droite
MARK = "<!-- généré par build.py -->"
PALETTE = ["#ef476f", "#f78c28", "#ffc43d", "#06b48b", "#118ab2", "#7b5cff", "#e0449b", "#3d9970"]
SKIP = {"index.html", "matiere.json", "projet.json"}
IMAGES = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg"}
ICONES = {".pdf": "📄", ".zip": "🗜️", ".py": "🐍", ".js": "📜", ".sql": "🗄️", ".md": "📝",
          ".txt": "📝", ".docx": "📘", ".pptx": "📊", ".xlsx": "📈", ".html": "🌐"}

e = html.escape


# ---------------------------------------------------------------- utilitaires
def slug(texte):
    s = unicodedata.normalize("NFKD", texte).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-") or "sans-nom"


def lire_json(chemin):
    try:
        return json.loads(chemin.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def ecrire(chemin, contenu):
    if not chemin.exists() or chemin.read_text(encoding="utf-8") != contenu:
        chemin.write_text(contenu, encoding="utf-8")


def cache(chemin):
    return any(p.startswith((".", "_")) for p in chemin.parts)


def joli(nom):
    s = re.sub(r"[-_]+", " ", nom).strip()
    return s[:1].upper() + s[1:]


def desc_readme(dossier):
    for nom in ("README.md", "readme.md", "LISEZMOI.md"):
        f = dossier / nom
        if f.exists():
            for ligne in f.read_text(encoding="utf-8", errors="ignore").splitlines():
                ligne = ligne.strip()
                if ligne and not ligne.startswith("#"):
                    return ligne
    return ""


# ---------------------------------------------------------------- gabarit
def page(titre, corps, profondeur):
    p = "../" * profondeur
    return f"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(titre)}</title>
<link rel="stylesheet" href="{p}css/style.css">
</head>
<body>
{MARK}
<header class="top"><a class="name" href="{p or './'}">{e(NOM)}</a></header>
<main>
{corps}
</main>
</body>
</html>
"""


def s_projets(n):
    return f"{n} projet{'s' if n > 1 else ''}"


# ---------------------------------------------------------------- pages
def page_accueil(matieres):

    carres = "\n".join(
        f'<a class="square" style="--c:{m["couleur"]}" href="{quote(m["slug"])}/">'
        f'<span class="label">{e(m["nom"])}</span>'
        f'<span class="count">{s_projets(len(m["projets"]))}</span></a>'
        for m in matieres
    ) or '<p class="empty">Aucune matière pour le moment.</p>'

    corps = f"""
    <!-- ACCUEIL -->
    <section class="hero-accueil" id="accueil">

        <div class="hero-contenu">

            <p class="hero-introduction">
                Bienvenue sur mon portfolio
            </p>

            <h1>
                Bonjour, moi c'est
                <span>Chloé !</span>
            </h1>

            <p class="hero-description">
                Étudiante en informatique au Collège André-Grasset,
                je suis passionnée par la programmation,
                la cybersécurité et l'administration de systèmes.
            </p>

            <div class="hero-boutons">

                <a href="#projets" class="hero-bouton-principal">
                    Découvrir mes projets ↓
                </a>

                <a href="#apropos" class="hero-bouton-secondaire">
                    À propos de moi
                </a>

            </div>

        </div>

    </section>

    <!-- À PROPOS -->
    <section class="section-apropos" id="apropos">

        <h2>À propos de moi</h2>

        <p>
            Je m'appelle Chloé Chamberland et j'étudie
            en informatique au Collège André-Grasset.
        </p>

        <p>
            À travers mes travaux, je développe mes compétences
            en programmation, en bases de données, en réseaux
            et en sécurité informatique.
        </p>

        <p>
            Ce portfolio rassemble les projets que j'ai réalisés
            pendant mes études et me permet de présenter
            concrètement mes apprentissages.
        </p>

    </section>

    <!-- PROJETS -->
    <section class="section-projets" id="projets">

        <h2>Mes projets</h2>

        <p class="subtitle">
            Choisis une matière pour découvrir mes réalisations.
        </p>

        <div class="grid">
            {carres}
        </div>

    </section>
    """

    return page(NOM, corps, 0)


def page_matiere(m):
    if m["projets"]:
        items = []
        for p in m["projets"]:
            desc = f'<div class="desc">{e(p["desc"])}</div>' if p["desc"] else ""
            items.append(
                f'<li><a class="project" href="{p["lien"]}">'
                f'<span class="arrow">→</span><div class="title">{e(p["titre"])}</div>{desc}</a></li>'
            )
        liste = '<ul class="projects">\n' + "\n".join(items) + "\n</ul>"
    else:
        liste = '<p class="empty">Aucun projet pour le moment.</p>'
    corps = (
        f'<div style="--c:{m["couleur"]}">'
        f'<a class="back" href="../">← Accueil</a>'
        f'<h1 class="matiere">{e(m["nom"])}</h1>'
        f'<p class="subtitle">{s_projets(len(m["projets"]))}</p>{liste}</div>'
    )
    return page(f'{m["nom"]} – {NOM}', corps, 1)


def page_visionneuse(m, dossier, titre, desc):
    fichiers = []
    for f in sorted(dossier.rglob("*"), key=lambda x: str(x).casefold()):
        rel = f.relative_to(dossier)
        if not f.is_file() or cache(rel) or str(rel) in SKIP:
            continue
        href = "/".join(quote(x) for x in rel.parts)
        ext = f.suffix.lower()
        if ext in IMAGES:
            apercu = f'<img src="{href}" alt="">'
        else:
            apercu = f'<span class="ficon">{ICONES.get(ext, "📎")}</span>'
        fichiers.append(f'<a class="file" href="{href}">{apercu}<span class="fname">{e(str(rel))}</span></a>')
    grille = '<div class="files">\n' + "\n".join(fichiers) + "\n</div>" if fichiers else '<p class="empty">Dossier vide.</p>'
    d = f'<p class="subtitle">{e(desc)}</p>' if desc else ""
    corps = (
        f'<div style="--c:{m["couleur"]}"><a class="back" href="../">← {e(m["nom"])}</a>'
        f'<h1 class="matiere">{e(titre)}</h1>{d}{grille}</div>'
    )
    return page(f"{titre} – {NOM}", corps, 2)


# ---------------------------------------------------------------- scan
def projets_de(m):
    projets = []
    for c in sorted(m["dossier"].iterdir(), key=lambda x: x.name.casefold()):
        if cache(Path(c.name)) or c.name in SKIP:
            continue
        if c.is_dir():
            meta = lire_json(c / "projet.json")
            titre = meta.get("titre") or joli(c.name)
            desc = meta.get("description") or desc_readme(c)
            index = c / "index.html"
            if not index.exists() or MARK in index.read_text(encoding="utf-8", errors="ignore"):
                ecrire(index, page_visionneuse(m, c, titre, desc))
            projets.append(dict(titre=titre, desc=desc, lien=quote(c.name) + "/", ordre=meta.get("ordre", 999)))
        elif c.is_file():
            projets.append(dict(titre=joli(c.stem), desc=f"Fichier {c.suffix.lstrip('.').upper()}".strip(),
                                lien=quote(c.name), ordre=999))
    projets.sort(key=lambda p: (p["ordre"], p["titre"].casefold()))
    return projets


def build():
    matieres = []
    for d in sorted(ROOT.iterdir()):
        if d.is_dir() and not cache(Path(d.name)) and (d / "matiere.json").exists():
            meta = lire_json(d / "matiere.json")
            matieres.append(dict(dossier=d, slug=d.name, nom=meta.get("nom") or joli(d.name),
                                 couleur=meta.get("couleur"), ordre=meta.get("ordre", 999)))
    matieres.sort(key=lambda m: (m["ordre"], m["nom"].casefold()))
    for i, m in enumerate(matieres):
        m["couleur"] = m["couleur"] or PALETTE[i % len(PALETTE)]
        m["projets"] = projets_de(m)
        ecrire(m["dossier"] / "index.html", page_matiere(m))
    ecrire(ROOT / "index.html", page_accueil(matieres))
    print(f"Site généré : {len(matieres)} matière(s), "
          f"{sum(len(m['projets']) for m in matieres)} projet(s).")


# ---------------------------------------------------------------- commandes
def nouvelle_matiere(nom):
    d = ROOT / slug(nom)
    d.mkdir(exist_ok=True)
    n = sum(1 for x in ROOT.iterdir() if x.is_dir() and (x / "matiere.json").exists())
    f = d / "matiere.json"
    if not f.exists():
        f.write_text(json.dumps({"nom": nom, "couleur": PALETTE[n % len(PALETTE)]}, ensure_ascii=False, indent=2) + "\n",
                     encoding="utf-8")
    print(f"Matière créée : {d.name}/")


def nouveau_projet(matiere, titre):
    d = ROOT / matiere / slug(titre)
    if not (ROOT / matiere / "matiere.json").exists():
        sys.exit(f"Matière introuvable : {matiere}")
    d.mkdir(exist_ok=True)
    f = d / "projet.json"
    if not f.exists():
        f.write_text(json.dumps({"titre": titre, "description": "À compléter"}, ensure_ascii=False, indent=2) + "\n",
                     encoding="utf-8")
    print(f"Projet créé : {matiere}/{d.name}/  (mets tes fichiers dedans)")


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["matiere"] and len(a) >= 2:
        nouvelle_matiere(a[1])
    elif a[:1] == ["projet"] and len(a) >= 3:
        nouveau_projet(a[1], a[2])
    elif a:
        sys.exit(__doc__)
    build()
