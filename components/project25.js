"use client";
// Aba "Projeto 25": 25 dias de treino + corrida (mín. 5 km/dia), plano até 10 km, fotos semanais e treinos próprios.
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { supabase, spNow, addDays, fmtDay } from "@/lib/supabase";
import { compress } from "@/lib/photos";
import { P25_DAYS, RUN_TYPES, RUN_PLAN, PHOTO_DAYS, POSES, P25_TIPS, P25_PRESETS } from "@/lib/project25";
import { buzz, Icon } from "@/components/shared";

const Gym = dynamic(() => import("@/components/gym").then((m) => m.Gym), { ssr: false });
const WorkoutEditor = dynamic(() => import("@/components/exercises").then((m) => m.WorkoutEditor), { ssr: false });

const dn = (d) => new Date(d + "T12:00:00Z").getTime() / 864e5;
const f1 = (v) => String(Math.round(v * 100) / 100).replace(".", ",");
const mmss = (v) => { if (!v) return "—"; let m = Math.floor(v), s = Math.round((v - m) * 60); if (s === 60) { m++; s = 0; } return `${m}:${String(s).padStart(2, "0")}`; };
const pace = (km, min, p) => { const v = p || (km && min ? min / km : 0); return v ? `${mmss(v)}/km` : "—"; };
// "39:38" → 39,63 min · "40" → 40 min · "1:02:10" → 62,17 min
// teclado numérico do iPhone não tem ":" → digita 2233 e vira 22:33 sozinho
const autoColon = (v) => { const d = String(v).replace(/\D/g, "").slice(0, 6); if (d.length < 3) return d; if (d.length <= 4) return `${d.slice(0, -2)}:${d.slice(-2)}`; return `${d.slice(0, -4)}:${d.slice(-4, -2)}:${d.slice(-2)}`; };
const toMinT = (t) => { const x = String(t || "").trim().replace(",", "."); if (!x) return 0; const p = x.split(":").map(Number); if (p.some(isNaN)) return 0;
  return p.length === 3 ? p[0] * 60 + p[1] + p[2] / 60 : p.length === 2 ? p[0] + p[1] / 60 : p[0]; };
function RunChart({ pts }) {
  if (pts.length < 2) return <div className="tag">Registre 2 dias para ver o gráfico do pace.</div>;
  const W = 340, H = 140, P = 34, vs = pts.map((p) => p.v), lo = Math.min(...vs) - 0.2, hi = Math.max(...vs) + 0.2;
  const X = (i) => P + (i * (W - P - 12)) / (pts.length - 1), Y = (v) => 12 + ((v - lo) * (H - 34)) / (hi - lo); // pace menor = mais alto
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%" }}>
      {[lo + 0.2, hi - 0.2].map((v) => <g key={v}><line x1={P} x2={W - 12} y1={Y(v)} y2={Y(v)} stroke="var(--line)" /><text x="0" y={Y(v) + 4} fontSize="10" fill="var(--mute)">{mmss(v)}</text></g>)}
      <polyline points={pts.map((p, i) => `${X(i)},${Y(p.v)}`).join(" ")} fill="none" stroke="var(--accent)" strokeWidth="2.5" />
      {pts.map((p, i) => <g key={i}><circle cx={X(i)} cy={Y(p.v)} r="3.5" fill="var(--accent)" /><text x={X(i)} y={H - 4} fontSize="9" textAnchor="middle" fill="var(--mute)">{p.n}</text></g>)}
    </svg>
  );
}

