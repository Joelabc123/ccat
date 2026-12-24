# Hosting für ccat.joelbakirel.de

Der CCAT-Trainer läuft in einem Next.js-Standalone-Container auf Node.js 24. SQLite liegt im Volume `ccat-data` unter `/data/ccat.sqlite`. Coolify leitet HTTPS an Port 3000 des Containers weiter. Der Container läuft als Benutzer `node`.

## Lokal starten

```sh
nvm use
npm ci
npm run dev
```

Öffne [localhost auf Port 3000](http://localhost:3000). Die Datenbank liegt lokal in `.data/ccat.sqlite`. `CCAT_DB_PATH` kann diesen Pfad überschreiben. `npm run build` und `npm start` starten die Standalone-Version.

Der Trainer öffnet ohne Anmeldung. Ein Browser-Cookie ordnet dem Browser seine Versuche in SQLite zu. Verwende für deinen Verlauf dasselbe Browserprofil. Ein neues Profil oder ein gelöschtes Cookie beginnt einen eigenen Verlauf.

## Manuell in Coolify deployen

1. Lege im selben Coolify-Projekt eine neue Anwendung auf dem Server von BetTracker an. Wähle als Quelle das Repository `Joelabc123/ccat` und Branch `main`. Bei einem privaten Repository verwende die GitHub App mit Zugriff auf das Repository oder einen Deploy Key. [Coolify Docker Compose](https://coolify.io/docs/applications/builds/docker-compose)
2. Wähle **Docker Compose** als Build Pack. Setze **Base Directory** auf `/` und **Docker Compose Location** auf `/compose.coolify.yaml`. Speichere und lade die Compose-Datei. Coolify baut das Image aus dem Dockerfile auf dem Zielserver. Verwende den normalen Compose-Modus und deaktiviere **Auto Deploy** für manuelle Updates.
3. Lege beim DNS-Anbieter für `ccat.joelbakirel.de` einen Eintrag an, der auf denselben Coolify-Server wie BetTracker zeigt. Verwende denselben Record-Typ und dasselbe Ziel wie beim funktionierenden BetTracker-Eintrag, sofern beide Apps auf demselben Server liegen. [Coolify Domains](https://coolify.io/docs/core/networking/domains)
4. Weise dem Dienst `web` die Domain `https://ccat.joelbakirel.de` mit internem Port `3000` zu. Wenn deine Coolify-Version ein einzelnes Domainfeld anzeigt, verwende `https://ccat.joelbakirel.de:3000`. Die App bindet die Volumes für Daten und Backups selbst ein.
5. Klicke **Deploy**. Warte, bis `web` bereit ist, und prüfe [den Healthcheck](https://ccat.joelbakirel.de/api/health) auf die Antwort `{"status":"ok"}`. Öffne anschließend die Startseite über HTTPS und prüfe, ob eine Übung im Verlauf erscheint.

## Variablen, Secrets und Labels

Das Repository ist öffentlich. Lege lokale Coolify-Exporte und Sicherungen unter `.local/` ab. Halte den Secret-Wert in Coolify oder GitHub Actions und verwende im Repository nur dessen Variablenreferenz.

Nach einer Compose-Änderung lade die Datei in Coolify neu. Unter **Environment Variables** erscheint `CCAT_DB_PATH` mit dem Compose-Standard `/data/ccat.sqlite`. Lass den Standard beim ersten Deployment stehen. Ein anderer Dateiname öffnet eine andere Datenbank. Für persistente Speicherung muss die Datei im Volume unter `/data` liegen. Beim GHCR-Weg legt `APP_IMAGE` fest, welches Image Coolify zieht. [Coolify Environment Variables](https://coolify.io/docs/applications/configuration/environment-variables)

Coolify erzeugt im normalen Git-basierten Compose-Modus die Management- und Proxy-Labels aus der Ressource und der zugewiesenen Domain. Docker-Labels sind Metadaten und lassen sich über `docker inspect` auslesen. Für künftige vertrauliche Laufzeitwerte deklariere unter `environment` nur die Variablenreferenz, etwa `${NAME:?}` für einen Pflichtwert. Hinterlege den Wert in Coolify unter **Environment Variables**. Der CCAT-Container benötigt aktuell keine Secrets. [Coolify Docker Compose](https://coolify.io/docs/applications/builds/docker-compose#application-labels), [Docker Labels](https://docs.docker.com/engine/manage-resources/labels/)

## Optional über GitHub Container Registry deployen

Der GitHub-Actions-Workflow veröffentlicht erfolgreiche Builds von `main` als `ghcr.io/joelabc123/ccat:latest` und mit einem SHA-Tag. Für diesen Weg verwende `/compose.production.yaml` in Coolify. Der Deployment-Server benötigt beim Pull eines privaten Pakets GHCR-Lesezugriff. Für ein Rollback kann `APP_IMAGE` auf einen früheren SHA-Tag zeigen. [GHCR-Zugang auf dem Deployment-Server](https://coolify.io/docs/applications/sources/github/actions#authenticate-the-deployment-server)

Der Workflow startet Coolify nur, wenn du in GitHub zusätzlich `CCAT_AUTO_DEPLOY=true` als Actions-Variable setzt und die CCAT-eigenen Secrets `COOLIFY_WEBHOOK` und `COOLIFY_TOKEN` hinterlegst. Lege sie unter **Settings → Secrets and variables → Actions** oder im GitHub-Environment `production` ab. Das sind Zugangsdaten für den Workflow. Für das manuelle Deployment bleiben diese Einstellungen frei. [Coolify Deploy Webhooks](https://coolify.io/docs/core/automation/deploy-webhooks), [GitHub Actions Secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)

## Sicherung und Wiederherstellung

Erstelle im laufenden Container eine konsistente und geprüfte SQLite-Kopie. Sichere die Datei vom Backup-Volume auf ein separates Ziel.

```sh
docker compose -p ccat -f compose.coolify.yaml exec -T web \
  node scripts/backup-database.mjs "/backups/ccat-$(date -u +%Y%m%dT%H%M%SZ).sqlite"
```

Ersetze bei einer Coolify-Anwendung den Projektnamen durch den tatsächlichen Compose-Projektnamen. Teste eine Wiederherstellung zuerst in einem neuen Datenvolume. Binde dabei das Verzeichnis mit der Sicherung lesbar unter `/recovery` ein und führe im Container `node scripts/backup-database.mjs /data/ccat.sqlite /recovery/snapshot.sqlite` aus. Das Skript überschreibt keine bestehende Zieldatei.
