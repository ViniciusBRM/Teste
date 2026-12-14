
/* ================================================================ páginas de registro (onde os dados entram) */
let CHECKIN = null;
const TF = { q: "", status: "abertas", area: "", proj: "" }, LF = { q: "", tipo: "", cat: "" };
function quickBox(id, ph, act, hint) { return `<div class="quick"><span class="qi">${ic("bolt")}</span><input id="${id}" type="text" placeholder="${esc(ph)}" aria-label="${esc(ph)}" autocomplete="off"><button type="button" class="btn sm primary" data-act="${act}">Adicionar</button></div><div class="qhint" id="${id}_h">${hint}</div>`; }

/* ---------------------------------------------------------------- Roda da Vida e revisão */
function pRoda(R) {
  const mk = R.mk, cur = S.roda[mk] || {}, rv = S.revisao[mk] || {};
  return `<div class="g2c">
    ${panel(`Notas de ${mlabel(mk)} <small>0 = péssimo · 10 = pleno</small>`, AREAS.map((a, i) => `<div class="range"><label for="r${i}">${areaDot(a)}${esc(ashort(a))}</label><input id="r${i}" type="range" min="0" max="10" step="1" value="${cur[a] ?? 5}" data-roda="${esc(a)}" style="accent-color:${acol(a)}"><output>${cur[a] ?? "–"}</output><span class="muted small">dados ${R.areas[i].dados == null ? "–" : num(R.areas[i].dados)}</span></div>`).join("") + `<p class="note">Mover o controle grava a nota do mês escolhido no topo. A coluna “dados” mostra o placar calculado dos seus registros, para comparar com a sensação.</p>`)}
    ${panel("Percepção × dados × alvo", radar(R.areas) + `<div class="flbl">Alvos por área</div><div class="form f3">${AREAS.map((a, i) => `<label>${esc(ashort(a))}<input id="alvo${i}" type="number" min="0" max="10" data-alvo="${esc(a)}" value="${S.alvo[a] ?? ""}"></label>`).join("")}</div>`)}
    ${panel(`Revisão mensal · ${mlabel(mk)} <small>15 minutos no último dia do mês</small>`, `<div class="form f2">${[["vitorias", "Vitórias e destaques"], ["naofunc", "O que não funcionou"], ["aprendi", "O que aprendi"], ["foco", "Foco do próximo mês"]].map(([k, l]) => `<label>${l}<textarea id="rev_${k}" data-rev="${k}">${esc(rv[k] || "")}</textarea></label>`).join("")}<label>Nota do mês (0–10)<input id="rev_nota" type="number" min="0" max="10" data-rev="nota" value="${rv.nota ?? ""}"></label></div><div class="row wrap"><button type="button" class="btn sm" data-act="revnotion">${ic("upload")}Enviar revisão ao Notion</button><a class="btn sm ghost" href="#mentor.conselho">${ic("spark")}Revisar com o Mentor do Equilíbrio</a></div>`, { cls: "span2" })}
    ${panel("Histórico da Roda", `<div class="hscroll"><table class="dt"><thead><tr><th>Área</th>${R.series.map(s => `<th class="num">${mabbr(s.mk)}</th>`).join("")}</tr></thead><tbody>${AREAS.map(a => `<tr><td>${areaDot(a)}${esc(ashort(a))}</td>${R.series.map(s => { const v = S.roda[s.mk]?.[a]; return `<td class="num" style="${v != null ? `background:color-mix(in srgb, ${v >= 5 ? "var(--good)" : "var(--crit)"} ${Math.abs(v - 5) * 8}%, transparent)` : ""}">${v ?? ""}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>`, { cls: "span2" })}</div>`;
}

/* ---------------------------------------------------------------- Metas e tarefas */
function pMetasLista(R) {
  const ord = [...R.metas].sort((a, b) => (a.rt === "Concluída") - (b.rt === "Concluída") || (a.prazo || "9").localeCompare(b.prazo || "9"));
  const hz = h => R.metas.filter(m => m.hz === h && m.ativa && m.rt !== "Concluída").length;
  return `${kpiRow([kmini("var(--accent)", "Em andamento", R.metasAnd, `concluídas: ${R.metas.filter(m => m.rt === "Concluída").length}`), kmini("var(--good)", "No ritmo", R.metasRitmo, "progresso ≥ tempo − 10 pts", "good"), kmini("var(--crit)", "Atrasadas ou vencidas", R.metasAtras, R.metasAtras ? "replaneje ou ajuste o prazo" : "nenhuma", R.metasAtras ? "crit" : "good"), kmini("var(--a-apr)", "Por horizonte", `${hz("Curto")} · ${hz("Médio")} · ${hz("Longo")}`, "curto ≤ 6 meses · médio ≤ 2 anos")])}
    ${panel("Metas", table("metas", ord, [["Meta", m => `<b>${esc(m.meta)}</b><div class="muted small">${esc(m.proximo || "")}</div>`], ["Área", m => areaTag(m.area)], ["Horizonte", m => m.hz, "opt"], ["Progresso", m => `<div class="pbar"><span>${pct(m.prog)}</span><div class="bt"><i class="${m.st}" style="width:${m.prog * 100}%"></i>${m.esp != null ? `<b style="left:${m.esp * 100}%"></b>` : ""}</div></div>`], ["Ritmo", m => pill(m.st, m.rt)], ["Dias", m => m.dias ?? "", "num opt"], ["Tarefas", m => m.abertas || "", "num opt"]], { empty: "Escreva de 3 a 7 metas mensuráveis, cada uma ligada a uma área." }), { act: addBtn("metas", "Nova meta") })}`;
}
function pTarefas(R) {
  const projs = [...new Set(S.tarefas.map(t => t.projeto).filter(Boolean))].sort(), q = norm(TF.q);
  const list = R.tar.filter(t => (TF.status === "todas" || (TF.status === "abertas" ? t.open : TF.status === "atrasadas" ? t.st === "crit" : t.status === "Concluída")) && (!TF.area || t.area === TF.area) && (!TF.proj || t.projeto === TF.proj) && (!q || norm(t.tarefa + " " + t.projeto + " " + (t.notas || "")).includes(q)))
    .sort((a, b) => (!a.open) - (!b.open) || (a.prazo || "9").localeCompare(b.prazo || "9"));
  return `${kpiRow([kmini("var(--accent)", "Abertas", R.tarAbertas, `alta prioridade: ${R.tar.filter(t => t.open && t.prio === "Alta").length}`), kmini("var(--crit)", "Atrasadas", R.tarAtras, R.tarAtras ? "resolva ou replaneje" : "nada atrasado", R.tarAtras ? "crit" : "good"), kmini("var(--warn)", "Vencem em 7 dias", R.tar7, "inclui hoje", R.tar7 ? "warn" : ""), kmini("var(--good)", "Concluídas no mês", R.tarConcl, mlabel(R.mk))])}
    ${panel("Adicionar rápido", quickBox("qt_in", "Ex.: Mandar o portfólio para a recrutadora até 10/10 !alta #carreira", "qtar", "Escreva naturalmente: prazo (até 15/10, amanhã, sexta, em 3 dias), prioridade (!alta, !baixa) e #área são reconhecidos."))}
    ${panel(`Tarefas <small>${plural(list.length, "tarefa", "tarefas")}</small>`, `<div class="filters"><div class="dsearch">${ic("search")}<input id="tf_q" type="search" placeholder="Filtrar" value="${esc(TF.q)}" aria-label="Filtrar tarefas"></div><div class="segs">${[["abertas", "Abertas"], ["atrasadas", "Atrasadas"], ["feitas", "Feitas"], ["todas", "Todas"]].map(([k, l]) => `<button type="button" class="seg" data-tfs="${k}" aria-pressed="${TF.status === k}">${l}</button>`).join("")}</div><select id="tf_area" aria-label="Área"><option value="">Todas as áreas</option>${AREAS.map(a => `<option value="${esc(a)}"${TF.area === a ? " selected" : ""}>${esc(ashort(a))}</option>`).join("")}</select><select id="tf_proj" aria-label="Projeto"><option value="">Todos os projetos</option>${projs.map(p => `<option${TF.proj === p ? " selected" : ""}>${esc(p)}</option>`).join("")}</select></div>
      ${list.length ? `<div class="tlist">${list.map(t => `<div class="trow${t.open ? "" : " done"}"><label class="ckl"><input type="checkbox" data-tdone="${t.id}"${t.status === "Concluída" ? " checked" : ""} aria-label="Concluir ${esc(t.tarefa)}"><span></span></label><button type="button" class="tmain" data-ent="tar|${t.id}"><b>${esc(t.tarefa)}</b><small>${[t.projeto, t.meta && "meta: " + t.meta, t.origem && t.origem !== "diário" ? "via " + t.origem : t.origem === "diário" ? "via diário" : ""].filter(Boolean).map(esc).join(" · ")}</small></button>${t.area ? areaTag(t.area) : ""}<span class="tprio p-${slug(t.prio || "")}">${esc(t.prio || "")}</span><span class="tdue">${t.prazo ? fmtD(t.prazo) : ""}</span>${pill(t.st, t.al)}<button type="button" class="vb" data-edit="tarefas" data-id="${t.id}" aria-label="Editar">${ic("edit")}</button></div>`).join("")}</div>` : `<div class="empty">Nenhuma tarefa com esses filtros.</div>`}`, { act: addBtn("tarefas", "Nova tarefa") })}`;
}

/* ---------------------------------------------------------------- Finanças: lançamentos e orçamento */
function pLanc(R) {
  const F = R.fin, q = norm(LF.q), lm = R.lm.filter(l => (!LF.tipo || l.tipo === LF.tipo) && (!LF.cat || l.cat === LF.cat) && (!q || norm(l.desc + " " + l.cat).includes(q))).sort((a, b) => b.data.localeCompare(a.data));
  const cats = [...new Set(R.lm.map(l => l.cat))].sort();
  return `${kpiRow([kmini(acol("Finanças"), "Receitas", eur(F.rec), mlabel(R.mk)), kmini(GCOL["Estilo de vida"], "Despesas", eur(F.desp), R.orcTot ? `${pct(F.desp / R.orcTot)} do orçamento` : "orçamento não definido", R.orcTot ? (F.desp > R.orcTot ? "crit" : "good") : ""), kmini("var(--accent)", "Resultado", eur(F.res), `aportes ${eur(F.apo)} · caixa ${eur(F.res - F.apo)}`, F.res >= 0 ? "good" : "crit"), kmini(GCOL["Poupança"], "Taxa de poupança", pct(F.taxa), `meta ${pct(S.cfg.metaPoup)}`, F.taxa == null ? "" : F.taxa >= S.cfg.metaPoup ? "good" : "warn")])}
    ${panel("Lançar rápido", quickBox("ql_in", "Ex.: 12,50 Almoço  ·  +2450 Salário  ·  >200 Reserva de emergência", "qlanc", "Valor e descrição. A categoria é sugerida pelo seu histórico e pelas regras. Use + para receita e > para aporte. A data é hoje."))}
    ${panel(`Lançamentos de ${mlabel(R.mk)} <small>${plural(lm.length, "lançamento", "lançamentos")}</small>`, `<div class="filters"><div class="dsearch">${ic("search")}<input id="lf_q" type="search" placeholder="Filtrar" value="${esc(LF.q)}" aria-label="Filtrar lançamentos"></div><div class="segs">${[["", "Todos"], ["Despesa", "Despesas"], ["Receita", "Receitas"], ["Aporte", "Aportes"]].map(([k, l]) => `<button type="button" class="seg" data-lft="${k}" aria-pressed="${LF.tipo === k}">${l}</button>`).join("")}</div><select id="lf_cat" aria-label="Categoria"><option value="">Todas as categorias</option>${cats.map(c => `<option${LF.cat === c ? " selected" : ""}>${esc(c)}</option>`).join("")}</select><a class="lnk" href="#integ">Importar extrato (CSV)</a></div>
      ${table("lanc", lm, [["Data", l => fmtD(l.data), "num"], ["Tipo", l => `<span class="tipo t-${slug(l.tipo)}">${esc(l.tipo)}</span>`], ["Categoria", l => l.tipo === "Despesa" ? `<span class="gtag" style="--c:${GCOL[CAT_DESP[l.cat] || "Estilo de vida"]}">${esc(l.cat)}</span>` : esc(l.cat)], ["Descrição", l => esc(l.desc) + (l.origem ? ` <span class="chip xs">${esc(l.origem)}</span>` : "")], ["Conta", l => esc(l.conta || ""), "opt"], ["Valor", l => `<span class="${l.tipo === "Receita" ? "st-good" : ""}">${eur(+l.valor, 2)}</span>`, "num"]], { empty: "Nenhum lançamento neste mês." })}`, { act: addBtn("lanc", "Novo lançamento") })}`;
}
/* ---------------------------------------------------------------- Finanças: orçamento semanal, planejado × executado
   Cada teto mensal de Orçamento & patrimônio vira cota diária (teto ÷ dias do mês) e a semana soma 7 cotas; a semana que
   cruza a virada do mês usa a cota de cada mês. Dividir por 4 daria mais do que o mês tem (o mês tem ~4,3 semanas).
   Contas com data (Casa & docs → Contas e assinaturas com dia de cobrança) aparecem na semana em que vencem. O que o plano
   prevê numa categoria fixa e ainda não tem data vira reserva da semana, para não sumir do orçamento.
   Renda do plano = salário líquido + buono pasto × dias úteis do mês (seg–sex, sem feriados da Itália e San Giovanni em Torino).
   Executado = lançamentos de despesa da semana (todas as contas e cartões; receitas e aportes ficam de fora), separados em
   variáveis e fixas pela mesma lista OSEM_FIXAS. Lançamento com data depois de hoje conta como agendado, não como executado.
   Ajustes › osemDesde (AAAA-MM) marca o mês em que o plano começou: antes dele não há o que comparar.
   Ajustes › osemMensais: categorias que são só do mês (uma transferência por mês, por exemplo). Saem do planejado e do
   executado da semana e aparecem numa linha à parte, com o mês inteiro. */
const OSEM_FIXAS = ["Moradia", "Contas da casa", "Assinaturas", "Impostos & taxas", "Dívidas & financiamentos"];
let OSEM_OFF = 0;
const osemIni = () => addDays(weekStart(TODAY), OSEM_OFF * 7);
const osemSub = () => { const i = osemIni(); return `Semana de ${fmtD(i)} a ${fmtD(addDays(i, 6))}`; };
function osemPascoa(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return `${y}-${pad(Math.floor((h + l - 7 * m + 114) / 31))}-${pad(((h + l - 7 * m + 114) % 31) + 1)}`;
}
const OSEM_FER = {};
function osemFeriados(y) {
  if (OSEM_FER[y]) return OSEM_FER[y];
  const s = new Set(["01-01", "01-06", "04-25", "05-01", "06-02", "06-24", "08-15", "11-01", "12-08", "12-25", "12-26"].map(x => `${y}-${x}`));
  s.add(addDays(osemPascoa(y), 1)); return (OSEM_FER[y] = s);
}
const osemUtil = d => { const w = parse(d).getDay(); return w !== 0 && w !== 6 && !osemFeriados(+d.slice(0, 4)).has(d); };
function osemUteisMes(mk) { let n = 0; for (let i = 1; i <= dim(mk); i++) if (osemUtil(`${mk}-${pad(i)}`)) n++; return n; }
const osemNum = v => v === "" || v == null || isNaN(+v) ? null : +v;
function osemPlanoMes(mk) {
  const sal = osemNum(S.cfg.salarioPlano), bd = osemNum(S.cfg.buonoDia) || 0, du = osemUteisMes(mk), buoni = bd * du;
  const tot = sum(Object.values(S.orc || {})), renda = sal == null ? null : sal + buoni;
  return { sal, bd, du, buoni, renda, tot, poup: renda == null ? null : renda - tot, taxa: renda ? (renda - tot) / renda : null };
}
const osemMensais = () => Array.isArray(S.cfg.osemMensais) ? S.cfg.osemMensais.filter(c => typeof c === "string") : [];
function osemCalc(ini = osemIni(), fim = addDays(ini, 6)) {
  const dias = Array.from({ length: diff(fim, ini) + 1 }, (_, i) => addDays(ini, i)), MEN = osemMensais();
  const cota = m => dias.reduce((a, d) => a + (+m || 0) / dim(d.slice(0, 7)), 0);
  const contas = [], datado = {};
  for (const c of S.contasCasa || []) {
    const cat = /aluguel|condom/i.test(c.cat || "") ? "Moradia" : "Contas da casa", p = PER_M[c.periodo];
    if (c.venc && p) datado[cat] = (datado[cat] || 0) + (+c.valor || 0) / p;
    for (const d of contaOcorr(c, ini, fim)) contas.push({ d, nome: c.conta, cat, valor: +c.valor || 0, pago: contaPaga(c, d) });
  }
  for (const a of S.assin || []) {
    const dia = Math.round(+a.dia); if (a.periodo !== "Mensal" || !(dia >= 1 && dia <= 31)) continue;
    datado.Assinaturas = (datado.Assinaturas || 0) + (+a.valor || 0);
    for (const d of dias) if (+d.slice(8) === Math.min(dia, dim(d.slice(0, 7)))) contas.push({ d, nome: a.servico, cat: "Assinaturas", valor: +a.valor || 0, pago: null });
  }
  for (let i = contas.length - 1; i >= 0; i--) if (MEN.includes(contas[i].cat)) contas.splice(i, 1);
  contas.sort((x, y) => x.d.localeCompare(y.d));
  const ordem = [...Object.keys(CAT_DESP), ...Object.keys(S.orc || {}).filter(c => !(c in CAT_DESP))];
  const vars = ordem.filter(c => !OSEM_FIXAS.includes(c) && !MEN.includes(c) && +S.orc[c] > 0).map(c => ({ cat: c, mes: +S.orc[c], sem: cota(S.orc[c]) }));
  const reservas = OSEM_FIXAS.filter(c => !MEN.includes(c)).map(c => { const mes = Math.max(0, (+S.orc[c] || 0) - (datado[c] || 0)); return { cat: c, mes, sem: cota(mes) }; }).filter(r => r.mes > 0.005);
  const planCat = {}; for (const x of [...vars, ...reservas]) planCat[x.cat] = (planCat[x.cat] || 0) + x.sem; for (const c of contas) planCat[c.cat] = (planCat[c.cat] || 0) + c.valor;
  const uteis = dias.filter(osemUtil).length, bd = osemNum(S.cfg.buonoDia) || 0;
  const poupSem = dias.reduce((a, d) => { const P = osemPlanoMes(d.slice(0, 7)); return P.poup == null ? a : a + P.poup / dim(d.slice(0, 7)); }, 0);
  const varSem = sum(vars.map(v => v.sem)), contasSem = sum(contas.map(c => c.valor)), resSem = sum(reservas.map(r => r.sem));
  return { ini, fim, dias, vars, contas, reservas, planCat, varSem, contasSem, resSem, total: varSem + contasSem + resSem, uteis, buoni: uteis * bd, poupSem, temRenda: osemNum(S.cfg.salarioPlano) != null };
}
/* executado entre duas datas: por categoria, e o total de variáveis e de fixas (real = até hoje; agendado = data futura) */
function osemExec(ini, fim) {
  const cat = {}, fixas = [], E = { var: 0, fix: 0, agVar: 0, agFix: 0 }, MEN = osemMensais();
  for (const l of S.lanc) {
    if (!l.data || l.data < ini || l.data > fim || l.tipo === "Receita" || l.tipo === "Aporte" || MEN.includes(l.cat)) continue;
    const v = +l.valor || 0, fx = OSEM_FIXAS.includes(l.cat), ag = l.data > TODAY, o = cat[l.cat] || (cat[l.cat] = { real: 0, ag: 0 });
    if (ag) { o.ag += v; E[fx ? "agFix" : "agVar"] += v; } else { o.real += v; E[fx ? "fix" : "var"] += v; }
    if (fx) fixas.push({ ...l, ag });
  }
  fixas.sort((a, b) => a.data.localeCompare(b.data));
  return { ...E, cat, fixas, total: E.var + E.fix, ag: E.agVar + E.agFix };
}
const osemDesde = () => /^\d{4}-\d{2}$/.test(S.cfg.osemDesde || "") ? S.cfg.osemDesde : "";
const osemCompara = mk => !osemDesde() || mk >= osemDesde();
/* as semanas (seg–dom) de um mês, cortadas nos dias do mês: somadas, dão o mês inteiro */
function osemSemanasMes(mk) {
  const de = `${mk}-01`, ate = `${mk}-${pad(dim(mk))}`, out = [];
  for (let s = weekStart(de); s <= ate; s = addDays(s, 7)) {
    const ini = s < de ? de : s, fim = addDays(s, 6) > ate ? ate : addDays(s, 6), W = osemCalc(ini, fim), E = osemExec(ini, fim);
    out.push({ sem: s, ini, fim, W, E });
  }
  return out;
}
const osemSt = (real, plan, ritmo = 1) => !plan ? (real > 0.005 ? "crit" : "none") : real > plan + 0.005 ? "crit" : real / plan > ritmo + .15 ? "warn" : "good";
/* quadro do mês por categoria: uma linha por categoria, uma coluna por semana (executado em cima, planejado embaixo) */
function osemCatOrdem(semanas) {
  const tem = new Set(); for (const x of semanas) { Object.keys(x.W.planCat).forEach(c => tem.add(c)); Object.keys(x.E.cat).forEach(c => tem.add(c)); }
  const ordem = [...Object.keys(CAT_DESP), ...Object.keys(S.orc || {}).filter(c => !(c in CAT_DESP)), ...[...tem].filter(c => !(c in CAT_DESP) && !(c in (S.orc || {})))];
  const vis = c => tem.has(c) && semanas.some(x => (x.W.planCat[c] || 0) > 0.005 || (x.E.cat[c]?.real || 0) + (x.E.cat[c]?.ag || 0) > 0.005);
  return { vars: ordem.filter(c => !OSEM_FIXAS.includes(c) && vis(c)), fixas: OSEM_FIXAS.filter(vis) };
}
function osemMatriz(mk, semAtual) {
  const SM = osemSemanasMes(mk), O = osemCatOrdem(SM), MEN = osemMensais();
  const pl = (x, c) => x.W.planCat[c] || 0, ex = (x, c) => x.E.cat[c]?.real || 0, ag = (x, c) => x.E.cat[c]?.ag || 0, fut = x => x.ini > TODAY;
  const cel = (p, e, a, f, on) => `<td class="n${on ? " on" : ""}">${f && a < 0.005 ? `<b class="muted">–</b>` : `<b class="${e > p + 0.005 ? "st-crit" : "st-good"}">${eur(e, 2)}</b>`}${a > 0.005 ? `<small>+ ${eur(a, 2)} agend.</small>` : ""}<small>de ${eur(p, 2)}</small></td>`;
  const linha = (nome, fp, fe, fa, cls = "") => `<tr class="${cls}"><td>${nome}</td>${SM.map(x => cel(fp(x), fe(x), fa(x), fut(x), x.sem === semAtual)).join("")}${(() => { const p = sum(SM.map(fp)), e = sum(SM.map(fe)), a = sum(SM.map(fa)); return cel(p, e, a, false, false).replace('<td class="n">', '<td class="n osmes">'); })()}</tr>`;
  const grupo = (titulo, cats) => cats.length ? `<tr class="osgrp"><td colspan="${SM.length + 2}">${titulo}</td></tr>${cats.map(c => linha(esc(c), x => pl(x, c), x => ex(x, c), x => ag(x, c))).join("")}${linha(`Subtotal ${titulo.toLowerCase()}`, x => sum(cats.map(c => pl(x, c))), x => sum(cats.map(c => ex(x, c))), x => sum(cats.map(c => ag(x, c))), "ossub")}` : "";
  const todas = [...O.vars, ...O.fixas];
  const mensal = MEN.filter(c => +S.orc[c] > 0 || S.lanc.some(l => l.cat === c && mkey(l.data || "") === mk && l.tipo !== "Receita" && l.tipo !== "Aporte")).map(c => {
    const g = sum(S.lanc.filter(l => l.cat === c && l.data && mkey(l.data) === mk && l.tipo !== "Receita" && l.tipo !== "Aporte" && l.data <= TODAY).map(l => +l.valor || 0));
    return `${esc(c)} <b class="${g > (+S.orc[c] || 0) + 0.005 ? "st-crit" : "st-good"}">${eur(g, 2)}</b> de ${eur(+S.orc[c] || 0, 2)} no mês`; });
  return `<div class="hscroll"><table class="ostb osmx"><thead><tr><th>Categoria</th>${SM.map(x => `<th class="n${x.sem === semAtual ? " on" : ""}"><button type="button" class="lnk" data-act="osemgo" data-sem="${x.sem}" title="Abrir esta semana">${fmtD(x.ini).slice(0, 5)}–${fmtD(x.fim).slice(0, 5)}</button></th>`).join("")}<th class="n osmes">${mabbr(mk)} inteiro</th></tr></thead>
    <tbody>${grupo("Variáveis", O.vars)}${grupo("Fixas", O.fixas)}${todas.length ? linha("<b>Total</b>", x => sum(todas.map(c => pl(x, c))), x => sum(todas.map(c => ex(x, c))), x => sum(todas.map(c => ag(x, c))), "ostot") : ""}</tbody></table></div>
    <p class="muted small">Em cada célula: o executado em cima (verde dentro do planejado, vermelho acima) e o planejado embaixo. As semanas são cortadas nos dias de ${mlabel(mk).toLowerCase()}, então a coluna do mês soma os tetos. Clique na data de uma semana para abrir o detalhe dela.${mensal.length ? ` <b>Só mensal, fora das semanas:</b> ${mensal.join(" · ")}.` : ""}</p>`;
}
function pFinSemana() {
  const W = osemCalc(), mk = W.dias[3].slice(0, 7), P = osemPlanoMes(mk), cmp = osemCompara(mk), E = osemExec(W.ini, W.fim);
  const ritmo = W.fim <= TODAY ? 1 : W.ini > TODAY ? 0 : (diff(TODAY, W.ini) + 1) / 7, fut = W.ini > TODAY;
  const linha = v => `<div class="osr"><span>${esc(v.cat)}<small>${eur(v.mes, 2)} no mês</small></span><strong>${eur(v.sem, 2)}</strong></div>`;
  const extras = Object.keys(E.cat).filter(c => !OSEM_FIXAS.includes(c) && !W.vars.some(v => v.cat === c)).map(c => ({ cat: c, mes: 0, sem: 0 }));
  const sobra = v => `<span class="${v < -0.005 ? "st-crit" : "st-good"}">${v < -0.005 ? "−" : "+"}${eur(Math.abs(v), 2)}</span>`;
  const linhaX = v => { const x = E.cat[v.cat] || { real: 0, ag: 0 }, st = osemSt(x.real, v.sem, ritmo);
    return `<tr><td>${esc(v.cat)}<small>${v.mes ? `teto ${eur(v.mes, 2)} no mês` : "sem teto no plano"}${x.ag > 0.005 ? ` · + ${eur(x.ag, 2)} agendado` : ""}</small><div class="bt osbt"><i class="${fut ? "none" : st}" style="width:${v.sem ? clamp(x.real / v.sem) * 100 : x.real > 0 ? 100 : 0}%"></i><u style="left:${ritmo * 100}%"></u></div></td><td class="n">${eur(v.sem, 2)}</td><td class="n"><b class="${fut ? "" : `st-${st}`}">${fut ? "–" : eur(x.real, 2)}</b></td><td class="n">${fut ? "–" : sobra(v.sem - x.real)}</td></tr>`; };
  const tabSem = rows => `<div class="hscroll"><table class="ostb oswk"><thead><tr><th>Categoria</th><th class="n">Planejado</th><th class="n">Executado</th><th class="n">Sobra</th></tr></thead><tbody>${rows.map(linhaX).join("")}<tr class="ostot"><td>Total</td><td class="n">${eur(sum(rows.map(v => v.sem)), 2)}</td><td class="n"><b>${fut ? "–" : eur(sum(rows.map(v => E.cat[v.cat]?.real || 0)), 2)}</b></td><td class="n">${fut ? "–" : sobra(sum(rows.map(v => v.sem)) - sum(rows.map(v => E.cat[v.cat]?.real || 0)))}</td></tr></tbody></table></div>`;
  const pago = l => `<div class="osc"><span class="mono">${esc(DOWS[parse(l.data).getDay()])} ${fmtD(l.data)}</span><span><b>${esc(l.desc || l.cat)}</b><small>${esc(l.cat)} · ${esc(l.conta || "")}</small></span><em>${eur(+l.valor || 0, 2)}</em>${l.ag ? pill("warn", "agendado") : pill("good", "pago")}</div>`;
  const conta = c => `<div class="osc"><span class="mono">${esc(DOWS[parse(c.d).getDay()])} ${fmtD(c.d)}</span><span><b>${esc(c.nome)}</b><small>${esc(c.cat)}</small></span><em>${eur(c.valor, 2)}</em>${c.pago === true ? pill("good", "paga") : c.pago === false ? pill(c.d < TODAY ? "crit" : "warn", c.d < TODAY ? "não marcada" : "a pagar") : pill("none", "cobrança automática")}</div>`;
  const prox = Array.from({ length: 6 }, (_, k) => osemCalc(addDays(W.ini, 7 * k)));
  const meses = [0, 1, 2, 3].map(i => addMonth(mk, i));
  return `<div class="osnav"><button type="button" class="btn sm" data-act="osemprev" aria-label="Semana anterior">‹ Anterior</button><b>${osemSub()}</b>${OSEM_OFF ? `<button type="button" class="btn sm ghost" data-act="osemhoje">Esta semana</button>` : ""}<button type="button" class="btn sm" data-act="osemnext" aria-label="Próxima semana">Próxima ›</button></div>
    ${kpiRow([kmini("var(--a-fin)", "Orçamento da semana", eur(W.total, 2), `variáveis ${eur(W.varSem)} · contas ${eur(W.contasSem + W.resSem)}`),
      ...(cmp ? [kmini("var(--ink-2)", "Executado na semana", fut ? "–" : eur(E.total, 2), fut ? "semana ainda não começou" : `variáveis ${eur(E.var)} de ${eur(W.varSem)} · fixas ${eur(E.fix)} de ${eur(W.contasSem + W.resSem)}${E.ag > 0.005 ? ` · + ${eur(E.ag)} agendado` : ""}`, fut ? "" : E.total > W.total + 0.005 ? "crit" : "good")] : []),
      kmini("var(--a-car)", "Variáveis da semana", eur(W.varSem, 2), "mercado, restaurantes e o resto do dia a dia"),
      kmini("var(--warn)", "Contas da semana", eur(W.contasSem + W.resSem, 2), W.contas.length ? `${plural(W.contas.length, "vence", "vencem")} ${eur(W.contasSem, 2)} · reserva ${eur(W.resSem, 2)}` : `reserva para contas sem data`),
      kmini("var(--good)", "Poupança da semana", W.temRenda ? eur(W.poupSem, 2) : "–", W.temRenda ? `${eur(P.poup, 2)} no mês · ${pct(P.taxa, 1)}` : "preencha o salário abaixo", W.temRenda && P.poup < 0 ? "crit" : ""),
      kmini("var(--a-pro)", "Buoni pasto (Satispay)", eur(W.buoni, 2), `${plural(W.uteis, "dia útil", "dias úteis")} × ${eur(osemNum(S.cfg.buonoDia) || 0, 2)}`)])}
    ${panel(`${ic("gauge")}Planejado × executado por categoria · ${mlabel(mk)}`, cmp ? osemMatriz(mk, W.ini) : `<div class="empty">O plano começou em ${mlabel(osemDesde())}: antes disso não há planejado para comparar. Mude o mês em Planejamento, mais abaixo.</div>`)}
    <div class="g2c">
      ${panel(`${ic("coins")}Cotas variáveis da semana <small>${cmp ? `executado ${fut ? "–" : eur(E.var, 2)} de ` : ""}${eur(W.varSem, 2)}</small>`, !W.vars.length && !extras.length ? `<div class="empty">Defina os tetos em Orçamento & patrimônio.</div>` : cmp ? tabSem([...W.vars, ...extras]) : `<div class="orcl">${W.vars.map(linha).join("")}</div>`)}
      ${panel(`${ic("cal")}Contas da semana <small>${eur(W.contasSem + W.resSem, 2)}</small>`, `${W.contas.length ? W.contas.map(conta).join("") : `<div class="empty">Nenhuma conta com data vence nesta semana.</div>`}${W.reservas.length ? `<div class="osres"><b>Reserva para contas sem data</b>${W.reservas.map(r => `<div class="osr"><span>${esc(r.cat)}<small>${eur(r.mes, 2)} no mês ainda sem dia de cobrança</small></span><strong>${eur(r.sem, 2)}</strong></div>`).join("")}<p class="muted small">Cadastre o dia de cada conta em Casa & docs → Contas, e o dia de cada assinatura em Orçamento & patrimônio → Assinaturas, para ela aparecer na semana em que vence.</p></div>` : ""}${cmp && !fut ? `<div class="osres"><b>Pago nesta semana · ${eur(E.fix, 2)} de ${eur(W.contasSem + W.resSem, 2)}</b>${E.fixas.length ? E.fixas.map(pago).join("") : `<div class="empty">Nenhuma despesa fixa lançada nesta semana.</div>`}</div>` : ""}`)}
      ${panel(`${ic("target")}Planejamento de ${mlabel(mk)}`, `<div class="form f2"><label>Salário líquido do plano<input type="number" step="0.01" data-cfg="salarioPlano" value="${S.cfg.salarioPlano ?? ""}"></label><label>Buono pasto por dia útil<input type="number" step="0.01" data-cfg="buonoDia" value="${S.cfg.buonoDia ?? ""}"></label><label>Comparar com o executado desde<input type="month" data-cfg="osemDesde" value="${esc(osemDesde())}"></label></div>
        <div class="osmen"><span class="muted small">Só mensal (fora das semanas):</span>${Object.keys(S.orc || {}).filter(c => +S.orc[c] > 0 || osemMensais().includes(c)).map(c => `<label class="chk"><input type="checkbox" data-osemm="${esc(c)}"${osemMensais().includes(c) ? " checked" : ""}><span>${esc(c)}</span></label>`).join("")}</div>
        <div class="orct"><span>Salário líquido</span><b>${P.sal == null ? "–" : eur(P.sal, 2)}</b><span>Buoni pasto (Satispay) · ${plural(P.du, "dia útil", "dias úteis")} × ${eur(P.bd, 2)}</span><b>${eur(P.buoni, 2)}</b><span>Renda do mês</span><b>${P.renda == null ? "–" : eur(P.renda, 2)}</b><span>Total planejado</span><b>${eur(P.tot, 2)}</b><span>Poupança planejada</span><b class="${P.poup == null ? "" : P.poup < 0 ? "st-crit" : "st-good"}">${P.poup == null ? "–" : `${eur(P.poup, 2)} · ${pct(P.taxa, 1)}`}</b></div>
        <p class="muted small">Buoni nos próximos meses: ${meses.map(m => { const x = osemPlanoMes(m); return `${mabbr(m)} ${eur(x.buoni, 0)} (${x.du} dias)`; }).join(" · ")}. Férias e faltas reduzem o valor.</p>`)}
      ${panel(`${ic("week")}Próximas semanas`, `<div class="hscroll"><table class="ostb"><thead><tr><th>Semana</th><th class="n">Variáveis</th><th class="n">Contas</th><th class="n">Total</th><th class="n">Poupança</th></tr></thead><tbody>${prox.map((x, k) => `<tr class="${k ? "" : "on"}"><td>${fmtD(x.ini)} a ${fmtD(x.fim)}${x.contas.length ? `<small>${esc(x.contas.map(c => c.nome).join(", "))}</small>` : ""}</td><td class="n">${eur(x.varSem)}</td><td class="n">${eur(x.contasSem + x.resSem)}</td><td class="n"><b>${eur(x.total)}</b></td><td class="n">${x.temRenda ? eur(x.poupSem) : "–"}</td></tr>`).join("")}</tbody></table></div>`)}
    </div>
    <p class="note">${ic("info")}<span>Planejado: os tetos vêm de Orçamento & patrimônio. Cada teto mensal vira uma cota por dia (teto ÷ dias do mês), e a semana soma 7 dias. Dividir por 4 passaria do mês, que tem cerca de 4,3 semanas. Executado: as despesas lançadas na semana, de todas as contas e cartões (buoni inclusos); receitas e aportes ficam de fora. Conta fixa sem dia de cobrança é planejada como reserva diária, então a semana em que ela é paga aparece acima do plano e as outras abaixo. Categoria marcada como só mensal sai das semanas e fica na linha do mês.</span></p>`;
}
function osemChange(t) {
  if (t.dataset.osemm == null) return false;
  const s = new Set(osemMensais()); if (t.checked) s.add(t.dataset.osemm); else s.delete(t.dataset.osemm);
  S.cfg.osemMensais = [...s]; touch("cfg", { label: "Categoria só mensal" }); return true;
}
function osemClick(t) {
  const a = t.dataset.act;
  if (a === "osemprev" || a === "osemnext" || a === "osemhoje") { OSEM_OFF = a === "osemhoje" ? 0 : OSEM_OFF + (a === "osemprev" ? -1 : 1); render(); return true; }
  if (a === "osemgo" && t.dataset.sem) { OSEM_OFF = Math.round(diff(t.dataset.sem, weekStart(TODAY)) / 7); render(); return true; }
  return false;
}

function pOrc(R) {
  const F = R.fin, p = S.patr[R.mk] || {};
  return `<div class="g2c">${panel(`Orçamento por categoria <small>uso · ritmo do mês ${pct(R.ritmo)}</small>`, `<div class="orcl">${Object.keys(CAT_DESP).map(c => { const x = R.orcCats.find(o => o.cat === c) || { real: 0, plan: 0, p: null, st: null }; return `<div class="orcr"><span>${esc(c)}<small>${esc(CAT_DESP[c])}</small></span><div class="bt"><i class="${x.st || "none"}" style="width:${clamp(x.p ?? 0) * 100}%"></i><u style="left:${R.ritmo * 100}%"></u></div><em>${eur(x.real)}</em><input id="orc_${slug(c)}" type="number" aria-label="Orçamento de ${esc(c)}" data-orc="${esc(c)}" value="${S.orc[c] ?? ""}" placeholder="plano"></div>`; }).join("")}</div><div class="orct">${(() => { const P = osemPlanoMes(R.mk); return P.renda == null ? "" : `<span>Renda do plano <small class="muted">salário ${eur(P.sal)} + buoni ${eur(P.buoni)} (${P.du} dias úteis)</small></span><b>${eur(P.renda, 2)}</b>`; })()}<span>Total planejado</span><b>${eur(R.orcTot)}</b>${(() => { const P = osemPlanoMes(R.mk); return P.poup == null ? "" : `<span>Poupança planejada</span><b class="${P.poup < 0 ? "st-crit" : "st-good"}">${eur(P.poup, 2)} · ${pct(P.taxa, 1)}</b>`; })()}<span>Gasto até agora</span><b>${eur(F.desp)}</b>${R.proj != null ? `<span>Projeção do mês</span><b class="${R.proj > R.orcTot ? "st-crit" : "st-good"}">${eur(R.proj)}</b>` : ""}</div>`)}
    <div class="stack">${panel(`Patrimônio · fim de ${mlabel(R.mk)} <small>preencha no fim do mês</small>`, `<div class="form f2">${[["contas", "Contas e caixa"], ["reserva", "Reserva de emergência"], ["invest", "Investimentos"], ["outros", "Outros bens"], ["dividas", "(−) Dívidas"]].map(([k, l]) => `<label>${l}<input id="patr_${k}" type="number" data-patr="${k}" value="${p[k] ?? ""}"></label>`).join("")}</div><div class="minis">${kmini("var(--accent)", "Patrimônio líquido", R.pl == null ? "–" : eur(R.pl), R.plVar == null ? "" : `${sgn(R.plVar, eur)} no mês`)}${kmini(GCOL["Poupança"], "Reserva cobre", R.reserva == null ? "–" : num(R.reserva) + " meses", `meta ${S.cfg.metaReserva}`)}</div>`)}
    ${panel("Distribuição da receita <small>referência 50/30/20</small>", hbars([...R.dist.map(d => ({ l: d.g, v: F.rec ? d.v / F.rec : 0, color: GCOL[d.g] })), { l: "Poupança", v: F.rec ? Math.max(0, F.res) / F.rec : 0, color: GCOL["Poupança"] }], { fmt: pct, max: 1 }))}
    ${panel(`Assinaturas <small>${eur(sum(R.ass.map(a => a.mensal)), 2)} por mês</small>`, table("assin", R.ass, [["Serviço", a => `<b>${esc(a.servico)}</b>`], ["Por mês", a => eur(a.mensal, 2), "num"], ["Uso", a => a.uso === "Baixo" ? pill("crit", "cancelar?") : esc(a.uso)]]), { act: addBtn("assin", "Nova") })}
    ${panel("Regras de categorização <small>usadas no lançamento rápido e na importação</small>", table("regras", S.regras, [["Se contém", r => `<b>${esc(r.termo)}</b>`], ["Tipo", r => esc(r.tipo || "Despesa")], ["Categoria", r => esc(r.cat)]], { empty: "Sem regras. Elas também são aprendidas do seu histórico." }), { act: addBtn("regras", "Nova regra") })}${finFontes()}</div></div>`;
}

/* ---------------------------------------------------------------- Saúde: check-in */
function pCheckin(R) {
  const day = CHECKIN || TODAY, e = S.saude[day] || {};
  const scale = (k, lbl, inv) => `<div class="sc1"><span class="flbl">${lbl} ${inv ? "(1 tranquilo · 5 tenso)" : "(1 ruim · 5 ótimo)"}</span><div class="mchips">${[1, 2, 3, 4, 5].map(v => `<button type="button" class="mchip m${inv ? 6 - v : v}" data-sd="${k}" data-v="${v}" data-day="${day}" aria-pressed="${e[k] == v}">${v}</button>`).join("")}</div></div>`;
  const last = Object.entries(S.saude).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 21), dc = dayContext(day);
  return `${kpiRow([kmini(acol("Saúde física"), "Sono médio", R.sono == null ? "–" : num(R.sono) + " h", `meta ${num(S.cfg.metaSono)} h`, R.sono == null ? "" : R.sono >= S.cfg.metaSono ? "good" : "warn"), kmini(acol("Saúde mental"), "Humor médio", R.humor == null ? "–" : num(R.humor) + "/5", `energia ${num(R.energia)} · estresse ${num(R.estresse)}`), kmini(acol("Carreira"), "Treinos", R.treinos, `${R.minTreino} min · meta ${Math.round(S.cfg.metaTreinos * R.DR / 7)}`), kmini(acol("Finanças"), "Peso atual", R.peso == null ? "–" : num(R.peso) + " kg", `${R.diasReg} dias registrados no mês`)])}
    <div class="g2c">${panel(`Check-in de ${day === TODAY ? "hoje" : fmtDL(day)}`, `<div class="row"><input type="date" id="ck_day" value="${day}" aria-label="Dia do check-in">${day !== TODAY ? `<button type="button" class="btn sm ghost" data-ckday="${TODAY}">Voltar para hoje</button>` : ""}</div>
      <div class="ck3">${scale("humor", "Humor")}${scale("energia", "Energia")}${scale("estresse", "Estresse", 1)}${scale("qual", "Qualidade do sono")}</div>
      <div class="form f3"><label>Sono (h)<input id="sd_sono" type="number" step="0.5" data-sdi="sono" data-day="${day}" value="${e.sono ?? ""}"></label><label>Treino<select id="sd_treino" data-sdi="treino" data-day="${day}"><option></option>${TREINOS.map(t => `<option${e.treino === t ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></label><label>Treino (min)<input id="sd_min" type="number" data-sdi="min" data-day="${day}" value="${e.min ?? ""}"></label><label>Passos<input id="sd_passos" type="number" data-sdi="passos" data-day="${day}" value="${e.passos ?? ""}"></label><label>Peso (kg)<input id="sd_peso" type="number" step="0.1" data-sdi="peso" data-day="${day}" value="${e.peso ?? ""}"></label></div>
      <label class="full lbl">Nota rápida do dia<textarea id="sd_nota" data-sdi="nota" data-day="${day}" placeholder="Para algo mais longo, use o diário.">${esc(e.nota || "")}</textarea></label>
      <div class="flbl">O resto do dia</div><div class="cxs">${ctxChips(dc)}</div><div class="row"><button type="button" class="btn sm" data-dnewday="${day}">${ic("pen")}Escrever no diário sobre ${day === TODAY ? "hoje" : "este dia"}</button></div>`)}
    ${panel("Últimos registros", `<div class="hscroll"><table class="dt"><thead><tr><th>Dia</th><th class="num">Sono</th><th class="num">Humor</th><th class="num">Energia</th><th class="num">Estresse</th><th>Treino</th><th class="num opt">Passos</th><th class="num opt">Peso</th></tr></thead><tbody>${last.map(([d, x]) => `<tr class="click${d === day ? " sel" : ""}" data-ckday="${d}" tabindex="0"><td>${fmtD(d)} <span class="muted">${DOWS[parse(d).getDay()]}</span></td><td class="num">${x.sono ?? ""}</td><td class="num">${x.humor ?? ""}</td><td class="num">${x.energia ?? ""}</td><td class="num">${x.estresse ?? ""}</td><td>${esc(x.treino || "")}${x.min ? ` · ${x.min}′` : ""}</td><td class="num opt">${x.passos ? num(x.passos, 0) : ""}</td><td class="num opt">${x.peso ?? ""}</td></tr>`).join("") || `<tr><td colspan="8" class="empty">Faça seu primeiro check-in ao lado.</td></tr>`}</tbody></table></div>`)}</div>`;
}

/* ---------------------------------------------------------------- Hábitos: marcar */
function pHabMarcar(R) {
  const days = []; for (let k = 13; k >= 0; k--) days.push(addDays(TODAY, -k));
  return `${kpiRow([kmini(acol("Saúde física"), "% da meta (média)", pct(R.habMeta), mlabel(R.mk), R.habMeta == null ? "" : R.habMeta >= .9 ? "good" : "warn"), kmini(acol("Finanças"), "Feitos no mês", sum(R.hab.map(h => h.feitos)), plural(R.hab.length, "hábito", "hábitos")), kmini(acol("Família"), "Maior sequência", R.hab.length ? Math.max(...R.hab.map(h => h.streak)) + " dias" : "–", R.hab.length ? esc([...R.hab].sort((a, b) => b.streak - a.streak)[0].nome) : ""), kmini("var(--crit)", "Abaixo da meta", R.hab.filter(h => h.st === "crit").length, "menos de 60% da meta", R.hab.some(h => h.st === "crit") ? "crit" : "good")])}
    ${panel("Últimas 2 semanas <small>toque para marcar</small>", `<div class="hscroll"><div class="hgrid" style="grid-template-columns:minmax(150px,1.4fr) repeat(14,minmax(26px,1fr)) 70px"><div></div>${days.map(d => `<div class="hd${d === TODAY ? " today" : ""}">${DOWS[parse(d).getDay()].slice(0, 1)}<br>${d.slice(8)}</div>`).join("")}<div class="hd">mês</div>
      ${R.hab.map(h => `<button type="button" class="hname" data-edit="habitos" data-id="${h.id}"><b>${esc(h.nome)}</b><small>${esc(ashort(h.area || ""))} · ${h.meta}×/sem · seq. ${h.streak}</small></button>${days.map(d => `<button type="button" class="tick${S.marks[h.id + "|" + d] ? " on" : ""}" style="--c:${acol(h.area)}" data-mark="${h.id}|${d}" aria-label="${esc(h.nome)} em ${fmtD(d)}" aria-pressed="${!!S.marks[h.id + "|" + d]}"></button>`).join("")}<div>${h.pm == null ? "" : pill(h.st, pct(h.pm))}</div>`).join("")}</div></div>${R.hab.length ? "" : `<div class="empty">Crie até 10 hábitos, cada um ligado a uma área da vida.</div>`}`, { act: addBtn("habitos", "Novo hábito") })}
    ${panel("Cumprimento por dia · 28 dias", strip(R.days28, "hab", "seq"))}`;
}

/* ---------------------------------------------------------------- Crescimento: aprendizado, lazer */
function pAprend(R) {
  const est = [...S.estudo].sort((a, b) => b.data.localeCompare(a.data)), horas = t => sum(S.estudo.filter(e => e.item === t).map(e => e.horas)), and = S.aprend.filter(a => a.status === "Em andamento").length;
  return `${kpiRow([kmini(acol("Aprendizado"), "Estudo no mês", num(R.horasEst) + " h", `meta ${S.cfg.metaEstudo} h/mês`), kmini(acol("Propósito & espiritualidade"), "Livros no ano", R.livros, `meta ${S.cfg.metaLivros}`), kmini(acol("Carreira"), "Em andamento", and, and > 3 ? "muitos ao mesmo tempo dispersam" : "foco saudável", and > 3 ? "warn" : "good"), kmini(acol("Saúde mental"), "Sessões no mês", S.estudo.filter(e => mkey(e.data) === R.mk).length, mlabel(R.mk))])}
    <div class="g2c">${panel("O que estou aprendendo", table("aprend", [...S.aprend].sort((a, b) => (a.status !== "Em andamento") - (b.status !== "Em andamento")), [["Título", a => `<b>${esc(a.titulo)}</b><div class="muted small">${esc(a.tipo)} · ${esc(ashort(a.area || ""))}</div>`], ["Status", a => esc(a.status)], ["Progresso", a => { const p = a.status === "Concluído" ? 1 : +a.total ? clamp(+a.atual / +a.total) : 0; return `<div class="pbar"><span>${pct(p)}</span><div class="bt"><i style="width:${p * 100}%;background:${acol(a.area || "Aprendizado")}"></i></div></div>`; }], ["Horas", a => num(horas(a.titulo)), "num"]]), { act: addBtn("aprend", "Novo item") })}
    ${panel("Sessões de estudo", table("estudo", est, [["Dia", e => fmtD(e.data), "num"], ["Assunto", e => esc(e.item)], ["Horas", e => num(+e.horas), "num"]], { limit: 14 }), { act: addBtn("estudo", "Registrar") })}</div>`;
}
function pLazer(R) {
  return `<div class="banner">${ic("palette")}<span>Leitura, filmes, jogos, viagens, café, aviação, estudos e o lado existencial, cada um com um mentor, ficam na aba <b>Lazer</b>; o tempo que você registra lá entra aqui.</span><a class="btn sm primary" href="#lazer">Abrir o Lazer</a></div>${kpiRow([kmini(acol("Lazer & criatividade"), "Horas no mês", num(R.horasLaz) + " h", `meta ${Math.round(S.cfg.metaLazer * R.DR / 7)} h até agora`), kmini(acol("Amizades & social"), "Atividades", R.lazN, mlabel(R.mk)), kmini(acol("Saúde mental"), "Satisfação", R.lazSat == null ? "–" : num(R.lazSat) + "/5", "quanto recarregou"), kmini(acol("Finanças"), "Gasto com lazer", eur(R.lazCusto), R.horasLaz ? `${eur(R.lazCusto / R.horasLaz)} por hora` : "")])}
    <div class="g2c">${panel("Registro de lazer", table("lazer", [...S.lazer].sort((a, b) => b.data.localeCompare(a.data)), [["Dia", l => fmtD(l.data), "num"], ["Atividade", l => `<b>${esc(l.atividade)}</b>`], ["Categoria", l => esc(l.cat), "opt"], ["Horas", l => num(+l.horas), "num"], ["Satisfação", l => `<span class="stars">${"★".repeat(+l.sat || 0)}</span>`]], { limit: 16 }), { act: addBtn("lazer", "Registrar") })}
    ${panel("Lista de sonhos", table("sonhos", S.sonhos, [["Sonho", s => s.status === "Realizado" ? `<s class="muted">${esc(s.sonho)}</s>` : `<b>${esc(s.sonho)}</b>`], ["Status", s => pill(s.status === "Realizado" ? "good" : s.status === "Agendado" ? "warn" : "none", s.status)], ["Custo", s => s.custo ? eur(+s.custo) : "", "num opt"]]), { act: addBtn("sonhos", "Novo") })}</div>`;
}

/* ---------------------------------------------------------------- Relações: pessoas e contatos */
function pPessoas(R) {
  return `${kpiRow([kmini(acol("Amizades & social"), "Pessoas", S.pessoas.length, `família ${S.pessoas.filter(p => p.relacao === "Família").length} · amigos ${S.pessoas.filter(p => p.relacao === "Amizade").length}`), kmini("var(--good)", "Em dia", pct(R.relEmDia), "dentro da frequência desejada", R.relEmDia == null ? "" : R.relEmDia >= .8 ? "good" : "warn"), kmini("var(--crit)", "Atrasados", R.relAtras, R.relAtras ? "veja a lista" : "ninguém esquecido", R.relAtras ? "crit" : "good"), kmini(acol("Amor & parceria"), "Contatos no mês", R.contMes.length, `qualidade média ${num(avg(R.contMes.map(c => c.qual)))}/5`)])}
    ${panel("Pessoas <small>toque no nome para abrir a ficha</small>", `<div class="pgrid">${[...R.pes].sort((a, b) => b.ratio - a.ratio).map(p => { const st = diaryStats().people[p.nome]; return `<div class="pcard" style="--c:${acol(relArea(p.relacao))}"><button type="button" class="pc-h" data-ent="p|${esc(p.nome)}"><span class="pav">${esc(p.nome.replace(/[^\p{L}]/gu, "").slice(0, 2).toUpperCase() || "?")}</span><span><b>${esc(p.nome)}</b><small>${esc(p.relacao)} · a cada ${p.freq || "–"} dias</small></span></button><div class="pc-b">${pill(p.st, p.txt)}<span class="muted small">${p.ult ? `último ${relDay(p.ult)}` : "sem contato"}${st ? ` · ${plural(st.n, "menção", "menções")}` : ""}${p.prox ? ` · aniversário ${anivDM(p.aniv)}${p.faltam <= 30 ? ` (${relDay(p.prox)})` : ""}` : ""}</span></div><div class="pc-a"><button type="button" class="btn sm" data-quickcont="${esc(p.nome)}">${ic("check")}Falei hoje</button><button type="button" class="vb" data-edit="pessoas" data-id="${p.id}" aria-label="Editar">${ic("edit")}</button></div></div>`; }).join("") || `<div class="empty">Cadastre as pessoas que importam e com que frequência quer falar com cada uma.</div>`}</div>`, { act: addBtn("pessoas", "Nova pessoa") })}`;
}
function pContatos(R) {
  return `${panel("Contatos registrados", table("contatos", [...S.contatos].sort((a, b) => b.data.localeCompare(a.data)), [["Dia", c => fmtD(c.data), "num"], ["Pessoa", c => `<button type="button" class="lnk" data-ent="p|${esc(c.pessoa)}">${esc(c.pessoa)}</button>`], ["Tipo", c => esc(c.tipo)], ["Qualidade", c => c.qual ? `${c.qual}/5` : "", "num"], ["Minutos", c => c.min || "", "num opt"]], { limit: 40 }), { act: addBtn("contatos", "Registrar contato") })}`;
}


/* ---------------------------------------------------------------- lançamento e tarefa rápidos */
function quickLanc(v) {
  v = v.trim(); if (!v) return; let tipo = "Despesa"; if (v.startsWith("+")) { tipo = "Receita"; v = v.slice(1).trim(); } else if (v.startsWith(">")) { tipo = "Aporte"; v = v.slice(1).trim(); }
  const r = moneyCmd(tipo, v, { date: TODAY, area: "", humor: null }); if (!r.ok) { toast(r.err); return; }
  r.apply(); touch("lanc", { label: r.txt }); undoToast("Lançado: " + r.txt);
}
function quickTask(v) {
  v = v.trim(); if (!v) return; const r = CMD.tarefa.p(v, { date: TODAY, area: "", humor: null }); if (!r.ok) { toast(r.err); return; }
  r.apply(); touch("tarefas", { label: "Tarefa criada" }); undoToast(r.txt);
}
function quickHint(id, v) {
  const el = $("#" + id + "_h"); if (!el) return;
  if (!v.trim()) { el.className = "qhint"; el.textContent = el.dataset.def || el.textContent; return; }
  el.dataset.def ||= el.textContent;
  let r; if (id === "ql_in") { let t = v.trim(), tipo = "Despesa"; if (t.startsWith("+")) { tipo = "Receita"; t = t.slice(1); } else if (t.startsWith(">")) { tipo = "Aporte"; t = t.slice(1); } r = moneyCmd(tipo, t.trim(), { date: TODAY }); } else r = CMD.tarefa.p(v.trim(), { date: TODAY, area: "" });
  el.className = "qhint " + (r.ok ? "ok" : "bad"); el.textContent = r.ok ? "Vai registrar: " + r.txt : r.err;
}