async function listP25(uid) {
  const { data } = await supabase.from("photos").select("*").eq("user_id", uid).like("path", `${uid}/p25/%`).order("day");
  if (!data?.length) return [];
  const { data: urls } = await supabase.storage.from("fotos").createSignedUrls(data.map((x) => x.path), 3600);
  return data.map((x, i) => ({ ...x, url: urls?.[i]?.signedUrl, pose: x.path.split("/").pop().split("-").slice(3, 4)[0] }));
}
async function saveP25(uid, day, pose, file) {
  const blob = await compress(file); if (!blob) throw new Error("Não consegui preparar a foto.");
  const path = `${uid}/p25/${day}-${pose}-${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from("fotos").upload(path, blob, { contentType: "image/jpeg" });
  if (error) throw error;
  const { error: e2 } = await supabase.from("photos").insert({ user_id: uid, day, path });
  if (e2) throw e2;
}

function Project25({ uid, settings, saveSettings, week, day, log, saveLog, say }) {
  const P = settings.supplies?._p25 || {};
  const [tab, setTab] = useState("hoje");
  const [km, setKm] = useState(""), [min, setMin] = useState(""), [pc, setPc] = useState("");
  const [photos, setPhotos] = useState(null), [up, setUp] = useState(null), [cmp, setCmp] = useState("frente");
  const [gym, setGym] = useState(null), [edit, setEdit] = useState(false);
  const saveP = (o) => saveSettings({ supplies: { ...settings.supplies, _p25: { ...P, ...o } } });
  useEffect(() => { if (P.start) listP25(uid).then(setPhotos).catch(() => setPhotos([])); }, [uid, P.start]);
  // treinos que o Victor mandou por foto: entram uma vez
  useEffect(() => {
    const add = P25_PRESETS.filter((x) => !(P.presets || {})[x.key]);
    if (!add.length || !settings.user_id) return;
    saveP({ workouts: [...(P.workouts || []), ...add.map(({ name, ex, sug }) => ({ name, ex, sug }))], presets: { ...(P.presets || {}), ...Object.fromEntries(add.map((x) => [x.key, true])) } });
  }, [settings.user_id]);

  if (!P.start) {
    const tm = addDays(day, 1);
    return (
      <section className="card now">
        <div className="lbl now-lbl">🔥 Projeto 25</div>
        <h2>25 dias para secar e correr 10 km</h2>
        <ul className="sugg">
          <li><b>Todo dia:</b> no mínimo 5 km (correndo ou trote + caminhada).</li>
          <li><b>Plano de corrida</b> com longões subindo até <b>10 km no dia 25</b>.</li>
          <li><b>Seus treinos de força</b> montados aqui, com a aba de exercícios.</li>
          <li><b>Fotos</b> frente, lado e costas nos dias 1, 8, 15, 22 e 25.</li>
        </ul>
        <div className="row">
          <button className="pri big grow" onClick={() => { buzz(60); saveP({ start: day }); }}>Começar hoje ({fmtDay(day, { day: "2-digit", month: "2-digit" })})</button>
          <button className="sm" onClick={() => { buzz(); saveP({ start: tm }); }}>Começar amanhã</button>
        </div>
      </section>
    );
  }

  const end = addDays(P.start, P25_DAYS - 1);
  const n = Math.floor(dn(day) - dn(P.start)) + 1; // dia do projeto
  const days = Array.from({ length: P25_DAYS }, (_, i) => addDays(P.start, i));
  const runOf = (d) => week[d]?.checks?._run;
  const kmOf = (d) => +(runOf(d)?.km || 0);
  const totalKm = days.reduce((a, d) => a + kmOf(d), 0);
  const hit = days.filter((d) => kmOf(d) >= 5).length;
  let streak = 0; for (let i = Math.min(n, P25_DAYS) - 1; i >= 0; i--) { if (kmOf(days[i]) >= 5) streak++; else if (days[i] !== day) break; }
  const plan = n >= 1 && n <= P25_DAYS ? RUN_PLAN[n - 1] : null, T = plan && RUN_TYPES[plan[0]];
  const todayRun = runOf(day);
  const isPhotoDay = PHOTO_DAYS.includes(n);
  const ws = P.workouts || [];
  const trainedToday = !!log.checks?._p25w;

  if (gym) return <Gym w={gym} checks={log.checks || {}} saveLog={saveLog} settings={settings} saveSettings={saveSettings} onClose={() => setGym(null)}
    onDone={async () => { setGym(null); await saveLog({ workout_at: new Date().toISOString(), checks: { _p25w: gym.name } }); say("Treino do projeto registrado"); }} />;
  if (edit) return <WorkoutEditor settings={settings} saveSettings={saveSettings} week={week} onClose={() => setEdit(false)} title="Treinos do Projeto 25" hideSuggest
    list={ws} onSaveList={(list) => saveP({ workouts: list })} />;

  const byDay = {}; (photos || []).forEach((p) => { const k = Math.floor(dn(p.day) - dn(P.start)) + 1; (byDay[k] = byDay[k] || {})[p.pose] = p; });
  const shots = Object.keys(byDay).map(Number).sort((a, b) => a - b);
  const firstShot = shots.find((k) => byDay[k][cmp]), lastShot = [...shots].reverse().find((k) => byDay[k][cmp]);

  return (
    <>
      <section className="card now">
        <div className="mh"><span className="lbl now-lbl">🔥 Projeto 25</span><span className="tag">{fmtDay(P.start, { day: "2-digit", month: "2-digit" })} → {fmtDay(end, { day: "2-digit", month: "2-digit" })}</span></div>
        <div className="p25-head">
          <div><b className="num" style={{ fontSize: 40 }}>{n < 1 ? "—" : Math.min(n, P25_DAYS)}</b><span className="tag">/25 dias</span></div>
          <div><b className="num">{f1(totalKm)}</b><span className="tag">km no total</span></div>
          <div><b className="num">{hit}</b><span className="tag">dias com 5 km+</span></div>
          <div><b className="num">{streak}🔥</b><span className="tag">seguidos</span></div>
        </div>
        <div className="bar"><i style={{ width: `${Math.min(100, (Math.max(0, n) / P25_DAYS) * 100)}%` }} /></div>
        {n < 1 && <div className="tag">Começa {fmtDay(P.start, { weekday: "long", day: "2-digit", month: "2-digit" })}.</div>}
        {n > P25_DAYS && <div className="verdict ok">Projeto concluído! {hit}/25 dias com 5 km+ e {f1(totalKm)} km no total. 🏁</div>}
      </section>

      <div className="seg">{[["hoje", "Hoje"], ["evo", "Evolução"], ["plano", "Plano 10 km"], ["treinos", "Treinos"], ["fotos", "Fotos"]].map(([k, l]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => { buzz(); setTab(k); }}>{l}</button>)}</div>

      {tab === "hoje" && <>
        {plan && <section className="card">
          <div className="mh"><h3>🏃 Corrida do dia {n}</h3><span className="pill" style={{ background: T.c, color: "#fff" }}>{T.l} · {f1(plan[1])} km</span></div>
          <div className="tag" style={{ fontSize: 14, margin: "6px 0" }}>{T.how}</div>
          {todayRun ? <div className="pre-grid">
            <div><div className="lbl">Distância</div><b className={"num " + (todayRun.km >= 5 ? "okc" : "warn")}>{f1(todayRun.km)} km</b></div>
            <div><div className="lbl">Tempo</div><b className="num">{todayRun.min ? mmss(todayRun.min) : "—"}</b></div>
            <div><div className="lbl">Pace</div><b className="num">{pace(todayRun.km, todayRun.min, todayRun.pace)}</b></div>
          </div> : null}
          <div className="lbl" style={{ marginTop: 10 }}>Registrar o dia</div>
          <div className="runin">
            <label>km<input inputMode="decimal" placeholder="5,04" value={km} onChange={(e) => setKm(e.target.value)} /></label>
            <label>tempo<input inputMode="numeric" placeholder="39:38" value={min} onChange={(e) => setMin(autoColon(e.target.value))} /></label>
            <label>pace<input inputMode="numeric" placeholder="7:52" value={pc} onChange={(e) => setPc(autoColon(e.target.value))} /></label>
          </div>
          <div className="tag" style={{ fontSize: 12 }}>Digite só os números: <b>2233</b> vira <b>22:33</b> e <b>724</b> vira <b>7:24</b>. Preencha 2 dos 3 e o app calcula o resto.</div>
          {(() => { let k = parseFloat(km.replace(",", ".")) || 0, m = toMinT(min), p = toMinT(pc);
            if (!m && k && p) m = k * p; if (!k && m && p) k = Math.round((m / p) * 100) / 100; if (!p && k && m) p = m / k;
            const ok = k > 0 && (m > 0 || p > 0);
            return <>
              {ok && <div className="tag" style={{ margin: "4px 0" }}>Vai salvar: <b>{f1(k)} km · {mmss(m)} · {mmss(p)}/km</b></div>}
              <button className="ok big" disabled={!ok} onClick={() => {
                buzz(60); saveLog({ checks: { _run: { km: k, min: Math.round(m * 100) / 100, pace: Math.round(p * 1000) / 1000, at: new Date().toISOString() }, _cardio: { min: Math.round(m), km: k, kcal: Math.round(k * 70) } } });
                setKm(""); setMin(""); setPc(""); say(k >= 5 ? `✅ ${f1(k)} km a ${mmss(p)}/km! Dia ${n} cumprido` : `${f1(k)} km registrados (meta: 5)`);
              }}>{todayRun ? "Atualizar o dia" : "Salvar corrida"}</button>
            </>; })()}
        </section>}
        <section className="card">
          <div className="mh"><h3>🏋️ Treino de força</h3>{trainedToday && <span className="pill okc">feito ✓</span>}</div>
          {ws.length ? <div className="p25-ws">{ws.map((w, i) => <button key={i} className="pick-row" onClick={() => { buzz(); setGym({ ...w, id: "P" + "ABCDEFG"[i] }); }}>
            <span className="gx-n num">{"ABCDEFG"[i]}</span><span><b>{w.name}</b><span className="tag">{w.ex.length} exercícios</span></span><span className="pick-add">▶</span></button>)}</div>
            : <div className="tag">Você ainda não montou os treinos do projeto. Vá em <b>Treinos</b>.</div>}
        </section>
        {isPhotoDay && <section className="card"><h3>📸 Hoje é dia de foto (dia {n})</h3><div className="tag">Frente, lado e costas. Em <b>Fotos</b>.</div><button className="pri" onClick={() => setTab("fotos")}>Tirar fotos</button></section>}
        <section className="card">
          <h3>Calendário</h3>
          <div className="p25-cal">{days.map((d, i) => { const k = kmOf(d), pl = RUN_PLAN[i], cls = k >= 5 ? "ok" : d < day && k < 5 ? "miss" : d === day ? "now" : "";
            return <div key={d} className={"p25-c " + cls} title={d}><span className="tag">{i + 1}</span><b>{k ? f1(k) : pl[0] === "LG" || pl[0] === "P" ? `${f1(pl[1])}` : "5"}</b><i style={{ background: RUN_TYPES[pl[0]].c }} /></div>; })}</div>
          <div className="tag" style={{ fontSize: 12 }}>Verde = 5 km+ feito · vermelho = dia que faltou · a cor de baixo é o tipo de corrida.</div>
        </section>
        <section className="card"><h3>Regras para não se machucar</h3><ul className="sugg" style={{ fontSize: 13 }}>{P25_TIPS.map((t) => <li key={t}>{t}</li>)}</ul></section>
      </>}

      {tab === "evo" && (() => {
        const rows = days.map((d, i) => ({ d, n: i + 1, r: runOf(d) })).filter((x) => x.r?.km);
        const pts = rows.map((x) => ({ n: x.n, v: x.r.pace || (x.r.min && x.r.min / x.r.km) })).filter((x) => x.v);
        const best = pts.length ? Math.min(...pts.map((x) => x.v)) : null, far = rows.length ? Math.max(...rows.map((x) => x.r.km)) : null;
        const dl = pts.length > 1 ? pts.at(-1).v - pts[0].v : null;
        return <>
          <section className="card">
            <h3>Sua evolução na corrida</h3>
            <div className="pre-grid">
              <div><div className="lbl">Melhor pace</div><b className="num">{best ? mmss(best) : "—"}</b><span className="tag">/km</span></div>
              <div><div className="lbl">Mais longe</div><b className="num">{far ? f1(far) : "—"}</b><span className="tag">km</span></div>
              <div><div className="lbl">Pace vs dia 1</div><b className={"num " + (dl != null ? (dl < 0 ? "okc" : "warn") : "")}>{dl != null ? `${dl < 0 ? "−" : "+"}${mmss(Math.abs(dl))}` : "—"}</b><span className="tag">{dl != null && dl < 0 ? "mais rápido" : "/km"}</span></div>
            </div>
            <div className="lbl" style={{ marginTop: 8 }}>Pace por dia (mais alto = mais rápido)</div>
            <RunChart pts={pts} />
          </section>
          <section className="card">
            <h3>Diário de corrida</h3>
            {rows.length ? <table><thead><tr><td className="tag">Dia</td><td className="tag">km</td><td className="tag">tempo</td><td className="tag">pace</td></tr></thead><tbody>
              {[...rows].reverse().map((x) => <tr key={x.d}><td>{x.n} <span className="tag">{fmtDay(x.d, { day: "2-digit", month: "2-digit" })}</span></td><td className={"q " + (x.r.km >= 5 ? "okc" : "warn")}>{f1(x.r.km)}</td><td className="q">{x.r.min ? mmss(x.r.min) : "—"}</td><td className="q">{pace(x.r.km, x.r.min, x.r.pace)}</td></tr>)}
            </tbody></table> : <div className="tag">Nenhuma corrida registrada ainda. Registre em <b>Hoje</b>.</div>}
          </section>
        </>;
      })()}

      {tab === "plano" && <section className="card">
        <h3>Plano: de 5 km para 10 km em 25 dias</h3>
        <div className="tag" style={{ fontSize: 13 }}>Volta depois de 5 meses parado: a <b>1ª semana é trote + caminhada</b>. Todo dia tem 5 km (caminhar conta nos regenerativos); os <b>longões</b> sobem (6 → 7 → 8 → 9) e o <b>dia 25 é a prova de 10 km</b>, podendo caminhar 1 min a cada 2 km.</div>
        {RUN_PLAN.map(([t, k], i) => { const d = days[i], done = kmOf(d); return (
          <div key={i} className={"p25-row" + (i + 1 === n ? " now" : "")}>
            <span className="gx-n num">{i + 1}</span>
            <div style={{ flex: 1, minWidth: 0 }}><b>{RUN_TYPES[t].l} · {f1(k)} km</b> <span className="tag">{fmtDay(d, { weekday: "short", day: "2-digit", month: "2-digit" })}</span><div className="tag" style={{ fontSize: 12 }}>{RUN_TYPES[t].how}</div></div>
            <span className={"num " + (done >= k ? "okc" : done ? "warn" : "tag")}>{done ? `${f1(done)} km` : ""}</span>
          </div>); })}
      </section>}

      {tab === "treinos" && <section className="card">
        <div className="mh"><h3>Treinos do projeto</h3><button className="sm pri" onClick={() => setEdit(true)}>✏️ Montar / editar</button></div>
        <div className="tag" style={{ fontSize: 13 }}>Monte seus treinos com <b>todos os exercícios da biblioteca</b> (busca por nome, músculo ou aparelho). Dica para secar: treino de força 4–5×/semana, antes da corrida.</div>
        {ws.map((w, i) => <div key={i}>
          <div className="p25-row"><span className="gx-n num">{"ABCDEFG"[i]}</span><div style={{ flex: 1 }}><b>{w.name}</b><div className="tag" style={{ fontSize: 12 }}>{w.ex.map((e) => `${e.n} ${e.s}×${e.r}`).join(" · ") || "sem exercícios"}</div></div><button className="sm" onClick={() => setGym({ ...w, id: "P" + "ABCDEFG"[i] })}>▶</button></div>
          {w.sug?.length > 0 && <div className="p25-sug"><div className="lbl">💡 Aparelhos que você pode incluir</div>
            {w.sug.map(([img, n, why]) => { const has = w.ex.some((e) => e.img === img); return (
              <div key={img} className="pick-row" style={{ cursor: "default" }}>
                <img src={`/ex/${img}.jpg`} alt="" loading="lazy" />
                <span><b>{n}</b><span className="tag" style={{ fontSize: 12 }}>{why}</span></span>
                <button className="sm" disabled={has} onClick={() => { buzz(); const ex = [...w.ex]; const fin = ex.findIndex((e) => e.fin); const it = { img, n, s: 3, r: "10-12", rest: 75, tip: why }; if (fin >= 0) ex.splice(fin, 0, it); else ex.push(it); saveP({ workouts: ws.map((x, j) => (j === i ? { ...x, ex } : x)) }); say(`${n} adicionado`); }}>{has ? "✓" : "+"}</button>
              </div>); })}
          </div>}
        </div>)}
        {!ws.length && <button className="pri big" onClick={() => setEdit(true)}>Montar meu primeiro treino</button>}
        {!ws.length && (settings.supplies?._workouts?.length > 0) && <button className="sm" onClick={() => saveP({ workouts: settings.supplies._workouts })}>Copiar meus treinos atuais para cá</button>}
      </section>}

      {tab === "fotos" && <section className="card">
        <h3>Fotos do projeto</h3>
        <div className="tag" style={{ fontSize: 13 }}>Dias 1, 8, 15, 22 e 25. Mesmo lugar, mesma luz, de manhã em jejum. Celular na altura do umbigo, corpo inteiro.</div>
        <div className="p25-photos">{PHOTO_DAYS.map((k) => (
          <div key={k} className={"p25-pd" + (k === n ? " now" : "")}>
            <div className="mh"><b>Dia {k}</b><span className="tag">{fmtDay(days[k - 1], { day: "2-digit", month: "2-digit" })}</span></div>
            <div className="p25-poses">{POSES.map(([p, l]) => { const ph = byDay[k]?.[p]; return (
              <label key={p} className="p25-pose">
                {ph?.url ? <img src={ph.url} alt={`${l} dia ${k}`} /> : <span className="tag">{up === `${k}${p}` ? "enviando…" : `+ ${l}`}</span>}
                <input type="file" accept="image/*" capture="environment" hidden disabled={!!up || k > Math.max(n, 1)}
                  onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; setUp(`${k}${p}`); try { await saveP25(uid, days[k - 1] > day ? day : days[k - 1], p, f); setPhotos(await listP25(uid)); buzz(40); say("Foto salva"); } catch (err) { say("Não consegui salvar a foto"); } setUp(null); }} />
              </label>); })}</div>
          </div>))}</div>
        {firstShot != null && lastShot != null && firstShot !== lastShot && <>
          <h3 style={{ marginTop: 12 }}>Antes × agora</h3>
          <div className="seg">{POSES.map(([p, l]) => <button key={p} className={cmp === p ? "on" : ""} onClick={() => setCmp(p)}>{l}</button>)}</div>
          <div className="p25-cmp"><figure><img src={byDay[firstShot][cmp].url} alt="antes" /><figcaption>Dia {firstShot}</figcaption></figure><figure><img src={byDay[lastShot][cmp].url} alt="agora" /><figcaption>Dia {lastShot}</figcaption></figure></div>
        </>}
      </section>}

      <button className="link" style={{ marginTop: 8 }} onClick={() => { if (confirm("Recomeçar o Projeto 25? Os registros e fotos continuam salvos.")) saveP({ start: null }); }}>Recomeçar / mudar data de início</button>
    </>
  );
}
export { Project25 };
