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

// Treinos enviados pelo Victor (foto do treino) — entram uma vez no Projeto 25.
const X = (img, n, s, r, rest, tip, fin) => ({ img, n, s, r, rest, tip, ...(fin ? { fin: true } : {}) });
export const P25_PRESETS = [
  {
    key: "peito", name: "Peito completo + abdômen",
    ex: [
      X("Dumbbell_Bench_Press", "Supino reto com halteres", 4, "8-10", 120, "Deite no banco reto, pés firmes no chão. Halteres na linha do peito. Empurre para cima, sem bater os halteres. Desça controlando (2–3 s), cotovelos a ~45–60° do tronco."),
      X("Incline_Dumbbell_Press", "Supino inclinado com halteres", 4, "8-12", 105, "Ajuste o banco em ~30°. Halteres na altura da parte de cima do peito. Empurre para cima e levemente para dentro. Desça controlando, sem tirar as costas do banco."),
      X("Incline_Dumbbell_Flyes", "Crucifixo inclinado com halteres", 3, "10-12", 80, "Banco em ~30°. Cotovelos levemente dobrados e fixos. Abra os braços em arco até alongar o peito. Feche controlando, sem bater os halteres."),
      X("Butterfly", "Voador / peck deck (máquina)", 3, "12-15", 70, "Sente com as costas bem apoiadas. Manoplas na altura do peito. Feche os braços controlando e segure 1 s apertando o peito. Volte devagar, mantendo a tensão."),
      X("Cable_Crossover", "Crossover polia alta", 3, "12-15", 70, "Polias acima dos ombros, um passo à frente, tronco levemente inclinado. Cotovelos semiflexionados (ângulo fixo). Traga as mãos à frente e para baixo. Volte controlando."),
      X("Leverage_Decline_Chest_Press", "Peitoral inferior na máquina (fly/supino declinado)", 3, "12-15", 70, "Ajuste o banco em leve declínio. Segure as manoplas e abra o peito. Feche levando as mãos para a frente e um pouco para baixo, focando a parte de baixo do peitoral. Controle a volta."),
      X("Leverage_Chest_Press", "Supino convergente (articulado) — opcional", 3, "8-12", 90, "Costas apoiadas e pés firmes. Empurre as manoplas à frente, juntando as mãos no fim. Mantenha o peito contraído. Volte controlando."),
      X("Sit-Up", "Abdominal curto com pés presos (barra de ventosa)", 3, "12-15", 30, "Pés presos nos rolos da barra de ventosa (chão liso e firme). Suba o tronco controlando, contraindo o abdômen. Desça devagar sem relaxar.", true),
      X("Cable_Crunch", "Abdominal com elástico", 3, "10-15", 30, "Elástico preso na base. Faça a flexão do tronco puxando o elástico, com o abdômen firme. Ajuste a resistência conforme evoluir.", true),
      X("Plank", "Prancha", 3, "20-40 s", 30, "No chão, apoiado nos antebraços. Corpo alinhado da cabeça ao calcanhar e abdômen contraído. Não deixe o quadril cair.", true),
    ],
    sug: [
      ["Leverage_Incline_Chest_Press", "Supino inclinado na máquina", "Peito de cima com mais segurança para ir pesado, sem precisar de ajuda."],
      ["Low_Cable_Crossover", "Crossover polia baixa", "Mãos de baixo para cima: o melhor isolador da parte de cima do peito."],
      ["Dips_-_Chest_Version", "Paralelas (peito) no gráviton", "Tronco inclinado à frente pega a parte de baixo do peito; o gráviton tira parte do peso."],
      ["Straight-Arm_Dumbbell_Pullover", "Pullover com halter", "Alonga peito e dorsal e dá sensação de tórax maior."],
    ],
  },
];
