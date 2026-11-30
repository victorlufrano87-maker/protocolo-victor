// Projeto 25 dias: secar + correr 10 km. Base: hoje ele corre 5,2 km em ~40 min (7:35/km).
export const P25_DAYS = 25;
// tipo: L leve · R ritmo · I intervalado · LG longão · RG regenerativo · P prova
export const RUN_TYPES = {
  TC: { l: "Trote + caminhada", c: "#06b6d4", how: "Volta aos poucos: alterne 3 min trotando + 2 min caminhando até fechar 5 km. Nada de acelerar." },
  L: { l: "Leve", c: "#3b82f6", how: "Ritmo de conversa (~7:45–8:15/km). Se cansar, caminhe 1 min e volte." },
  R: { l: "Ritmo", c: "#f59e0b", how: "1,5 km leve → 2 km firme (~7:00/km) → 1,5 km leve." },
  I: { l: "Intervalado leve", c: "#ef4444", how: "1 km leve → 5× (1 min forte + 2 min trote) → completar 5 km leve." },
  LG: { l: "Longão", c: "#8b5cf6", how: "Bem devagar (~8:00–8:30/km). Caminhe 1 min a cada 2 km. O objetivo é só completar." },
  RG: { l: "Regenerativo", c: "#10b981", how: "Caminhada rápida ou trote bem solto. Recupera as pernas — conta como os 5 km do dia." },
  P: { l: "PROVA 10 km", c: "#e11d48", how: "Primeiros 3 km devagar, caminhe 1 min a cada 2 km se precisar, e acelere só nos últimos 2 km. 🏁" },
};
// Volta após 5 meses parado: semana 1 em trote+caminhada, nada de intervalado até a semana 2.
export const RUN_PLAN = [
  ["TC", 5], ["RG", 5], ["TC", 5], ["TC", 5], ["RG", 5], ["L", 5], ["RG", 5],
  ["LG", 6], ["L", 5], ["RG", 5], ["I", 5], ["L", 5], ["LG", 7], ["RG", 5],
  ["L", 5], ["R", 5], ["RG", 5], ["LG", 8], ["L", 5], ["RG", 5], ["LG", 9],
  ["RG", 5], ["L", 5], ["RG", 5], ["P", 10],
];
export const PHOTO_DAYS = [1, 8, 15, 22, 25];
export const POSES = [["frente", "Frente"], ["lado", "Lado"], ["costas", "Costas"]];
export const P25_TIPS = [
  "Você está voltando depois de 5 meses: a 1ª semana é trote + caminhada. Tendão e canela demoram mais que o fôlego para se readaptar.",
  "Correr todo dia exige: 80% dos dias LEVES. Correr leve demais é o certo, não preguiça.",
  "Dor que piora durante a corrida (canela, joelho, tendão) = pare e troque por caminhada no dia.",
  "Musculação no mesmo dia: faça o treino de força antes da corrida ou em outro horário.",
  "Proteína 199 g todo dia: é ela que segura o músculo enquanto você seca.",
  "Durma 7 h sempre que der: sem sono, o corpo não recupera de 5 km por dia.",
];
