"use strict";

// Detects name variants of the same author. Pure logic without Zotero dependencies:
// loaded in the dialog via <script> and tested with Node in tests/.
//
// Rules:
// - Only creators with exactly the same last name (whitespace normalized) and a two-field
//   name (fieldMode 0) are compared.
// - A given name consists of parts (“Andreas”, “P.”, “Hans-Peter”). Two parts match if they
//   are equal or one is an abbreviation of the other (“P.” ↔ “Peter”, “Chr.” ↔ “Christian”).
// - “strong”: same number of parts, all matching pairwise (“A. P.” ↔ “Andreas Peter”).
// - “possible”: one given name is a leading part of the other (“A.” ↔ “A. P.”). Such variants
//   are shown, but not assigned automatically.

var AuthorMergeMatching = (() => {
	const STRONG = "strong";
	const WEAK = "weak";
	const NONE = "none";

	function normalizeSpace(text) {
		return (text ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
	}

	// “A.P.” → [[A], [P]]; “Hans-Peter M.” → [[Hans, Peter], [M]]
	function parseGivenName(firstName) {
		const text = normalizeSpace(firstName)
			.replace(/\./g, ". ")
			.replace(/\s*-\s*/g, "-");
		return text.split(" ")
			.map(token => token.split("-").map(parsePart).filter(part => part.key))
			.filter(parts => parts.length);
	}

	function parsePart(raw) {
		const text = raw.replace(/\.+$/, "");
		return {
			key: text.toLocaleLowerCase(),
			abbreviated: raw.endsWith(".") || text.length === 1,
		};
	}

	function partsCompatible(a, b) {
		if (!a.abbreviated && !b.abbreviated) return a.key === b.key;
		if (a.abbreviated && b.key.startsWith(a.key)) return true;
		if (b.abbreviated && a.key.startsWith(b.key)) return true;
		return false;
	}

	function tokensCompatible(a, b) {
		return a.length === b.length && a.every((part, i) => partsCompatible(part, b[i]));
	}

	// Compares two parsed given names: STRONG, WEAK or NONE.
	function compareGivenNames(a, b) {
		const n = Math.min(a.length, b.length);
		for (let i = 0; i < n; i++) {
			if (!tokensCompatible(a[i], b[i])) return NONE;
		}
		return a.length === b.length ? STRONG : WEAK;
	}

	// More complete spellings first: more full parts, more parts, longer text.
	function completeness(variant) {
		const parts = variant.tokens.flat();
		return [
			parts.filter(p => !p.abbreviated).length,
			parts.length,
			variant.creator.firstName.length,
			variant.creator.itemCount,
		];
	}

	function byCompletenessDesc(a, b) {
		const ca = completeness(a);
		const cb = completeness(b);
		for (let i = 0; i < ca.length; i++) {
			if (ca[i] !== cb[i]) return cb[i] - ca[i];
		}
		return 0;
	}

	// Groups for one last name. variants is sorted by completeness.
	function groupVariants(variants) {
		const groups = [];
		for (const variant of variants) {
			// Only join a group if the variant is a strong match for all its members and there
			// is exactly one such group. “A. P.” next to “Andreas Peter” and “Anna Paula”
			// therefore stays on its own and appears in both groups as “possible”.
			const matches = groups.filter(g => g.members.every(
				m => compareGivenNames(m.tokens, variant.tokens) === STRONG));
			if (matches.length === 1) {
				matches[0].members.push(variant);
			}
			else {
				groups.push({ members: [variant], possible: [] });
			}
		}

		for (const group of groups) {
			for (const variant of variants) {
				if (group.members.includes(variant)) continue;
				if (group.members.every(m => compareGivenNames(m.tokens, variant.tokens) !== NONE)) {
					group.possible.push(variant);
				}
			}
		}
		return groups;
	}

	// Which groups are shown: all with at least two strong variants; single variants only if
	// they have possible candidates and do not already appear as “possible” in another group
	// (otherwise the same pair would be listed twice).
	function visibleGroups(groups) {
		const multi = groups.filter(g => g.members.length >= 2);
		const listed = new Set(multi.flatMap(g => g.possible));
		const result = [...multi];
		for (const group of groups) {
			if (group.members.length !== 1 || !group.possible.length) continue;
			if (listed.has(group.members[0])) continue;
			result.push(group);
			group.possible.forEach(v => listed.add(v));
		}
		return result;
	}

	/**
	 * Builds candidate groups.
	 * @param {Array<{creatorID:number, lastName:string, firstName:string, fieldMode:number, itemCount:number}>} creators
	 * @returns {Array<{lastName:string, members:object[], possible:object[], preferred:object}>}
	 *   members/possible/preferred hold the creator objects passed in; members[0] is the most
	 *   complete spelling and the suggested target spelling.
	 */
	function buildCandidateGroups(creators) {
		const byLastName = new Map();
		for (const creator of creators) {
			if (creator.fieldMode !== 0) continue;
			const lastName = normalizeSpace(creator.lastName);
			if (!lastName) continue;
			if (!byLastName.has(lastName)) byLastName.set(lastName, []);
			byLastName.get(lastName).push({ creator, tokens: parseGivenName(creator.firstName) });
		}

		const result = [];
		for (const [lastName, variants] of byLastName) {
			if (variants.length < 2) continue;
			variants.sort(byCompletenessDesc);
			for (const group of visibleGroups(groupVariants(variants))) {
				result.push({
					lastName,
					members: group.members.map(v => v.creator),
					possible: group.possible.map(v => v.creator),
					preferred: group.members[0].creator,
				});
			}
		}

		const collator = new Intl.Collator(undefined, { sensitivity: "base" });
		return result.sort((a, b) => collator.compare(a.lastName, b.lastName)
			|| collator.compare(a.preferred.firstName, b.preferred.firstName));
	}

	return {
		STRONG,
		WEAK,
		NONE,
		parseGivenName,
		compareGivenNames,
		buildCandidateGroups,
	};
})();

if (typeof module !== "undefined") module.exports = AuthorMergeMatching;
