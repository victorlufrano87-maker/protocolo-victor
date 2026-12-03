"use client";
// Projeto 20 dias: definição muscular. Cardápio editável, checklist de refeições (só conta o que foi marcado),
// macros reais (TACO/rótulo), água, sono, treino, adesão, medidas, bioimpedância, fotos e histórico.
import { useEffect, useMemo, useState } from "react";
import { supabase, addDays, fmtDay } from "@/lib/supabase";
import { compress } from "@/lib/photos";
import { useData } from "@/lib/data-context";
import { buzz } from "@/components/shared";
import { P20_DAYS, P20_START, GOALS, BASE_BIO, FOODS, SWAPS, roleOf, DEFAULT_MENU, sumMacros, menuTotal, eatenTotal, planGap, adherence, dayIndex } from "@/lib/project20.mjs";

const nf = (v, d = 0) => (v == null || isNaN(v) ? "—" : Number(v).toLocaleString("pt-BR", { maximumFractionDigits: d, minimumFractionDigits: 0 }));
const num = (v) => parseFloat(String(v).replace(",", ".")) || 0;
const dd = (d) => fmtDay(d, { day: "2-digit", month: "2-digit" });
const POSES = [["frente", "Frente"], ["lado", "Lado"], ["costas", "Costas"]];
const PHOTO_DAYS = [1, 10, 20];
const MACROS = [["kcal", "Calorias", "kcal"], ["p", "Proteína", "g"], ["c", "Carboidrato", "g"], ["g", "Gordura", "g"]];

