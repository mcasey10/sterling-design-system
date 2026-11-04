// Name matching (../src/lookup.ts), alone: how names are compared, which are close, and that two items can't
// answer to the same name.

import assert from "node:assert/strict";
import { test } from "node:test";
import { closest, indexBy, norm } from "../src/lookup";

test("norm keeps lowercase letters and digits only", () => {
  assert.equal(norm("Grid/Data grid"), "griddatagrid");
  assert.equal(norm("--stl-space-8"), "stlspace8");
  assert.equal(norm(" / "), "");
});

const candidates = [
  { label: "Actions/Push button (PushButton)", keys: ["Actions/Push button", "PushButton", "Push button"] },
  { label: "Lists/Item row (ItemRow)", keys: ["Lists/Item row", "ItemRow", "Item row"] },
  { label: "Icon/star", keys: ["Icon/star", "star"] },
];

test("closest: one edit in a short name, more in a long one; a name inside another only at a similar length", () => {
  assert.deepEqual(closest("PushButon", candidates), ["Actions/Push button (PushButton)"]);
  assert.deepEqual(closest("stor", candidates), ["Icon/star"]);
  assert.deepEqual(closest("Row", candidates), [], "\"row\" is in \"itemrow\", but under half its length");
  assert.deepEqual(closest("Xyzzy", candidates), []);
  assert.deepEqual(closest("", candidates), []);
});

test("closest: best first, ties alphabetically, at most the limit", () => {
  const many = ["aa", "ab", "ac", "ad", "ae", "af"].map((name) => ({ label: name, keys: [name] }));
  assert.deepEqual(closest("az", many), ["aa", "ab", "ac", "ad", "ae"]);
  assert.deepEqual(closest("az", many, 2), ["aa", "ab"]);
});

test("indexBy finds an item by any form of its name, and refuses two items with the same form", () => {
  const index = indexBy(candidates, (c) => c.keys);
  assert.equal(index.get(norm("push button"))?.label, "Actions/Push button (PushButton)");
  assert.equal(index.get(norm("ITEM-ROW"))?.label, "Lists/Item row (ItemRow)");
  assert.throws(() => indexBy([{ keys: ["Data grid"] }, { keys: ["DataGrid"] }], (c) => c.keys), /Two items answer to the name "datagrid"/);
});
