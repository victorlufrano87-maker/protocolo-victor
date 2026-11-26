// Aparelhos de academia: nome em português + apelidos de busca + regra para achar os exercícios.
// A regra olha o id/nome em inglês do banco de exercícios e o equipamento.
const M = (n, alias, re, eq) => ({ n, alias, re, eq });
export const MACHINES = [
  M("Leg press", "leg press legpress leg 45 leg horizontal", /leg[_ ]press/i),
  M("Smith", "smith maquina smith barra guiada", /smith/i),
  M("Hack", "hack agachamento hack", /hack/i),
  M("Cadeira extensora", "extensora cadeira extensora", /leg[_ ]extension/i),
  M("Mesa / cadeira flexora", "flexora mesa flexora cadeira flexora", /leg[_ ]curl|ham(string)?[_ ]curl/i),
  M("Voador / peck deck", "voador peck deck peckdeck crucifixo maquina", /butterfly|pec[_ ]?deck|reverse[_ ]machine[_ ]fly/i),
  M("Crossover / polia", "crossover polia cabo cross", null, "Polia"),
  M("Puxador / pulley", "puxador pulley puxada pulldown", /pulldown|pull[_ ]down/i),
  M("Remada baixa (polia)", "remada baixa remada sentada", /seated[_ ]cable[_ ]row|cable[_ ]row|seated[_ ]one-arm[_ ]cable/i),
  M("Gráviton / barra fixa", "graviton gravitron barra fixa", /pull-?up|pullups|chin-?up/i),
  M("Paralelas", "paralela paralelas dips mergulho", /dip/i),
  M("Banco Scott", "scott banco scott preacher", /preacher/i),
  M("Supino máquina / articulado", "supino maquina supino articulado chest press", /leverage[_ ]chest|leverage[_ ]incline[_ ]chest|leverage[_ ]decline|machine[_ ]bench|chest[_ ]press/i),
  M("Desenvolvimento máquina", "desenvolvimento maquina shoulder press maquina", /machine[_ ]shoulder|leverage[_ ]shoulder|shoulder[_ ]press/i),
  M("Remada articulada / máquina", "remada articulada remada maquina", /leverage.*row|iso[_ ]row|high[_ ]row|machine.*row/i),
  M("Abdutora", "abdutora abducao", /abductor/i),
  M("Adutora", "adutora aducao", /adductor/i),
  M("Panturrilha (máquina)", "panturrilha gemeos maquina de panturrilha", /calf/i),
  M("Abdominal (máquina)", "abdominal maquina", /ab[_ ]crunch[_ ]machine|machine.*crunch/i),
  M("Glúteo (máquina / cabo)", "gluteo maquina coice kickback", /glute|kickback|hip[_ ]thrust|hip[_ ]raise/i),
  M("Banco romano / hiperextensão", "banco romano hiperextensao lombar", /hyperextension/i),
  M("Banco inclinado", "banco inclinado", /incline/i),
  M("Banco declinado", "banco declinado", /decline/i),
  M("Barra W", "barra w ez", /e-?z/i),
  M("Barra livre", "barra olimpica barra livre", null, "Barra"),
  M("Halteres", "halter halteres dumbbell", null, "Halteres"),
  M("Kettlebell", "kettlebell", null, "Kettlebell"),
  M("Elástico", "elastico faixa band", null, "Elástico"),
  M("Bola suíça", "bola suica bola fisio", null, "Bola suíça"),
  M("Medicine ball", "medicine ball bola de peso", null, "Medicine ball"),
  M("Esteira", "esteira treadmill corrida", /treadmill|jogging|running/i),
  M("Bicicleta", "bike bicicleta ergometrica spinning", /bicycl|bike/i),
  M("Elíptico / transport", "eliptico transport", /elliptical/i),
  M("Escada / simulador", "escada stair simulador de escada", /stair|step[_ ]?mill/i),
  M("Remo ergométrico", "remo ergometrico rowing", /rowing,|rowing[_ ]stationary|rower/i),
  M("Corda (polia)", "corda", /rope/i),
  M("Landmine", "landmine mina", /landmine/i),
];
const norm = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const machineMatch = (m, x) => (m.eq && x.eq === m.eq) || (m.re && m.re.test(`${x.img} ${x.en || ""}`)) || (m.re && m.re.test(norm(x.n)));
export function findMachines(q) {
  const k = norm(q).trim(); if (k.length < 3) return [];
  return MACHINES.filter((m) => norm(`${m.n} ${m.alias}`).includes(k) || k.split(" ").every((w) => norm(`${m.n} ${m.alias}`).includes(w)));
}
