/* global Zotero, Services, Components */
"use strict";

// Plugin entry point. Zotero calls the functions in this file on install,
// startup, shutdown and uninstall.

var AuthorMerge;
var chromeHandle;

function install() {}

async function startup({ id, version, rootURI }) {
	await Zotero.initializationPromise;

	// Map chrome://authormerge/content/ to the chrome/content/ folder so the
	// dialog can be opened as a window of its own.
	const aomStartup = Components.classes["@mozilla.org/addons/addon-manager-startup;1"]
		.getService(Components.interfaces.amIAddonManagerStartup);
	const manifestURI = Services.io.newURI(rootURI + "manifest.json");
	chromeHandle = aomStartup.registerChrome(manifestURI, [
		["content", "authormerge", rootURI + "chrome/content/"],
	]);

	Services.scriptloader.loadSubScript(rootURI + "author-merge.js");
	AuthorMerge.init({ id, version, rootURI });
}

function onMainWindowLoad({ window }) {
	AuthorMerge?.addToWindow(window);
}

function onMainWindowUnload({ window }) {
	AuthorMerge?.removeFromWindow(window);
}

function shutdown() {
	AuthorMerge?.shutdown();
	AuthorMerge = undefined;

	chromeHandle?.destruct();
	chromeHandle = null;
}

function uninstall() {}
