# web

Le site de téléchargement de VitalSync : une page statique (`index.html`, `style.css`, `assets/`), sans build.

## Mettre à jour l'APK

L'APK n'est pas dans git (trop lourd). Après chaque nouvelle version, depuis `app/android` :

```powershell
.\gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
Copy-Item app\build\outputs\apk\release\app-release.apk ..\..\web\VitalSync.apk
```

Puis mettre à jour la version et la taille affichées dans `index.html` (ligne `class="meta"`).
L'APK doit être signé avec la clé de release (voir `app/plugins/withReleaseSigning.js`),
sinon il ne s'installe pas par-dessus la version déjà installée.

## Déployer

Copier `index.html`, `style.css`, `assets/` et `VitalSync.apk` dans `/var/www/health_app/` sur le Pi, à côté de l'API.

La config nginx (`/etc/nginx/sites-available/health_app`) renvoie 404 pour tout fichier qui n'est pas un endpoint PHP.
Seuls les fichiers du site sont autorisés, juste avant `location / { return 404; }` :

```nginx
location = / { try_files /index.html =404; }
location ~ ^/(index\.html|style\.css|VitalSync\.apk)$ { }
location /assets/ { }
```

Un nouveau fichier à la racine du site doit être ajouté à cette liste.
