// Projeto 20 dias: definição muscular (04/12 a 23/12/2026).
// Valores por 100 g (ou 100 ml). Fonte: TACO 4ª ed. (Unicamp) quando existe;
// "rótulo" = média de rótulos comerciais — troque pelo do seu produto em Cardápio.
export const P20_DAYS = 20;
export const P20_START = "2026-12-04";

export const GOALS = { kcal: 2150, p: 150, c: 240, g: 65, water: 2500, sleepMin: 7, sleepMax: 9 };

export const BASE_BIO = { day: "2026-11-18", altura: 1.68, peso: 74.7, gordura: 20.9, smm: 34, gorduraKg: 15.6, tronco: 8.4, meta: 17 };

// id: [nome, kcal, proteína, carbo, gordura, fonte, unidade]
const F = {
  pao_frances: ["Pão francês", 300, 8.0, 58.6, 3.1, "TACO"],
  pao_integral: ["Pão de forma integral", 253, 9.4, 49.9, 3.7, "TACO"],
  frango_grelhado: ["Peito de frango grelhado", 159, 32.0, 0, 2.5, "TACO"],
  frango_desfiado: ["Frango desfiado (peito cozido)", 163, 31.5, 0, 3.2, "TACO"],
  patinho: ["Patinho grelhado", 219, 35.9, 0, 7.3, "TACO"],
  peixe: ["Merluza assada", 122, 26.6, 0, 0.9, "TACO"],
  ovo: ["Ovo cozido", 146, 13.3, 0.6, 9.5, "TACO"],
  requeijao_light: ["Requeijão light", 173, 11.0, 4.0, 12.7, "rótulo"],
  cenoura: ["Cenoura crua ralada", 34, 1.3, 7.7, 0.2, "TACO"],
  tomate: ["Tomate", 15, 1.1, 3.1, 0.2, "TACO"],
  salada_frutas: ["Salada de frutas (sem açúcar)", 63, 0.8, 16.2, 0.1, "estimativa"],
  cafe: ["Café sem açúcar", 9, 0.7, 1.5, 0.1, "TACO", "ml"],
  arroz: ["Arroz branco cozido", 128, 2.5, 28.1, 0.2, "TACO"],
  arroz_integral: ["Arroz integral cozido", 124, 2.6, 25.8, 1.0, "TACO"],
  feijao: ["Feijão carioca cozido", 76, 4.8, 13.6, 0.5, "TACO"],
  batata_doce: ["Batata-doce cozida", 77, 0.6, 18.4, 0.1, "TACO"],
  mandioca: ["Mandioca cozida", 125, 0.6, 30.1, 0.3, "TACO"],
  salada: ["Salada e legumes (mix)", 21, 1.4, 4.2, 0.3, "estimativa"],
  brocolis: ["Brócolis cozido", 25, 2.1, 4.4, 0.5, "TACO"],
  azeite: ["Azeite de oliva", 884, 0, 0, 100, "TACO"],
  whey: ["Whey protein baunilha", 400, 80, 10, 5, "rótulo"],
  leite_semi: ["Leite semidesnatado", 46, 3.1, 4.8, 1.5, "rótulo", "ml"],
  aveia: ["Aveia em flocos", 394, 13.9, 66.6, 8.5, "TACO"],
  banana: ["Banana prata", 98, 1.3, 26.0, 0.1, "TACO"],
  maca: ["Maçã com casca", 56, 0.3, 15.2, 0, "TACO"],
  mamao: ["Mamão papaia", 40, 0.5, 10.4, 0.1, "TACO"],
  pasta_amendoim: ["Pasta de amendoim integral", 588, 25.0, 20.0, 50.0, "rótulo"],
  castanha: ["Castanha-do-pará", 643, 14.5, 15.1, 63.5, "TACO"],
};
export const FOODS = Object.fromEntries(Object.entries(F).map(([id, [n, kcal, p, c, g, src, u]]) => [id, { id, n, kcal, p, c, g, src, u: u || "g" }]));

// Trocas que fazem sentido em cada papel (o app recalcula tudo)
export const SWAPS = {
  proteina: ["frango_grelhado", "frango_desfiado", "patinho", "peixe", "ovo"],
  carbo: ["arroz", "arroz_integral", "batata_doce", "mandioca", "pao_frances", "pao_integral"],
  fruta: ["banana", "maca", "mamao", "salada_frutas"],
  gordura: ["azeite", "pasta_amendoim", "castanha", "requeijao_light"],
};
export const roleOf = (id) => Object.keys(SWAPS).find((k) => SWAPS[k].includes(id)) || null;

