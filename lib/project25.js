// Projeto 25 dias: secar + correr 10 km. Base: hoje ele corre 5,2 km em ~40 min (7:35/km).
export const P25_DAYS = 25;
// tipo: L leve · R ritmo · I intervalado · LG longão · RG regenerativo · P prova
export const RUN_TYPES = {
  L: { l: "Leve", c: "#3b82f6", how: "Ritmo de conversa (~7:45–8:15/km). Pode alternar 4 min trote + 1 min caminhada." },
  R: { l: "Ritmo", c: "#f59e0b", how: "1,5 km leve → 2 km firme (~6:50–7:10/km) → 1,5 km leve." },
  I: { l: "Intervalado", c: "#ef4444", how: "1 km leve → 6× (400 m forte ~6:10/km + 200 m trote) → completar 5 km leve." },
  LG: { l: "Longão", c: "#8b5cf6", how: "Bem devagar (~8:00–8:30/km). Pode caminhar 1 min a cada 2 km. Objetivo é completar a distância." },
  RG: { l: "Regenerativo", c: "#10b981", how: "O mais leve possível: trote solto ou caminhada rápida. Recupera as pernas." },
  P: { l: "PROVA 10 km", c: "#e11d48", how: "Primeiros 3 km devagar (~7:50/km), 3–8 km no ritmo do leve, últimos 2 km o que sobrar. 🏁" },
};
export const RUN_PLAN = [
  ["L", 5], ["L", 5], ["RG", 5], ["LG", 6], ["L", 5], ["I", 5], ["RG", 5],
  ["LG", 7], ["L", 5], ["R", 5], ["RG", 5], ["LG", 8], ["L", 5], ["I", 5],
  ["RG", 5], ["LG", 8.5], ["L", 5], ["R", 5], ["RG", 5], ["LG", 9], ["L", 5],
  ["RG", 5], ["L", 5], ["RG", 5], ["P", 10],
];
export const PHOTO_DAYS = [1, 8, 15, 22, 25];
export const POSES = [["frente", "Frente"], ["lado", "Lado"], ["costas", "Costas"]];
export const P25_TIPS = [
  "Correr todo dia exige: 80% dos dias LEVES. Correr leve demais é o certo, não preguiça.",
  "Dor que piora durante a corrida (canela, joelho, tendão) = pare e troque por caminhada no dia.",
  "Musculação no mesmo dia: faça o treino de força antes da corrida ou em outro horário.",
  "Proteína 199 g todo dia: é ela que segura o músculo enquanto você seca.",
  "Durma 7 h sempre que der: sem sono, o corpo não recupera de 5 km por dia.",
];
