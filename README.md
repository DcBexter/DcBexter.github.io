# dcbexter.github.io

Übersicht aller Programme von DcBexter, täglich automatisch aus den öffentlichen Repos erzeugt: <https://dcbexter.github.io>

## Checkliste für neue Projekte

Damit ein Projekt auf der Seite erscheint:

- [ ] Das Repo ist öffentlich, kein Fork und nicht archiviert.
- [ ] Es gibt mindestens ein Release. Entwürfe und Vorabversionen (Pre-release) zählen nicht.

Damit es gut aussieht:

- [ ] **Beschreibung** im Feld „About“: ein Satz, was das Programm tut, ohne Punkt am Ende.
- [ ] **`README.md`** im Hauptordner, aufgebaut wie die Vorlage unten.
- [ ] **Banner**, 1200 × 400 Pixel, mit „logo“ im Dateinamen, zum Beispiel `packaging/logo.png`. Ohne Banner erscheint der Name als Schriftzug.
- [ ] **Bildschirmfoto**, zum Beispiel `packaging/bildschirm.png`. Es zählt das erste Bild der README, das im Repo liegt und kein Banner ist.
- [ ] **Release-Dateien** mit diesen Namen, damit die Download-Knöpfe stimmen:

| System | Dateiname | Beispiel |
|---|---|---|
| Windows | `…Setup.exe`, sonst `.msi`, `.exe` oder `…windows….zip` | `Mein-Tool-Setup.exe` |
| Linux | `.deb`, `.rpm`, `…linux….tar.gz` | `Mein-Tool-Linux-amd64.deb` |
| Sonstiges | erste übrige Datei | `mein-addon.zip` |

Prüfsummen, Lizenztexte (`.txt`, `.json`, `.sha256`, `.sig`, `.asc`) und Dateien mit `-cli` im Namen werden übersprungen.

### Vorlage für die README

```html
<h1 align="center"><img src="packaging/logo.png" alt="Mein Tool" width="800"></h1>

<p align="center"><b>Ein Satz, was das Programm tut</b><br>
Für Windows und Linux, kostenlos und ohne Anmeldung</p>

<p align="center"><img src="packaging/bildschirm.png" alt="Was auf dem Bild zu sehen ist" width="800"></p>
```

Der Text in `alt` beim Banner ist der Name, der auf der Seite steht.

## Sonderfälle

Oben in [build.mjs](build.mjs):

- `TEXT`: Beschreibung in der zweiten Sprache. Ohne Eintrag steht auf beiden Seiten die Beschreibung von GitHub.
- `HIDE`: Projekt nicht anzeigen.
- `EXTRA`: Fork trotzdem anzeigen.

## Seite aktualisieren

Die Seite wird jeden Morgen und nach jedem Push neu gebaut. Sofort geht es unter **Actions → Seite erzeugen → Run workflow** oder mit:

```powershell
gh workflow run pages.yml -R DcBexter/DcBexter.github.io
```

GitHub pausiert den täglichen Lauf, wenn hier 60 Tage lang nichts passiert. Unter **Actions** lässt er sich wieder einschalten.

Lokal ansehen:

```powershell
$env:GITHUB_TOKEN = gh auth token; node build.mjs; python -m http.server 8123 --bind 127.0.0.1 -d dist
```
