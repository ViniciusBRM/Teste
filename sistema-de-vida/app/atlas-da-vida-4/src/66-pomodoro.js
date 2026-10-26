/* ================================================================ Cockpit: Pomodoro (método de Francesco Cirillo, completo)
   A aba Pomodoro do Cockpit segue as cinco etapas do método:
   1. Planejar: o Plano de hoje sai das tarefas do Cockpit (ou de uma atividade escrita), com quantos pomodoros cada uma leva;
      a soma é comparada com a sua capacidade do dia; estimativa acima de 7 pede para dividir a atividade.
   2. Acompanhar: o relógio (foco, pausa curta, pausa longa a cada N pomodoros), as interrupções internas (') e externas (−),
      e a lista Para depois, onde a ideia que interrompe é anotada em segundos para o foco voltar.
   3. Registrar: cada pomodoro (concluído ou anulado) vai para o registro, com a tarefa, os minutos, as interrupções e,
      se você quiser, como foi o foco e o que fez.
   4. Processar e 5. Visualizar: métricas por dia e por hora, por tarefa e por projeto (o que vira horas de cada projeto), a
      taxa de conclusão, as interrupções por pomodoro, a sequência de dias na meta e a precisão das estimativas.
   O relógio guarda instantes, não conta segundos: fica certo com a aba em segundo plano, depois de recarregar e em outro aparelho
   (o estado está no banco). Se a fase acabou com o app fechado, ela é registrada na hora em que acabou e a próxima espera você.
   Um pomodoro é indivisível: anular não conta; no modo estrito não existe Pausar (parar é anular, como no livro).
   S.ckPomo = { cfg, run: { fase, st, ini, t0, gasto, dur, tarefa, txt, pl, n, int: { i, e }, pausa, pausas, pausadoEm, pronto, id },
                plano: { "AAAA-MM-DD": [{ id, tarefa, txt, est, urg }] }, notas: [{ id, txt, tipo, at, feito }] }
   S.ckPomoLog = [{ id, dia, ini, fim, fase: "foco", plan, min, ok, motivo, tarefa, txt, pl, int: { i, e }, pausas, q, nota }] */
const POMO_CFG0 = { foco: 25, curta: 5, longa: 15, ciclo: 4, autoPausa: true, autoFoco: false, estrito: false, som: "sino", vol: .6, tique: false, aviso: true, titulo: true, tela: false, vibrar: true, meta: 8, quieto: true };
const POMO_FASE = { foco: ["Foco", "var(--pomo-foco)"], curta: ["Pausa curta", "var(--pomo-curta)"], longa: ["Pausa longa", "var(--pomo-longa)"] };
const POMO_PAUSAS = ["Levante e alongue os ombros e as costas.", "Beba um copo de água.", "Olhe para longe por 20 segundos (regra 20-20-20).", "Respire fundo 5 vezes, devagar.", "Ande um pouco, sem o celular.", "Feche os olhos um minuto.", "Arrume a mesa para o próximo pomodoro.", "Na pausa longa: saia da tela de verdade."];
const POMO = { h: null, ac: null, lock: null, tit: null, rev: null, faixa: 30, nota: null, sig: "", ultT: "", ultSom: -1, fimT: null };
const pomoCfg = () => ({ ...POMO_CFG0, ...(S.ckPomo?.cfg || {}) });
const pomoD = () => { const p = (S.ckPomo ||= {}); p.cfg ||= {}; p.run ||= { fase: "foco", st: "parado", n: 0 }; p.plano ||= {}; p.notas ||= []; return p; };
const pomoRun = () => S.ckPomo?.run || { fase: "foco", st: "parado", n: 0 };
const pomoLog = () => (S.ckPomoLog ||= []);
const pomoDurFase = f => Math.round(clamp(+pomoCfg()[f] || POMO_CFG0[f], 1, 180) * 60000);
const pomoDecorrido = (r = pomoRun(), now = Date.now()) => (r.gasto || 0) + (r.st === "rodando" ? now - r.t0 : 0);
const pomoResta = (now = Date.now()) => { const r = pomoRun(); return r.st === "parado" ? pomoDurFase(r.fase) : r.dur - pomoDecorrido(r, now); };
const pomoAtivo = () => ["rodando", "pausado"].includes(pomoRun().st);
const pomoFocando = () => { const r = pomoRun(); return r.fase === "foco" && r.st === "rodando"; };
const pomoMMSS = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; };
const pomoHM = ts => { const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const pomoMinTxt = m => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${pad(m % 60)}` : ""}` : `${m} min`;
const pomoTarNome = (id, txt) => { const t = id ? ckT().find(x => x.id === id) : null; return t ? `${t.cod} · ${t.titulo}` : txt || "Sem tarefa"; };
/* gravação do relógio: não entra no desfazer (a pessoa desfaz o que fez, não o tique do relógio) */
function pomoGrava(log) { touch("ckPomo", ...(log ? ["ckPomoLog"] : []), { noUndo: true, noRender: true }); }

/* ---------------------------------------------------------------- som, aviso, tela acesa, vibração */
function pomoAudioOk() { try { POMO.ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (POMO.ac.state === "suspended") POMO.ac.resume(); } catch {} }
function pomoSom(tipo, forca) {
  const c = pomoCfg(); if (!forca && (c.som === "nenhum" || (tipo === "tique" && !c.tique))) return;
  try { pomoAudioOk(); const ac = POMO.ac; if (!ac) return; const t = ac.currentTime, v = clamp(+c.vol || .6, .05, 1);
    const nota = (f, at, d, tp = "sine", amp = 1) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = tp; o.frequency.value = f; g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v * amp * .5), at + .015); g.gain.exponentialRampToValueAtTime(.0001, at + d); o.connect(g); g.connect(ac.destination); o.start(at); o.stop(at + d + .05); };
    if (tipo === "tique") { nota(1900, t, .035, "square", .05); return; }
    const s = c.som === "nenhum" ? "sino" : c.som;
    if (s === "sino") { const vezes = tipo === "foco" ? [0, 1.1] : [0]; for (const dt of vezes) { nota(659.3, t + dt, 2.2, "sine", 1); nota(1318.5, t + dt, 1.4, "sine", .35); nota(1975.5, t + dt, .7, "sine", .12); } }
    else if (s === "digital") { const n = tipo === "foco" ? 4 : 2; for (let i = 0; i < n; i++) nota(1046.5, t + i * .22, .12, "square", .35); }
    else if (s === "suave") { const ac2 = tipo === "foco" ? [523.3, 659.3, 784] : [784, 659.3, 523.3]; ac2.forEach((f, i) => nota(f, t + i * .28, 1.4, "triangle", .7)); }
  } catch {}
}
function pomoAvisar(tit, txt) {
  const c = pomoCfg();
  if (c.vibrar) try { navigator.vibrate?.([250, 120, 250]); } catch {}
  if (c.aviso && document.hidden) try { if (window.Notification?.permission === "granted") new Notification(tit, { body: txt, tag: "atlas-pomodoro", silent: c.som !== "nenhum" }); } catch {}
}
async function pomoTela(on) {
  const quer = on ?? (pomoCfg().tela && pomoRun().st === "rodando");
  try { if (quer && !POMO.lock && !document.hidden && navigator.wakeLock) { POMO.lock = await navigator.wakeLock.request("screen"); POMO.lock.addEventListener?.("release", () => { POMO.lock = null; }); } else if (!quer && POMO.lock) { await POMO.lock.release(); POMO.lock = null; } } catch { POMO.lock = null; }
}

