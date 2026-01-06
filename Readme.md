## Installation


### 1. Télécharger et installer MongoDB :

    Allez sur https://www.mongodb.com/try/download/community
    Sélectionnez :

    Version : Latest (7.x)
    Platform : Windows
    Package : MSI


    Cliquez sur Download


    Installer :

    Double-cliquez sur le fichier .msi
    Choisissez "Complete" installation
    ✅ Cochez "Install MongoDB as a Service"
    ✅ Cochez "Install MongoDB Compass" (interface graphique)


    Démarrer MongoDB :

    MongoDB démarre automatiquement comme service Windows
    Ou manuellement tape dans cmd : net start MongoDB


### 2. **Créer un environnement virtuel**
dans git bash , a la racine du projet, tape:

python3 -m venv venv
venv\Scripts\activate

### 3. **Installer les dépendances**

cd backend
pip install -r requirements.txt

### demarrer le backend
tapez dans git bash 

uvicorn main:app --reload --host 0.0.0.0 --port 8000

vous verrai un resultat comme 

INFO:     Will watch for changes in these directories: ['/home/wole/Documents/class_management/backend']
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
INFO:     Started reloader process [34232] using WatchFiles
INFO:     Started server process [34234]
INFO:     Waiting for application startup.
INFO:     Application startup complete.

le lien vers le backend est ladresse http sur la 2eme ligne
pour voir les fonctionnalités de l'application, c'est le lien du front  qui va retenir notre attention

### demarrer le frontend
tapez: 
python3 -m http.server 3000

et vous aurez comme resultat :

Serving HTTP on 0.0.0.0 port 3000 (http://0.0.0.0:3000/) ...
127.0.0.1 - - [19/Dec/2025 01:38:07] "GET / HTTP/1.1" 200 -
127.0.0.1 - - [19/Dec/2025 01:38:11] "GET /frontend/ HTTP/1.1" 200 -
127.0.0.1 - - [19/Dec/2025 01:38:11] "GET /frontend/styles.css HTTP/1.1" 200 -
127.0.0.1 - - [19/Dec/2025 01:38:15] "GET /frontend/dashboard.html HTTP/1.1" 200 -



le lien vers le site finale est le lien http en prmiere ligne des resultats: 
faites ctrl + clic sur le lien dans le terminal et le lien s'ouvre directement dans le navigateur(c'est très pratique) plutot que copier le lien et coller deans le navigateur 

voila 

