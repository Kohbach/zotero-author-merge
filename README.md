# Author Merge for Zotero

**English** · [Deutsch](#deutsch)

A Zotero plugin that merges name variants of the same author into one spelling.

## Why

Zotero stores names exactly as they were imported. The same person often ends up in a library several times:

- A. P. Müller
- A.P. Müller
- Andreas P. Müller
- Andreas Peter Müller

Citation styles such as APA treat these as different people. To tell them apart, they add initials or given names to in-text citations (“given name disambiguation”), e.g. *(A. P. Müller, 2020; Andreas Peter Müller, 2021)*. Zotero has no built-in way to fix this across a library. See the [Zotero documentation](https://www.zotero.org/support/kb/given_name_disambiguation) for background.

## Features

- **Candidate groups**: authors with the same last name whose given names are compatible (`A. P.`, `A.P.`, `Andreas P.`, `Andreas Peter`). Ambiguous variants such as `A.` are shown as *possible* matches and are not selected automatically.
- **Choose the target spelling**: by default, the most complete variant.
- **Preview** of every affected item before saving, with a warning when an item would end up with the same person twice in the same role.
- **Undo**: each merge is recorded and can be reverted from the history. Items that were changed again since the merge are skipped.
- **All Authors** view with a filter.
- Only the selected variants of that last name are changed. Other people with the same last name stay untouched.
- English and German user interface.

## Requirements

Zotero 10.0.

## Installation

1. Download `author-merge-<version>.xpi` from the [latest release](https://github.com/Kohbach/zotero-author-merge/releases/latest).
2. In Zotero, open **Tools → Plugins**.
3. Drag the file onto the Plugins window, or use the gear menu → **Install Add-on From File…**

Zotero checks for updates of the plugin automatically.

## Usage

1. **Tools → Merge Authors…**
2. The *Candidate Groups* view lists last names with several spellings. Tick the variants to merge and pick the target spelling.
3. Click **Merge…**, review the preview, then click **Change N items**.
4. To revert a merge, click **Undo…** in the confirmation, or use the *History* view.

Currently the plugin works on *My Library* only.

**Back up your library first.** The plugin changes items through Zotero’s own API, but merges are real edits. If you use Zotero sync, they are synced like any other edit, and so are undos. The history is stored in `author-merge-history.json` in the Zotero data directory.

## Development

The plugin is plain JavaScript without a build step.

- `src/`: plugin files (contents of the `.xpi`)
- `tests/`: tests for the matching and merge logic, run with `node --test tests/*.test.js`
- `scripts/build.ps1`: builds `build/author-merge-<version>.xpi` and `build/updates.json` (PowerShell 7)
- `scripts/dev-setup.ps1`, `dev-start.ps1`: set up and start a separate Zotero test profile on Windows that loads the plugin directly from `src/`

### Releases

Bump `version` in `src/manifest.json`, commit, and push a tag `v<version>`. The GitHub workflow runs the tests, builds the plugin and creates the release with the `.xpi` and `updates.json`.

## Translations

User interface strings are in `src/locale/<language>/author-merge.ftl`. The plugin name and description are in `src/_locales/<language>/messages.json`. Pull requests with new languages are welcome.

## License

[GNU Affero General Public License v3.0 or later](LICENSE), the same license as Zotero.

---

## Deutsch

[English](#author-merge-for-zotero) · **Deutsch**

Ein Zotero-Plugin, das Namensvarianten desselben Autors zu einer Schreibweise zusammenführt.

### Wozu

Zotero speichert Namen genau so, wie sie importiert wurden. Dieselbe Person steht deshalb oft mehrfach in einer Bibliothek:

- A. P. Müller
- A.P. Müller
- Andreas P. Müller
- Andreas Peter Müller

Zitierstile wie APA halten das für verschiedene Personen. Um sie zu unterscheiden, fügen sie Initialen oder Vornamen in die Zitate ein („given name disambiguation“), z. B. *(A. P. Müller, 2020; Andreas Peter Müller, 2021)*. Zotero bietet keine Möglichkeit, das für eine ganze Bibliothek zu bereinigen. Hintergrund dazu in der [Zotero-Dokumentation](https://www.zotero.org/support/kb/given_name_disambiguation).

### Funktionen

- **Kandidatengruppen**: Autoren mit gleichem Nachnamen und passenden Vornamen (`A. P.`, `A.P.`, `Andreas P.`, `Andreas Peter`). Mehrdeutige Varianten wie `A.` werden als *mögliche* Treffer angezeigt, aber nicht automatisch ausgewählt.
- **Zielschreibweise wählen**: Vorgeschlagen wird die vollständigste Variante.
- **Vorschau** aller betroffenen Einträge vor dem Speichern, mit Warnung, wenn ein Eintrag danach dieselbe Person zweimal in derselben Rolle enthielte.
- **Rückgängig**: Jede Zusammenführung wird protokolliert und lässt sich im Verlauf zurücknehmen. Einträge, die seitdem erneut geändert wurden, werden übersprungen.
- Ansicht **Alle Autoren** mit Filter.
- Geändert werden nur die ausgewählten Varianten dieses Nachnamens. Andere Personen mit gleichem Nachnamen bleiben unberührt.
- Oberfläche auf Deutsch und Englisch.

### Voraussetzungen

Zotero 10.0.

### Installation

1. `author-merge-<version>.xpi` aus dem [neuesten Release](https://github.com/Kohbach/zotero-author-merge/releases/latest) herunterladen.
2. In Zotero **Werkzeuge → Plugins** öffnen.
3. Die Datei auf das Plugin-Fenster ziehen oder über das Zahnrad **Add-on aus Datei installieren…** wählen.

Zotero sucht automatisch nach Updates des Plugins.

### Bedienung

1. **Werkzeuge → Autoren zusammenführen…**
2. Die Ansicht *Kandidatengruppen* zeigt Nachnamen mit mehreren Schreibweisen. Die zusammenzuführenden Varianten anhaken und die Zielschreibweise wählen.
3. **Zusammenführen…** klicken, die Vorschau prüfen und mit **N Einträge ändern** speichern.
4. Zum Zurücknehmen in der Bestätigung **Rückgängig…** klicken oder die Ansicht *Verlauf* öffnen.

Bisher bearbeitet das Plugin nur *Meine Bibliothek*.

**Vorher die Bibliothek sichern.** Das Plugin ändert Einträge über Zoteros eigene Schnittstelle, aber jede Zusammenführung ist eine echte Änderung. Mit Zotero-Synchronisierung wird sie wie jede andere Änderung übertragen, ebenso das Rückgängigmachen. Der Verlauf liegt in `author-merge-history.json` im Zotero-Datenordner.

### Entwicklung

Das Plugin ist reines JavaScript ohne Build-Schritt.

- `src/`: Plugin-Dateien (Inhalt der `.xpi`)
- `tests/`: Tests der Gruppierungs- und Zusammenführungslogik, Aufruf mit `node --test tests/*.test.js`
- `scripts/build.ps1`: baut `build/author-merge-<version>.xpi` und `build/updates.json` (PowerShell 7)
- `scripts/dev-setup.ps1`, `dev-start.ps1`: richten unter Windows ein eigenes Zotero-Testprofil ein, das das Plugin direkt aus `src/` lädt, und starten es

#### Releases

`version` in `src/manifest.json` erhöhen, committen und einen Tag `v<version>` pushen. Der GitHub-Workflow führt die Tests aus, baut das Plugin und legt das Release mit `.xpi` und `updates.json` an.

### Übersetzungen

Die Texte der Oberfläche stehen in `src/locale/<sprache>/author-merge.ftl`, Name und Beschreibung des Plugins in `src/_locales/<sprache>/messages.json`. Pull Requests mit weiteren Sprachen sind willkommen.

### Lizenz

[GNU Affero General Public License v3.0 oder neuer](LICENSE), dieselbe Lizenz wie Zotero.