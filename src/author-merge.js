/* global Zotero, Services */
"use strict";

// Main plugin logic: registers the menu item and opens the dialog.
// Loaded by bootstrap.js via loadSubScript.

const FTL_FILE = "author-merge.ftl";
const DIALOG_URL = "chrome://authormerge/content/dialog.xhtml";
const DIALOG_WINDOWTYPE = "zotero:author-merge";

AuthorMerge = {
	id: null,
	version: null,
	rootURI: null,
	registeredMenuID: null,

	init({ id, version, rootURI }) {
		this.id = id;
		this.version = version;
		this.rootURI = rootURI;

		// Menu strings must be available in main windows that are already open.
		for (const win of Zotero.getMainWindows()) {
			this.addToWindow(win);
		}

		// Tools → “Merge Authors…”. Zotero removes the item automatically when
		// the plugin is disabled; shutdown() unregisters it anyway.
		this.registeredMenuID = Zotero.MenuManager.registerMenu({
			menuID: "author-merge-tools",
			pluginID: id,
			target: "main/menubar/tools",
			menus: [
				{
					menuType: "menuitem",
					l10nID: "author-merge-menu-open",
					onCommand: () => this.openDialog(),
				},
			],
		});

		Zotero.debug(`Author Merge ${version} started`);
	},

	addToWindow(win) {
		win.MozXULElement.insertFTLIfNeeded(FTL_FILE);
	},

	removeFromWindow(win) {
		win.document.querySelector(`[href="${FTL_FILE}"]`)?.remove();
	},

	openDialog() {
		// If the dialog is already open, just bring it to the front.
		const existing = Services.wm.getMostRecentWindow(DIALOG_WINDOWTYPE);
		if (existing) {
			existing.focus();
			return;
		}

		const mainWindow = Zotero.getMainWindow();
		mainWindow.openDialog(
			DIALOG_URL,
			"author-merge",
			"chrome,centerscreen,resizable,dialog=no",
			{ libraryID: Zotero.Libraries.userLibraryID }
		);
	},

	shutdown() {
		if (this.registeredMenuID) {
			Zotero.MenuManager.unregisterMenu(this.registeredMenuID);
			this.registeredMenuID = null;
		}

		for (const win of Services.wm.getEnumerator(DIALOG_WINDOWTYPE)) {
			win.close();
		}

		for (const win of Zotero.getMainWindows()) {
			this.removeFromWindow(win);
		}
	},
};