const it = (f, q, note) => ({ f, q, ...(note ? { note } : {}) });
export const DEFAULT_MENU = [
  { id: "cafe", name: "Café da manhã / pós-treino", time: "07:00", note: "Frango, requeijão, cenoura e tomate vão de recheio no pão. Sem whey aqui.",
    items: [it("pao_frances", 50), it("frango_desfiado", 100), it("requeijao_light", 20), it("cenoura", 30), it("tomate", 50, "porção média"), it("salada_frutas", 150), it("cafe", 100)] },
  { id: "almoco", name: "Almoço", time: "12:00",
    items: [it("frango_grelhado", 150), it("arroz", 150), it("feijao", 100), it("salada", 100, "porção média"), it("azeite", 10)] },
  { id: "lanche", name: "Lanche da tarde (shake)", time: "15:30",
    items: [it("whey", 30), it("leite_semi", 250), it("aveia", 40), it("banana", 90, "1 banana média")] },
  { id: "jantar", name: "Jantar", time: "19:00", note: "Frango, peixe ou carne magra.",
    items: [it("frango_grelhado", 150), it("arroz", 160), it("feijao", 100), it("salada", 100, "porção média"), it("azeite", 5)] },
];

const r1 = (v) => Math.round(v * 10) / 10;
export function itemMacros(item, foods = FOODS) {
  const f = foods[item.f]; if (!f) return { kcal: 0, p: 0, c: 0, g: 0 };
  const k = (+item.q || 0) / 100;
  return { kcal: f.kcal * k, p: f.p * k, c: f.c * k, g: f.g * k };
}
export function sumMacros(items, foods = FOODS) {
  const t = { kcal: 0, p: 0, c: 0, g: 0 };
  for (const i of items || []) { const m = itemMacros(i, foods); t.kcal += m.kcal; t.p += m.p; t.c += m.c; t.g += m.g; }
  return { kcal: Math.round(t.kcal), p: r1(t.p), c: r1(t.c), g: r1(t.g) };
}
export const menuTotal = (menu, foods) => sumMacros(menu.flatMap((m) => m.items), foods);

// Só conta o que foi marcado como comido no dia (nunca o planejado)
export function eatenTotal(dayData, foods) {
  const meals = dayData?.meals || {};
  return sumMacros(Object.values(meals).filter((m) => m?.done).flatMap((m) => m.items || []), foods);
}

// Diferença entre o cardápio e as metas + sugestões de ajuste
export function planGap(total, goals = GOALS) {
  const d = { kcal: total.kcal - goals.kcal, p: r1(total.p - goals.p), c: r1(total.c - goals.c), g: r1(total.g - goals.g) };
  const tips = [], n = (v) => String(Math.abs(v)).replace(".", ",");
  if (d.p > 15) tips.push(`Proteína ${n(d.p)} g acima da meta. Não é perigoso, mas dá para baixar o frango do jantar de 150 para 100 g (−16 g de proteína, −80 kcal) e usar essas calorias em gordura boa.`);
  if (d.p < -10) tips.push(`Proteína ${n(d.p)} g abaixo: some 50 g de frango no almoço ou no jantar (+16 g).`);
  if (d.g < -10) tips.push(`Gordura ${n(d.g)} g abaixo da meta: some 10 g de azeite (+10 g, +88 kcal), 15 g de pasta de amendoim no shake (+7,5 g) ou troque o frango do jantar por patinho (+7 g).`);
  if (d.g > 10) tips.push(`Gordura ${n(d.g)} g acima: reduza o azeite ou troque o requeijão light.`);
  if (d.c < -25) tips.push(`Carboidrato ${n(d.c)} g abaixo: some 50 g de arroz (+14 g) ou 1 fruta.`);
  if (d.c > 25) tips.push(`Carboidrato ${n(d.c)} g acima: tire 50 g de arroz do jantar (−14 g).`);
  if (Math.abs(d.kcal) <= 100 && !tips.length) tips.push("Cardápio dentro das metas (±100 kcal).");
  return { d, tips };
}

// Adesão do dia: 4 refeições + água + sono + treino ou cardio
export function adherence({ dayData, water = 0, sleep = 0, trained = false }, menu = DEFAULT_MENU, goals = GOALS) {
  const meals = menu.map((m) => !!dayData?.meals?.[m.id]?.done);
  const items = [...meals, water >= goals.water, sleep >= goals.sleepMin, !!trained];
  return { done: items.filter(Boolean).length, total: items.length, pct: Math.round((items.filter(Boolean).length / items.length) * 100), meals };
}

export const dayIndex = (start, day) => Math.floor((Date.parse(day + "T12:00:00Z") - Date.parse(start + "T12:00:00Z")) / 864e5) + 1;