/* ---------------------------------------------------------------- o relógio */
function pomoIniciar(fase) {
  const p = pomoD(), r = p.run, now = Date.now();
  if (r.st === "rodando") return;
  if (r.st === "pausado") { r.pausa = (r.pausa || 0) + (now - (r.pausadoEm || now)); r.t0 = now; r.st = "rodando"; delete r.pausadoEm; pomoAudioOk(); pomoGrava(); pomoTela(); pomoArma(); pomoDepois(); return; }
  if (fase && POMO_FASE[fase]) r.fase = fase;
  const ult = pomoLog().at(-1); if (r.fase === "foco" && r.n && ult && ult.dia !== TODAY) r.n = 0;   /* dia novo, série nova */
  if (r.fase === "foco" && r.tarefa && !ckOpen(ckT().find(t => t.id === r.tarefa) || { status: "concluída" })) { r.tarefa = ""; r.pl = ""; }   /* a tarefa acabou: segue o plano */
  if (r.fase === "foco" && !r.tarefa && !r.txt) { const nx = pomoProxPlano(); if (nx) { r.tarefa = nx.tarefa || ""; r.txt = nx.tarefa ? "" : nx.txt || ""; r.pl = nx.id; } }
  Object.assign(r, { st: "rodando", ini: now, t0: now, gasto: 0, dur: pomoDurFase(r.fase), int: { i: 0, e: 0 }, pausa: 0, pausas: 0, pronto: false, id: "p" + now.toString(36) + Math.random().toString(36).slice(2, 5) });
  delete r.pausadoEm; if (r.fase === "foco") POMO.rev = null;
  pomoAudioOk(); pomoGrava(); pomoTela(); pomoArma(); pomoDepois();
}
function pomoPausar() {
  const r = pomoRun(); if (r.st !== "rodando") return;
  if (r.fase === "foco" && pomoCfg().estrito) { pomoAnular("interrompido (modo estrito)"); return; }
  const now = Date.now(); r.gasto = (r.gasto || 0) + (now - r.t0); r.pausadoEm = now; r.st = "pausado"; if (r.fase === "foco") r.pausas = (r.pausas || 0) + 1;
  pomoGrava(); pomoTela(false); pomoArma(); pomoDepois();
}
function pomoMais(min) { const r = pomoRun(); if (!pomoAtivo()) return; r.dur += min * 60000; r.ext = (r.ext || 0) + min; pomoGrava(); pomoArma(); pomoDepois(); toast(`+${min} min ${r.fase === "foco" ? "de foco" : "de pausa"}`); }
/* anular: o pomodoro não conta (fica no registro como anulado, se passou de 1 minuto) */
function pomoAnular(motivo = "anulado") {
  const p = pomoD(), r = p.run; if (!pomoAtivo()) return; const now = Date.now(), dec = pomoDecorrido(r, now), era = r.fase;
  let log = false; if (era === "foco" && dec >= 60000) { pomoRegistra(r, now, false, motivo); log = true; }
  pomoZera(r, "foco"); if (era !== "foco") { if (era === "longa") r.n = 0; r.pronto = true; }
  pomoGrava(log); pomoTela(false); pomoArma(); pomoDepois();
  if (era === "foco") toast(log ? "Pomodoro anulado: não conta. Recomece quando der." : "Pomodoro cancelado antes de 1 minuto: nada registrado."); else toast("Pausa pulada.");
}
/* concluir agora: conta o pomodoro com os minutos reais (fica marcado como encurtado) */
function pomoConcluirAgora() { const r = pomoRun(); if (r.fase !== "foco" || !pomoAtivo()) return; if (pomoDecorrido(r) < 60000) { toast("Menos de 1 minuto: use Anular."); return; } pomoFimFase(Date.now(), { encurtado: true }); }
function pomoZera(r, fase) { Object.assign(r, { fase, st: "parado", ini: null, t0: null, gasto: 0, dur: pomoDurFase(fase), int: { i: 0, e: 0 }, pausa: 0, pausas: 0, id: "", ext: 0 }); delete r.pausadoEm; }
function pomoRegistra(r, fim, ok, motivo = "") {
  if (!r.ini || r.fase !== "foco") return null; const L = pomoLog(), id = r.id || "p" + r.ini.toString(36);
  if (L.some(x => x.id === id)) return null;   /* outro aparelho já registrou */
  const pausaAgora = r.st === "pausado" ? Math.max(0, fim - (r.pausadoEm || fim)) : 0, min = Math.max(0, Math.round((fim - r.ini - (r.pausa || 0) - pausaAgora) / 60000));
  const e = { id, dia: iso(new Date(r.ini)), ini: r.ini, fim, fase: "foco", plan: Math.round((r.dur || 0) / 60000), min, ok, tarefa: r.tarefa || "", txt: r.txt || "", pl: r.pl || "", int: { i: r.int?.i || 0, e: r.int?.e || 0 }, pausas: r.pausas || 0, ...(motivo ? { motivo } : {}) };
  L.push(e); if (L.length > 5000) L.splice(0, L.length - 5000); return e;
}
/* fim de uma fase (no tique, ou com o app reaberto depois): registra na hora em que acabou */
function pomoFimFase(fim, o = {}) {
  const p = pomoD(), r = p.run, c = pomoCfg(), era = r.fase, now = Date.now(), atraso = now - fim, fechado = atraso > 5 * 60000;
  let reg = null;
  if (era === "foco") { reg = pomoRegistra(r, fim, true, o.encurtado ? "encurtado" : ""); r.n = (r.n || 0) + 1; }
  else if (era === "longa") r.n = 0;
  const prox = era === "foco" ? (r.n % Math.max(1, +c.ciclo || 4) === 0 ? "longa" : "curta") : "foco", auto = !fechado && (era === "foco" ? c.autoPausa : c.autoFoco);
  pomoZera(r, prox); r.pronto = !auto;
  if (auto) { const ini = Math.min(now, fim); Object.assign(r, { st: "rodando", ini, t0: ini, gasto: 0, dur: pomoDurFase(prox), id: "p" + ini.toString(36) + Math.random().toString(36).slice(2, 5) }); }
  if (era === "foco" && reg) POMO.rev = reg.id;
  pomoGrava(era === "foco");
  const fl = POMO_FASE[prox][0].toLowerCase();
  if (fechado) toast(era === "foco" ? `O pomodoro terminou às ${pomoHM(fim)}, com o app fechado: foi registrado. A ${fl} espera você.` : `A pausa terminou às ${pomoHM(fim)}. O próximo foco espera você.`);
  else { pomoSom(era === "foco" ? "foco" : "pausa"); const hoje = pomoLog().filter(x => x.dia === TODAY && x.ok).length;
    const tit = era === "foco" ? `Pomodoro concluído (${hoje} hoje)` : "Pausa terminada", txt = era === "foco" ? `${auto ? "Começou a" : "Agora:"} ${fl} de ${c[prox]} min. ${POMO_PAUSAS[(hoje + r.n) % POMO_PAUSAS.length]}` : auto ? "O próximo foco começou." : "Hora do próximo foco.";
    pomoAvisar(tit, txt); if (!(PAGE === "trabalho" && SUB === "pomodoro")) toast(`${tit}. ${txt}`, auto ? null : { l: `Iniciar ${fl}`, f: () => pomoIniciar() }); }
  pomoTela(); pomoArma(); pomoDepois(true);
}
/* a cada segundo: confere o fim da fase e atualiza só os números (sem redesenhar a página) */
function pomoTick() {
  if (!LOADED) return;
  for (let g = 0; g < 3; g++) { const r = pomoRun(); if (r.st !== "rodando" || pomoResta() > 0) break; pomoFimFase(r.t0 + r.dur - (r.gasto || 0)); }
  pomoPaintTick();
}
setInterval(pomoTick, 1000);
/* aba escondida: o navegador espaça o setInterval (até 1 vez por minuto) e o alarme atrasaria. Um setTimeout para o fim exato da fase,
   armado no clique ou na hora de esconder a aba (fora de outro timer, então sem a redução forte), toca na hora */
function pomoArma() { clearTimeout(POMO.fimT); POMO.fimT = null; if (pomoRun().st !== "rodando") return; const ms = pomoResta(); if (ms > 0 && ms < 864e5) POMO.fimT = setTimeout(() => { POMO.fimT = null; pomoTick(); }, ms + 40); }
document.addEventListener("visibilitychange", () => { if (document.hidden) pomoArma(); else { pomoTick(); pomoTela(); } });

/* ---------------------------------------------------------------- plano de hoje */
const pomoPlano = (d = TODAY) => pomoD().plano[d] || [];
const pomoFeitos = (it, d = TODAY) => pomoLog().filter(x => x.dia === d && x.ok && (x.pl ? x.pl === it.id : it.tarefa ? x.tarefa === it.tarefa : !!it.txt && x.txt === it.txt)).length;
const pomoProxPlano = () => { const P = pomoPlano(); return P.find(it => !it.urg && pomoFeitos(it) < (+it.est || 1) && pomoAberto(it)) || P.find(it => pomoFeitos(it) < (+it.est || 1) && pomoAberto(it)) || null; };
const pomoAberto = it => !it.tarefa || ckOpen(ckT().find(t => t.id === it.tarefa) || { status: "a fazer" });
function pomoPlanoAdd(o, label = "Plano de hoje") {
  const p = pomoD(), d = o.dia || TODAY, L = (p.plano[d] ||= []);
  if (o.tarefa && L.some(x => x.tarefa === o.tarefa)) { const x = L.find(z => z.tarefa === o.tarefa); x.est = clamp((+x.est || 1) + (+o.est || 1), 1, 16); } else L.push({ id: uid(), tarefa: o.tarefa || "", txt: String(o.txt || "").slice(0, 160), est: clamp(Math.round(+o.est || 1), 1, 16), urg: !!o.urg });
  for (const k of Object.keys(p.plano)) if (k < addDays(TODAY, -60)) delete p.plano[k];
  touch("ckPomo", { label });
}
/* sugestão de estimativa pelo esforço que falta (horas) e a duração do foco */
const pomoSugEst = t => { const h = ckRem(t); return clamp(Math.round(h * 60 / (+pomoCfg().foco || 25)), 1, 16); };
const pomoReal = id => pomoLog().filter(x => x.ok && x.tarefa === id).length;

