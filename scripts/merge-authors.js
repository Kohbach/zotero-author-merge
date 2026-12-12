// Reference script: unifies the name variants of one author.
// Run in Zotero: Tools → Developer → Run JavaScript, enable
// “Run as async function”. Back up zotero.sqlite first.

const lastName = "Müller";
const variants = ["Andreas P.", "A. P.", "A.P.", "Andreas Peter", "A. Peter"];
const target = "Andreas Peter";

const s = new Zotero.Search();
s.libraryID = Zotero.Libraries.userLibraryID;
s.addCondition("creator", "contains", lastName);
const items = await Zotero.Items.getAsync(await s.search());
let n = 0;
for (const item of items) {
  if (!item.isRegularItem()) continue;
  const creators = item.getCreators();
  let changed = false;
  for (const c of creators) {
    if (c.lastName?.trim() === lastName &&
        variants.includes(c.firstName?.trim())) {
      c.firstName = target;
      changed = true;
    }
  }
  if (changed) { item.setCreators(creators); await item.saveTx(); n++; }
}
return n + " items changed";
