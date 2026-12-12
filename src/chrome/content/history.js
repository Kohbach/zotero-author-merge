/* global Zotero, IOUtils, PathUtils */
"use strict";

// History of merges as a JSON file in the Zotero data directory. Used for undo.
//
// Format: { version: 1, records: [newest first] }
// record: { id, date, libraryID, lastName, target, variants: [given names], undoneAt?,
//           items: [{ key, title, before: Creator[], after: Creator[] }] }
//
// A corrupt file is never overwritten: load() throws, and the dialog shows the error
// instead of silently clearing the history.

var AuthorMergeHistory = {
	MAX_RECORDS: 100,
	FILE_NAME: "author-merge-history.json",

	get path() {
		return PathUtils.join(Zotero.DataDirectory.dir, this.FILE_NAME);
	},

	async load() {
		if (!(await IOUtils.exists(this.path))) return [];
		const data = await IOUtils.readJSON(this.path);
		if (!Array.isArray(data?.records)) {
			throw new Error(`Unexpected format of ${this.path}`);
		}
		return data.records;
	},

	async write(records) {
		await IOUtils.writeJSON(this.path, {
			version: 1,
			records: records.slice(0, this.MAX_RECORDS),
		}, { tmpPath: this.path + ".tmp" });
	},

	async add(record) {
		const records = await this.load();
		records.unshift(record);
		await this.write(records);
	},

	async markUndone(id) {
		const records = await this.load();
		const record = records.find(r => r.id === id);
		if (!record) return;
		record.undoneAt = new Date().toISOString();
		await this.write(records);
	},
};
