# dcbexter.github.io

Übersicht aller Programme von DcBexter, stündlich automatisch aus den öffentlichen Repos erzeugt: <https://dcbexter.github.io>

## Checkliste für neue Projekte

Am einfachsten startet ein Projekt aus der [Vorlage](https://github.com/DcBexter/vorlage): Sie bringt README, Banner-Platzhalter, Installer und Build-Pipeline mit und erfüllt die technischen Punkte schon.

Damit ein Projekt auf der Seite erscheint:

- [ ] Das Repo ist öffentlich, kein Fork und nicht archiviert.
- [ ] Es gibt mindestens ein Release. Entwürfe und Vorabversionen (Pre-release) zählen nicht.

Damit es gut aussieht:

- [ ] **Beschreibung** im Feld „About“: ein Satz, was das Programm tut, ohne Punkt am Ende.
- [ ] **Übersetzung** dieses Satzes, unsichtbar ganz oben in der `README.md`: `<!-- en: Sorts photos by date -->`, bei englischer Beschreibung `<!-- de: Sortiert Fotos nach Datum -->`.
- [ ] **`README.md`** im Hauptordner, aufgebaut wie in der Vorlage ([deutsch](https://github.com/DcBexter/vorlage/blob/main/README.md), [englisch](https://github.com/DcBexter/vorlage/blob/main/README.en.md)).
- [ ] **Banner**, 1200 × 400 Pixel, mit „logo“ im Dateinamen, zum Beispiel `packaging/logo.png`. Ohne Banner erscheint der Name als Schriftzug.
- [ ] **Bildschirmfoto**, zum Beispiel `packaging/bildschirm.png`. Es zählt das erste Bild der README, das im Repo liegt und kein Banner ist.
- [ ] **Release-Dateien** mit diesen Namen, damit die Download-Knöpfe stimmen:

| System | Dateiname | Beispiel |
|---|---|---|
| Windows | `…Setup.exe`, sonst `.msi`, `.exe` oder `…windows….zip` | `Mein-Tool-Setup.exe` |
| Linux | `.deb`, `.rpm`, `…linux….tar.gz` | `Mein-Tool-Linux-amd64.deb` |
| Sonstiges | erste übrige Datei | `mein-addon.zip` |

Prüfsummen, Lizenztexte (`.txt`, `.json`, `.sha256`, `.sig`, `.asc`) und Dateien mit `-cli` im Namen werden übersprungen.

Der Text in `alt` beim Banner ist der Name, der auf der Seite steht.

## Sonderfälle

Oben in [build.mjs](build.mjs):

- `TEXT`: Übersetzung für Repos, in deren README sie nicht steht. Fehlt beides, erscheint auf beiden Seiten die Beschreibung von GitHub, und der Lauf zeigt eine Warnung.
- `HIDE`: Projekt nicht anzeigen.
- `EXTRA`: Fork trotzdem anzeigen.
- `ADDON`: Mod oder Erweiterung. Steht unten statt bei den Desktop-Programmen, auch wenn es eine Windows- oder Linux-Datei gibt.

## Profilseite

Der Text auf der [Profilseite](https://github.com/DcBexter) entsteht hier mit (`profile` in [build.mjs](build.mjs)). Das Repo [DcBexter/DcBexter](https://github.com/DcBexter/DcBexter) holt ihn jeden Morgen ab.

## Seite aktualisieren

Die Seite wird jede Stunde und nach jedem Push neu gebaut. Sofort geht es unter **Actions → Seite erzeugen → Run workflow** oder mit:

```powershell
gh workflow run pages.yml -R DcBexter/DcBexter.github.io
```

GitHub pausiert den stündlichen Lauf, wenn hier 60 Tage lang nichts passiert. Unter **Actions** lässt er sich wieder einschalten.

Lokal ansehen:

```powershell
$env:GITHUB_TOKEN = gh auth token; node build.mjs; python -m http.server 8123 --bind 127.0.0.1 -d dist
```
