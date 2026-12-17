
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

/* ---------------------------------------------------------------- Finanças: saldo das contas
   O usuário informa o saldo de uma conta no fim de um dia (Ajustes › saldos = { conta: { v, d } }). Saldo atual = esse valor
   + receitas − despesas − aportes lançados nessa conta depois desse dia, até hoje. Lançamento com data futura fica como previsto. */
const sldMap = () => S.cfg.saldos && typeof S.cfg.saldos === "object" && !Array.isArray(S.cfg.saldos) ? S.cfg.saldos : {};
function contaSaldo(conta) {
  const a = sldMap()[conta]; if (!a || !/^\d{4}-\d{2}-\d{2}$/.test(a.d || "") || isNaN(+a.v)) return null;
  const s = { conta, ini: +a.v, d: a.d, mov: 0, ag: 0, itens: [], prev: [] };
  for (const l of S.lanc) { if (l.conta !== conta || !l.data || l.data <= a.d) continue; const v = (+l.valor || 0) * (l.tipo === "Receita" ? 1 : -1);
    if (l.data > TODAY) { s.ag += v; s.prev.push(l); } else { s.mov += v; s.itens.push(l); } }
  s.atual = s.ini + s.mov; return s;
}
function sldPanel() {
  const rows = Object.keys(sldMap()).map(contaSaldo).filter(Boolean), sel = rows[0]?.conta || CONTAS[0];
  const li = l => `<div class="osli"><span class="mono">${fmtD(l.data).slice(0, 5)}</span><span>${esc(l.desc || "(sem descrição)")}<small>${esc(l.cat || "")}</small></span><em>${l.tipo === "Receita" ? "+" : "−"}${eur(+l.valor || 0, 2)}</em>${l.data > TODAY ? pill("warn", "previsto") : "<i></i>"}</div>`;
  const lista = rows.length ? `<div class="sldl">${rows.map(s => `<div class="sldr" data-sld="${esc(s.conta)}"><div class="sldh"><span><b>${esc(s.conta)}</b><small>${eur(s.ini, 2)} no fim de ${fmtDY(s.d)} · ${s.itens.length ? `${s.mov < 0 ? "−" : "+"}${eur(Math.abs(s.mov), 2)} em ${plural(s.itens.length, "lançamento", "lançamentos")} desde então` : "nada lançado desde então"}${s.prev.length ? ` · previsto ${eur(s.atual + s.ag, 2)}` : ""}</small></span><em class="sldv${s.atual < 0 ? " st-crit" : ""}">${eur(s.atual, 2)}</em><button type="button" class="vb" data-act="sldrm" data-conta="${esc(s.conta)}" aria-label="Tirar o saldo de ${esc(s.conta)}">${ic("x")}</button></div>${s.itens.length + s.prev.length ? `<details class="sldd"><summary>Lançamentos desde ${fmtD(s.d).slice(0, 5)}</summary>${[...s.itens, ...s.prev].sort((a, b) => a.data.localeCompare(b.data)).map(li).join("")}</details>` : ""}</div>`).join("")}</div>`
    : `<div class="empty">Nenhum saldo informado ainda.</div>`;
  const form = `<div class="form f3 sldf"><label>Conta<select id="sld_conta">${CONTAS.map(c => `<option${c === sel ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></label><label>Saldo<input id="sld_v" type="text" inputmode="decimal" placeholder="0,00"></label><label>No fim do dia<input id="sld_d" type="date" value="${TODAY}"></label><button type="button" class="btn sm" data-act="sldset">Informar saldo</button></div>`;
  return panel(`${ic("coins")}Saldo das contas`, `${lista}${form}<p class="hint">Informe o saldo que o banco ou o app mostra. Daí em diante ele muda sozinho com os lançamentos dessa conta: despesas e aportes tiram, receitas somam.</p>`);
}
function sldClick(t) {
  const a = t.dataset.act;
  if (a === "sldset") { const conta = $("#sld_conta")?.value, v = parseNum($("#sld_v")?.value), d = $("#sld_d")?.value || TODAY;
    if (!conta || v == null || isNaN(v)) { toast("Informe o saldo da conta."); $("#sld_v")?.focus(); return true; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { toast("Data inválida."); return true; }
    S.cfg.saldos = { ...sldMap(), [conta]: { v: Math.round(v * 100) / 100, d } }; touch("cfg", { label: "Saldo da conta" }); toast(`Saldo de ${conta}: ${eur(v, 2)} no fim de ${fmtDY(d)}`); return true; }
  if (a === "sldrm" && t.dataset.conta) { const m = { ...sldMap() }; delete m[t.dataset.conta]; S.cfg.saldos = m; touch("cfg", { label: "Saldo da conta" }); return true; }
  return false;
}

/* ---------------------------------------------------------------- Finanças: gastos por conta até hoje, na semana e no mês
   Só despesas (receitas e aportes fora). Semana = segunda desta semana até hoje (pode começar no mês anterior); mês = dia 1
   até hoje; data futura do mês fica como agendado. "Até" = data do último lançamento da conta (qualquer tipo), até hoje. */
function contaGastos() {
  const ws = weekStart(TODAY), m0 = mkey(TODAY) + "-01", by = {};
  for (const l of S.lanc) { if (!l.data) continue; const c = l.conta || "(sem conta)", o = by[c] ||= { conta: c, sem: 0, mes: 0, ag: 0, nAg: 0, ult: "", itens: [] }, v = +l.valor || 0;
    if (l.data <= TODAY && l.data > o.ult) o.ult = l.data;
    if (l.tipo !== "Despesa") continue;
    if (l.data > TODAY) { if (mkey(l.data) === mkey(TODAY)) { o.ag += v; o.nAg++; } continue; }
    const noMes = l.data >= m0, naSem = l.data >= ws; if (noMes) o.mes += v; if (naSem) o.sem += v; if (noMes || naSem) o.itens.push(l); }
  return Object.values(by).filter(o => o.itens.length || o.nAg).sort((a, b) => b.mes - a.mes || b.sem - a.sem || a.conta.localeCompare(b.conta));
}
function gpcPanel() {
  const rows = contaGastos(), ws = weekStart(TODAY), m0 = mkey(TODAY) + "-01", ult = rows.reduce((m, o) => o.ult > m ? o.ult : m, ""), d5 = s => fmtD(s).slice(0, 5);
  const tit = `${ic("coins")}Gastos por conta até hoje <small>${ult ? `dados até ${d5(ult)}` : ""}</small>`;
  if (!rows.length) return panel(tit, `<div class="empty">Nenhuma despesa nesta semana nem neste mês.</div>`);
  const T = rows.reduce((t, o) => ({ sem: t.sem + o.sem, mes: t.mes + o.mes, ag: t.ag + o.ag }), { sem: 0, mes: 0, ag: 0 });
  const tab = `<div class="hscroll"><table class="ostb gct"><thead><tr><th>Conta</th><th class="n">Semana<small>${d5(ws)} → hoje</small></th><th class="n">Mês<small>${d5(m0)} → hoje</small></th></tr></thead><tbody>${rows.map(o => `<tr data-gc="${esc(o.conta)}"><td><b>${esc(o.conta)}</b><small>${o.ult ? `lançado até ${d5(o.ult)}` : ""}${o.nAg ? ` · + ${eur(o.ag, 2)} agendado` : ""}</small></td><td class="n">${eur(o.sem, 2)}</td><td class="n">${eur(o.mes, 2)}</td></tr>`).join("")}<tr class="ostot"><td>Total${T.ag > 0.005 ? `<small>+ ${eur(T.ag, 2)} agendado no mês</small>` : ""}</td><td class="n">${eur(T.sem, 2)}</td><td class="n">${eur(T.mes, 2)}</td></tr></tbody></table></div>`;
  const li = l => `<div class="osli"><span class="mono">${esc(DOWS[parse(l.data).getDay()])} ${d5(l.data)}</span><span>${esc(l.desc || "(sem descrição)")}<small>${esc(l.cat || "")}${l.data >= ws ? " · semana" : ""}${l.data < m0 ? " · mês anterior" : ""}</small></span><em>${eur(+l.valor || 0, 2)}</em><i></i></div>`;
  const lst = `<details class="gcd"><summary>Lançamentos que entram nas somas</summary>${rows.filter(o => o.itens.length).map(o => `<div class="osgl"><div class="osgh"><b>${esc(o.conta)}</b><span>semana ${eur(o.sem, 2)} · mês ${eur(o.mes, 2)}</span></div>${o.itens.slice().sort((a, b) => b.data.localeCompare(a.data) || (+b.valor || 0) - (+a.valor || 0)).map(li).join("")}</div>`).join("")}</details>`;
  return panel(tit, `${tab}${lst}<p class="hint">Só despesas, com data até hoje. Semana de segunda a hoje; mês do dia 1 a hoje. Muda sozinho a cada lançamento.</p>`);
}

/* ---------------------------------------------------------------- Finanças: lançamentos e orçamento */
function pLanc(R) {
  const F = R.fin, q = norm(LF.q), lm = R.lm.filter(l => (!LF.tipo || l.tipo === LF.tipo) && (!LF.cat || l.cat === LF.cat) && (!q || norm(l.desc + " " + l.cat).includes(q))).sort((a, b) => b.data.localeCompare(a.data));
  const cats = [...new Set(R.lm.map(l => l.cat))].sort();
  return `${kpiRow([kmini(acol("Finanças"), "Receitas", eur(F.rec), mlabel(R.mk)), kmini(GCOL["Estilo de vida"], "Despesas", eur(F.desp), R.orcTot ? `${pct(F.desp / R.orcTot)} do orçamento` : "orçamento não definido", R.orcTot ? (F.desp > R.orcTot ? "crit" : "good") : ""), kmini("var(--accent)", "Resultado", eur(F.res), `aportes ${eur(F.apo)} · caixa ${eur(F.res - F.apo)}`, F.res >= 0 ? "good" : "crit"), kmini(GCOL["Poupança"], "Taxa de poupança", pct(F.taxa), `meta ${pct(S.cfg.metaPoup)}`, F.taxa == null ? "" : F.taxa >= S.cfg.metaPoup ? "good" : "warn")])}
    ${gpcPanel()}
    <div class="g2c sldg">${panel("Lançar rápido", quickBox("ql_in", "Ex.: 12,50 Almoço  ·  +2450 Salário  ·  >200 Reserva de emergência", "qlanc", "Valor e descrição. A categoria é sugerida pelo seu histórico e pelas regras. Use + para receita, > para aporte e @ para a conta (ex.: 32 Ha Er @buoni). A data é hoje."))}${sldPanel()}</div>
    ${panel(`Lançamentos de ${mlabel(R.mk)} <small>${plural(lm.length, "lançamento", "lançamentos")}</small>`, `<div class="filters"><div class="dsearch">${ic("search")}<input id="lf_q" type="search" placeholder="Filtrar" value="${esc(LF.q)}" aria-label="Filtrar lançamentos"></div><div class="segs">${[["", "Todos"], ["Despesa", "Despesas"], ["Receita", "Receitas"], ["Aporte", "Aportes"]].map(([k, l]) => `<button type="button" class="seg" data-lft="${k}" aria-pressed="${LF.tipo === k}">${l}</button>`).join("")}</div><select id="lf_cat" aria-label="Categoria"><option value="">Todas as categorias</option>${cats.map(c => `<option${LF.cat === c ? " selected" : ""}>${esc(c)}</option>`).join("")}</select><a class="lnk" href="#integ">Importar extrato (CSV)</a></div>
      ${table("lanc", lm, [["Data", l => fmtD(l.data), "num"], ["Tipo", l => `<span class="tipo t-${slug(l.tipo)}">${esc(l.tipo)}</span>`], ["Categoria", l => l.tipo === "Despesa" ? `<span class="gtag" style="--c:${GCOL[CAT_DESP[l.cat] || "Estilo de vida"]}">${esc(l.cat)}</span>` : esc(l.cat)], ["Descrição", l => esc(l.desc) + (l.origem ? ` <span class="chip xs">${esc(l.origem)}</span>` : "")], ["Conta", l => esc(l.conta || ""), "opt"], ["Valor", l => `<span class="${l.tipo === "Receita" ? "st-good" : ""}">${eur(+l.valor, 2)}</span>`, "num"]], { empty: "Nenhum lançamento neste mês." })}`, { act: addBtn("lanc", "Novo lançamento") })}`;
}
/* ---------------------------------------------------------------- Finanças: orçamento semanal, planejado × executado
   Semanas de segunda a domingo; a semana é do mês em que cai a quinta-feira dela, então o mês tem 4 ou 5 semanas.
   Categorias semanais: planejado da semana = teto do mês (Orçamento & patrimônio) ÷ semanas do mês, igual em todas.
   Categorias mensais (aluguel, contas, assinaturas, transferências: Ajustes › osemMensais; sem escolha, as OSEM_FIXAS)
   não se dividem por semana: o teto do mês contra o gasto do mês do calendário.
   Executado = lançamentos de despesa (todas as contas e cartões; receitas e aportes fora). Data depois de hoje = agendado.
   Renda do plano = salário líquido + buono pasto × dias úteis do mês (seg–sex, sem feriados da Itália e San Giovanni em Torino).
   Ajustes › osemDesde (AAAA-MM) marca o mês em que o plano começou: antes dele não há o que comparar. */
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
const osemMensais = () => Array.isArray(S.cfg.osemMensais) ? S.cfg.osemMensais.filter(c => typeof c === "string") : [...OSEM_FIXAS];
const osemDesde = () => /^\d{4}-\d{2}$/.test(S.cfg.osemDesde || "") ? S.cfg.osemDesde : "";
const osemCompara = mk => !osemDesde() || mk >= osemDesde();
const osemMesDe = ini => addDays(ini, 3).slice(0, 7);
function osemSemanas(mk) { const out = []; let s = weekStart(`${mk}-01`); if (osemMesDe(s) !== mk) s = addDays(s, 7); while (osemMesDe(s) === mk) { out.push(s); s = addDays(s, 7); } return out; }
const osemOrdem = () => [...Object.keys(CAT_DESP), ...Object.keys(S.orc || {}).filter(c => !(c in CAT_DESP))].filter(c => +S.orc?.[c] > 0);
/* plano da semana: teto do mês ÷ semanas do mês, nas categorias semanais */
function osemCalc(ini = osemIni()) {
  const fim = addDays(ini, 6), mk = osemMesDe(ini), n = osemSemanas(mk).length, MEN = osemMensais(), P = osemPlanoMes(mk);
  const cats = osemOrdem().filter(c => !MEN.includes(c)).map(c => ({ cat: c, mes: +S.orc[c], sem: +S.orc[c] / n }));
  const dias = Array.from({ length: 7 }, (_, i) => addDays(ini, i)), uteis = dias.filter(osemUtil).length, contas = [];
  for (const c of S.contasCasa || []) for (const d of contaOcorr(c, ini, fim)) contas.push({ d, nome: c.conta, cat: /aluguel|condom/i.test(c.cat || "") ? "Moradia" : "Contas da casa", valor: +c.valor || 0, pago: contaPaga(c, d) });
  for (const a of S.assin || []) { const dia = Math.round(+a.dia); if (a.periodo !== "Mensal" || !(dia >= 1 && dia <= 31)) continue; for (const d of dias) if (+d.slice(8) === Math.min(dia, dim(d.slice(0, 7)))) contas.push({ d, nome: a.servico, cat: "Assinaturas", valor: +a.valor || 0, pago: null }); }
  contas.sort((x, y) => x.d.localeCompare(y.d));
  return { ini, fim, mk, n, cats, total: sum(cats.map(c => c.sem)), contas, uteis, buoni: uteis * (osemNum(S.cfg.buonoDia) || 0), poupSem: P.poup == null ? null : P.poup / n, P };
}
/* executado entre duas datas, só das semanais (ou só das mensais): real = até hoje, agendado = data futura */
function osemExec(ini, fim, mensais = false) {
  const cat = {}, MEN = osemMensais(); let real = 0, ag = 0;
  for (const l of S.lanc) {
    if (!l.data || l.data < ini || l.data > fim || l.tipo === "Receita" || l.tipo === "Aporte" || MEN.includes(l.cat) !== mensais) continue;
    const v = +l.valor || 0, o = cat[l.cat] || (cat[l.cat] = { real: 0, ag: 0, itens: [] });
    if (l.data > TODAY) { o.ag += v; ag += v; } else { o.real += v; real += v; }
    o.itens.push(l);
  }
  return { cat, real, ag };
}
const osemExecMes = mk => osemExec(`${mk}-01`, `${mk}-${pad(dim(mk))}`, true);
const osemSt = (real, plan, ritmo = 1) => !plan ? (real > 0.005 ? "crit" : "none") : real > plan + 0.005 ? "crit" : real / plan > ritmo + .15 ? "warn" : "good";
const osemSobra = v => `<span class="${v < -0.005 ? "st-crit" : "st-good"}">${v < -0.005 ? "−" : "+"}${eur(Math.abs(v), 2)}</span>`;
/* os lançamentos que alimentam cada categoria, agrupados, com o subtotal que vai para o quadro (para conferir) */
function osemLista(cat, vazio) {
  const ordem = osemOrdem(), cs = [...ordem.filter(c => cat[c]?.itens.length), ...Object.keys(cat).filter(c => !ordem.includes(c) && cat[c].itens.length)];
  if (!cs.length) return `<div class="empty">${vazio}</div>`;
  return cs.map(c => { const o = cat[c];
    return `<div class="osgl"><div class="osgh"><b>${esc(c)}</b><span>${eur(o.real, 2)}${o.ag > 0.005 ? ` + ${eur(o.ag, 2)} agendado` : ""}</span></div>${o.itens.slice().sort((a, b) => a.data.localeCompare(b.data) || (+b.valor || 0) - (+a.valor || 0)).map(l => `<div class="osli"><span class="mono">${esc(DOWS[parse(l.data).getDay()])} ${fmtD(l.data).slice(0, 5)}</span><span>${esc(l.desc || "(sem descrição)")}<small>${esc(l.conta || "")}${l.origem ? ` · ${esc(l.origem)}` : ""}</small></span><em>${eur(+l.valor || 0, 2)}</em>${l.data > TODAY ? pill("warn", "agendado") : "<i></i>"}</div>`).join("")}</div>`; }).join("");
}
/* quadro do mês: semanais (uma coluna por semana) e mensais (só o mês) */
function osemMatriz(mk, semAtual) {
  const SM = osemSemanas(mk), n = SM.length, MEN = osemMensais(), X = SM.map(s => ({ s, E: osemExec(s, addDays(s, 6)), fut: s > TODAY }));
  const semCats = [...osemOrdem().filter(c => !MEN.includes(c)), ...[...new Set(X.flatMap(x => Object.keys(x.E.cat)))].filter(c => !(+S.orc?.[c] > 0))];
  const EM = osemExecMes(mk), menCats = [...osemOrdem().filter(c => MEN.includes(c)), ...Object.keys(EM.cat).filter(c => !(+S.orc?.[c] > 0))];
  const cel = (p, e, a, fut, on, cls = "") => `<td class="n${on ? " on" : ""}${cls}">${fut && a < 0.005 ? `<b class="muted">–</b>` : `<b class="${e > p + 0.005 ? "st-crit" : "st-good"}">${eur(e, 2)}</b>`}${a > 0.005 ? `<small>+ ${eur(a, 2)} agend.</small>` : ""}<small>de ${eur(p, 2)}</small></td>`;
  const pc = c => (+S.orc?.[c] || 0) / n, ex = (x, c) => x.E.cat[c]?.real || 0, ag = (x, c) => x.E.cat[c]?.ag || 0;
  const linha = (nome, p, fe, fa, cls = "") => `<tr class="${cls}"><td>${nome}</td>${X.map(x => cel(p, fe(x), fa(x), x.fut, x.s === semAtual)).join("")}${cel(p * n, sum(X.map(fe)), sum(X.map(fa)), false, false, " osmes")}</tr>`;
  const vazio = `<td colspan="${n}" class="osmvz"><small>mensal, não se divide por semana</small></td>`;
  const tsP = sum(semCats.map(c => +S.orc?.[c] || 0)), tsE = sum(X.map(x => x.E.real)), tsA = sum(X.map(x => x.E.ag)), tmP = sum(menCats.map(c => +S.orc?.[c] || 0));
  const semanais = semCats.length ? `<tr class="osgrp"><td colspan="${n + 2}">Semanais · teto do mês ÷ ${n} semanas</td></tr>${semCats.map(c => linha(esc(c), pc(c), x => ex(x, c), x => ag(x, c))).join("")}${linha("Total semanal", tsP / n, x => x.E.real, x => x.E.ag, "ossub")}` : "";
  const mensais = menCats.length ? `<tr class="osgrp"><td colspan="${n + 2}">Mensais · teto do mês inteiro</td></tr>${menCats.map(c => `<tr><td>${esc(c)}</td>${vazio}${cel(+S.orc?.[c] || 0, EM.cat[c]?.real || 0, EM.cat[c]?.ag || 0, false, false, " osmes")}</tr>`).join("")}<tr class="ossub"><td>Total mensal</td>${vazio}${cel(tmP, EM.real, EM.ag, false, false, " osmes")}</tr>` : "";
  return `<div class="hscroll"><table class="ostb osmx"><thead><tr><th>Categoria</th>${X.map(x => `<th class="n${x.s === semAtual ? " on" : ""}"><button type="button" class="lnk" data-act="osemgo" data-sem="${x.s}" title="Abrir esta semana">${fmtD(x.s).slice(0, 5)}–${fmtD(addDays(x.s, 6)).slice(0, 5)}</button></th>`).join("")}<th class="n osmes">${mabbr(mk)} inteiro</th></tr></thead>
    <tbody>${semanais}${mensais}<tr class="ostot"><td>Total do mês</td><td colspan="${n}"></td>${cel(tsP + tmP, tsE + EM.real, tsA + EM.ag, false, false, " osmes")}</tr></tbody></table></div>
    <p class="muted small">${mlabel(mk)} tem ${n} semanas (${fmtD(SM[0])} a ${fmtD(addDays(SM[n - 1], 6))}): a semana conta para o mês em que cai a quinta-feira dela. Semanais: o teto do mês dividido pelas ${n} semanas, igual em todas, contra o gasto de cada semana. Mensais: o teto contra o gasto de ${mlabel(mk).toLowerCase()}. Em cada célula, o executado em cima (verde dentro, vermelho acima) e o planejado embaixo; clique na data para abrir a semana.</p>`;
}
function pFinSemana() {
  const W = osemCalc(), mk = W.mk, P = W.P, cmp = osemCompara(mk), E = osemExec(W.ini, W.fim), EM = osemExecMes(mk), fut = W.ini > TODAY;
  const ritmo = W.fim <= TODAY ? 1 : fut ? 0 : (diff(TODAY, W.ini) + 1) / 7, MEN = osemMensais(), tmP = sum(osemOrdem().filter(c => MEN.includes(c)).map(c => +S.orc[c]));
  const rows = [...W.cats, ...Object.keys(E.cat).filter(c => !W.cats.some(v => v.cat === c)).map(c => ({ cat: c, mes: 0, sem: 0 }))];
  const linhaX = v => { const x = E.cat[v.cat] || { real: 0, ag: 0 }, st = osemSt(x.real, v.sem, ritmo);
    return `<tr><td>${esc(v.cat)}<small>${v.mes ? `${eur(v.mes, 2)} no mês ÷ ${W.n} semanas` : "sem teto no plano"}${x.ag > 0.005 ? ` · + ${eur(x.ag, 2)} agendado` : ""}</small>${cmp ? `<div class="bt osbt"><i class="${fut ? "none" : st}" style="width:${v.sem ? clamp(x.real / v.sem) * 100 : x.real > 0 ? 100 : 0}%"></i><u style="left:${ritmo * 100}%"></u></div>` : ""}</td><td class="n">${eur(v.sem, 2)}</td>${cmp ? `<td class="n"><b class="${fut ? "" : `st-${st}`}">${fut ? "–" : eur(x.real, 2)}</b></td><td class="n">${fut ? "–" : osemSobra(v.sem - x.real)}</td>` : ""}</tr>`; };
  const tabSem = `<div class="hscroll"><table class="ostb oswk"><thead><tr><th>Categoria</th><th class="n">Planejado</th>${cmp ? `<th class="n">Executado</th><th class="n">Sobra</th>` : ""}</tr></thead><tbody>${rows.map(linhaX).join("")}<tr class="ostot"><td>Total</td><td class="n">${eur(W.total, 2)}</td>${cmp ? `<td class="n"><b>${fut ? "–" : eur(E.real, 2)}</b></td><td class="n">${fut ? "–" : osemSobra(W.total - E.real)}</td>` : ""}</tr></tbody></table></div>`;
  const conta = c => `<div class="osc"><span class="mono">${esc(DOWS[parse(c.d).getDay()])} ${fmtD(c.d)}</span><span><b>${esc(c.nome)}</b><small>${esc(c.cat)}</small></span><em>${eur(c.valor, 2)}</em>${c.pago === true ? pill("good", "paga") : c.pago === false ? pill(c.d < TODAY ? "crit" : "warn", c.d < TODAY ? "não marcada" : "a pagar") : pill("none", "cobrança automática")}</div>`;
  const prox = Array.from({ length: 6 }, (_, k) => osemCalc(addDays(W.ini, 7 * k)));
  const meses = [0, 1, 2, 3].map(i => addMonth(mk, i));
  return `<div class="osnav"><button type="button" class="btn sm" data-act="osemprev" aria-label="Semana anterior">‹ Anterior</button><b>${osemSub()}</b>${OSEM_OFF ? `<button type="button" class="btn sm ghost" data-act="osemhoje">Esta semana</button>` : ""}<button type="button" class="btn sm" data-act="osemnext" aria-label="Próxima semana">Próxima ›</button></div>
    ${kpiRow([kmini("var(--a-fin)", "Planejado da semana", eur(W.total, 2), `categorias semanais · ${mlabel(mk)} ÷ ${W.n} semanas`),
      ...(cmp ? [kmini("var(--ink-2)", "Executado na semana", fut ? "–" : eur(E.real, 2), fut ? "semana ainda não começou" : `sobra ${W.total - E.real < -0.005 ? "−" : "+"}${eur(Math.abs(W.total - E.real), 2)}${E.ag > 0.005 ? ` · + ${eur(E.ag)} agendado` : ""}`, fut ? "" : E.real > W.total + 0.005 ? "crit" : "good"),
        kmini("var(--warn)", `Mensais de ${mabbr(mk).toLowerCase()}`, eur(EM.real, 2), `de ${eur(tmP, 2)}${EM.ag > 0.005 ? ` · + ${eur(EM.ag)} agendado` : ""}`, EM.real > tmP + 0.005 ? "crit" : "")] : []),
      kmini("var(--good)", "Poupança da semana", W.poupSem == null ? "–" : eur(W.poupSem, 2), W.poupSem == null ? "preencha o salário abaixo" : `${eur(P.poup, 2)} no mês ÷ ${W.n} semanas · ${pct(P.taxa, 1)}`, P.poup != null && P.poup < 0 ? "crit" : ""),
      kmini("var(--a-pro)", "Buoni pasto (Satispay)", eur(W.buoni, 2), `${plural(W.uteis, "dia útil", "dias úteis")} × ${eur(osemNum(S.cfg.buonoDia) || 0, 2)}`)])}
    ${gpcPanel()}
    ${panel(`${ic("gauge")}Planejado × executado por categoria · ${mlabel(mk)}`, cmp ? osemMatriz(mk, W.ini) : `<div class="empty">O plano começou em ${mlabel(osemDesde())}: antes disso não há planejado para comparar. Mude o mês em Planejamento, mais abaixo.</div>`)}
    <div class="g2c">
      ${panel(`${ic("coins")}Semana de ${fmtD(W.ini)} a ${fmtD(W.fim)} <small>categorias semanais</small>`, `${rows.length ? tabSem : `<div class="empty">Defina os tetos em Orçamento & patrimônio.</div>`}${cmp ? `<div class="oslanc"><b>Lançamentos que entraram nesta semana</b>${osemLista(E.cat, fut ? "A semana ainda não começou." : "Nenhuma despesa semanal lançada nesta semana.")}</div>` : ""}`)}
      ${panel(`${ic("target")}Planejamento de ${mlabel(mk)}`, `<div class="form f2"><label>Salário líquido do plano<input type="number" step="0.01" data-cfg="salarioPlano" value="${S.cfg.salarioPlano ?? ""}"></label><label>Buono pasto por dia útil<input type="number" step="0.01" data-cfg="buonoDia" value="${S.cfg.buonoDia ?? ""}"></label><label>Comparar com o executado desde<input type="month" data-cfg="osemDesde" value="${esc(osemDesde())}"></label></div>
        <div class="osmen"><span class="muted small">Mensais (não se dividem por semana):</span>${[...new Set([...osemOrdem(), ...MEN.filter(c => c in (S.orc || {}))])].map(c => `<label class="chk"><input type="checkbox" data-osemm="${esc(c)}"${MEN.includes(c) ? " checked" : ""}><span>${esc(c)}</span></label>`).join("")}</div>
        <div class="orct"><span>Salário líquido</span><b>${P.sal == null ? "–" : eur(P.sal, 2)}</b><span>Buoni pasto (Satispay) · ${plural(P.du, "dia útil", "dias úteis")} × ${eur(P.bd, 2)}</span><b>${eur(P.buoni, 2)}</b><span>Renda do mês</span><b>${P.renda == null ? "–" : eur(P.renda, 2)}</b><span>Total planejado</span><b>${eur(P.tot, 2)}</b><span>Poupança planejada</span><b class="${P.poup == null ? "" : P.poup < 0 ? "st-crit" : "st-good"}">${P.poup == null ? "–" : `${eur(P.poup, 2)} · ${pct(P.taxa, 1)}`}</b></div>
        <p class="muted small">Buoni nos próximos meses: ${meses.map(m => { const x = osemPlanoMes(m); return `${mabbr(m)} ${eur(x.buoni, 0)} (${x.du} dias)`; }).join(" · ")}. Férias e faltas reduzem o valor.</p>`)}
      ${cmp ? panel(`${ic("list")}Mensais de ${mlabel(mk).toLowerCase()} <small>${eur(EM.real, 2)} de ${eur(tmP, 2)}</small>`, `<div class="oslanc">${osemLista(EM.cat, "Nenhuma despesa mensal lançada neste mês.")}</div>`) : ""}
      ${W.contas.length ? panel(`${ic("cal")}Contas com data nesta semana <small>${eur(sum(W.contas.map(c => c.valor)), 2)}</small>`, W.contas.map(conta).join("")) : ""}
      ${panel(`${ic("week")}Próximas semanas`, `<div class="hscroll"><table class="ostb"><thead><tr><th>Semana</th><th class="n">Mês</th><th class="n">Planejado</th><th class="n">Poupança</th></tr></thead><tbody>${prox.map((x, k) => `<tr class="${k ? "" : "on"}"><td>${fmtD(x.ini)} a ${fmtD(x.fim)}${x.contas.length ? `<small>${esc(x.contas.map(c => c.nome).join(", "))}</small>` : ""}</td><td class="n">${mabbr(x.mk)} · ${x.n} sem.</td><td class="n"><b>${eur(x.total, 2)}</b></td><td class="n">${x.poupSem == null ? "–" : eur(x.poupSem)}</td></tr>`).join("")}</tbody></table></div>`)}
    </div>
    <p class="note">${ic("info")}<span>Planejado: o teto de cada categoria (Orçamento & patrimônio) dividido pelas semanas do mês, só nas categorias semanais. A semana vai de segunda a domingo e conta para o mês em que cai a quinta-feira dela, então o mês tem 4 ou 5 semanas. As mensais (marque em Planejamento) ficam no mês inteiro. Executado: as despesas lançadas, de todas as contas e cartões (buoni inclusos); receitas e aportes ficam de fora.</span></p>`;
}
function osemChange(t) {
  if (t.dataset.osemm == null) return false;
  const s = new Set(osemMensais()); if (t.checked) s.add(t.dataset.osemm); else s.delete(t.dataset.osemm);
  S.cfg.osemMensais = [...s]; touch("cfg", { label: "Categoria mensal" }); return true;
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
/* @conta no lançar rápido: nome exato, depois começo do nome, depois parte do nome (ex.: @buoni, @satispay, @bbva) */
function contaDe(k) { const n = norm(k); if (!n) return null; return CONTAS.find(c => norm(c) === n) || CONTAS.find(c => norm(c).startsWith(n)) || CONTAS.find(c => norm(c).includes(n)) || null; }
function quickLanc(v) {
  v = v.trim(); if (!v) return; let tipo = "Despesa"; if (v.startsWith("+")) { tipo = "Receita"; v = v.slice(1).trim(); } else if (v.startsWith(">")) { tipo = "Aporte"; v = v.slice(1).trim(); }
  let conta = null; v = v.replace(/@(\S+)/g, (m, k) => { const c = !conta && contaDe(k); if (c) { conta = c; return ""; } return m; }).trim();
  const r = moneyCmd(tipo, v, { date: TODAY, area: "", humor: null, conta }); if (!r.ok) { toast(r.err); return; }
  r.apply(); touch("lanc", { label: r.txt }); undoToast("Lançado: " + r.txt + (conta ? " · " + conta : ""));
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
