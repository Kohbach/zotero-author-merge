author-merge-menu-open =
    .label = Autoren zusammenführen…
author-merge-window =
    .title = Autoren zusammenführen
author-merge-view-groups = Kandidatengruppen
author-merge-view-authors = Alle Autoren
author-merge-filter =
    .placeholder = Nach Nachname filtern
author-merge-col-last = Nachname
author-merge-col-first = Vorname
author-merge-col-count = Einträge
author-merge-col-include = Übernehmen
author-merge-col-target = Ziel
author-merge-col-hint = Hinweis
author-merge-include =
    .aria-label = „{ $name }“ zusammenführen
author-merge-target =
    .aria-label = „{ $name }“ als Zielschreibweise verwenden
author-merge-hint-possible = möglicherweise dieselbe Person
author-merge-no-groups = Keine Kandidatengruppen gefunden.
author-merge-status = { $shown } von { $total } Autoren
author-merge-status-groups =
    { $total ->
        [one] { $shown } von { $total } Kandidatengruppe
       *[other] { $shown } von { $total } Kandidatengruppen
    }
author-merge-merge-button = Zusammenführen…
author-merge-col-item = Eintrag
author-merge-col-role = Rolle
author-merge-col-before = Vorher
author-merge-col-after = Nachher
author-merge-hint-duplicate = Name steht danach doppelt mit derselben Rolle im Eintrag
author-merge-nothing = Keine Einträge zu ändern.
author-merge-preview-status =
    { $count ->
        [one] Vorschau: 1 Eintrag wird auf „{ $name }“ geändert
       *[other] Vorschau: { $count } Einträge werden auf „{ $name }“ geändert
    }
author-merge-back = Zurück
author-merge-save =
    { $count ->
        [one] 1 Eintrag ändern
       *[other] { $count } Einträge ändern
    }
author-merge-saved =
    { $count ->
        [one] 1 Eintrag geändert.
       *[other] { $count } Einträge geändert.
    }
author-merge-preview-error = Die Vorschau konnte nicht erstellt werden. Details stehen in der Fehlerkonsole.
author-merge-save-error = Speichern fehlgeschlagen, es wurde nichts geändert. Details stehen in der Fehlerkonsole.
author-merge-view-history = Verlauf
author-merge-col-date = Datum
author-merge-col-change = Änderung
author-merge-history-change = { $lastName }: { $variants } → { $target }
author-merge-undo-button = Rückgängig…
author-merge-undone = Rückgängig gemacht am { $date }
author-merge-no-history = Noch keine Zusammenführungen.
author-merge-status-history =
    { $count ->
        [one] 1 Zusammenführung
       *[other] { $count } Zusammenführungen
    }
author-merge-history-error = Der Verlauf konnte nicht gelesen werden. Details stehen in der Fehlerkonsole.
author-merge-history-save-error =
    { $count ->
        [one] 1 Eintrag geändert, aber nicht im Verlauf vermerkt. Rückgängig ist dafür nicht möglich.
       *[other] { $count } Einträge geändert, aber nicht im Verlauf vermerkt. Rückgängig ist dafür nicht möglich.
    }
author-merge-undo-preview-status =
    { $count ->
        [one] Rückgängig: 1 Eintrag wird wiederhergestellt
       *[other] Rückgängig: { $count } Einträge werden wiederhergestellt
    }{ $skipped ->
        [0] {""}
        [one] , 1 wird übersprungen
       *[other] , { $skipped } werden übersprungen
    }
author-merge-undo-save =
    { $count ->
        [one] 1 Eintrag wiederherstellen
       *[other] { $count } Einträge wiederherstellen
    }
author-merge-undo-done =
    { $count ->
        [one] 1 Eintrag wiederhergestellt.
       *[other] { $count } Einträge wiederhergestellt.
    }{ $skipped ->
        [0] {""}
        [one] {" "}1 Eintrag wurde übersprungen.
       *[other] {" "}{ $skipped } Einträge wurden übersprungen.
    }
author-merge-undo-error = Wiederherstellen fehlgeschlagen, es wurde nichts geändert. Details stehen in der Fehlerkonsole.
author-merge-hint-changed = Seit dem Zusammenführen geändert, wird übersprungen
author-merge-hint-missing = Gelöscht oder im Papierkorb, wird übersprungen
author-merge-hint-already = Hat bereits die ursprünglichen Namen
author-merge-load-error = Die Autoren konnten nicht geladen werden. Details stehen in der Fehlerkonsole.
author-merge-close = Schließen