async function listPhotos(uid) {
  const { data } = await supabase.from("photos").select("*").eq("user_id", uid).like("path", `${uid}/p20/%`).order("day");
  if (!data?.length) return [];
  const { data: urls } = await supabase.storage.from("fotos").createSignedUrls(data.map((x) => x.path), 3600);
  return data.map((x, i) => ({ ...x, url: urls?.[i]?.signedUrl, pose: x.path.split("/").pop().split("-")[3] }));
}
async function savePhoto(uid, day, pose, file) {
  const blob = await compress(file); if (!blob) throw new Error("foto");
  const path = `${uid}/p20/${day}-${pose}-${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from("fotos").upload(path, blob, { contentType: "image/jpeg" }); if (error) throw error;
  const { error: e2 } = await supabase.from("photos").insert({ user_id: uid, day, path }); if (e2) throw e2;
}

// Gráfico: linha cheia = registrado; tracejado = meta (nunca misturados)
function Chart({ pts, goal, unit, dec = 1, bars, empty }) {
  if (!pts.length) return <div className="tag">{empty || "Sem registros ainda."}</div>;
  const W = 330, H = 130, L = 34, R = 10, T = 14, B = 20, vs = pts.map((p) => p.v).concat(goal != null ? [goal] : []);
  let lo = Math.min(...vs), hi = Math.max(...vs); if (bars) lo = 0; const pad = (hi - lo) * 0.12 || 1; lo = bars ? 0 : lo - pad; hi += pad;
  const x = (i) => L + (pts.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (pts.length - 1)), y = (v) => T + ((hi - v) * (H - T - B)) / (hi - lo);
  const bw = Math.max(4, Math.min(16, (W - L - R) / pts.length - 4));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%" }} role="img">
      {[lo, hi].map((v, k) => <g key={k}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x="0" y={y(v) + 4} fontSize="10" fill="var(--mute)">{nf(v, dec)}</text></g>)}
      {goal != null && <g><line x1={L} x2={W - R} y1={y(goal)} y2={y(goal)} stroke="var(--ok)" strokeWidth="1.5" strokeDasharray="5 4" /><text x={W - R} y={y(goal) - 4} fontSize="10" textAnchor="end" fill="var(--ok)">meta {nf(goal, dec)}{unit}</text></g>}
      {bars ? pts.map((p, i) => <rect key={i} x={x(i) - bw / 2} y={y(p.v)} width={bw} height={y(lo) - y(p.v)} rx="2" fill="var(--accent)" />)
        : <><polyline points={pts.map((p, i) => `${x(i)},${y(p.v)}`).join(" ")} fill="none" stroke="var(--accent)" strokeWidth="2.5" />{pts.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.v)} r="3.5" fill="var(--accent)" />)}</>}
      <text x={x(pts.length - 1)} y={y(pts.at(-1).v) - 7} fontSize="11" textAnchor="end" fill="var(--fg)">{nf(pts.at(-1).v, dec)}{unit}</text>
      {pts.map((p, i) => (pts.length <= 8 || i === 0 || i === pts.length - 1) && <text key={"l" + i} x={x(i)} y={H - 5} fontSize="9" textAnchor="middle" fill="var(--mute)">{p.l}</text>)}
    </svg>
  );
}

function MacroBars({ eaten, goals }) {
  return <div className="p20-macros">{MACROS.map(([k, l, u]) => { const pct = Math.min(100, (eaten[k] / goals[k]) * 100), left = goals[k] - eaten[k];
    return <div key={k}><div className="mh"><span><b>{l}</b></span><span className="num">{nf(eaten[k])}<span className="tag"> / {nf(goals[k])} {u}</span></span></div>
      <div className="bar"><i style={{ width: `${pct}%`, background: eaten[k] > goals[k] * 1.08 ? "var(--warn)" : undefined }} /></div>
      <div className="tag" style={{ fontSize: 12 }}>{left > 0 ? `faltam ${nf(left)} ${u}` : `${nf(-left)} ${u} acima`}</div></div>; })}</div>;
}

// Editor de itens: quantidade, troca de alimento (recalcula), remover, adicionar
function ItemsEditor({ items, foods, onChange }) {
  const [add, setAdd] = useState("");
  const set = (i, o) => onChange(items.map((x, j) => (j === i ? { ...x, ...o } : x)));
  return <div className="p20-edit">
    {items.map((x, i) => { const f = foods[x.f], role = roleOf(x.f), m = sumMacros([x], foods);
      return <div key={i} className="p20-erow">
        <select value={x.f} onChange={(e) => set(i, { f: e.target.value })} aria-label="Alimento">
          {(role ? SWAPS[role] : [x.f]).concat(role ? [] : []).map((id) => <option key={id} value={id}>{foods[id]?.n}</option>)}
          {!role && Object.keys(foods).filter((id) => id !== x.f).map((id) => <option key={id} value={id}>{foods[id].n}</option>)}
        </select>
        <label className="p20-q"><input inputMode="decimal" value={x.q} onChange={(e) => set(i, { q: num(e.target.value) })} aria-label="Quantidade" />{f?.u}</label>
        <button className="sm" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remover">✕</button>
        <div className="tag" style={{ gridColumn: "1 / -1", fontSize: 12 }}>{nf(m.kcal)} kcal · P {nf(m.p, 1)} · C {nf(m.c, 1)} · G {nf(m.g, 1)}{role ? " · troca recalcula sozinha" : ""}</div>
      </div>; })}
    <div className="row"><select value={add} onChange={(e) => setAdd(e.target.value)} aria-label="Adicionar alimento"><option value="">+ adicionar alimento…</option>{Object.values(foods).map((f) => <option key={f.id} value={f.id}>{f.n}</option>)}</select>
      <button className="sm" disabled={!add} onClick={() => { onChange([...items, { f: add, q: 100 }]); setAdd(""); }}>Adicionar</button></div>
  </div>;
}

function Project20({ uid, settings, saveSettings, week, day, log, saveLog, say }) {
  const { weights, saveWeight } = useData();
  const P = settings.supplies?._p20 || {};
  const start = P.start || P20_START, goals = { ...GOALS, ...(P.goals || {}) };
  const foods = useMemo(() => { const o = { ...FOODS }; for (const [id, v] of Object.entries(P.foods || {})) o[id] = { ...o[id], ...v, src: "seu rótulo" }; return o; }, [P.foods]);
  const menu = P.menu || DEFAULT_MENU;
  const saveP = (o) => saveSettings({ supplies: { ...settings.supplies, _p20: { ...P, ...o } } });
  const [tab, setTab] = useState("hoje"), [open, setOpen] = useState(null), [photos, setPhotos] = useState(null), [up, setUp] = useState(null), [cmp, setCmp] = useState("frente");
  const [w, setW] = useState(""), [cint, setCint] = useState(""), [gord, setGord] = useState(""), [smm, setSmm] = useState("");
  useEffect(() => { if (tab === "fotos" && !photos) listPhotos(uid).then(setPhotos).catch(() => setPhotos([])); }, [tab, uid, photos]);

  const n = dayIndex(start, day), end = addDays(start, P20_DAYS - 1);
  const days = Array.from({ length: P20_DAYS }, (_, i) => addDays(start, i));
  const dayData = (d) => week[d]?.checks?._p20 || {};
  const today = dayData(day), checks = log.checks || {};
  const trainedOf = (d) => { const c = week[d]?.checks || {}; return !!(week[d]?.workout_at || c._p25w || c._run?.km || c._cardio?.min); };
  const adOf = (d) => adherence({ dayData: dayData(d), water: week[d]?.water_ml || 0, sleep: week[d]?.checks?._sleep?.h || 0, trained: trainedOf(d) }, menu, goals);
  const ad = adOf(day), eaten = eatenTotal(today, foods), planT = menuTotal(menu, foods), gap = planGap(planT, goals);
  const mealItems = (m) => today.meals?.[m.id]?.items || m.items;
  const saveMeal = (id, o) => saveLog({ checks: { _p20: { ...today, meals: { ...(today.meals || {}), [id]: { ...(today.meals?.[id] || {}), ...o } } } } });
  const water = log.water_ml || 0, sleep = checks._sleep?.h;

  // séries reais (só o que foi registrado)
  const inWin = (d) => d >= addDays(start, -20) && d <= end;
  const wPts = [{ l: dd(BASE_BIO.day), v: BASE_BIO.peso }, ...weights.filter((x) => inWin(x.day)).map((x) => ({ l: dd(x.day), v: +x.kg }))];
  const series = (fn) => Object.keys(week).filter(inWin).sort().map((d) => ({ d, v: fn(week[d]) })).filter((x) => x.v != null && !isNaN(x.v)).map((x) => ({ l: dd(x.d), v: x.v, d: x.d }));
  const cPts = series((l) => (l?.checks?._med?.cintura ? +l.checks._med.cintura : null));
  const gPts = [{ l: dd(BASE_BIO.day), v: BASE_BIO.gordura }, ...series((l) => (l?.checks?._bio?.gordura != null ? +l.checks._bio.gordura : null))];
  const mPts = [{ l: dd(BASE_BIO.day), v: BASE_BIO.smm }, ...series((l) => { const b = l?.checks?._bio; return b?.smm ? +b.smm : b?.musculo ? +b.musculo : null; })];
  const past = days.filter((d) => d <= day && d >= start);
  const kPts = past.map((d) => ({ l: d.slice(8), v: eatenTotal(dayData(d), foods).kcal, d })).filter((x) => x.v > 0);
  const pPts = past.map((d) => ({ l: d.slice(8), v: eatenTotal(dayData(d), foods).p, d })).filter((x) => x.v > 0);
  const aPts = past.map((d) => ({ l: d.slice(8), v: adOf(d).pct }));
  const avgAd = aPts.length ? Math.round(aPts.reduce((a, x) => a + x.v, 0) / aPts.length) : null;

  return (
    <>
      <section className="card now">
        <div className="mh"><span className="lbl now-lbl">Projeto 20 dias · definição</span><span className="tag">{dd(start)} → {dd(end)}</span></div>
        <div className="p25-head">
          <div><b className="num" style={{ fontSize: 40 }}>{n < 1 ? "—" : String(Math.min(n, P20_DAYS)).padStart(2, "0")}</b><span className="tag">/20 dias</span></div>
          <div><b className="num">{n < 1 ? 1 - n : Math.max(0, P20_DAYS - n)}</b><span className="tag">{n < 1 ? (1 - n === 1 ? "dia para começar" : "dias para começar") : "dias restantes"}</span></div>
          <div><b className="num">{ad.pct}%</b><span className="tag">adesão hoje</span></div>
          <div><b className="num">{avgAd != null ? avgAd + "%" : "—"}</b><span className="tag">média</span></div>
        </div>
        <div className="bar"><i style={{ width: `${Math.min(100, (Math.max(0, n) / P20_DAYS) * 100)}%` }} /></div>
        {n < 1 && <div className="tag">Começa {fmtDay(start, { weekday: "long", day: "2-digit", month: "2-digit" })}. Já dá para revisar o cardápio e ajustar as quantidades.</div>}
        {n > P20_DAYS && <div className="verdict ok">Projeto concluído. Veja o comparativo em Evolução.</div>}
      </section>

      <div className="seg">{[["hoje", "Hoje"], ["cardapio", "Cardápio"], ["evo", "Evolução"], ["fotos", "Fotos"], ["hist", "Histórico"]].map(([k, l]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => { buzz(); setTab(k); }}>{l}</button>)}</div>

      {tab === "hoje" && <>
        <section className="card">
          <div className="mh"><h3>Consumido hoje</h3><span className="tag">só refeições marcadas</span></div>
          <MacroBars eaten={eaten} goals={goals} />
        </section>
        {menu.map((m) => { const st = today.meals?.[m.id], items = mealItems(m), t = sumMacros(items, foods), changed = !!st?.items;
          return <section key={m.id} className={"card p20-meal" + (st?.done ? " done" : "")}>
            <div className="mh"><div><span className="tag">{m.time}</span><h3 style={{ margin: 0 }}>{m.name}</h3></div>
              <button className={st?.done ? "ok" : "pri"} onClick={() => { buzz(40); saveMeal(m.id, { done: !st?.done, items, at: new Date().toISOString() }); if (!st?.done) say(`${m.name}: ${nf(t.kcal)} kcal registradas`); }}>{st?.done ? "Comi ✓" : "Marcar como comido"}</button></div>
            <ul className="p20-items">{items.map((x, i) => <li key={i}><span>{foods[x.f]?.n}</span><span className="num">{nf(x.q)} {foods[x.f]?.u}</span></li>)}</ul>
            {m.note && <div className="tag" style={{ fontSize: 12 }}>{m.note}</div>}
            <div className="mh"><span className="tag num">{nf(t.kcal)} kcal · P {nf(t.p)} · C {nf(t.c)} · G {nf(t.g)}{changed ? " · ajustado hoje" : ""}</span>
              <button className="link" onClick={() => setOpen(open === m.id ? null : m.id)}>{open === m.id ? "Fechar" : "Ajustar / substituir"}</button></div>
            {open === m.id && <>
              <ItemsEditor items={items} foods={foods} onChange={(its) => saveMeal(m.id, { items: its })} />
              {changed && <button className="link" onClick={() => saveMeal(m.id, { items: undefined })}>Voltar ao cardápio padrão</button>}
              <div className="tag" style={{ fontSize: 12 }}>Ajuste só vale para hoje. Para mudar todos os dias, use a aba Cardápio.</div>
            </>}
          </section>; })}
        <section className="card">
          <div className="mh"><h3>Água</h3><span className="num">{nf(water / 1000, 2)} / {nf(goals.water / 1000, 1)} L</span></div>
          <div className="bar"><i style={{ width: `${Math.min(100, (water / goals.water) * 100)}%` }} /></div>
          <div className="row" style={{ marginTop: 8 }}>
            <button className="pri grow" onClick={() => { buzz(); saveLog({ water_ml: water + 250 }); }}>+ 250 ml</button>
            <button className="sm" onClick={() => { buzz(); saveLog({ water_ml: water + 500 }); }}>+ 500 ml</button>
            <button className="sm" onClick={() => saveLog({ water_ml: Math.max(0, water - 250) })}>− 250</button>
          </div>
        </section>
        <section className="card">
          <div className="mh"><h3>Sono de ontem</h3><span className="tag">meta {goals.sleepMin} a {goals.sleepMax} h</span></div>
          <div className="seg">{[5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9].map((h) => <button key={h} className={sleep === h ? "on" : ""} onClick={() => { buzz(); saveLog({ checks: { _sleep: { ...(checks._sleep || {}), h } } }); }}>{nf(h, 1)} h</button>)}</div>
        </section>
        <section className="card">
          <div className="mh"><h3>Treino e cardio</h3>{trainedOf(day) && <span className="pill okc">registrado ✓</span>}</div>
          <div className="tag">{checks._p25w ? `Musculação: ${checks._p25w}. ` : log.workout_at ? "Musculação registrada. " : "Musculação: registre na aba Treino ou no Projeto 25. "}
            {checks._run?.km ? `Corrida: ${nf(checks._run.km, 2)} km.` : checks._cardio?.min ? `Cardio: ${checks._cardio.min} min.` : "Cardio: registre a corrida no Projeto 25."}</div>
          <div className="tag" style={{ fontSize: 12 }}>Musculação só após a liberação médica.</div>
        </section>
        <section className="card">
          <h3>Checklist do dia</h3>
          <ul className="p20-check">
            {menu.map((m, i) => <li key={m.id} className={ad.meals[i] ? "on" : ""}>{m.name}</li>)}
            <li className={water >= goals.water ? "on" : ""}>Água {nf(goals.water / 1000, 1)} L</li>
            <li className={sleep >= goals.sleepMin ? "on" : ""}>Sono {goals.sleepMin} h ou mais</li>
            <li className={trainedOf(day) ? "on" : ""}>Treino ou cardio</li>
          </ul>
          <div className="tag">{ad.done} de {ad.total} itens: adesão de {ad.pct}%.</div>
        </section>
      </>}

      {tab === "cardapio" && <>
        <section className="card">
          <div className="mh"><h3>Cardápio x metas</h3><span className="tag">por dia</span></div>
          <table><thead><tr><td className="tag"></td><td className="tag">Cardápio</td><td className="tag">Meta</td><td className="tag">Diferença</td></tr></thead><tbody>
            {MACROS.map(([k, l, u]) => { const d = planT[k] - goals[k]; return <tr key={k}><td>{l}</td><td className="q">{nf(planT[k])} {u}</td><td className="q">{nf(goals[k])} {u}</td>
              <td className={"q " + (Math.abs(d) <= (k === "kcal" ? 100 : 10) ? "okc" : "warn")}>{d > 0 ? "+" : ""}{nf(d, 1)}</td></tr>; })}
          </tbody></table>
          <div className="verdict warn" style={{ marginTop: 8, fontWeight: 500 }}>{gap.tips.map((t) => <div key={t} style={{ marginBottom: 4 }}>{t}</div>)}</div>
          <div className="tag" style={{ fontSize: 12, marginTop: 6 }}>Pesos dos alimentos já preparados. Valores da tabela TACO; whey, leite, requeijão e pasta de amendoim usam média de rótulos: cadastre o seu abaixo para ficar exato.</div>
        </section>
        {menu.map((m, mi) => { const t = sumMacros(m.items, foods); return <section key={m.id} className="card">
          <div className="mh"><h3 style={{ margin: 0 }}>{m.time} · {m.name}</h3><span className="tag num">{nf(t.kcal)} kcal</span></div>
          <div className="tag num" style={{ fontSize: 12 }}>P {nf(t.p, 1)} g · C {nf(t.c, 1)} g · G {nf(t.g, 1)} g</div>
          <ItemsEditor items={m.items} foods={foods} onChange={(its) => saveP({ menu: menu.map((x, j) => (j === mi ? { ...x, items: its } : x)) })} />
        </section>; })}
        <section className="card">
          <h3>Rótulos dos seus produtos</h3>
          <div className="tag" style={{ fontSize: 12 }}>Valores por 100 g (ou 100 ml), copiados da tabela nutricional.</div>
          {["whey", "leite_semi", "requeijao_light", "pasta_amendoim"].map((id) => { const f = foods[id]; return <div key={id} className="p20-label">
            <b>{f.n}</b><span className="tag">{f.src}</span>
            <div className="p20-lab">{[["kcal", "kcal"], ["p", "prot"], ["c", "carb"], ["g", "gord"]].map(([k, l]) => <label key={k}>{l}<input inputMode="decimal" defaultValue={nf(f[k], 1)} onBlur={(e) => { const v = num(e.target.value); if (v === f[k]) return; saveP({ foods: { ...(P.foods || {}), [id]: { ...(P.foods?.[id] || {}), [k]: v } } }); say("Rótulo atualizado"); }} /></label>)}</div>
          </div>; })}
        </section>
        <section className="card">
          <h3>Metas diárias</h3>
          <div className="p20-lab">{[["kcal", "kcal"], ["p", "prot g"], ["c", "carb g"], ["g", "gord g"], ["water", "água ml"]].map(([k, l]) => <label key={k}>{l}<input inputMode="numeric" defaultValue={goals[k]} onBlur={(e) => { const v = num(e.target.value); if (v && v !== goals[k]) saveP({ goals: { ...(P.goals || {}), [k]: v } }); }} /></label>)}</div>
          <div className="tag" style={{ fontSize: 12 }}>Déficit moderado. Evite cortar abaixo de ~1.800 kcal ou beber menos água para "secar": perde músculo e rendimento.</div>
          <div className="row" style={{ marginTop: 8 }}>
            <button className="link" onClick={() => { if (confirm("Voltar o cardápio ao original do Projeto 20?")) saveP({ menu: null }); }}>Restaurar cardápio original</button>
            <label className="tag">Início <input type="date" defaultValue={start} onChange={(e) => e.target.value && saveP({ start: e.target.value })} /></label>
          </div>
        </section>
      </>}

      {tab === "evo" && <>
        <section className="card">
          <h3>Registrar hoje</h3>
          <div className="p20-lab">
            <label>peso kg<input inputMode="decimal" placeholder="74,7" value={w} onChange={(e) => setW(e.target.value)} /></label>
            <label>cintura cm<input inputMode="decimal" placeholder="umbigo" value={cint} onChange={(e) => setCint(e.target.value)} /></label>
            <label>% gordura<input inputMode="decimal" placeholder="20,9" value={gord} onChange={(e) => setGord(e.target.value)} /></label>
            <label>músculo kg<input inputMode="decimal" placeholder="34" value={smm} onChange={(e) => setSmm(e.target.value)} /></label>
          </div>
          <button className="ok big" disabled={!w && !cint && !gord && !smm} onClick={async () => {
            buzz(50);
            if (num(w)) await saveWeight(day, num(w));
            const c = {}; if (num(cint)) c._med = { ...(checks._med || {}), cintura: num(cint) };
            if (num(gord) || num(smm)) c._bio = { ...(checks._bio || {}), ...(num(gord) ? { gordura: num(gord) } : {}), ...(num(smm) ? { smm: num(smm) } : {}) };
            if (Object.keys(c).length) await saveLog({ checks: c });
            setW(""); setCint(""); setGord(""); setSmm(""); say("Medidas salvas");
          }}>Salvar</button>
          <div className="tag" style={{ fontSize: 12 }}>Peso: em jejum, 2 a 3 vezes por semana. Cintura: na linha do umbigo, sem apertar. Bioimpedância: no início e no fim.</div>
        </section>
        {(() => { const first = (a) => a[0]?.v, last = (a) => a.at(-1)?.v, rows = [["Peso", wPts, "kg", 1], ["Cintura", cPts, "cm", 1], ["% gordura", gPts, "%", 1], ["Massa muscular", mPts, "kg", 1]];
          return <section className="card"><h3>Início × agora</h3><table><thead><tr><td className="tag"></td><td className="tag">Início</td><td className="tag">Agora</td><td className="tag">Variação</td></tr></thead><tbody>
            {rows.map(([l, a, u, d]) => { const v = a.length > 1 ? last(a) - first(a) : null; return <tr key={l}><td>{l}</td><td className="q">{a.length ? `${nf(first(a), d)} ${u}` : "—"}</td><td className="q">{a.length > 1 ? `${nf(last(a), d)} ${u}` : "—"}</td>
              <td className={"q " + (v == null ? "" : (l === "Massa muscular" ? v >= 0 : v <= 0) ? "okc" : "warn")}>{v == null ? "—" : `${v > 0 ? "+" : ""}${nf(v, 1)}`}</td></tr>; })}
          </tbody></table><div className="tag" style={{ fontSize: 12 }}>Início = bioimpedância de {dd(BASE_BIO.day)} ({nf(BASE_BIO.peso, 1)} kg, {nf(BASE_BIO.gordura, 1)}% de gordura, {BASE_BIO.smm} kg de músculo, {nf(BASE_BIO.tronco, 1)} kg de gordura no tronco). Só aparecem valores registrados.</div></section>; })()}
        <section className="card"><h3>Peso corporal</h3><Chart pts={wPts} unit=" kg" /></section>
        <section className="card"><h3>Circunferência abdominal</h3><Chart pts={cPts} unit=" cm" empty="Registre a cintura para ver a evolução." /></section>
        <section className="card"><h3>% de gordura</h3><Chart pts={gPts} goal={BASE_BIO.meta} unit="%" /><div className="tag" style={{ fontSize: 12 }}>Tracejado verde = meta de longo prazo (17%), não um resultado esperado em 20 dias.</div></section>
        <section className="card"><h3>Massa muscular esquelética</h3><Chart pts={mPts} unit=" kg" /></section>
        <section className="card"><h3>Calorias consumidas por dia</h3><Chart pts={kPts} goal={goals.kcal} unit="" dec={0} bars empty="Marque as refeições comidas para ver o consumo." /></section>
        <section className="card"><h3>Proteína por dia</h3><Chart pts={pPts} goal={goals.p} unit=" g" dec={0} bars empty="Marque as refeições comidas para ver o consumo." /></section>
        <section className="card"><h3>Adesão ao plano</h3><Chart pts={aPts} goal={80} unit="%" dec={0} bars empty="O projeto ainda não começou." /></section>
        <div className="tag" style={{ fontSize: 12, padding: "0 4px 12px" }}>Linha ou barra azul = o que você registrou. Tracejado verde = meta. A redução da barriga acontece junto com a perda de gordura do corpo todo; não existe queima localizada.</div>
      </>}

      {tab === "fotos" && (() => {
        const byDay = {}; (photos || []).forEach((p) => { const k = dayIndex(start, p.day); (byDay[k] = byDay[k] || {})[p.pose] = p; });
        const shots = Object.keys(byDay).map(Number).sort((a, b) => a - b), a = shots.find((k) => byDay[k][cmp]), b = [...shots].reverse().find((k) => byDay[k][cmp]);
        return <section className="card">
          <h3>Fotos de evolução</h3>
          <div className="tag" style={{ fontSize: 13 }}>Dias 1, 10 e 20. Mesmo lugar e luz, de manhã em jejum, celular na altura do umbigo.</div>
          {photos == null && <div className="tag">Carregando…</div>}
          <div className="p25-photos">{PHOTO_DAYS.map((k) => <div key={k} className={"p25-pd" + (k === n ? " now" : "")}>
            <div className="mh"><b>Dia {k}</b><span className="tag">{dd(days[k - 1])}</span></div>
            <div className="p25-poses">{POSES.map(([p, l]) => { const ph = byDay[k]?.[p]; return <label key={p} className="p25-pose">
              {ph?.url ? <img src={ph.url} alt={`${l} dia ${k}`} /> : <span className="tag">{up === `${k}${p}` ? "enviando…" : `+ ${l}`}</span>}
              <input type="file" accept="image/*" capture="environment" hidden disabled={!!up || k > Math.max(n, 1)} onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; setUp(`${k}${p}`);
                try { await savePhoto(uid, days[k - 1] > day ? day : days[k - 1], p, f); setPhotos(await listPhotos(uid)); buzz(40); say("Foto salva"); } catch { say("Não consegui salvar a foto"); } setUp(null); }} />
            </label>; })}</div></div>)}</div>
          {a != null && b != null && a !== b && <>
            <h3 style={{ marginTop: 12 }}>Início × fim</h3>
            <div className="seg">{POSES.map(([p, l]) => <button key={p} className={cmp === p ? "on" : ""} onClick={() => setCmp(p)}>{l}</button>)}</div>
            <div className="p25-cmp"><figure><img src={byDay[a][cmp].url} alt="início" /><figcaption>Dia {a}</figcaption></figure><figure><img src={byDay[b][cmp].url} alt="agora" /><figcaption>Dia {b}</figcaption></figure></div>
          </>}
        </section>; })()}

      {tab === "hist" && <section className="card">
        <h3>Histórico de alimentação</h3>
        {past.length ? [...past].reverse().map((d) => { const dt = dayData(d), t = eatenTotal(dt, foods), a2 = adOf(d);
          return <details key={d} className="p20-day"><summary><b>Dia {dayIndex(start, d)}</b> <span className="tag">{dd(d)}</span><span className="num" style={{ marginLeft: "auto" }}>{nf(t.kcal)} kcal · P {nf(t.p)} g · {a2.pct}%</span></summary>
            {menu.map((m) => { const s = dt.meals?.[m.id]; return <div key={m.id} className="tag" style={{ margin: "4px 0" }}><b>{s?.done ? "✓" : "✕"} {m.name}</b>{s?.done ? `: ${(s.items || []).map((x) => `${foods[x.f]?.n} ${nf(x.q)}${foods[x.f]?.u}`).join(", ")}` : " não marcada"}</div>; })}
            <div className="tag">Água {nf((week[d]?.water_ml || 0) / 1000, 2)} L · sono {week[d]?.checks?._sleep?.h ? nf(week[d].checks._sleep.h, 1) + " h" : "—"} · treino {trainedOf(d) ? "sim" : "não"}</div>
          </details>; }) : <div className="tag">O histórico começa em {dd(start)}.</div>}
      </section>}
    </>
  );
}
export { Project20 };