/* ---------------------------------------------------------------- métricas */
function pomoStats(nd) {
  const c = pomoCfg(), L = pomoLog().filter(x => x.fase === "foco"), d0 = addDays(TODAY, -(nd - 1)), R = L.filter(x => x.dia >= d0 && x.dia <= TODAY), ok = R.filter(x => x.ok), an = R.filter(x => !x.ok);
  const dias = Array.from({ length: nd }, (_, i) => addDays(d0, i)), por = new Map(dias.map(d => [d, { n: 0, min: 0 }]));
  for (const x of ok) { const o = por.get(x.dia); if (o) { o.n++; o.min += x.min; } }
  const util = d => { try { return ckUtil(d); } catch { const w = parse(d).getDay(); return w > 0 && w < 6; } };
  /* sequência: dias seguidos na meta (os não úteis sem pomodoro não quebram; hoje só conta depois de bater a meta) */
  let seq = 0; const cont = d => L.filter(x => x.ok && x.dia === d).length;
  for (let i = 0; i < 400; i++) { const d = addDays(TODAY, -i), n = cont(d); if (n >= c.meta) seq++; else if (i === 0 || (!util(d) && n === 0)) continue; else break; }
  const heat = Array.from({ length: 7 }, () => Array(24).fill(0)); for (const x of ok) { const dt = new Date(x.ini); heat[dt.getDay()][dt.getHours()]++; }
  const porH = Array(24).fill(0).map((_, h) => sum(heat.map(l => l[h]))), melhor = porH.some(Boolean) ? porH.indexOf(Math.max(...porH)) : null;
  const tk = new Map(); for (const x of ok) { const k = x.tarefa || "txt:" + (x.txt || "sem tarefa"), o = tk.get(k) || { k, tarefa: x.tarefa, txt: x.txt, n: 0, min: 0 }; o.n++; o.min += x.min; tk.set(k, o); }
  const pj = new Map(); for (const o of tk.values()) { const t = o.tarefa ? ckT().find(z => z.id === o.tarefa) : null, k = t?.projeto || "", a = pj.get(k) || { k, min: 0, n: 0 }; a.min += o.min; a.n += o.n; pj.set(k, a); }
  const est = ckT().filter(t => +t.pomEst > 0 && !ckOpen(t)).map(t => ({ t, est: +t.pomEst, real: pomoReal(t.id) })).filter(x => x.real > 0);
  const erro = est.map(x => (x.real - x.est) / x.est), diasAt = dias.filter(d => util(d) || por.get(d).n);
  const qs = ok.map(x => x.q).filter(isNum);
  return { nd, dias, por, ok: ok.length, an: an.length, min: sum(ok.map(x => x.min)), taxa: R.length ? ok.length / R.length : null, intI: sum(R.map(x => x.int?.i || 0)), intE: sum(R.map(x => x.int?.e || 0)), porPomo: R.length ? sum(R.map(x => (x.int?.i || 0) + (x.int?.e || 0))) / R.length : null,
    media: diasAt.length ? ok.length / diasAt.length : null, seq, heat, porH, melhor, tarefas: [...tk.values()].sort((a, b) => b.min - a.min), projetos: [...pj.values()].sort((a, b) => b.min - a.min), est, mae: erro.length ? sum(erro.map(Math.abs)) / erro.length : null, vies: erro.length ? sum(erro) / erro.length : null, q: qs.length ? sum(qs) / qs.length : null, nMeta: dias.filter(d => por.get(d).n >= c.meta).length };
}

