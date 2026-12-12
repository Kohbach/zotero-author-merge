/* global Zotero, AuthorMergeMatching, AuthorMergeLogic, AuthorMergeHistory */
"use strict";

// “Merge Authors” dialog: candidate groups, list of all creators, history,
// preview, saving and undo.
// Reading via SQL is fine; all changes go exclusively through
// item.setCreators() / item.save().

const HTML_NS = "http://www.w3.org/1999/xhtml";

const AuthorMergeDialog = {
	libraryID: null,
	creators: [],
	creatorsByID: new Map(),
	groups: [],
	history: [],
	historyError: false,
	// Selection per group (key: groupKey); survives filtering.
	selection: new Map(),
	view: "groups",
	// Open preview. kind "merge": { group, target, variants, entries, returnView }
	// kind "undo": { record, entries, returnView }
	// entries: [{ item, title, changes, status }]; status is set for undo only.
	pending: null,
	busy: false,

	async init() {
		this.libraryID = window.arguments?.[0]?.libraryID ?? Zotero.Libraries.userLibraryID;

		const filter = document.getElementById("am-filter");
		filter.addEventListener("input", () => this.render());
		filter.focus();
		document.getElementById("am-close").addEventListener("click", () => window.close());
		document.getElementById("am-back").addEventListener("click", () => this.closePreview());
		document.getElementById("am-save").addEventListener("click", () => this.save());
		document.getElementById("am-notice-undo").addEventListener("click", () => {
			if (this.lastRecord) this.openUndoPreview(this.lastRecord);
		});
		for (const button of document.querySelectorAll("[data-view]")) {
			button.addEventListener("click", () => this.setView(button.dataset.view));
		}

		try {
			await this.reload();
		}
		catch (e) {
			Zotero.logError(e);
			this.setStatus("author-merge-load-error");
			return;
		}
		this.setView(this.view);
	},

	async reload() {
		await this.load();
		this.groups = AuthorMergeMatching.buildCandidateGroups(this.creators);
		await this.loadHistory();
	},

	// All creators with the number of items using them (trash excluded).
	async load() {
		// Must start with SELECT right away: queryAsync detects the statement type
		// from the start of the text and returns no rows otherwise.
		const sql = `SELECT C.creatorID, C.lastName, C.firstName, C.fieldMode,
				COUNT(DISTINCT IC.itemID) AS itemCount
			FROM creators C
			JOIN itemCreators IC USING (creatorID)
			JOIN items I USING (itemID)
			WHERE I.libraryID = ?
				AND IC.itemID NOT IN (SELECT itemID FROM deletedItems)
			GROUP BY C.creatorID`;
		const rows = await Zotero.DB.queryAsync(sql, [this.libraryID]);

		const collator = new Intl.Collator(undefined, { sensitivity: "base" });
		this.creators = rows
			.map(r => ({
				creatorID: r.creatorID,
				lastName: r.lastName ?? "",
				firstName: r.firstName ?? "",
				fieldMode: r.fieldMode,
				itemCount: r.itemCount,
			}))
			.sort((a, b) => collator.compare(a.lastName, b.lastName)
				|| collator.compare(a.firstName, b.firstName));
		this.creatorsByID = new Map(this.creators.map(c => [c.creatorID, c]));
	},

	async loadHistory() {
		try {
			this.history = (await AuthorMergeHistory.load()).filter(r => r.libraryID === this.libraryID);
			this.historyError = false;
		}
		catch (e) {
			Zotero.logError(e);
			this.history = [];
			this.historyError = true;
		}
	},

	setView(view) {
		this.view = view;
		for (const button of document.querySelectorAll("[data-view]")) {
			button.setAttribute("aria-pressed", button.dataset.view === view);
		}
		const tables = {
			groups: "am-groups-table",
			authors: "am-table",
			history: "am-history-table",
			preview: "am-preview-table",
		};
		for (const [name, id] of Object.entries(tables)) {
			document.getElementById(id).hidden = view !== name;
		}

		const previewing = view === "preview";
		for (const el of document.querySelectorAll("[data-view], #am-filter")) {
			el.disabled = previewing;
		}
		document.getElementById("am-back").hidden = !previewing;
		document.getElementById("am-save").hidden = !previewing;
		this.render();
	},

	filterText() {
		return document.getElementById("am-filter").value.trim().toLocaleLowerCase();
	},

	matchesFilter(lastName) {
		const filter = this.filterText();
		return !filter || lastName.toLocaleLowerCase().includes(filter);
	},

	render() {
		switch (this.view) {
			case "groups": return this.renderGroups();
			case "authors": return this.renderAuthors();
			case "history": return this.renderHistory();
			default: return this.renderPreview();
		}
	},

	// ---- All authors ----

	renderAuthors() {
		const shown = this.creators.filter(c => this.matchesFilter(c.lastName));

		const fragment = document.createDocumentFragment();
		for (const creator of shown) {
			const tr = this.el("tr");
			tr.dataset.creatorId = creator.creatorID;
			tr.append(
				this.cell(creator.lastName),
				this.cell(creator.firstName),
				this.cell(String(creator.itemCount), "am-count")
			);
			fragment.append(tr);
		}
		document.getElementById("am-rows").replaceChildren(fragment);

		this.setStatus("author-merge-status", { shown: shown.length, total: this.creators.length });
	},

	// ---- Candidate groups ----

	renderGroups() {
		const table = this.clearTable("am-groups-table");

		const shown = this.groups.filter(g => this.matchesFilter(g.lastName));
		if (!shown.length) {
			table.append(this.messageBody("author-merge-no-groups", 5));
		}

		shown.forEach((group, index) => table.append(this.renderGroup(group, index)));

		this.setStatus("author-merge-status-groups", { shown: shown.length, total: this.groups.length });
	},

	renderGroup(group, index) {
		const state = this.groupState(group);

		const tbody = this.el("tbody");
		tbody.className = "am-group";

		const header = this.el("tr");
		const th = this.el("th");
		th.colSpan = 5;
		const name = this.el("span");
		name.textContent = group.lastName;
		const mergeButton = this.button("author-merge-merge-button", () => this.openMergePreview(group));
		mergeButton.className = "am-inline-button";
		const updateMergeButton = () => {
			mergeButton.disabled = this.selectedVariants(group).length === 0;
		};
		updateMergeButton();
		th.append(name, mergeButton);
		header.append(th);
		tbody.append(header);

		const variants = [
			...group.members.map(creator => ({ creator, possible: false })),
			...group.possible.map(creator => ({ creator, possible: true })),
		];
		for (const { creator, possible } of variants) {
			const id = creator.creatorID;
			const tr = this.el("tr");
			tr.dataset.creatorId = id;
			if (possible) tr.className = "am-possible";

			const checkbox = this.el("input");
			checkbox.type = "checkbox";
			checkbox.checked = state.selected.has(id);
			checkbox.disabled = state.targetID === id;
			document.l10n.setAttributes(checkbox, "author-merge-include", { name: creator.firstName });
			checkbox.addEventListener("change", () => {
				if (checkbox.checked) state.selected.add(id);
				else state.selected.delete(id);
				updateMergeButton();
			});

			const radio = this.el("input");
			radio.type = "radio";
			radio.name = `am-target-${index}`;
			radio.checked = state.targetID === id;
			document.l10n.setAttributes(radio, "author-merge-target", { name: creator.firstName });
			radio.addEventListener("change", () => {
				// The target spelling is always part of the merge.
				state.targetID = id;
				state.selected.add(id);
				this.renderGroups();
			});

			const hint = this.cell("", "am-hint");
			if (possible) document.l10n.setAttributes(hint, "author-merge-hint-possible");

			tr.append(
				this.wrap(checkbox, "am-check"),
				this.wrap(radio, "am-check"),
				this.cell(creator.firstName || "–"),
				this.cell(String(creator.itemCount), "am-count"),
				hint
			);
			tbody.append(tr);
		}
		return tbody;
	},

	groupKey(group) {
		return `${group.lastName}\u0000${group.preferred.creatorID}`;
	},

	groupState(group) {
		const key = this.groupKey(group);
		if (!this.selection.has(key)) {
			this.selection.set(key, {
				selected: new Set(group.members.map(c => c.creatorID)),
				targetID: group.preferred.creatorID,
			});
		}
		return this.selection.get(key);
	},

	// Selected variants, excluding the target spelling.
	selectedVariants(group) {
		const state = this.groupState(group);
		return [...state.selected]
			.filter(id => id !== state.targetID)
			.map(id => this.creatorsByID.get(id))
			.filter(Boolean);
	},

	// ---- History ----

	renderHistory() {
		const table = this.clearTable("am-history-table");

		if (this.historyError) {
			table.append(this.messageBody("author-merge-history-error", 4));
			this.setStatus("author-merge-status-history", { count: 0 });
			return;
		}

		const shown = this.history.filter(r => this.matchesFilter(r.lastName));
		if (!shown.length) {
			table.append(this.messageBody("author-merge-no-history", 4));
		}

		const tbody = this.el("tbody");
		for (const record of shown) {
			const tr = this.el("tr");
			if (record.undoneAt) tr.className = "am-possible";

			const change = this.cell("");
			document.l10n.setAttributes(change, "author-merge-history-change", {
				lastName: record.lastName,
				variants: record.variants.join(", "),
				target: record.target,
			});

			const action = this.el("td");
			if (record.undoneAt) {
				document.l10n.setAttributes(action, "author-merge-undone", {
					date: this.formatDate(record.undoneAt),
				});
			}
			else {
				const button = this.button("author-merge-undo-button", () => this.openUndoPreview(record));
				button.className = "am-inline-button";
				action.append(button);
			}

			tr.append(
				this.cell(this.formatDate(record.date), "am-nowrap"),
				change,
				this.cell(String(record.items.length), "am-count"),
				action
			);
			tbody.append(tr);
		}
		table.append(tbody);

		this.setStatus("author-merge-status-history", { count: shown.length });
	},

	formatDate(iso) {
		return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" })
			.format(new Date(iso));
	},

	// ---- Preview ----

	async openMergePreview(group) {
		if (this.busy) return;
		const variants = this.selectedVariants(group);
		const target = this.creatorsByID.get(this.groupState(group).targetID);
		if (!variants.length || !target) return;

		await this.withBusy("author-merge-preview-error", async () => {
			const entries = [];
			for (const item of await this.loadItems(variants)) {
				if (!item.isRegularItem() || item.deleted) continue;
				const plan = AuthorMergeLogic.planCreatorChanges(item.getCreators(), variants, target);
				if (plan.changes.length) {
					entries.push({ item, title: item.getDisplayTitle(), plan, changes: plan.changes });
				}
			}
			this.sortByTitle(entries);
			this.pending = { kind: "merge", group, target, variants, entries, returnView: "groups" };
			this.setView("preview");
		});
	},

	async openUndoPreview(record) {
		if (this.busy) return;
		await this.withBusy("author-merge-preview-error", async () => {
			const entries = [];
			for (const saved of record.items) {
				const item = await Zotero.Items.getByLibraryAndKeyAsync(record.libraryID, saved.key);
				const usable = item && !item.deleted;
				const current = usable ? item.getCreators() : null;
				const status = AuthorMergeLogic.classifyUndo(saved, current);
				entries.push({
					item: usable ? item : null,
					title: usable ? item.getDisplayTitle() : saved.title,
					status,
					before: saved.before,
					changes: status === "restore" ? AuthorMergeLogic.diffCreators(current, saved.before) : [],
				});
			}
			this.sortByTitle(entries);
			const returnView = this.view === "preview" ? "groups" : this.view;
			this.pending = { kind: "undo", record, entries, returnView };
			this.setView("preview");
		});
	},

	// Items using one of the variants (trash excluded).
	async loadItems(variants) {
		const ids = variants.map(v => v.creatorID);
		const sql = `SELECT DISTINCT IC.itemID
			FROM itemCreators IC
			JOIN items I USING (itemID)
			WHERE I.libraryID = ?
				AND IC.creatorID IN (${ids.map(() => "?").join(", ")})
				AND IC.itemID NOT IN (SELECT itemID FROM deletedItems)`;
		const itemIDs = await Zotero.DB.columnQueryAsync(sql, [this.libraryID, ...ids]);
		if (!itemIDs?.length) return [];
		return Zotero.Items.getAsync(itemIDs);
	},

	actionableEntries() {
		const { kind, entries } = this.pending;
		return kind === "undo" ? entries.filter(e => e.status === "restore") : entries;
	},

	renderPreview() {
		const { kind, entries } = this.pending;
		const table = this.clearTable("am-preview-table");

		if (!entries.length) {
			table.append(this.messageBody("author-merge-nothing", 5));
		}

		for (const entry of entries) {
			const tbody = this.el("tbody");
			if (!entry.changes.length) {
				// Undo: the item is skipped.
				const tr = this.el("tr");
				tr.className = "am-possible";
				const hint = this.cell("", "am-hint");
				hint.colSpan = 4;
				document.l10n.setAttributes(hint, `author-merge-hint-${entry.status}`);
				tr.append(this.cell(entry.title, "am-title"), hint);
				tbody.append(tr);
			}
			entry.changes.forEach((change, i) => {
				const tr = this.el("tr");
				if (i === 0) {
					const td = this.cell(entry.title, "am-title");
					td.rowSpan = entry.changes.length;
					tr.append(td);
				}
				const hint = this.cell("", "am-hint");
				if (change.duplicate) {
					hint.classList.add("am-warning");
					document.l10n.setAttributes(hint, "author-merge-hint-duplicate");
				}
				const typeID = (change.from ?? change.to).creatorTypeID;
				tr.append(
					this.cell(this.creatorTypeLabel(typeID), "am-nowrap"),
					this.cell(change.from ? this.fullName(change.from) : "–", "am-before am-nowrap"),
					this.cell(change.to ? this.fullName(change.to) : "–", "am-nowrap"),
					hint
				);
				tbody.append(tr);
			});
			table.append(tbody);
		}

		const count = this.actionableEntries().length;
		const save = document.getElementById("am-save");
		document.l10n.setAttributes(save, kind === "undo" ? "author-merge-undo-save" : "author-merge-save", { count });
		save.disabled = !count;
		if (kind === "undo") {
			this.setStatus("author-merge-undo-preview-status", {
				count,
				skipped: entries.length - count,
			});
		}
		else {
			this.setStatus("author-merge-preview-status", { count, name: this.fullName(this.pending.target) });
		}
	},

	closePreview() {
		const returnView = this.pending?.returnView ?? "groups";
		this.pending = null;
		this.setView(returnView);
	},

	// ---- Saving ----

	async save() {
		if (this.busy || !this.pending || !this.actionableEntries().length) return;
		document.getElementById("am-save").disabled = true;
		document.getElementById("am-back").disabled = true;
		try {
			if (this.pending.kind === "undo") await this.saveUndo();
			else await this.saveMerge();
		}
		finally {
			document.getElementById("am-back").disabled = false;
			if (this.view === "preview") document.getElementById("am-save").disabled = false;
		}
	},

	async saveMerge() {
		const { group, target, variants, entries } = this.pending;
		const savedItems = [];
		const ok = await this.withBusy(null, async () => {
			// All items together: either all of them are changed or none.
			await Zotero.DB.executeTransaction(async () => {
				for (const { item, title, plan } of entries) {
					const before = item.getCreators();
					item.setCreators(plan.creators);
					await item.save();
					savedItems.push({ key: item.key, title, before, after: item.getCreators() });
				}
			});
		});
		if (!ok) {
			this.showNotice("author-merge-save-error", {}, { error: true });
			return;
		}
		Zotero.debug(`Author Merge: ${entries.length} items changed`);

		const record = {
			id: `${Date.now()}`,
			date: new Date().toISOString(),
			libraryID: this.libraryID,
			lastName: group.lastName,
			target: target.firstName,
			variants: variants.map(v => v.firstName),
			items: savedItems,
		};
		let historySaved = true;
		try {
			await AuthorMergeHistory.add(record);
		}
		catch (e) {
			Zotero.logError(e);
			historySaved = false;
		}

		this.selection.delete(this.groupKey(group));
		this.pending = null;
		await this.reload();
		this.setView("groups");
		if (historySaved) {
			this.lastRecord = record;
			this.showNotice("author-merge-saved", { count: entries.length }, { undo: true });
		}
		else {
			this.showNotice("author-merge-history-save-error", { count: entries.length }, { error: true });
		}
	},

	async saveUndo() {
		const { record, entries, returnView } = this.pending;
		const restore = entries.filter(e => e.status === "restore");
		const ok = await this.withBusy(null, async () => {
			await Zotero.DB.executeTransaction(async () => {
				for (const { item, before } of restore) {
					item.setCreators(before);
					await item.save();
				}
			});
		});
		if (!ok) {
			this.showNotice("author-merge-undo-error", {}, { error: true });
			return;
		}
		Zotero.debug(`Author Merge: ${restore.length} items restored`);

		try {
			await AuthorMergeHistory.markUndone(record.id);
		}
		catch (e) {
			// The items are restored; a second undo detects that (“already”).
			Zotero.logError(e);
		}

		this.lastRecord = null;
		this.selection.clear();
		this.pending = null;
		await this.reload();
		this.setView(returnView);
		this.showNotice("author-merge-undo-done", {
			count: restore.length,
			skipped: entries.length - restore.length,
		});
	},

	// Runs fn and blocks further actions meanwhile. Returns true on success.
	async withBusy(errorL10nID, fn) {
		this.busy = true;
		try {
			await fn();
			return true;
		}
		catch (e) {
			Zotero.logError(e);
			if (errorL10nID) this.setStatus(errorL10nID);
			return false;
		}
		finally {
			this.busy = false;
		}
	},

	// ---- Helpers ----

	sortByTitle(entries) {
		const collator = new Intl.Collator(undefined, { sensitivity: "base" });
		entries.sort((a, b) => collator.compare(a.title, b.title));
	},

	fullName(creator) {
		return [creator.firstName, creator.lastName].filter(Boolean).join(" ");
	},

	creatorTypeLabel(creatorTypeID) {
		try {
			return Zotero.CreatorTypes.getLocalizedString(creatorTypeID);
		}
		catch (e) {
			return "";
		}
	},

	showNotice(l10nID, args, { error = false, undo = false } = {}) {
		const notice = document.getElementById("am-notice");
		notice.hidden = false;
		notice.classList.toggle("am-error", error);
		document.l10n.setAttributes(document.getElementById("am-notice-text"), l10nID, args);
		document.getElementById("am-notice-undo").hidden = !undo;
	},

	setStatus(l10nID, args) {
		document.getElementById("am-notice").hidden = true;
		document.l10n.setAttributes(document.getElementById("am-status"), l10nID, args);
	},

	clearTable(id) {
		const table = document.getElementById(id);
		table.querySelectorAll("tbody").forEach(tbody => tbody.remove());
		return table;
	},

	messageBody(l10nID, colSpan) {
		const tbody = this.el("tbody");
		const tr = this.el("tr");
		const td = this.cell("", "am-empty");
		td.colSpan = colSpan;
		document.l10n.setAttributes(td, l10nID);
		tr.append(td);
		tbody.append(tr);
		return tbody;
	},

	button(l10nID, onClick) {
		const button = this.el("button");
		document.l10n.setAttributes(button, l10nID);
		button.addEventListener("click", onClick);
		return button;
	},

	el(name) {
		return document.createElementNS(HTML_NS, name);
	},

	cell(text, className) {
		const td = this.el("td");
		td.textContent = text;
		if (className) td.className = className;
		return td;
	},

	wrap(child, className) {
		const td = this.el("td");
		td.className = className;
		td.append(child);
		return td;
	},
};

window.addEventListener("load", () => AuthorMergeDialog.init());
