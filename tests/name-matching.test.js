// Run: node --test tests/*.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("../src/chrome/content/name-matching.js");

const cmp = (a, b) => M.compareGivenNames(M.parseGivenName(a), M.parseGivenName(b));

let nextID = 1;
const creator = (lastName, firstName, itemCount = 1, fieldMode = 0) =>
	({ creatorID: nextID++, lastName, firstName, fieldMode, itemCount });
const names = list => list.map(c => c.firstName).sort();

test("spellings of the same initials are a strong match", () => {
	for (const [a, b] of [
		["A. P.", "A.P."],
		["A. P.", "Andreas Peter"],
		["Andreas P.", "Andreas Peter"],
		["A.P.", "Andreas P."],
		["Andreas  Peter", "andreas peter"],
		["H.-P.", "Hans-Peter"],
		["Chr.", "Christian"],
		["A P", "Andreas Peter"],
	]) {
		assert.equal(cmp(a, b), M.STRONG, `${a} ↔ ${b}`);
	}
});

test("a missing given name or initial is only possible", () => {
	for (const [a, b] of [
		["A.", "A. P."],
		["Andreas", "Andreas Peter"],
		["", "Andreas"],
		["Sabine", "Sabine M."],
	]) {
		assert.equal(cmp(a, b), M.WEAK, `${a} ↔ ${b}`);
	}
});

test("other people do not match", () => {
	for (const [a, b] of [
		["Klaus", "Andreas"],
		["K.", "Andreas"],
		["Andreas Peter", "Andreas Paul"],
		["Peter", "Andreas Peter"],
		["Hans-Peter", "Hans"],
		["Chr. M.", "Christian"],
	]) {
		assert.notEqual(cmp(a, b), M.STRONG, `${a} ↔ ${b}`);
	}
	assert.equal(cmp("Klaus", "Andreas"), M.NONE);
	assert.equal(cmp("Andreas Peter", "Andreas Paul"), M.NONE);
});

test("test library: Müller, Schmidt, Meier", () => {
	const groups = M.buildCandidateGroups([
		creator("Müller", "Andreas P."),
		creator("Müller", "A. P."),
		creator("Müller", "Andreas Peter", 2),
		creator("Müller", "A.P."),
		creator("Müller", "A."),
		creator("Müller", "Klaus"),
		creator("Schmidt", "Sabine"),
		creator("Schmidt", "S."),
		creator("Schmidt", "Sabine M."),
		creator("Meier", "J."),
		creator("Meier", "Julia"),
	]);

	assert.deepEqual(groups.map(g => [g.lastName, g.preferred.firstName]), [
		["Meier", "Julia"],
		["Müller", "Andreas Peter"],
		["Schmidt", "Sabine"],
	]);

	const [meier, mueller, schmidt] = groups;
	assert.deepEqual(names(meier.members), ["J.", "Julia"]);
	assert.deepEqual(meier.possible, []);

	assert.deepEqual(names(mueller.members), ["A. P.", "A.P.", "Andreas P.", "Andreas Peter"]);
	assert.deepEqual(names(mueller.possible), ["A."]);

	assert.deepEqual(names(schmidt.members), ["S.", "Sabine"]);
	assert.deepEqual(names(schmidt.possible), ["Sabine M."]);
});

test("an ambiguous abbreviation is not assigned to any group", () => {
	const groups = M.buildCandidateGroups([
		creator("Müller", "Andreas Peter"),
		creator("Müller", "Anna Paula"),
		creator("Müller", "A. P."),
	]);
	assert.equal(groups.length, 2);
	for (const group of groups) {
		assert.equal(group.members.length, 1);
		assert.deepEqual(names(group.possible), ["A. P."]);
	}
});

test("other last names, single-field creators and singletons are left out", () => {
	const groups = M.buildCandidateGroups([
		creator("Müller", "Andreas"),
		creator("Mueller", "Andreas"),
		creator("müller", "Andreas"),
		creator("Weltgesundheitsorganisation", "", 3, 1),
		creator("Weltgesundheitsorganisation", "", 1, 1),
		creator("Schulz", "Klaus"),
		creator("Schulz", "Anna"),
	]);
	assert.deepEqual(groups, []);
});
