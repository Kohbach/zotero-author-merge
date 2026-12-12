# Zotero plugin “Author Merge” (“Autoren zusammenführen”)

## Goal
A Zotero plugin with a graphical interface for merging name variants of the same author (e.g. “Andreas P. Müller”, “A. P. Müller”, “Andreas Peter Müller”) into one spelling.

Background: Zotero has no built-in way to do this. When citing (e.g. APA in the Word plugin), different spellings make the citation style treat the variants as different people and add initials or given names to the citations to tell them apart (CSL “given name disambiguation”, see https://www.zotero.org/support/kb/given_name_disambiguation).

## Features
1. **Menu item** under Tools → “Merge Authors…”.
2. **Dialog with an author table**: all creators of the library (last name, given name, number of items), filterable by last name.
3. **Candidate groups**: same last name + compatible initials (“A. P.”, “A.P.”, “Andreas P.”, “Andreas Peter” belong together; “A. Müller” is marked as a possible candidate but not assigned automatically).
4. **Merge**: select variants, choose the target spelling (default: the most complete variant), preview the affected items, then save.
5. Only creators with an exactly matching last name and a selected given-name variant are changed. Other people with the same last name stay untouched.
6. Feedback: number of changed items.
7. **Undo** via the history.

Possible later: group libraries, single-field creators (`fieldMode = 1`), umlaut variants (ö/oe), case differences in last names.

## Technical constraints
- The user's Zotero version: **10.0.8**. Manifest: `strict_min_version` 10.0, `strict_max_version` 10.0.* (stable builds enforce this; wildcards such as 99.* will be blocked). Zotero 10 is still based on Firefox 140; Zotero 11 moves to a newer Firefox, so test before raising `strict_max_version`.
- Zotero 10 switched the selection APIs to multi-selection (`getSelectedCollections()`, `getSelectedLibraryIDs()`, `collectionTreeRows`); do not use the old singular variants.
- Menu: `Zotero.MenuManager.registerMenu({ menuID, pluginID, target: "main/menubar/tools", menus: [{ menuType: "menuitem", l10nID, onCommand }] })`; FTL strings for menus set `.label`.
- Zotero plugins are bootstrapped extensions (`manifest.json` + `bootstrap.js`): JavaScript with access to the internal Zotero API and Firefox APIs. Zotero 8 and later are based on Firefox 140; ESM instead of JSM.
- Since Zotero 8 there is `Zotero.MenuManager` for custom menu items (removed automatically when the plugin is disabled).
- Change data only through the Zotero API (`item.getCreators()` / `item.setCreators()` / `item.save()`), **never** write to the SQLite database directly.
- The documentation is scattered and changes between major versions. Sources:
  - https://www.zotero.org/support/dev/client_coding/plugin_development
  - https://www.zotero.org/support/dev/zotero_7_for_developers
  - https://www.zotero.org/support/dev/zotero_8_for_developers
  - Official sample plugin “Make It Red”: https://github.com/zotero/make-it-red
  - Community docs: https://windingwind.github.io/doc-for-zotero-plugin-dev/
  - Template (TypeScript): https://github.com/windingwind/zotero-plugin-template
  - When in doubt, check the Zotero source on GitHub: https://github.com/zotero/zotero

## Development and testing
- Load the plugin from the source folder: in the `extensions` folder of the Zotero profile, create a text file named after the plugin ID, containing the absolute path to the plugin folder. Delete the lines `extensions.lastAppBuildId` and `extensions.lastAppVersion` from `prefs.js` and restart Zotero.
- Start Zotero with `-ZoteroDebugText -jsconsole -purgecaches`.
- Test with a separate Zotero profile or a copy of the database; back up `zotero.sqlite` first.
- `scripts/merge-authors.js` is the original reference script (runs under Tools → Developer → Run JavaScript, “Run as async function”).

## Conventions
- Code, comments, test names and script messages in English (public project). UI strings via Fluent in German and English; README bilingual (English first).
- German texts (UI, README, commit messages written in German) never use gender-inclusive forms; use the generic masculine.
- Never change the plugin ID `author-merge@kohbach.github.io` (Zotero would treat a new ID as a different plugin). Repository: https://github.com/Kohbach/zotero-author-merge. License: AGPL-3.0-or-later (same as Zotero).
- Keep the version only in `src/manifest.json`. Release: bump the version, commit, push a tag `v<version>`; `.github/workflows/build.yml` tests, builds and creates the release with the `.xpi` and `updates.json`. Commit, push and tag only when the user explicitly asks.

## Structure
- `src/` = plugin folder (contents of the XPI): `manifest.json`, `bootstrap.js` (lifecycle, chrome registration `chrome://authormerge/content/`), `author-merge.js` (menu, opening the dialog), `chrome/content/dialog.*` (dialog), `locale/<language>/author-merge.ftl` (strings, all keys prefixed with `author-merge-`).
- Name and description in the manifest come from `src/_locales/<language>/messages.json` (`__MSG_…__`, default `en`); Zotero shows them translated in the plugin manager. Icon: `src/icon.svg`.
- `scripts/build.ps1` (PowerShell 7, also on Linux) builds `build/author-merge-<version>.xpi` and `build/updates.json` (download link to the release, SHA-256). `update_url` points to `releases/latest/download/updates.json`. Automatic updates have been verified end to end (0.1.0 → 0.1.1).
- `scripts/dev-link.ps1 -ProfilePath <profile>` links `src` to a Zotero profile (proxy file, cleans `prefs.js`, creates `prefs.js.bak`).
- The dialog reads creators via SQL (read-only); writing happens exclusively through the item API.
- `src/chrome/content/name-matching.js`: grouping logic without Zotero dependencies (rules in the file header). Tests: `node --test tests/*.test.js` (a plain directory argument fails on Node 22). “Strong” = same number of name parts, all compatible; “possible” = leading part (“A.” ↔ “A. P.”). Ambiguous abbreviations are not assigned to any group.
- Dialog: “Candidate Groups” view (default; checkboxes to include, target option, suggestion = most complete spelling), “All Authors” and “History”. The selection survives filtering.
- Layout: the table container is a flex item with `flex: 1 1 0; min-height: 0; overflow: auto`. Without `min-height: 0` it grows with its content and long lists cannot be scrolled (fixed in 0.1.1).
- Merge: button per group → preview (item, role, before/after, warning for a duplicate name with the same role) → all items saved in one transaction (`Zotero.DB.executeTransaction` + `item.setCreators()`/`item.save()`), then reload and the message “N items changed”. Planning in `src/chrome/content/merge-logic.js` (tested). Duplicate names are only shown, not removed.
- Undo: `src/chrome/content/history.js` writes one record per merge (item key, title, creators before/after) to `<Zotero data directory>/author-merge-history.json` (max. 100, newest first; a corrupt file is never overwritten). “History” view and a button in the success message → preview → restore in one transaction. Only items whose creators still exactly match the state after the merge are reverted; changed, deleted or trashed items are skipped (`classifyUndo` in `merge-logic.js`).
- GUI tests via keyboard/mouse: Windows refuses `SetForegroundWindow` when another program is active; before every input, check that Zotero really is in the foreground, otherwise input ends up in other programs. Ask the user first whether they release mouse and keyboard for a moment. For a look without any input, capture the window with `PrintWindow` (works in the background); to get the dialog open without a click, temporarily open it from `init()` and remove that line afterwards.
- `scripts/dev-reset.ps1` resets the test database to `dev\backup` (`-Save` backs up the current state). The backup holds the 9 test items before the first merge. Zotero 10 uses WAL: copy only while Zotero is not running; while it runs, the database is locked exclusively.

## Test environment on this machine
- Zotero 10.0.10 is installed (`C:\Program Files\Zotero`, via winget `DigitalScholar.Zotero`). No production data.
- `scripts/dev-setup.ps1` creates the profile `author-merge-dev` under `dev\profile` with the data directory `dev\data` (`user.js` with debug prefs) and links the plugin. `scripts/dev-start.ps1` starts Zotero; log in `dev\zotero.log`. The dev database currently also contains 80 “Scrolltest” items (40 extra candidate groups).
- Update test profile `author-merge-update` under `dev\profile-update` (data `dev\data-update`): plugin installed as `extensions\author-merge@kohbach.github.io.xpi` from a release, `user.js` with `extensions.update.interval` 60, `app.update.timerFirstInterval` 10000 and `extensions.logging.enabled`. Start with `zotero.exe -P author-merge-update -no-remote -ZoteroDebugText`; the log shows the automatic update within about two minutes.
- Test data via `POST http://127.0.0.1:23119/connector/saveItems` (JSON with `items`, header `X-Zotero-Connector-API-Version: 3`).
- Pitfalls: extensions loaded via proxy file are recorded as disabled without `extensions.autoDisableScopes = 0`. `Zotero.DB.queryAsync` only returns rows if the SQL text starts directly with `SELECT`. Changes to dialog scripts take effect only after restarting Zotero (startup cache). The PID from `Start-Process` belongs to a launcher process only; the main window runs in a child process. Closing the dialog's window does not quit Zotero; close the main window too. Stop only Zotero processes started for testing (check the command line for the profile name).
