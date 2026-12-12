// Run: node --test tests/*.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
	planCreatorChanges, sameCreators, diffCreators, classifyUndo,
} = require("../src/chrome/content/merge-logic.js");

const AUTHOR = 8;
const EDITOR = 10;
const person = (firstName, lastName, creatorTypeID = AUTHOR, fieldMode = 0) =>
	({ firstName, lastName, creatorTypeID, fieldMode });

const target = { firstName: "Andreas Peter", lastName: "Müller" };
const variants = [
	{ firstName: "A. P.", lastName: "Müller" },
	{ firstName: "A.P.", lastName: "Müller" },
];

test("replaces only selected variants and leaves everything else unchanged", () => {
	const creators = [
		person("Sabine", "Schmidt"),
		person("A. P.", "Müller"),
		person("Klaus", "Müller"),
		person("A.", "Müller"),
		person("A. P.", "Mueller"),
	];
	const plan = planCreatorChanges(creators, variants, target);

	assert.deepEqual(plan.changes.map(c => c.index), [1]);
	assert.deepEqual(plan.creators.map(c => `${c.firstName} ${c.lastName}`), [
		"Sabine Schmidt",
		"Andreas Peter Müller",
		"Klaus Müller",
		"A. Müller",
		"A. P. Mueller",
	]);
	assert.equal(plan.creators[1].creatorTypeID, AUTHOR);
	assert.equal(plan.changes[0].duplicate, false);
});

test("does not modify the input list", () => {
	const creators = [person("A.P.", "Müller")];
	planCreatorChanges(creators, variants, target);
	assert.equal(creators[0].firstName, "A.P.");
});

test("nothing to do if the item already uses the target spelling", () => {
	const plan = planCreatorChanges([person("Andreas Peter", "Müller")], variants, target);
	assert.deepEqual(plan.changes, []);
});

test("never changes single-field creators", () => {
	const plan = planCreatorChanges([person("A. P.", "Müller", AUTHOR, 1)], variants, target);
	assert.deepEqual(plan.changes, []);
});

test("marks a duplicate name with the same role, but not with a different role", () => {
	const same = planCreatorChanges(
		[person("Andreas Peter", "Müller"), person("A. P.", "Müller")], variants, target);
	assert.equal(same.changes[0].duplicate, true);

	const other = planCreatorChanges(
		[person("Andreas Peter", "Müller", EDITOR), person("A. P.", "Müller")], variants, target);
	assert.equal(other.changes[0].duplicate, false);
});

test("undo: detects the state of the item correctly", () => {
	const before = [person("A. P.", "Müller"), person("Sabine", "Schmidt")];
	const plan = planCreatorChanges(before, variants, target);
	const record = { before, after: plan.creators };

	assert.equal(classifyUndo(record, null), "missing");
	assert.equal(classifyUndo(record, plan.creators.map(c => ({ ...c }))), "restore");
	assert.equal(classifyUndo(record, before.map(c => ({ ...c }))), "already");
	assert.equal(classifyUndo(record, [...plan.creators, person("Klaus", "Müller")]), "changed");
	assert.equal(classifyUndo(record, [person("Sabine", "Schmidt"), plan.creators[0]]), "changed");

	// Zotero sometimes omits fieldMode for two-field names; that counts as equal.
	const withoutFieldMode = plan.creators.map(({ fieldMode, ...rest }) => rest);
	assert.equal(classifyUndo(record, withoutFieldMode), "restore");
});

test("undo: differences between two creator lists", () => {
	const now = [person("Andreas Peter", "Müller"), person("Sabine", "Schmidt")];
	const old = [person("A. P.", "Müller"), person("Sabine", "Schmidt")];
	const diff = diffCreators(now, old);
	assert.deepEqual(diff.map(d => [d.index, d.from.firstName, d.to.firstName]), [[0, "Andreas Peter", "A. P."]]);
	assert.equal(sameCreators(now, now.map(c => ({ ...c }))), true);
	assert.equal(sameCreators(now, old), false);
	assert.equal(sameCreators(now, [person("Andreas Peter", "Müller", EDITOR), now[1]]), false);
});
