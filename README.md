# Portfolio – Chloe Chamberland

Site : https://chloechamberland.github.io

- Accueil : ton nom en haut à droite + un carré coloré par matière
- Clic sur un carré : `https://chloechamberland.github.io/programmation` (liste des projets, description au survol)
- Clic sur un projet : ouvre le projet (son propre site s'il a un `index.html`, sinon une page qui affiche ses fichiers)

## Ajouter des fichiers (le plus simple)

Les pages sont générées automatiquement à partir des dossiers. Tu n'as jamais à les écrire.

### Un nouveau projet
1. Va dans le dossier de la matière, ex. `programmation/`.
2. Crée un dossier pour le projet : `programmation/mon-projet/`.
3. Mets-y tes fichiers (PDF, images, code, ou un vrai mini-site avec un `index.html`).
4. (Optionnel) Ajoute un fichier `projet.json` pour le titre et la description :
   ```json
   { "titre": "Mon super projet", "description": "Ce que fait le projet." }
   ```
   Sans `projet.json`, le titre vient du nom du dossier et la description de la 1re ligne du `README.md` du projet.
5. Envoie sur GitHub (voir plus bas). Le site se met à jour tout seul en ~1 minute.

Un fichier déposé directement dans `programmation/` (ex. `rapport.pdf`) apparaît aussi comme un projet.

### Une nouvelle matière
Avec Python : `python3 build.py matiere "Intelligence artificielle"`
Ou à la main : crée un dossier avec un fichier `matiere.json` dedans :
```json
{ "nom": "Intelligence artificielle", "couleur": "#7b5cff" }
```
(`"ordre": 1` est optionnel pour choisir la position du carré.)

### Raccourci avec Python (optionnel)
```
python3 build.py projet programmation "Mon super projet"   # crée le dossier + projet.json
python3 build.py                                          # régénère le site (test en local)
```

## Mettre en ligne

1. Sur GitHub, crée un dépôt public nommé exactement **`chloechamberland.github.io`**.
2. Envoie ce dossier dedans :
   ```bash
   git init
   git add .
   git commit -m "Premier commit"
   git branch -M main
   git remote add origin https://github.com/chloechamberland/chloechamberland.github.io.git
   git push -u origin main
   ```
3. Sur GitHub : **Settings → Pages → Source : Deploy from a branch → `main` / `(root)` → Save**.

Ensuite, pour ajouter des fichiers, tu peux soit `git add . && git commit && git push`,
soit simplement glisser-déposer des fichiers sur github.com (**Add file → Upload files**).
Dans les deux cas, l'action GitHub `Générer le site` lance `build.py` et met les pages à jour.

## Tester en local

```
python3 build.py
python3 -m http.server
```
puis ouvre http://localhost:8000

## Changer ton nom

En haut de `build.py`, modifie `NOM = "Chloe Chamberland"`.

## Changer les couleurs / le style

`css/style.css`. La couleur de chaque carré est dans le `matiere.json` de la matière.
