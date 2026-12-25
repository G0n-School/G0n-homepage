const assert = require("node:assert");
const { TOOLS } = require("./app.js");

assert.ok(TOOLS.length >= 20, "at least 20 tools");
const ids = new Set();
for (const tool of TOOLS) {
  assert.ok(!ids.has(tool.id), `duplicate id ${tool.id}`);
  ids.add(tool.id);
  const values = {};
  for (const f of tool.inputs) values[f.key] = f.def;
  const r = tool.compute(values);
  assert.ok(typeof r.headline === "string" && r.headline.length > 0, `${tool.id} headline`);
  assert.ok(Array.isArray(r.lines), `${tool.id} lines`);
  assert.ok(!r.headline.includes("NaN"), `${tool.id} NaN headline: ${r.headline}`);
  assert.ok(!r.lines.join("\n").includes("NaN"), `${tool.id} NaN lines`);
  assert.ok(!r.lines.join("\n").includes("undefined"), `${tool.id} undefined lines`);
}
// Spot checks with known answers
const byId = Object.fromEntries(TOOLS.map(t => [t.id, t]));
const defaults = t => Object.fromEntries(t.inputs.map(f => [f.key, f.def]));

let r = byId["otoshidama"].compute({ ages: "3,7,12,16", rel: "親戚" });
assert.ok(r.headline.includes("15,000円"), r.headline); // 2000+3000+5000+5000

r = byId["booklet-print"].compute({ pages: 18, copies: 10, price: 20 });
assert.ok(r.headline.includes("50枚"), r.headline); // 20pp -> 5 sheets x10

r = byId["doujin-breakeven"].compute({ printCost: 45000, copies: 200, price: 800, eventCost: 12000, free: 10 });
assert.ok(r.headline.includes("72部"), r.headline); // 57000/800 = 71.25 -> 72

r = byId["memorial-service"].compute({ death: "2026-01-15", sect: "その他（一般）", rel: "親戚" });
assert.ok(r.lines.join("\n").includes("一周忌：2027/1/15"), r.lines.join("\n"));

r = byId["rokuyo-weekend"].compute({ base: "2026-12-25", rokuyo: "大安", purpose: "入籍", weekend: false, span: 30 });
assert.ok(r.lines.join("\n").includes("2026/12/25"), r.lines.join("\n"));

r = byId["bulky-waste"].compute({ items: "布団,400\n自転車,800", denoms: "500,300,200", pickup: "2027-01-10" });
assert.ok(r.headline.includes("1,200円"), r.headline);
assert.ok(r.headline.includes("200円券×2枚"), r.headline); // 400=200x2, 800=500+300

r = byId["snow-melting"].compute({ area: 20, dose: 50, bag: 10, price: 1800, times: 8 });
assert.ok(r.headline.includes("1袋"), r.headline); // 1kg x8 = 8kg -> one 10kg bag

r = byId["homecoming-souvenir"].compute({ budget: 15000, list: "実家,5000,12/29\n祖父母,3000,12/29" });
assert.ok(r.headline.includes("8,000円"), r.headline);

console.log(`OK: ${TOOLS.length} tools passed`);
