import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_MENU, menuTotal, eatenTotal, adherence, planGap, sumMacros, dayIndex, GOALS } from "../lib/project20.mjs";

test("cardápio padrão bate ~2.150 kcal com valores TACO/rótulo", () => {
  const t = menuTotal(DEFAULT_MENU);
  assert.ok(Math.abs(t.kcal - 2150) <= 30, `kcal ${t.kcal}`);
  assert.ok(t.p > 190 && t.p < 200); assert.ok(t.g > 38 && t.g < 45);
});
test("refeição planejada não conta como consumida", () => {
  assert.equal(eatenTotal({ meals: {} }).kcal, 0);
  assert.equal(eatenTotal({ meals: { cafe: { done: false, items: DEFAULT_MENU[0].items } } }).kcal, 0);
  assert.equal(eatenTotal({ meals: { cafe: { done: true, items: DEFAULT_MENU[0].items } } }).kcal, sumMacros(DEFAULT_MENU[0].items).kcal);
});
test("troca de alimento recalcula", () => {
  const a = sumMacros([{ f: "frango_grelhado", q: 150 }]), b = sumMacros([{ f: "patinho", q: 150 }]);
  assert.ok(b.g > a.g && b.kcal > a.kcal);
});
test("adesão e gap", () => {
  const ad = adherence({ dayData: { meals: { cafe: { done: true }, almoco: { done: true } } }, water: 2500, sleep: 7.5, trained: false });
  assert.equal(ad.done, 4); assert.equal(ad.total, 7);
  const g = planGap(menuTotal(DEFAULT_MENU), GOALS);
  assert.ok(g.d.p > 0 && g.d.g < 0 && g.tips.length >= 2);
});
test("dia do projeto", () => { assert.equal(dayIndex("2026-12-04", "2026-12-04"), 1); assert.equal(dayIndex("2026-12-04", "2026-12-23"), 20); });
