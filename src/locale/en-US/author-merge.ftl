author-merge-menu-open =
    .label = Merge Authors…
author-merge-window =
    .title = Merge Authors
author-merge-view-groups = Candidate Groups
author-merge-view-authors = All Authors
author-merge-filter =
    .placeholder = Filter by last name
author-merge-col-last = Last Name
author-merge-col-first = First Name
author-merge-col-count = Items
author-merge-col-include = Include
author-merge-col-target = Target
author-merge-col-hint = Note
author-merge-include =
    .aria-label = Merge “{ $name }”
author-merge-target =
    .aria-label = Use “{ $name }” as target spelling
author-merge-hint-possible = possibly the same person
author-merge-no-groups = No candidate groups found.
author-merge-status = { $shown } of { $total } authors
author-merge-status-groups =
    { $total ->
        [one] { $shown } of { $total } candidate group
       *[other] { $shown } of { $total } candidate groups
    }
author-merge-merge-button = Merge…
author-merge-col-item = Item
author-merge-col-role = Role
author-merge-col-before = Before
author-merge-col-after = After
author-merge-hint-duplicate = Name will appear twice with the same role in this item
author-merge-nothing = No items to change.
author-merge-preview-status =
    { $count ->
        [one] Preview: 1 item will be changed to “{ $name }”
       *[other] Preview: { $count } items will be changed to “{ $name }”
    }
author-merge-back = Back
author-merge-save =
    { $count ->
        [one] Change 1 item
       *[other] Change { $count } items
    }
author-merge-saved =
    { $count ->
        [one] 1 item changed.
       *[other] { $count } items changed.
    }
author-merge-preview-error = The preview could not be created. See the error console for details.
author-merge-save-error = Saving failed; nothing was changed. See the error console for details.
author-merge-view-history = History
author-merge-col-date = Date
author-merge-col-change = Change
author-merge-history-change = { $lastName }: { $variants } → { $target }
author-merge-undo-button = Undo…
author-merge-undone = Undone on { $date }
author-merge-no-history = No merges yet.
author-merge-status-history =
    { $count ->
        [one] 1 merge
       *[other] { $count } merges
    }
author-merge-history-error = The history could not be read. See the error console for details.
author-merge-history-save-error =
    { $count ->
        [one] 1 item changed, but not recorded in the history. It cannot be undone.
       *[other] { $count } items changed, but not recorded in the history. They cannot be undone.
    }
author-merge-undo-preview-status =
    { $count ->
        [one] Undo: 1 item will be restored
       *[other] Undo: { $count } items will be restored
    }{ $skipped ->
        [0] {""}
       *[other] , { $skipped } skipped
    }
author-merge-undo-save =
    { $count ->
        [one] Restore 1 item
       *[other] Restore { $count } items
    }
author-merge-undo-done =
    { $count ->
        [one] 1 item restored.
       *[other] { $count } items restored.
    }{ $skipped ->
        [0] {""}
        [one] {" "}1 item was skipped.
       *[other] {" "}{ $skipped } items were skipped.
    }
author-merge-undo-error = Restoring failed; nothing was changed. See the error console for details.
author-merge-hint-changed = Changed since the merge, skipped
author-merge-hint-missing = Deleted or in the trash, skipped
author-merge-hint-already = Already has the original names
author-merge-load-error = The authors could not be loaded. See the error console for details.
author-merge-close = Close
