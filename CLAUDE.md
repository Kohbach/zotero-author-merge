# Zotero-Plugin „Autoren zusammenführen“

## Ziel
Zotero-Plugin, mit dem sich Namensvarianten desselben Autors (z. B. „Andreas P. Müller“, „A. P. Müller“, „Andreas Peter Müller“) über eine grafische Oberfläche zu einer einheitlichen Schreibweise zusammenführen lassen.

Hintergrund: Zotero hat dafür keine eingebaute Funktion. Unterschiedliche Schreibweisen führen beim Zitieren (z. B. APA im Word-Plugin) dazu, dass der Zitierstil die Varianten als verschiedene Personen behandelt und zur Unterscheidung Initialen oder Vornamen in die Zitate einfügt (CSL „given name disambiguation“, siehe https://www.zotero.org/support/kb/given_name_disambiguation).

## Funktionsumfang (MVP)
1. **Menüeintrag** unter Werkzeuge → „Autoren zusammenführen…“.
2. **Dialog mit Autorentabelle**: alle Creator der Bibliothek (Nachname, Vorname, Anzahl Einträge), filterbar nach Nachname.
3. **Kandidatengruppen**: gleicher Nachname + kompatible Initialen („A. P.“, „A.P.“, „Andreas P.“, „Andreas Peter“ gehören zusammen; „A. Müller“ wird als möglicher Kandidat markiert, aber nicht automatisch zugeordnet).
4. **Zusammenführen**: Varianten auswählen, bevorzugte Schreibweise bestimmen (Standard: vollständigste Variante), Vorschau der betroffenen Einträge, dann Speichern.
5. Nur Creator mit exakt passendem Nachnamen und ausgewählter Vornamensvariante werden geändert. Andere Personen mit gleichem Nachnamen bleiben unberührt.
6. Rückmeldung: Anzahl geänderter Einträge.

Später möglich: Gruppenbibliotheken, Einzelfeld-Creator (`fieldMode = 1`), Umlaut-Varianten (ö/oe).

## Technische Rahmenbedingungen
- Zotero-Version des Nutzers: **10.0.8**. Manifest: `strict_min_version` 10.0, `strict_max_version` 10.0.* (Stable-Builds prüfen das; Wildcards wie 99.* werden künftig gesperrt). Zotero 10 basiert weiter auf Firefox 140.
- Zotero 10 hat die Auswahl-APIs auf Mehrfachauswahl umgestellt (`getSelectedCollections()`, `getSelectedLibraryIDs()`, `collectionTreeRows`); die alten Einzahl-Varianten nicht verwenden.
- Menü: `Zotero.MenuManager.registerMenu({ menuID, pluginID, target: "main/menubar/tools", menus: [{ menuType: "menuitem", l10nID, onCommand }] })`; FTL-Strings für Menüs setzen `.label`.
- Zotero-Plugins sind bootstrapped Extensions (`manifest.json` + `bootstrap.js`), JavaScript mit Zugriff auf die interne Zotero-API und Firefox-APIs. Zotero 8 basiert auf Firefox 140; ESM statt JSM.
- Ab Zotero 8 gibt es `Zotero.MenuManager` für eigene Menüeinträge (werden beim Deaktivieren automatisch entfernt).
- Datenänderungen nur über die Zotero-API (`item.getCreators()` / `item.setCreators()` / `item.saveTx()`), **nie** direkt in die SQLite-Datenbank schreiben.
- Die Dokumentation ist verstreut und ändert sich zwischen Hauptversionen. Quellen:
  - https://www.zotero.org/support/dev/client_coding/plugin_development
  - https://www.zotero.org/support/dev/zotero_7_for_developers
  - https://www.zotero.org/support/dev/zotero_8_for_developers
  - Offizielles Beispiel-Plugin „Make It Red“: https://github.com/zotero/make-it-red
  - Community-Doku: https://windingwind.github.io/doc-for-zotero-plugin-dev/
  - Vorlage (TypeScript): https://github.com/windingwind/zotero-plugin-template
  - Im Zweifel den Zotero-Quellcode auf GitHub prüfen: https://github.com/zotero/zotero

## Entwicklung und Test
- Plugin aus dem Quellordner laden: Im Ordner `extensions` des Zotero-Profils eine Textdatei mit dem Namen der Plugin-ID anlegen, Inhalt = absoluter Pfad zum Plugin-Ordner. In `prefs.js` die Zeilen `extensions.lastAppBuildId` und `extensions.lastAppVersion` löschen, Zotero neu starten.
- Zotero mit `-ZoteroDebugText -jsconsole -purgecaches` starten.
- Zum Testen ein separates Zotero-Profil oder eine Kopie der Datenbank verwenden, vorher `zotero.sqlite` sichern.
- Vor dem Merge-Code das Skript in `scripts/merge-authors.js` als Referenz nutzen (läuft unter Werkzeuge → Entwickler → JavaScript ausführen, „Als asynchrone Funktion ausführen“).
- Paket bauen: Plugin-Ordner als `.xpi` (ZIP) packen.

## Konventionen
- Code, Kommentare, Testnamen und Skriptmeldungen auf Englisch (öffentliches Projekt). UI-Texte über Fluent auf Deutsch und Englisch; README zweisprachig (Englisch zuerst).
- In Texten nicht gendern.
- Plugin-ID `author-merge@kohbach.github.io` nie ändern (Zotero hielte eine neue ID für ein anderes Plugin). Repository: https://github.com/Kohbach/zotero-author-merge. Lizenz: AGPL-3.0-or-later (wie Zotero).
- Version nur in `src/manifest.json` pflegen. Release: Version erhöhen, committen, Tag `v<Version>` pushen; `.github/workflows/build.yml` testet, baut und legt das Release mit `.xpi` und `updates.json` an.

## Aufbau
- `src/` = Plugin-Ordner (Inhalt der XPI): `manifest.json`, `bootstrap.js` (Lebenszyklus, Chrome-Registrierung `chrome://authormerge/content/`), `author-merge.js` (Menü, Dialog öffnen), `chrome/content/dialog.*` (Dialog), `locale/<sprache>/author-merge.ftl` (Texte, alle Schlüssel mit Präfix `author-merge-`).
- Name und Beschreibung im Manifest kommen aus `src/_locales/<sprache>/messages.json` (`__MSG_…__`, Standard `en`); Zotero zeigt sie im Plugin-Manager übersetzt an. Icon: `src/icon.svg`.
- `scripts/build.ps1` (PowerShell 7, auch Linux) baut `build/author-merge-<version>.xpi` und `build/updates.json` (Download-Link aufs Release, SHA-256). `update_url` zeigt auf `releases/latest/download/updates.json`.
- `scripts/dev-link.ps1 -ProfilePath <Profil>` verknüpft `src` mit einem Zotero-Profil (Proxy-Datei, bereinigt `prefs.js`, legt `prefs.js.bak` an).
- Der Dialog liest die Creator per SQL (nur lesend); geschrieben wird ausschließlich über die Item-API.
- `src/chrome/content/name-matching.js`: Gruppierungslogik ohne Zotero-Abhängigkeit (Regeln im Dateikopf). Tests: `node --test tests/*.test.js`. „Sicher“ = gleiche Zahl Namensteile, alle kompatibel; „möglich“ = Anfangsstück („A.“ ↔ „A. P.“). Mehrdeutige Abkürzungen werden keiner Gruppe fest zugeordnet.
- Dialog: Ansicht „Kandidatengruppen“ (Standard; Häkchen zum Übernehmen, Ziel-Option, Vorschlag = vollständigste Schreibweise) und „Alle Autoren“. Die Auswahl bleibt beim Filtern erhalten.
- Zusammenführen: Button je Gruppe → Vorschau (Eintrag, Rolle, vorher/nachher, Warnung bei doppeltem Namen mit gleicher Rolle) → Speichern aller Einträge in einer Transaktion (`Zotero.DB.executeTransaction` + `item.setCreators()`/`item.save()`), danach Neuladen und Meldung „N Einträge geändert“. Planung in `src/chrome/content/merge-logic.js` (getestet). Doppelte Namen werden nur angezeigt, nicht entfernt.
- Rückgängig: `src/chrome/content/history.js` schreibt je Zusammenführung einen Datensatz (Item-Key, Titel, Creator vorher/nachher) nach `<Zotero-Datenordner>/author-merge-history.json` (max. 100, neueste zuerst; beschädigte Datei wird nicht überschrieben). Ansicht „Verlauf“ und Button in der Erfolgsmeldung → Vorschau → Wiederherstellen in einer Transaktion. Nur Einträge, deren Creator noch exakt dem Stand nach dem Zusammenführen entsprechen, werden zurückgesetzt; geänderte, gelöschte oder im Papierkorb liegende werden übersprungen (`classifyUndo` in `merge-logic.js`).
- GUI-Tests per Tastatur/Maus: Windows verweigert `SetForegroundWindow`, wenn ein anderes Programm aktiv ist; vor jeder Eingabe prüfen, dass Zotero wirklich im Vordergrund ist, sonst landen Eingaben in fremden Programmen. Vorher den Nutzer fragen, ob er Maus und Tastatur kurz freigibt.
- `scripts/dev-reset.ps1` setzt die Testdatenbank auf `dev\backup` zurück (`-Save` sichert den aktuellen Stand). Die Sicherung enthält die 9 Testeinträge vor dem ersten Zusammenführen. Zotero 10 nutzt WAL: nur bei beendetem Zotero kopieren; solange es läuft, ist die Datenbank exklusiv gesperrt.

## Testumgebung auf diesem Rechner
- Zotero 10.0.10 ist installiert (`C:\Program Files\Zotero`, per winget `DigitalScholar.Zotero`). Keine Produktivdaten.
- `scripts/dev-setup.ps1` legt Profil `author-merge-dev` unter `dev\profile` mit Datenordner `dev\data` an (`user.js` mit Debug-Prefs) und verknüpft das Plugin. `scripts/dev-start.ps1` startet Zotero; Log in `dev\zotero.log`.
- Testdaten per `POST http://127.0.0.1:23119/connector/saveItems` (JSON mit `items`, Header `X-Zotero-Connector-API-Version: 3`).
- Stolperfallen: Per Proxy-Datei geladene Erweiterungen werden ohne `extensions.autoDisableScopes = 0` als deaktiviert eingetragen. `Zotero.DB.queryAsync` liefert nur Zeilen, wenn der SQL-Text direkt mit `SELECT` beginnt. Änderungen an Dialog-Skripten greifen erst nach Zotero-Neustart (Startcache). Die PID aus `Start-Process` gehört nur einem Starterprozess; das Hauptfenster läuft im Kindprozess.