/* ---------------------------------------------------------------- tela */
const POMO_R = 88, POMO_C = 2 * Math.PI * POMO_R;
function pomoTimerHTML() {
  const r = pomoRun(), c = pomoCfg(), [fl, cor] = POMO_FASE[r.fase], resta = pomoResta(), dur = r.st === "parado" ? pomoDurFase(r.fase) : r.dur, frac = clamp(1 - resta / Math.max(1, dur));
  const n = r.n || 0, ciclo = Math.max(1, +c.ciclo || 4), feitos = r.fase === "longa" && n && n % ciclo === 0 ? ciclo : n % ciclo, dots = Array.from({ length: ciclo }, (_, i) => `<i class="${i < feitos ? "on" : ""}"></i>`).join("");
  const abertas = ckT().filter(ckOpen), eu = ckEu(), minhas = abertas.filter(t => t.resp === eu), outras = abertas.filter(t => t.resp !== eu), plano = pomoPlano().filter(it => it.tarefa);
  const opt = t => `<option value="${t.id}"${r.tarefa === t.id ? " selected" : ""}>${esc(`${t.cod} · ${trunc(t.titulo, 60)}`)}</option>`;
  const tarSel = `<select id="pomo_tar" aria-label="Tarefa deste pomodoro"><option value="">${r.txt ? "Atividade escrita ao lado" : "Escolha a tarefa…"}</option>${plano.length ? `<optgroup label="Plano de hoje">${plano.map(it => ckT().find(t => t.id === it.tarefa)).filter(Boolean).filter(ckOpen).map(opt).join("")}</optgroup>` : ""}${minhas.length ? `<optgroup label="Minhas tarefas">${ckSorted(minhas).filter(t => !plano.some(it => it.tarefa === t.id)).map(opt).join("")}</optgroup>` : ""}${outras.length ? `<optgroup label="Da equipe">${ckSorted(outras).slice(0, 60).map(opt).join("")}</optgroup>` : ""}</select>`;
  const tar = r.tarefa ? ckT().find(t => t.id === r.tarefa) : null, real = tar ? pomoReal(tar.id) : 0;
  const st = r.st === "rodando" ? (r.fase === "foco" ? "focando" : "em pausa") : r.st === "pausado" ? "pausado" : r.pronto ? "pronto para começar" : "parado";
  const foco = r.fase === "foco", ativo = pomoAtivo();
  const btn = (act, ico, lab, cls = "", extra = "") => `<button type="button" class="btn ${cls}" data-act="${act}"${extra}>${ic(ico)}${lab}</button>`;
  const ctl = !ativo ? btn("pomogo", "send", `Iniciar ${fl.toLowerCase()}`, "primary pomobig", ' aria-keyshortcuts="Space"')
    : `${r.st === "rodando" ? (foco && c.estrito ? "" : btn("pomopausa", "stop", "Pausar", "", ' aria-keyshortcuts="Space"')) : btn("pomogo", "send", "Retomar", "primary", ' aria-keyshortcuts="Space"')}${btn("pomomais", "plus", "+5 min")}${foco ? `${btn("pomoagora", "check", "Concluir agora")}${btn("pomoanula", "x", "Anular", "ghost danger")}` : btn("pomopula", "arrow", "Pular pausa", "ghost")}`;
  const nota = POMO.nota;
  return `<div class="pomoph" role="group" aria-label="Fase">${Object.entries(POMO_FASE).map(([k, [l]]) => `<button type="button" class="pomof${r.fase === k ? " on" : ""}" data-pomofase="${k}" aria-pressed="${r.fase === k}"${ativo ? " disabled" : ""}>${l} <small>${c[k]} min</small></button>`).join("")}</div>
    <div class="pomoclk" style="--pc:${cor}"><svg viewBox="0 0 200 200" class="pomoring" aria-hidden="true"><circle class="bg" cx="100" cy="100" r="${POMO_R}"/><circle class="fg" id="pomo_arc" cx="100" cy="100" r="${POMO_R}" stroke-dasharray="${POMO_C.toFixed(1)}" stroke-dashoffset="${(POMO_C * frac).toFixed(1)}" transform="rotate(-90 100 100)"/></svg>
      <div class="pomoc"><b id="pomo_t" role="timer" aria-label="Tempo restante">${pomoMMSS(resta)}</b><small id="pomo_st">${fl} · ${st}</small><span class="pomodots" title="${feitos} de ${ciclo} até a pausa longa" aria-label="${feitos} de ${ciclo} pomodoros da série">${dots}</span></div></div>
    ${foco || r.tarefa || r.txt ? `<div class="pomotar"><label class="lbl">Trabalhando em${tarSel}</label><input type="text" id="pomo_txt" placeholder="ou escreva a atividade" value="${esc(r.tarefa ? "" : r.txt || "")}" aria-label="Atividade escrita" maxlength="160">
      ${tar ? `<small class="muted">${esc(ckPN(tar.projeto))} · ${plural(real, "pomodoro feito", "pomodoros feitos")}${+tar.pomEst ? ` de ${num(+tar.pomEst, 0)} estimados` : ""}${tar.esforco ? ` · esforço ${num(+tar.esforco, 0)} h` : ""}${ckOpen(tar) ? ` · <button type="button" class="lnk" data-act="pomotardone">marcar a tarefa como concluída</button>` : " · concluída"}</small>` : ""}</div>` : ""}
    <div class="pomoctl">${ctl}</div>
    ${foco && ativo ? `<div class="pomoint"><button type="button" class="btn sm" data-pomoint="i" title="Uma ideia ou vontade sua que puxa para outra coisa: anote e volte (atalho I)">${ic("pen")}' Interna</button><button type="button" class="btn sm" data-pomoint="e" title="Alguém ou algo de fora: informe, negocie, reagende e volte (atalho E)">${ic("users")}− Externa</button><span class="muted small">Interrupções: ' ${r.int?.i || 0} · − ${r.int?.e || 0}${r.pausas ? ` · pausado ${plural(r.pausas, "vez", "vezes")}` : ""}</span></div>` : ""}
    ${nota ? `<div class="pomonota"><label class="lbl">${nota.tipo === "e" ? "Externa: quem ou o quê, e quando retornar" : "Anote para depois (a ideia sai da cabeça e o foco volta)"}<input type="text" id="pomo_nota" value="${esc(nota.txt || "")}" maxlength="200" placeholder="${nota.tipo === "e" ? "Ex.: Marco pediu a planilha de quantidades" : "Ex.: conferir o e-mail do RUP"}"></label>${nota.tipo === "e" ? `<label class="lbl">Retornar às<input type="time" id="pomo_hora" value="${esc(nota.hora || "")}"></label>` : ""}<div class="row"><button type="button" class="btn sm primary" data-act="pomonotaok">${ic("check")}Anotar e voltar</button><button type="button" class="btn sm ghost" data-act="pomonotax">Só contar</button></div></div>` : ""}
    ${pomoRevHTML()}
    ${!foco && ativo ? `<p class="pomodica">${ic("leaf")}${esc(POMO_PAUSAS[(pomoLog().filter(x => x.dia === TODAY).length + (r.n || 0)) % POMO_PAUSAS.length])}</p>` : ""}`;
}
/* depois de cada pomodoro: como foi, o que fez, a tarefa acabou? */
function pomoRevHTML() {
  const e = POMO.rev && pomoLog().find(x => x.id === POMO.rev); if (!e) return "";
  const t = e.tarefa ? ckT().find(x => x.id === e.tarefa) : null;
  return `<div class="pomorev" role="group" aria-label="Revisão do pomodoro"><div class="row wrap"><b>${ic("check")}Pomodoro concluído</b><span class="muted small">${esc(pomoTarNome(e.tarefa, e.txt))} · ${e.min} min${e.int.i || e.int.e ? ` · ' ${e.int.i} − ${e.int.e}` : ""}</span><button type="button" class="iconbtn" data-act="pomorevx" aria-label="Fechar">${ic("x")}</button></div>
    <div class="row wrap"><span class="small">Foco:</span>${[[1, "disperso"], [2, "bom"], [3, "profundo"]].map(([v, l]) => `<button type="button" class="chip${e.q === v ? " on" : ""}" data-pomoq="${esc(e.id)}|${v}" aria-pressed="${e.q === v}">${l}</button>`).join("")}
      ${t && ckOpen(t) ? `<button type="button" class="btn sm" data-act="pomotardone">${ic("check")}${esc(t.cod)} concluída</button><button type="button" class="btn sm ghost" data-pomoest="${esc(t.id)}|1">+1 na estimativa</button>` : ""}</div>
    <input type="text" id="pomo_revnota" data-pomonota="${esc(e.id)}" value="${esc(e.nota || "")}" placeholder="O que você fez (opcional, vai para o registro)" maxlength="240" aria-label="O que você fez"></div>`;
}
function pomoPlanoHTML() {
  const c = pomoCfg(), P = pomoPlano(), tot = sum(P.map(it => +it.est || 1)), feitos = pomoLog().filter(x => x.dia === TODAY && x.ok).length, cap = +c.meta || 8;
  const row = (it, i) => { const t = it.tarefa ? ckT().find(x => x.id === it.tarefa) : null, f = pomoFeitos(it), est = +it.est || 1, aberta = pomoAberto(it), cur = pomoRun().pl === it.id && pomoAtivo();
    const boxes = Array.from({ length: Math.max(est, f) }, (_, k) => `<i class="${k < f ? (k < est ? "ok" : "ex") : ""}"></i>`).join("");
    return `<li class="${cur ? "cur" : ""}${!aberta || f >= est ? " done" : ""}"><div class="pomopli"><b>${esc(t ? `${t.cod} · ${t.titulo}` : it.txt || "?")}</b><small class="muted">${t ? `${esc(trunc(ckPN(t.projeto), 30))}${t.prazo ? ` · prazo ${fmtD(t.prazo)}` : ""}${+t.pomEst ? ` · total estimado ${num(+t.pomEst, 0)} (feitos ${pomoReal(t.id)})` : ""}` : "atividade fora do Cockpit"}${!aberta ? " · tarefa concluída" : ""}</small><span class="pomobox" aria-label="${f} de ${est} pomodoros">${boxes}</span></div>
      <div class="pomopla"><button type="button" class="vb" data-pomoplest="${it.id}|-1" aria-label="Menos um pomodoro">−</button><span class="pomoest">${est}</span><button type="button" class="vb" data-pomoplest="${it.id}|1" aria-label="Mais um pomodoro">+</button>
        <button type="button" class="vb" data-pomoplmv="${it.id}|-1" aria-label="Subir"${i ? "" : " disabled"}>↑</button><button type="button" class="vb" data-pomoplmv="${it.id}|1" aria-label="Descer">↓</button>
        <button type="button" class="vb" data-pomoplgo="${it.id}" aria-label="Focar nesta agora"${pomoAtivo() ? " disabled" : ""}>${ic("send")}</button><button type="button" class="vb" data-pomopldel="${it.id}" aria-label="Tirar do plano">${ic("x")}</button></div></li>`; };
  const plan = P.filter(it => !it.urg), urg = P.filter(it => it.urg);
  const abertas = ckSorted(ckT().filter(t => ckOpen(t) && !P.some(it => it.tarefa === t.id))), eu = ckEu();
  const over = tot - cap;
  return `<header class="pomoplh"><h2>${ic("list")}Plano de hoje</h2><span class="pill ${over > 0 ? "warn" : "none"}" title="Pomodoros planejados × a sua capacidade do dia (meta, em Ajustes)">${tot} de ${cap}</span><span class="muted small">${plural(feitos, "feito", "feitos")}</span><button type="button" class="btn sm ghost" data-act="pomopmo"${SAMPLE && !AI_OFF ? "" : " disabled"}>${ic("spark")}Plano com o PMO</button></header>
    ${over > 0 ? `<p class="note st-warn small">${ic("info")}O plano passa ${plural(over, "pomodoro", "pomodoros")} da sua capacidade de hoje. Tire ou adie o que tiver menos impacto: um plano que cabe é cumprido.</p>` : ""}
    ${plan.length ? `<ol class="pomopl">${plan.map(row).join("")}</ol>` : `<p class="muted small">Escolha abaixo as tarefas de hoje e quantos pomodoros cada uma leva. O relógio começa pela primeira que falta.</p>`}
    ${urg.length ? `<h3 class="pomourg">Não planejadas e urgentes</h3><ol class="pomopl">${urg.map(row).join("")}</ol>` : ""}
    <div class="pomoadd"><select id="pomo_add" aria-label="Tarefa para o plano"><option value="">Adicionar uma tarefa do Cockpit…</option>${["eu", "eq"].map(g => { const L = abertas.filter(t => g === "eu" ? t.resp === eu : t.resp !== eu); return L.length ? `<optgroup label="${g === "eu" ? "Minhas" : "Da equipe"}">${L.slice(0, 80).map(t => `<option value="${t.id}">${esc(`${t.cod} · ${trunc(t.titulo, 56)}`)} (total ~${+t.pomEst || pomoSugEst(t)})</option>`).join("")}</optgroup>` : ""; }).join("")}</select>
      <input type="number" id="pomo_addn" min="1" max="16" value="" placeholder="hoje" aria-label="Pomodoros de hoje" title="Quantos pomodoros hoje (vazio: o que cabe, até 4)"><button type="button" class="btn sm" data-act="pomoaddok">${ic("plus")}Pôr no plano</button></div>
    <div class="pomoadd"><input type="text" id="pomo_addtxt" placeholder="Ou uma atividade fora do Cockpit (ex.: responder e-mails)" maxlength="160" aria-label="Atividade escrita"><button type="button" class="btn sm ghost" data-act="pomoaddtxt">${ic("plus")}Pôr</button></div>
    <p class="muted small">No método: atividade com mais de 7 pomodoros, divida; com menos de 1, junte com outra. Entre parênteses, o total estimado da tarefa (o seu, ou a sugestão pelo esforço que falta); o número ao lado é o de hoje.</p>`;
}
function pomoHojeHTML() {
  const L = pomoLog().filter(x => x.dia === TODAY).sort((a, b) => b.ini - a.ini), ok = L.filter(x => x.ok);
  if (!L.length) return `<p class="muted">Nenhum pomodoro hoje ainda.</p>`;
  return `<p class="pomotot"><b>${plural(ok.length, "pomodoro", "pomodoros")}</b> · ${pomoMinTxt(sum(ok.map(x => x.min)))} de foco${L.length > ok.length ? ` · ${L.length - ok.length} anulado${L.length - ok.length > 1 ? "s" : ""}` : ""} · interrupções ' ${sum(L.map(x => x.int?.i || 0))} − ${sum(L.map(x => x.int?.e || 0))}</p>
    <ol class="pomolog">${L.map(x => `<li class="${x.ok ? "" : "void"}"><time>${pomoHM(x.ini)}–${pomoHM(x.fim)}</time><div><b>${esc(pomoTarNome(x.tarefa, x.txt))}</b><small class="muted">${x.min} min${x.ok ? x.motivo === "encurtado" ? " · encurtado" : "" : ` · anulado${x.motivo && x.motivo !== "anulado" ? ` (${esc(x.motivo)})` : ""}`}${x.int?.i || x.int?.e ? ` · ' ${x.int.i} − ${x.int.e}` : ""}${x.q ? ` · foco ${["", "disperso", "bom", "profundo"][x.q]}` : ""}</small>${x.nota ? `<small>${esc(x.nota)}</small>` : ""}</div><button type="button" class="vb" data-pomologdel="${esc(x.id)}" aria-label="Apagar este registro">${ic("trash")}</button></li>`).join("")}</ol>`;
}
function pomoNotasHTML() {
  const N = pomoD().notas.filter(n => !n.feito || n.at > Date.now() - 864e5).sort((a, b) => b.at - a.at);
  return `${N.length ? `<ul class="pomonotas">${N.map(n => `<li class="${n.feito ? "done" : ""}"><span class="pill none">${n.tipo === "e" ? "− externa" : "' interna"}</span><span>${esc(n.txt)}</span><small class="muted">${fmtD(iso(new Date(n.at)))} ${pomoHM(n.at)}</small>
      <div class="row"><button type="button" class="btn sm ghost" data-pomonotatar="${esc(n.id)}">${ic("plus")}Virar tarefa</button><button type="button" class="btn sm ghost" data-pomonotaurg="${esc(n.id)}">Urgente hoje</button><button type="button" class="vb" data-pomonotafeito="${esc(n.id)}" aria-label="${n.feito ? "Reabrir" : "Feito"}">${ic("check")}</button><button type="button" class="vb" data-pomonotadel="${esc(n.id)}" aria-label="Apagar">${ic("trash")}</button></div></li>`).join("")}</ul>` : `<p class="muted">O que interromper o foco (uma ideia, um pedido) fica aqui para depois: no foco, toque em ' Interna ou − Externa.</p>`}
    <div class="pomoadd"><input type="text" id="pomo_notanova" placeholder="Anotar para depois…" maxlength="200" aria-label="Anotar para depois"><button type="button" class="btn sm ghost" data-act="pomonotanova">${ic("plus")}Anotar</button></div>`;
}
function pomoHeatHTML(S2) {
  const mx = Math.max(1, ...S2.heat.flat()), a0 = S2.porH.findIndex(Boolean), a1 = 23 - [...S2.porH].reverse().findIndex(Boolean); if (a0 < 0) return "";
  const h0 = Math.min(a0, 8), h1 = Math.max(a1, 19), hs = Array.from({ length: h1 - h0 + 1 }, (_, i) => h0 + i), dias = [1, 2, 3, 4, 5, 6, 0], nomes = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  return `<div class="hscroll"><div class="pomoheat" style="grid-template-columns:40px repeat(${hs.length},minmax(22px,1fr))" role="table" aria-label="Pomodoros por dia da semana e hora"><span></span>${hs.map(h => `<span class="hh">${h}h</span>`).join("")}
    ${dias.map(d => `<span class="hh">${nomes[d]}</span>${hs.map(h => { const v = S2.heat[d][h]; return `<span class="pomohc" style="--a:${v ? (.15 + .85 * v / mx).toFixed(2) : 0}" ${tip(`${nomes[d]} ${h}h: ${plural(v, "pomodoro", "pomodoros")}`)}>${v || ""}</span>`; }).join("")}`).join("")}</div></div>`;
}
function pomoStatsHTML() {
  const nd = POMO.faixa, S2 = pomoStats(nd), c = pomoCfg();
  if (!pomoLog().some(x => x.fase === "foco")) return `<p class="muted">As métricas aparecem depois dos primeiros pomodoros.</p>`;
  const k = (l, v, sub = "") => `<div class="pomokpi"><small>${l}</small><b>${v}</b>${sub ? `<span class="muted small">${sub}</span>` : ""}</div>`;
  const labels = S2.dias.map(d => nd > 31 ? fmtD(d).slice(0, 5) : fmtD(d).slice(0, 5)), serie = S2.dias.map(d => S2.por.get(d).n);
  const pjRows = S2.projetos.slice(0, 8).map(p => ({ l: p.k ? ckPN(p.k) : "sem projeto / fora do Cockpit", v: p.min / 60, txt: `${num(p.min / 60, 1)} h · ${p.n}`, color: p.k ? ckCor(p.k) : "var(--muted)" }));
  const tkRows = S2.tarefas.slice(0, 10).map(o => ({ l: trunc(pomoTarNome(o.tarefa, o.txt), 60), v: o.n, txt: `${o.n} · ${pomoMinTxt(o.min)}` }));
  return `<div class="pomokpis">${k("Pomodoros", S2.ok, `${pomoMinTxt(S2.min)} de foco`)}${k("Média por dia útil", S2.media == null ? "–" : num(S2.media, 1), `meta ${c.meta}`)}${k("Dias na meta", `${S2.nMeta}`, `sequência atual: ${plural(S2.seq, "dia", "dias")}`)}${k("Concluídos", S2.taxa == null ? "–" : pct(S2.taxa), `${S2.an} anulado${S2.an === 1 ? "" : "s"}`)}${k("Interrupções", S2.porPomo == null ? "–" : num(S2.porPomo, 2), `por pomodoro · ' ${S2.intI} − ${S2.intE}`)}${k("Estimativas", S2.mae == null ? "–" : `±${pct(S2.mae)}`, S2.vies == null ? "tarefas concluídas com estimativa" : S2.vies > .05 ? `você subestima ${pct(S2.vies)}` : S2.vies < -.05 ? `você superestima ${pct(-S2.vies)}` : "na mosca, em média")}${S2.melhor != null ? k("Melhor horário", `${S2.melhor}h`, "mais pomodoros começam aí") : ""}${S2.q != null ? k("Foco", num(S2.q, 1), "1 disperso · 3 profundo") : ""}</div>
    ${colChart(labels, [{ name: "Pomodoros", data: serie, color: "var(--pomo-foco)" }], { target: c.meta, targetLabel: `meta ${c.meta}`, h: 200, maxLabels: nd > 31 ? 10 : 15, legend: false, label: "Pomodoros por dia" })}
    <div class="g2c pomog3"><div><h3 class="pomoh3">Quando você foca</h3>${pomoHeatHTML(S2)}</div><div><h3 class="pomoh3">Horas por projeto</h3>${hbars(pjRows, { fmt: v => num(v, 1) + " h", empty: "Sem pomodoros ligados a tarefas." })}</div></div>
    <h3 class="pomoh3">Por tarefa</h3>${hbars(tkRows, { empty: "Sem pomodoros no período." })}
    ${S2.est.length ? `<h3 class="pomoh3">Estimado × real (tarefas concluídas)</h3><div class="hscroll"><table class="dt"><thead><tr><th>Tarefa</th><th>Estimado</th><th>Real</th><th>Diferença</th></tr></thead><tbody>${S2.est.slice(0, 20).map(x => `<tr><td>${esc(`${x.t.cod} · ${trunc(x.t.titulo, 50)}`)}</td><td>${x.est}</td><td>${x.real}</td><td class="${Math.abs(x.real - x.est) / x.est > .3 ? "st-warn" : ""}">${x.real - x.est > 0 ? "+" : ""}${x.real - x.est} (${pct((x.real - x.est) / x.est)})</td></tr>`).join("")}</tbody></table></div>` : ""}
    <div class="row wrap"><button type="button" class="btn sm ghost" data-act="pomocsv">${ic("download")}Exportar o registro (CSV)</button></div>`;
}
function pomoCfgHTML() {
  const c = pomoCfg(), n = (k, l, mn, mx, st = 1) => `<label>${l}<input type="number" data-pomocfg="${k}" min="${mn}" max="${mx}" step="${st}" value="${esc(c[k])}"></label>`, ch = (k, l) => `<label class="chk"><input type="checkbox" data-pomocfg="${k}"${c[k] ? " checked" : ""}> ${l}</label>`;
  const perm = window.Notification ? Notification.permission : "indisponível";
  return `<div class="form f4">${n("foco", "Foco (min)", 5, 120)}${n("curta", "Pausa curta (min)", 1, 30)}${n("longa", "Pausa longa (min)", 5, 60)}${n("ciclo", "Pausa longa a cada", 2, 8)}${n("meta", "Capacidade do dia (pomodoros)", 1, 20)}
    <label>Som<select data-pomocfg="som">${[["sino", "Sino"], ["suave", "Suave"], ["digital", "Digital"], ["nenhum", "Nenhum"]].map(([v, l]) => `<option value="${v}"${c.som === v ? " selected" : ""}>${l}</option>`).join("")}</select></label>
    <label>Volume<input type="range" data-pomocfg="vol" min="0.05" max="1" step="0.05" value="${c.vol}"></label><div class="row"><button type="button" class="btn sm ghost" data-act="pomosom">${ic("bell")}Testar o som</button></div></div>
    <div class="form f2">${ch("autoPausa", "Começar a pausa sozinho quando o foco acaba")}${ch("autoFoco", "Começar o foco sozinho quando a pausa acaba")}${ch("estrito", "Modo estrito (sem Pausar: parar anula, como no método)")}${ch("quieto", "Durante o foco, o Secretário guarda os avisos para a pausa (lembretes com hora continuam)")}${ch("tique", "Tique-taque baixinho durante o foco")}${ch("titulo", "Tempo no título da aba")}${ch("tela", "Manter a tela acesa durante o pomodoro (se o navegador deixar)")}${ch("vibrar", "Vibrar no fim da fase (celular)")}${ch("aviso", "Aviso do navegador quando a aba está em segundo plano")}</div>
    <p class="muted small">Aviso do navegador: ${perm === "granted" ? "permitido" : perm === "denied" ? "bloqueado neste navegador (libere nas permissões do site)" : perm === "indisponível" ? "este navegador não oferece" : `<button type="button" class="lnk" data-act="pomonotif">permitir os avisos</button>`}. Com a aba em segundo plano, um despertador marcado para o fim da fase toca o som na hora; se o celular ou o navegador suspender a página, o aviso sai quando ela voltar, e o registro guarda a hora certa.</p>`;
}
const POMO_METODO = `<details class="pomomet"><summary>${"Como funciona o método"}</summary><ol>
  <li><b>Planeje</b> de manhã: escolha no Plano de hoje o que vai fazer e estime em pomodoros (1 pomodoro = ${"25"} min de foco). Mais de 7, divida; menos de 1, junte.</li>
  <li><b>Um pomodoro é indivisível</b>: durante o foco, uma só tarefa. Se parar no meio, ele não conta (Anular). Acabou a tarefa antes? Use o resto para revisar.</li>
  <li><b>Interrupção interna</b> (uma ideia, uma vontade): anote em Para depois e volte. <b>Externa</b> (alguém, uma mensagem): informe, negocie, reagende o retorno e volte.</li>
  <li><b>Pausas</b>: curta depois de cada pomodoro, longa a cada série. Saia da tela; a pausa faz parte do trabalho.</li>
  <li><b>No fim do dia</b>, veja as Métricas: quantos pomodoros, quanto as interrupções custaram, se as estimativas acertaram. É isso que melhora o próximo plano.</li></ol></details>`;
function ckPomodoroV() {
  pomoD();
  return `<div class="pomo" id="pomo_root"><div class="pomog"><section class="pn pomot" id="pomo_timer" aria-label="Relógio do Pomodoro">${pomoTimerHTML()}</section><section class="pn pomop" id="pomo_plano">${pomoPlanoHTML()}</section></div>
    <div class="g2c pomog2">${panel(`${ic("clock")}Hoje`, `<div id="pomo_hoje">${pomoHojeHTML()}</div>`)}${panel(`${ic("pen")}Para depois`, `<div id="pomo_notas">${pomoNotasHTML()}</div>`)}</div>
    ${panel(`${ic("chapters")}Métricas`, `<div id="pomo_stats">${pomoStatsHTML()}</div>`, { act: `<div class="segs" role="group" aria-label="Período">${[7, 30, 90].map(n => `<button type="button" class="seg" data-pomofaixa="${n}" aria-pressed="${POMO.faixa === n}">${n} dias</button>`).join("")}</div>` })}
    ${panel(`${ic("sliders")}Ajustes do Pomodoro`, pomoCfgHTML(), { cls: "pomocfg" })}
    ${POMO_METODO.replace('"25"', String(pomoCfg().foco))}</div>`;
}
/* redesenha só as partes do Pomodoro (sem perder o texto digitado no resto da página) */
function pomoDepois(tudo) {
  if (PAGE === "trabalho" && SUB === "pomodoro" && $("#pomo_root")) {
    const ae = document.activeElement, id = ae?.id, sel = ae && "selectionStart" in ae ? [ae.selectionStart, ae.selectionEnd] : null;
    const parte = (sel2, fn) => { const el = $(sel2); if (el && !(el.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) && !tudo)) el.innerHTML = fn(); };
    parte("#pomo_timer", pomoTimerHTML); parte("#pomo_plano", pomoPlanoHTML); parte("#pomo_hoje", pomoHojeHTML); if (tudo) parte("#pomo_stats", pomoStatsHTML);
    if (id && document.getElementById(id) && document.activeElement !== document.getElementById(id)) { const el = document.getElementById(id); el.focus({ preventScroll: true }); try { if (sel) el.setSelectionRange(...sel); } catch {} }
  }
  pomoMini(true); pomoPaintTick();
  const pill = $("#ck_pomopill"); if (pill) pill.outerHTML = pomoPillHTML();
}
/* números do segundo: relógio, anel, mini, título */
function pomoPaintTick() {
  const r = pomoRun(), c = pomoCfg(), resta = pomoResta(), mm = pomoMMSS(resta), ativo = pomoAtivo();
  const t = $("#pomo_t"); if (t && t.textContent !== mm) t.textContent = mm;
  const a = $("#pomo_arc"); if (a) { const dur = r.st === "parado" ? pomoDurFase(r.fase) : r.dur; a.setAttribute("stroke-dashoffset", (POMO_C * clamp(1 - resta / Math.max(1, dur))).toFixed(1)); }
  const m = $("#pomini b"); if (m) m.textContent = mm;
  const pl = $("#ck_pomopill b"); if (pl) pl.textContent = mm;
  if (r.st === "rodando" && r.fase === "foco" && !document.hidden) { const s = Math.ceil(resta / 1000); if (s !== POMO.ultSom) { POMO.ultSom = s; pomoSom("tique"); } }
  const tit = ativo && c.titulo ? `${r.st === "pausado" ? "⏸" : r.fase === "foco" ? "●" : "○"} ${mm} · ${POMO_FASE[r.fase][0]}` : "";
  if (tit !== POMO.ultT) { if (tit) { if (POMO.tit == null) POMO.tit = document.title; document.title = tit; } else if (POMO.tit != null) { document.title = POMO.tit; POMO.tit = null; } POMO.ultT = tit; }
}
/* mini relógio em todas as abas (menos na própria aba Pomodoro) */
function pomoMini(forca) {
  const r = pomoRun(), on = LOADED && (pomoAtivo() || r.pronto) && !(PAGE === "trabalho" && SUB === "pomodoro");
  let el = $("#pomini"); if (!on) { if (el) el.hidden = true; return; }
  if (!el) { el = document.createElement("div"); el.id = "pomini"; el.className = "pomini"; el.setAttribute("role", "region"); el.setAttribute("aria-label", "Pomodoro"); document.body.appendChild(el); }
  const sig = `${r.fase}|${r.st}|${r.pronto}|${r.tarefa}|${r.txt}`; el.hidden = false; if (!forca && sig === POMO.sig) return; POMO.sig = sig;
  const [fl, cor] = POMO_FASE[r.fase];
  el.style.setProperty("--pc", cor);
  el.innerHTML = `<button type="button" class="pominib" data-act="pomoabre" title="Abrir o Pomodoro">${ic("clock")}<span><b>${pomoMMSS(pomoResta())}</b><small>${esc(r.st === "parado" ? `${fl} pronto` : `${fl}${r.st === "pausado" ? " · pausado" : ""}${r.fase === "foco" && (r.tarefa || r.txt) ? ` · ${trunc(pomoTarNome(r.tarefa, r.txt), 28)}` : ""}`)}</small></span></button>
    ${r.st === "rodando" ? (r.fase === "foco" && pomoCfg().estrito ? "" : `<button type="button" class="iconbtn" data-act="pomopausa" aria-label="Pausar">${ic("stop")}</button>`) : `<button type="button" class="iconbtn" data-act="pomogo" aria-label="${r.st === "pausado" ? "Retomar" : `Iniciar ${fl.toLowerCase()}`}">${ic("send")}</button>`}${r.st === "parado" ? `<button type="button" class="iconbtn" data-act="pomopronto" aria-label="Dispensar">${ic("x")}</button>` : ""}`;
}
function pomoPillHTML() { const r = pomoRun(), ativo = pomoAtivo(); return `<button type="button" class="btn sm pomopill${ativo ? " on" : ""}" id="ck_pomopill" data-act="pomoabre" style="--pc:${POMO_FASE[r.fase][1]}" title="Pomodoro">${ic("clock")}${ativo ? `<b>${pomoMMSS(pomoResta())}</b><span class="sr">${POMO_FASE[r.fase][0]}</span>` : "Pomodoro"}</button>`; }

/* ---------------------------------------------------------------- PMO: o que ele lê e o plano que ele propõe */
function pomoFacts() {
  const L = pomoLog().filter(x => x.fase === "foco"); if (!L.length && !pomoPlano().length) return [];
  const c = pomoCfg(), r = pomoRun(), S7 = pomoStats(7), S30 = pomoStats(30), hoje = L.filter(x => x.dia === TODAY && x.ok);
  const plano = pomoPlano().map(it => `${it.tarefa ? ckT().find(t => t.id === it.tarefa)?.cod || "?" : `“${it.txt}”`} ${pomoFeitos(it)}/${it.est}${it.urg ? " (urgente)" : ""}`).join(", ");
  return [`FOCO (Pomodoro de ${c.foco} min; capacidade do dia: ${c.meta}): hoje ${hoje.length} feitos (${pomoMinTxt(sum(hoje.map(x => x.min)))})${pomoAtivo() ? `, ${POMO_FASE[r.fase][0].toLowerCase()} em andamento${r.fase === "foco" ? ` em ${pomoTarNome(r.tarefa, r.txt)}` : ""}` : ""}. Plano de hoje: ${plano || "não feito"}.
Últimos 7 dias: ${S7.ok} pomodoros, ${pomoMinTxt(S7.min)}, média ${S7.media == null ? "–" : num(S7.media, 1)}/dia útil, ${S7.an} anulados, interrupções ' ${S7.intI} − ${S7.intE}. 30 dias: ${S30.ok} pomodoros; melhor horário ${S30.melhor != null ? S30.melhor + "h" : "–"}; estimativas ${S30.mae == null ? "sem dados" : `erram ±${pct(S30.mae)}${S30.vies > .05 ? " (subestima)" : S30.vies < -.05 ? " (superestima)" : ""}`}. Por tarefa (30 dias): ${S30.tarefas.slice(0, 8).map(o => `${o.tarefa ? ckT().find(t => t.id === o.tarefa)?.cod || "?" : trunc(o.txt, 20)} ${o.n}`).join(", ") || "–"}.`];
}
function pomoValida(d) {
  const err = [], out = { dia: ckDate(d.dia) || TODAY, itens: [], substituir: d.substituir !== false, nota: String(d.nota || "").slice(0, 300) };
  for (const x of (d.itens || []).slice(0, 16)) { const n = clamp(Math.round(+x.pomodoros || 1), 1, 16);
    if (x.tarefa) { const t = ckTarRef(x.tarefa); if (!t) { err.push(`tarefa “${x.tarefa}” não existe`); continue; } out.itens.push({ tarefa: t.id, est: n, urg: !!x.urgente }); }
    else if (x.texto) out.itens.push({ txt: String(x.texto).slice(0, 160), est: n, urg: !!x.urgente }); }
  if (!out.itens.length) err.push("nenhum item no plano");
  return { dados: out, erro: err.join("; ") };
}
function pomoAplicaPlano(d) {
  const p = pomoD(), L = d.substituir ? [] : [...(p.plano[d.dia] || [])];
  for (const x of d.itens) { const ja = x.tarefa && L.find(z => z.tarefa === x.tarefa); if (ja) ja.est = x.est; else L.push({ id: uid(), tarefa: x.tarefa || "", txt: x.txt || "", est: x.est, urg: !!x.urg }); }
  p.plano[d.dia] = L;
}
const POMO_ASK = "Monte o meu plano de pomodoros de hoje: escolha as tarefas pelo que vence e pelo caminho crítico, estime cada uma em pomodoros (pelo esforço que falta e pelo meu histórico de estimativas, se houver), respeite a minha capacidade do dia e deixe 1 pomodoro de folga para o que surgir. Proponha com planejar_foco e diga em uma linha o motivo de cada escolha.";

/* ---------------------------------------------------------------- eventos */
function pomoClick(t) {
  const ds = t.dataset, a = ds.act;
  if (a === "pomoabre") { setHash("trabalho", "pomodoro"); return true; }
  if (a === "pomogo") { pomoIniciar(); return true; }
  if (a === "pomopausa") { pomoPausar(); return true; }
  if (a === "pomomais") { pomoMais(5); return true; }
  if (a === "pomoagora") { pomoConcluirAgora(); return true; }
  if (a === "pomoanula") { if (!t.dataset.c && pomoDecorrido() >= 60000) { t.dataset.c = "1"; t.innerHTML = `${ic("x")}Confirmar: anular`; return true; } pomoAnular(); return true; }
  if (a === "pomopula") { pomoAnular("pausa pulada"); return true; }
  if (a === "pomopronto") { pomoD().run.pronto = false; pomoGrava(); pomoMini(true); return true; }
  if (ds.pomofase) { const r = pomoD().run; if (pomoAtivo()) return true; r.fase = ds.pomofase; r.pronto = false; pomoGrava(); pomoDepois(); return true; }
  if (ds.pomoint) { const r = pomoD().run; if (!pomoAtivo() || r.fase !== "foco") return true; (r.int ||= { i: 0, e: 0 })[ds.pomoint]++; POMO.nota = { tipo: ds.pomoint, txt: "", hora: ds.pomoint === "e" ? pomoHM(Date.now() + Math.max(0, pomoResta()) + 60000) : "" }; pomoGrava(); pomoDepois(); setTimeout(() => $("#pomo_nota")?.focus(), 30); return true; }
  if (a === "pomonotaok" || a === "pomonotax") { const n = POMO.nota; POMO.nota = null; const txt = $("#pomo_nota")?.value.trim() || "", hora = $("#pomo_hora")?.value || "";
    if (a === "pomonotaok" && txt) { pomoD().notas.unshift({ id: uid(), txt, tipo: n?.tipo || "i", at: Date.now(), feito: false }); pomoGrava();
      if (n?.tipo === "e" && /^\d\d:\d\d$/.test(hora)) secLembrar({ texto: `Retornar: ${txt}`, quando: `${TODAY}T${hora}`, origem: "Pomodoro" }); else toast("Anotado em Para depois. De volta ao foco."); }
    pomoDepois(); const nn = $("#pomo_notas"); if (nn) nn.innerHTML = pomoNotasHTML(); return true; }
  if (a === "pomorevx") { POMO.rev = null; pomoDepois(); return true; }
  if (ds.pomoq) { const [id, v] = ds.pomoq.split("|"), e = pomoLog().find(x => x.id === id); if (e) { e.q = e.q === +v ? null : +v; touch("ckPomoLog", { noUndo: true, noRender: true }); pomoDepois(); } return true; }
  if (a === "pomotardone") { const r = pomoRun(), e = POMO.rev && pomoLog().find(x => x.id === POMO.rev), id = e?.tarefa || r.tarefa, tk = ckT().find(x => x.id === id); if (tk && ckMarca(tk, "concluída")) { touch("ckTar", { label: `${tk.cod}: concluída`, noRender: true }); undoToast(`${tk.cod} concluída${pomoAtivo() && r.fase === "foco" ? ": use o resto do pomodoro para revisar" : ""}`); } pomoDepois(); return true; }
  if (ds.pomoest) { const [id, d] = ds.pomoest.split("|"), tk = ckT().find(x => x.id === id); if (tk) { tk.pomEst = Math.max(1, (+tk.pomEst || pomoReal(tk.id)) + +d); touch("ckTar", { label: `${tk.cod}: estimativa ${tk.pomEst} pomodoros`, noRender: true }); pomoDepois(); } return true; }
  if (a === "pomoaddok") { const id = $("#pomo_add")?.value, tk = ckT().find(x => x.id === id); if (!tk) { toast("Escolha uma tarefa."); return true; }
    const livre = (+pomoCfg().meta || 8) - sum(pomoPlano().map(it => +it.est || 1)), sug = pomoSugEst(tk), n = +$("#pomo_addn")?.value || clamp(Math.min(sug, 4, livre > 0 ? livre : 1), 1, 16);
    if (!+tk.pomEst) { tk.pomEst = sug; touch("ckTar", { noUndo: true, noRender: true }); } pomoPlanoAdd({ tarefa: tk.id, est: n }, `Plano de hoje: ${tk.cod}`); if (+tk.pomEst > 7) toast(`${tk.cod} pede uns ${tk.pomEst} pomodoros no total: o método sugere dividir em tarefas menores (até 7 cada).`); return true; }
  if (a === "pomoaddtxt") { const v = $("#pomo_addtxt")?.value.trim(); if (!v) return true; pomoPlanoAdd({ txt: v, est: +$("#pomo_addn")?.value || 1 }, "Plano de hoje"); return true; }
  if (ds.pomoplest || ds.pomoplmv || ds.pomopldel || ds.pomoplgo) { const p = pomoD(), L = p.plano[TODAY] || [], [id, d] = String(ds.pomoplest || ds.pomoplmv || ds.pomopldel || ds.pomoplgo).split("|"), i = L.findIndex(x => x.id === id); if (i < 0) return true;
    if (ds.pomoplgo) { const it = L[i], r = p.run; if (pomoAtivo()) return true; r.fase = "foco"; r.tarefa = it.tarefa || ""; r.txt = it.tarefa ? "" : it.txt; r.pl = it.id; pomoIniciar("foco"); return true; }
    if (ds.pomoplest) L[i].est = clamp((+L[i].est || 1) + +d, 1, 16); else if (ds.pomoplmv) { const j = clamp(i + +d, 0, L.length - 1); if (j !== i) L.splice(j, 0, L.splice(i, 1)[0]); } else L.splice(i, 1);
    touch("ckPomo", { label: ds.pomopldel ? "Tirado do plano de hoje" : "Plano de hoje" }); return true; }
  if (ds.pomologdel) { const e = pomoLog().find(x => x.id === ds.pomologdel); if (!e) return true; if (!t.dataset.c) { t.dataset.c = "1"; t.classList.add("danger"); t.setAttribute("aria-label", "Confirmar: apagar o registro"); return true; } S.ckPomoLog = pomoLog().filter(x => x !== e); touch("ckPomoLog", { label: `Pomodoro apagado (${pomoHM(e.ini)})` }); return true; }
  if (ds.pomonotatar) { const n = pomoD().notas.find(x => x.id === ds.pomonotatar); if (n) { ckTarForm(null, { titulo: n.txt }); n.feito = true; touch("ckPomo", { noUndo: true, noRender: true }); } return true; }
  if (ds.pomonotaurg) { const n = pomoD().notas.find(x => x.id === ds.pomonotaurg); if (n) { n.feito = true; pomoPlanoAdd({ txt: n.txt, est: 1, urg: true }, "Urgente no plano de hoje"); } return true; }
  if (ds.pomonotafeito) { const n = pomoD().notas.find(x => x.id === ds.pomonotafeito); if (n) { n.feito = !n.feito; touch("ckPomo", { label: n.feito ? "Anotação feita" : "Anotação reaberta" }); } return true; }
  if (ds.pomonotadel) { const p = pomoD(); p.notas = p.notas.filter(x => x.id !== ds.pomonotadel); touch("ckPomo", { label: "Anotação apagada" }); return true; }
  if (a === "pomonotanova") { const v = $("#pomo_notanova")?.value.trim(); if (!v) return true; pomoD().notas.unshift({ id: uid(), txt: v.slice(0, 200), tipo: "i", at: Date.now(), feito: false }); touch("ckPomo", { label: "Anotado para depois" }); return true; }
  if (ds.pomofaixa) { POMO.faixa = +ds.pomofaixa; render(); return true; }
  if (a === "pomosom") { pomoAudioOk(); pomoSom("foco", true); return true; }
  if (a === "pomonotif") { try { Promise.resolve(Notification.requestPermission()).then(() => render(), () => render()); } catch { toast("Este navegador não deixa esta página pedir avisos."); } return true; }
  if (a === "pomocsv") { const L = pomoLog().filter(x => x.fase === "foco"), q = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = ["dia;inicio;fim;minutos;concluido;tarefa;projeto;atividade;interrupcoes_internas;interrupcoes_externas;foco;nota", ...L.map(x => { const tk = x.tarefa ? ckT().find(z => z.id === x.tarefa) : null; return [x.dia, pomoHM(x.ini), pomoHM(x.fim), x.min, x.ok ? "sim" : "não", tk ? `${tk.cod} ${tk.titulo}` : "", tk ? ckPN(tk.projeto) : "", x.txt, x.int?.i || 0, x.int?.e || 0, x.q || "", x.nota || ""].map(q).join(";"); })].join("\n");
    saveFile(`pomodoros-${TODAY}.csv`, "\ufeff" + csv); return true; }
  if (a === "pomopmo") { ckAsk(POMO_ASK); return true; }
  if (ds.pomotar) { const r = pomoD().run, tk = ckT().find(x => x.id === ds.pomotar); if (!tk) return true; if (pomoAtivo() && r.fase === "foco") { r.tarefa = tk.id; r.txt = ""; r.pl = ""; pomoGrava(); pomoDepois(); toast(`Pomodoro agora em ${tk.cod}.`); return true; } r.fase = "foco"; r.tarefa = tk.id; r.txt = ""; r.pl = pomoPlano().find(it => it.tarefa === tk.id)?.id || ""; pomoIniciar("foco"); toast(`Pomodoro em ${tk.cod}: ${pomoCfg().foco} min de foco.`, { l: "Abrir", f: () => setHash("trabalho", "pomodoro") }); return true; }
  return false;
}
function pomoChange(t) {
  if (t.id === "pomo_tar") { const r = pomoD().run; r.tarefa = t.value; if (t.value) { r.txt = ""; r.pl = pomoPlano().find(it => it.tarefa === t.value)?.id || ""; } pomoGrava(); pomoDepois(); return true; }
  if (t.id === "pomo_txt") { const r = pomoD().run; r.txt = t.value.trim().slice(0, 160); if (r.txt) { r.tarefa = ""; r.pl = pomoPlano().find(it => !it.tarefa && it.txt === r.txt)?.id || ""; } pomoGrava(); pomoDepois(); return true; }
  if (t.dataset.pomocfg) { const k = t.dataset.pomocfg, c = pomoD().cfg, v = t.type === "checkbox" ? t.checked : t.type === "number" || t.type === "range" ? +t.value : t.value;
    if (t.type === "number" && !(v > 0)) { render(); return true; } c[k] = t.type === "number" ? clamp(Math.round(v), +t.min || 1, +t.max || 180) : v;
    const r = pomoD().run; if (r.st === "parado") r.dur = pomoDurFase(r.fase);
    touch("ckPomo", { label: "Ajuste do Pomodoro", noRender: k === "vol" }); if (k === "vol") pomoSom("foco", true); if (k === "tela") pomoTela(); return true; }
  if (t.dataset.pomonota) { const e = pomoLog().find(x => x.id === t.dataset.pomonota); if (e) { e.nota = t.value.trim().slice(0, 240); touch("ckPomoLog", { noUndo: true, noRender: true }); } return true; }
  return false;
}
function pomoInput(t) { if (t.id === "pomo_nota" && POMO.nota) { POMO.nota.txt = t.value; return true; } if (t.id === "pomo_hora" && POMO.nota) { POMO.nota.hora = t.value; return true; } return false; }
function pomoKey(e) {
  if (!(PAGE === "trabalho" && SUB === "pomodoro") || e.ctrlKey || e.metaKey || e.altKey || $("#dlg").open) return false;
  const tg = e.target; if (tg.matches?.("input,textarea,select,[contenteditable],button,a")) { if (e.key === "Enter" && tg.id === "pomo_nota") { e.preventDefault(); $('[data-act="pomonotaok"]')?.click(); return true; } if (e.key === "Enter" && tg.id === "pomo_addtxt") { e.preventDefault(); $('[data-act="pomoaddtxt"]')?.click(); return true; } if (e.key === "Enter" && tg.id === "pomo_notanova") { e.preventDefault(); $('[data-act="pomonotanova"]')?.click(); return true; } return false; }
  if (e.key === " ") { e.preventDefault(); pomoRun().st === "rodando" ? pomoPausar() : pomoIniciar(); return true; }
  if ((e.key === "i" || e.key === "e") && pomoFocando()) { e.preventDefault(); $(`[data-pomoint="${e.key}"]`)?.click(); return true; }
  return false;
}

/* ---------------------------------------------------------------- Exemplo (fictício e determinístico): 4 semanas de pomodoros nas
   tarefas do Exemplo, estimativas nas concluídas, o plano de hoje e duas anotações */
function pomoExemplo(D) {
  let seed = 20261026; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const T = (D.ckTar || []).filter(t => t.resp === "eu" || t.resp === "m1"), L = [], util = d => { const w = parse(d).getDay(); return w > 0 && w < 6; };
  if (!T.length) return;
  for (let i = 27; i >= 1; i--) { const d = addDays(TODAY, -i); if (!util(d)) continue; const n = 3 + Math.floor(rnd() * 7); let min0 = 9 * 60 + Math.floor(rnd() * 3) * 15;
    for (let k = 0; k < n; k++) { const t = rnd() < .12 ? null : T[Math.floor(rnd() * T.length)], ini = parse(d).getTime() + min0 * 60000, ok = rnd() > .12, mn = ok ? 25 : 6 + Math.floor(rnd() * 14);
      L.push({ id: `pex${i}k${k}`, dia: d, ini, fim: ini + mn * 60000, fase: "foco", plan: 25, min: mn, ok, ...(ok ? {} : { motivo: "anulado" }), tarefa: t?.id || "", txt: t ? "" : "E-mail e telefonate (esempio)", pl: "", int: { i: rnd() < .35 ? 1 : 0, e: rnd() < .2 ? 1 : 0 }, pausas: 0, ...(rnd() < .45 ? { q: 1 + Math.floor(rnd() * 3) } : {}) });
      min0 += 30 + (k % 4 === 3 ? 15 : 0); if (min0 >= 12.5 * 60 && min0 < 14 * 60) min0 = 14 * 60; } }
  const ab = T.filter(t => t.status !== "concluída"), now = Date.now();
  for (let k = 2; k >= 1; k--) { const ini = now - k * 32 * 60000, t = ab[0] || T[0]; L.push({ id: `pexh${k}`, dia: iso(new Date(ini)), ini, fim: ini + 25 * 60000, fase: "foco", plan: 25, min: 25, ok: true, tarefa: t.id, txt: "", pl: "", int: { i: k === 1 ? 1 : 0, e: 0 }, pausas: 0 }); }
  D.ckPomoLog = L;
  for (const t of D.ckTar.filter(x => x.status === "concluída")) { const r = L.filter(x => x.ok && x.tarefa === t.id).length; if (r >= 2) t.pomEst = Math.max(1, Math.round(r * (.7 + rnd() * .5))); }
  for (const t of ab.slice(0, 3)) t.pomEst ||= 4 + Math.floor(rnd() * 5);
  D.ckPomo = { cfg: {}, run: { fase: "foco", st: "parado", n: 0 }, plano: { [TODAY]: [...ab.slice(0, 3).map((t, i) => ({ id: `plex${i}`, tarefa: t.id, txt: "", est: [3, 2, 2][i], urg: false })), { id: "plex9", tarefa: "", txt: "Rispondere alle e-mail (esempio)", est: 1, urg: false }] },
    notas: [{ id: "nex1", txt: "Chiedere a Luca il file delle interferenze (esempio)", tipo: "i", at: now - 3 * 36e5, feito: false }, { id: "nex2", txt: "Ricontattare il RUP sulla variante (esempio)", tipo: "e", at: now - 26 * 36e5, feito: false }] };
}
