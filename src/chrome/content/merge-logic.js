"use strict";

// Plans the change to an item's creator list. Pure logic without Zotero dependencies:
// loaded in the dialog via <script> and tested with Node in tests/.
//
// Only creators whose last name and given name exactly match a selected variant are
// changed. Other people with the same last name stay untouched.

var AuthorMergeLogic = (() => {
	function sameName(a, b) {
		return a.lastName === b.lastName && a.firstName === b.firstName;
	}

	function isTwoField(creator) {
		return (creator.fieldMode ?? 0) === 0;
	}

	/**
	 * @param {Array<{firstName:string, lastName:string, fieldMode?:number, creatorTypeID?:number}>} creators
	 *   result of item.getCreators()
	 * @param {Array<{firstName:string, lastName:string}>} variants  spellings to replace
	 * @param {{firstName:string, lastName:string}} target  target spelling
	 * @returns {{creators:object[], changes:Array<{index:number, from:object, to:object, duplicate:boolean}>}}
	 *   creators is the new list for item.setCreators(); changes is empty if there is nothing to do.
	 *   duplicate marks changes after which the same name appears more than once in the item with
	 *   the same role (only shown, not cleaned up automatically).
	 */
	function planCreatorChanges(creators, variants, target) {
		const changes = [];
		const result = creators.map((creator, index) => {
			if (!isTwoField(creator)) return { ...creator };
			if (sameName(creator, target)) return { ...creator };
			if (!variants.some(v => sameName(v, creator))) return { ...creator };

			const next = { ...creator, firstName: target.firstName, lastName: target.lastName };
			changes.push({ index, from: creator, to: next, duplicate: false });
			return next;
		});

		for (const change of changes) {
			change.duplicate = result.some((other, i) => i !== change.index
				&& isTwoField(other)
				&& sameName(other, change.to)
				&& other.creatorTypeID === change.to.creatorTypeID);
		}

		return { creators: result, changes };
	}

	// ---- Undo ----

	function normalizeCreator(c) {
		return [c.firstName ?? "", c.lastName ?? "", c.fieldMode ?? 0, c.creatorTypeID ?? null];
	}

	function sameCreator(a, b) {
		return JSON.stringify(normalizeCreator(a)) === JSON.stringify(normalizeCreator(b));
	}

	function sameCreators(a, b) {
		return a.length === b.length && a.every((c, i) => sameCreator(c, b[i]));
	}

	// Positions at which two creator lists differ.
	function diffCreators(from, to) {
		const changes = [];
		for (let i = 0; i < Math.max(from.length, to.length); i++) {
			const a = from[i] ?? null;
			const b = to[i] ?? null;
			if (a && b && sameCreator(a, b)) continue;
			changes.push({ index: i, from: a, to: b, duplicate: false });
		}
		return changes;
	}

	/**
	 * What happens to an item on undo.
	 * @param {{before:object[], after:object[]}} record  saved state before/after the merge
	 * @param {object[]|null} current  current creator list, null if the item is missing
	 * @returns {"restore"|"already"|"changed"|"missing"}
	 *   restore: unchanged since the merge, will be reverted;
	 *   already: back at the old state already; changed: edited otherwise since then, will be
	 *   skipped; missing: deleted or in the trash.
	 */
	function classifyUndo(record, current) {
		if (!current) return "missing";
		if (sameCreators(current, record.after)) return "restore";
		if (sameCreators(current, record.before)) return "already";
		return "changed";
	}

	return { planCreatorChanges, sameCreators, diffCreators, classifyUndo };
})();

if (typeof module !== "undefined") module.exports = AuthorMergeLogic;
