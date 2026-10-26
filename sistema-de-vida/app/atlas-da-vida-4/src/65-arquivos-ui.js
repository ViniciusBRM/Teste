/* ================================================================ Cockpit: arquivos no chat do PMO (tela)
   Clipe ao lado da caixa de mensagem, arrastar e soltar em qualquer lugar do Cockpit, ou colar (Ctrl V) na caixa: cada arquivo
   vira um anexo da próxima mensagem (lendo… → pronto, com o que foi reconhecido). Enviar sem texto pede ao PMO a avaliação
   padrão (o que é, o que muda no planejamento, conflitos, propostas). A biblioteca (botão Arquivos no painel do PMO) lista tudo,
   mostra o texto extraído, liga o arquivo a um projeto, apaga, e abre a importação de cronograma com a prévia. */
const ARQ_AVALIA = "Avalie os arquivos anexados e integre ao planejamento: 1) o que é cada um, em 2 ou 3 linhas; 2) o que muda no planejamento (tarefas novas, prazos e marcos, riscos, problemas, decisões e eventos para o diário de bordo), cada item com o arquivo e a página de onde saiu; 3) o que conflita com o que já está registrado (datas, responsáveis, escopo), citando os códigos; 4) proponha as alterações com as ferramentas (cronograma grande: importar_cronograma, em vez de tarefa por tarefa; datas de entrega: criar_marco). Não invente: o que o arquivo não diz, pergunte.";
const arqProntos = () => ARQ.pend.filter(p => p.st === "ok" && p.anexa !== false && arqL().some(a => a.id === p.id));
function arqChip(a, extra = "") { return `<span class="anx" title="${esc(`${a.cod} ${a.nome} · ${arqResumoCurto(a)}`)}">${ic(arqIco(a))}<b>${esc(a.cod)}</b><span>${esc(trunc(a.nome, 34))}</span>${extra}</span>`; }
function arqPendHTML() {
  if (!ARQ.pend.length) return "";
  return ARQ.pend.map(p => { const a = arqL().find(x => x.id === p.id);
    return `<span class="anx ${p.st}" role="status" title="${esc(`${p.nome} · ${p.msg}`)}">${p.st === "lendo" ? `<span class="anxspin" aria-hidden="true"></span>` : ic(p.st === "erro" ? "info" : a ? arqIco(a) : "file")}${a ? `<b>${esc(a.cod)}</b>` : ""}<span class="anxn">${esc(trunc(p.nome, 30))}</span><small>${esc(trunc(p.msg, 90))}</small><button type="button" class="anxx" data-anxdel="${esc(p.id)}" aria-label="Tirar ${esc(p.nome)} desta mensagem">${ic("x")}</button></span>`; }).join("")
    + (arqProntos().length ? `<button type="button" class="qchip anxgo" data-act="arqavalia">${ic("spark")}Avaliar e integrar ${arqProntos().length > 1 ? "os anexos" : "o anexo"}</button>` : "");
}
function arqPaintPend() {
  const b = $("#ck_anx"); if (b) { b.innerHTML = arqPendHTML(); b.hidden = !ARQ.pend.length; }
  const n = $("#ck_arqn"); if (n) n.textContent = arqL().length ? String(arqL().length) : "";
  const s = $('.ckchat [data-act="msend"]'); if (s && SAMPLE && !AI_OFF && !blockedMentor("ck")) s.disabled = !!MST.live;
}
/* ganchos do chat (08-mentors: askMentor) */
Object.assign(MENTOR_DEF.ck, {
  vazio: () => arqProntos().length ? ARQ_AVALIA : "",
  podeEnviar: () => { const l = ARQ.pend.find(p => p.st === "lendo"); if (l) { toast(`Espere terminar de ler ${l.nome}.`); return false; } return true; },
  anexos: () => arqProntos().map(p => p.id),
  anexoTxt: (ids, orc) => arqAnexoTxt(ids, orc),
  anexoImgs: ids => { const lim = ARQ.lim?.images; return lim ? ids.map(id => ARQ.mem.get(id)?.img).filter(Boolean).slice(0, lim.maxCount || 1) : []; },
  histUser: x => x.arqs?.length ? `\n[anexou: ${x.arqs.map(id => { const a = arqL().find(z => z.id === id); return a ? `${a.cod} ${a.nome}` : "arquivo apagado"; }).join(", ")}; releia com ler_arquivo]` : "",
  depois: live => { const s = new Set(live?.user?.arqs || []); if (s.size) { ARQ.pend = ARQ.pend.filter(p => !s.has(p.id) && p.st !== "erro"); } } });
const arqMsgChips = ids => ids?.length ? `<div class="anxs">${ids.map(id => { const a = arqL().find(z => z.id === id); return a ? `<button type="button" class="anx lnk" data-arqver="${esc(a.id)}" title="Ver o texto extraído">${ic(arqIco(a))}<b>${esc(a.cod)}</b><span>${esc(trunc(a.nome, 34))}</span></button>` : `<span class="anx erro">${ic("file")}<span>arquivo apagado</span></span>`; }).join("")}</div>` : "";

/* ---------------------------------------------------------------- biblioteca */
function arqListaHTML() {
  const q = fold(ARQ.q.trim()), L = arqL().filter(a => !q || fold(`${a.cod} ${a.nome} ${a.tipo} ${a.titulo || ""}`).includes(q) || arqDobra(a).includes(q));
  if (!arqL().length) return `<div class="empty">Nenhum arquivo ainda. Anexe pelo clipe do chat, arrastando para o Cockpit ou colando na caixa de mensagem.</div>`;
  if (!L.length) return `<div class="empty">Nada com “${esc(ARQ.q)}” no nome nem no texto.</div>`;
  const pj = ckD().projetos.filter(p => p.ativo !== false);
  return L.map(a => { const cr = arqCrono(a), mem = ARQ.mem.get(a.id), del = ARQ.del === a.id, hits = q && !fold(`${a.cod} ${a.nome}`).includes(q) ? arqBusca(a, ARQ.q.trim(), 3) : [];
    return `<div class="arqr${ARQ.ver === a.id ? " on" : ""}"><span class="arqi" aria-hidden="true">${ic(arqIco(a))}</span>
      <div class="arqb"><b>${esc(a.cod)} · ${esc(a.nome)}</b><small>${esc([a.tipo, arqKB(a.tam), fmtD(iso(new Date(a.at))), arqResumoCurto(a)].filter(Boolean).join(" · "))}</small>${a.estr?.info && a.estr.k !== "documento" && a.estr.k !== "apresentacao" ? `<small class="muted">${esc(trunc(a.estr.info, 160))}</small>` : ""}${a.aviso ? `<small class="st-warn">${esc(a.aviso)}</small>` : ""}${hits.map(h => `<small class="arqhit">${h.pagina ? `p. ${h.pagina}: ` : ""}…${esc(trunc(h.trecho, 160))}…</small>`).join("")}</div>
      <div class="arqa"><select data-arqproj="${esc(a.id)}" aria-label="Projeto de ${esc(a.nome)}"><option value="">sem projeto</option>${pj.map(p => `<option value="${p.id}"${a.projeto === p.id ? " selected" : ""}>${esc(p.nome)}</option>`).join("")}</select>
        <button type="button" class="btn sm" data-arqanexa="${esc(a.id)}"${ARQ.pend.some(p => p.id === a.id) ? " disabled" : ""}>${ic("send")}${ARQ.pend.some(p => p.id === a.id) ? "Anexado" : "Anexar à mensagem"}</button>
        <button type="button" class="btn sm ghost" data-arqver="${ARQ.ver === a.id ? "" : esc(a.id)}" aria-expanded="${ARQ.ver === a.id}">${ic("eye")}${ARQ.ver === a.id ? "Fechar o texto" : "Ver texto"}</button>
        ${cr?.length ? `<button type="button" class="btn sm" data-arqimp="${esc(a.id)}">${ic("kanban")}Importar cronograma</button>` : ""}
        ${mem?.doc && mem.prox <= mem.doc.numPages ? `<button type="button" class="btn sm ghost" data-arqmais="${esc(a.id)}">${ic("spark")}Ler mais páginas</button>` : ""}
        <button type="button" class="btn sm ghost danger" data-arqdel="${esc(a.id)}">${ic("trash")}${del ? "Confirmar: apagar" : "Apagar"}</button></div>
      ${ARQ.ver === a.id ? `<div class="arqver"><div class="row wrap"><b>${esc(a.cod)} · texto extraído</b><span class="muted small">${arqMil(arqTxt(a).length)} caracteres${a.cortado ? " (cortado)" : ""}</span><button type="button" class="btn sm ghost" data-arqcopy="${esc(a.id)}">${ic("copy")}Copiar</button></div><pre class="arqpre" tabindex="0">${esc(arqTxt(a).slice(0, 80000))}${arqTxt(a).length > 80000 ? "\n[… o resto não cabe na tela; o PMO lê tudo com ler_arquivo]" : ""}</pre></div>` : ""}</div>`; }).join("");
}
function arqDlgHTML() {
  const n = arqL().length, uso = arqUso();
  return `<div class="rtch"><div><h3>${ic("file")}Arquivos do PMO</h3><p class="muted small">${n ? `${plural(n, "arquivo", "arquivos")} · ${arqMil(uso)} de ${arqMil(ARQ_LIM.total)} caracteres guardados. ` : ""}O texto sai neste navegador e fica no seu banco privado; o arquivo original não é guardado.</p></div><button type="button" class="iconbtn" data-arqx="1" aria-label="Fechar">${ic("x")}</button></div>
    <div class="row wrap arqtop"><input type="search" id="arq_q" placeholder="Buscar no nome ou dentro do texto" value="${esc(ARQ.q)}" aria-label="Buscar nos arquivos" autocomplete="off"><button type="button" class="btn sm primary" data-act="arqpick">${ic("upload")}Anexar arquivos</button><input type="file" id="arq_file2" multiple hidden accept="${ARQ_ACEITA}"></div>
    ${ARQ.pend.length ? `<div class="anxbar">${arqPendHTML()}</div>` : ""}
    <div class="arql" id="arq_l">${arqListaHTML()}</div>
    <div class="dlgfoot"><div class="muted small">PDF, Word, Excel, PowerPoint, OpenDocument, CSV, texto, e-mail (.eml), MS Project (XML), Primavera (XER), BCF, IFC, DXF, ZIP e imagens.</div><div class="row"><button type="button" class="btn" data-arqx="1">Fechar</button></div></div>`;
}
function arqDlg() { const dlg = $("#dlg"); ARQ.dlg = true; ARQ.del = null; dlg.innerHTML = `<form method="dialog" class="arqdlg wide" id="arqf">${arqDlgHTML()}</form>`; if (!dlg.open) dlg.showModal(); dlg.addEventListener("close", () => { ARQ.dlg = false; ARQ.ver = null; }, { once: true }); setTimeout(() => $("#arq_q")?.focus(), 30); }
function arqDlgPaint() { const f = $("#arqf"); if (!f || !$("#dlg").open) { ARQ.dlg = false; return; } const l = $("#arq_l"), sc = l?.scrollTop || 0, foco = document.activeElement?.id; f.innerHTML = arqDlgHTML(); const l2 = $("#arq_l"); if (l2) l2.scrollTop = sc; if (foco === "arq_q") { const q = $("#arq_q"); q?.focus(); q?.setSelectionRange(q.value.length, q.value.length); } }

/* ---------------------------------------------------------------- importar cronograma (prévia, projeto, responsável, seleção) */
function arqImpDlg(id, prop) {
  const a = arqL().find(x => x.id === id), cr = arqCrono(a); if (!cr?.length) { toast("Este arquivo não tem um cronograma reconhecido."); return; }
  const novoNome = (a.titulo || a.nome.replace(/\.[^.]+$/, "")).slice(0, 80), pj = a.projeto || CK.f.proj || "";
  ARQ.imp = { id, proj: pj || (ckD().projetos.find(p => norm(p.nome) === norm(novoNome))?.id || "__novo"), novo: novoNome, resp: "arquivo", marcos: true, abertas: false, sel: new Set(cr.filter(t => !t.resumo).map(t => t.ref)), prop: prop || null };
  if (prop?.p) { const d = prop.p.raw || {}; const pp = d.projeto ? ckProj(d.projeto) : null; if (pp) ARQ.imp.proj = pp.id; else if (d.projeto_novo || d.projeto) { ARQ.imp.proj = "__novo"; ARQ.imp.novo = String(d.projeto_novo || d.projeto); } ARQ.imp.abertas = !!d.so_abertas; }
  const dlg = $("#dlg"); ARQ.dlg = false; dlg.innerHTML = `<form method="dialog" class="arqimp wide" id="arqimpf">${arqImpHTML()}</form>`; if (!dlg.open) dlg.showModal();
  dlg.addEventListener("close", () => { ARQ.imp = null; }, { once: true });
}
function arqImpOpts() { const I = ARQ.imp; return { projeto: I.proj === "__novo" ? "" : I.proj, novo: I.proj === "__novo" ? I.novo.trim() : "", resp: I.resp === "arquivo" ? "arquivo" : I.resp, marcos: I.marcos, soAbertas: I.abertas, sel: I.sel }; }
function arqImpHTML() {
  const I = ARQ.imp, a = arqL().find(x => x.id === I.id), cr = arqCrono(a) || [], o = arqImpOpts(), P = arqImpPlano(a, { ...o, projeto: o.projeto, sel: null }), sel = P.filter(x => I.sel.has(x.t.ref));
  const nNovas = sel.filter(x => !x.marco && !x.ja).length, nJa = sel.filter(x => !x.marco && x.ja).length, nMk = sel.filter(x => x.marco).length, nRes = cr.filter(t => t.resumo).length;
  const pj = ckD().projetos.filter(p => p.ativo !== false), lin = P.slice(0, 500).map(x => { const t = x.t;
    return `<tr class="${x.marco ? "mk" : ""}${x.ja ? " ja" : ""}"><td><input type="checkbox" data-aisel="${esc(t.ref)}"${I.sel.has(t.ref) ? " checked" : ""} aria-label="Importar ${esc(t.nome)}"></td><td>${esc(t.wbs || t.ref)}</td><td><b>${esc(trunc(t.nome, 70))}</b>${t.pai ? `<small class="muted">${esc(trunc(t.pai, 60))}</small>` : ""}</td><td>${t.ini ? fmtD(t.ini) : "–"}</td><td>${t.fim ? fmtD(t.fim) : "–"}</td><td>${x.marco ? "marco" : t.h != null ? num(t.h, 0) + " h" : "–"}</td><td>${t.pct}%</td><td>${esc(x.resp ? ckMN(x.resp) : t.resp ? trunc(t.resp, 18) + " (fora da equipe)" : "–")}</td><td>${esc(t.preds.map(p => (cr.find(c => c.ref === p.ref)?.wbs || p.ref) + (p.tipo !== "FS" ? p.tipo : "")).join(", ")) || "–"}</td><td>${x.ja ? `<span class="pill none" title="Já existe: atualiza datas e progresso">${esc(x.ja.cod)}</span>` : ""}</td></tr>`; }).join("");
  return `<div class="rtch"><div><h3>${ic("kanban")}Importar cronograma</h3><p class="muted small">${esc(a.cod)} · ${esc(a.nome)}: ${plural(cr.length - nRes, "atividade", "atividades")}${nRes ? `, ${plural(nRes, "resumo", "resumos")} (viram a fase, nas notas de cada tarefa)` : ""}. ${esc(a.estr?.info || "")}</p></div><button type="button" class="iconbtn" data-arqx="1" aria-label="Fechar">${ic("x")}</button></div>
    <div class="form f3"><label>Projeto<select id="ai_proj"><option value="__novo"${I.proj === "__novo" ? " selected" : ""}>Projeto novo…</option>${pj.map(p => `<option value="${p.id}"${I.proj === p.id ? " selected" : ""}>${esc(p.nome)}</option>`).join("")}</select></label>
      ${I.proj === "__novo" ? `<label>Nome do projeto novo<input type="text" id="ai_novo" value="${esc(I.novo)}" maxlength="120"></label>` : ""}
      <label>Responsável<select id="ai_resp"><option value="arquivo"${I.resp === "arquivo" ? " selected" : ""}>conforme o arquivo (quem não é da equipe fica sem)</option><option value=""${I.resp === "" ? " selected" : ""}>sem responsável</option>${ckEquipe().map(m => `<option value="${m.id}"${I.resp === m.id ? " selected" : ""}>${esc(ckMN(m.id))}</option>`).join("")}</select></label>
      <label class="chk"><input type="checkbox" id="ai_marcos"${I.marcos ? " checked" : ""}> Marcos viram marcos do projeto</label><label class="chk"><input type="checkbox" id="ai_abertas"${I.abertas ? " checked" : ""}> Só o que não está concluído</label></div>
    <p class="arqimpres" id="ai_res" aria-live="polite"><b>${plural(nNovas, "tarefa nova", "tarefas novas")}</b>${nJa ? ` · ${plural(nJa, "já existe", "já existem")} (atualiza início, prazo e progresso)` : ""}${nMk ? ` · ${plural(nMk, "marco", "marcos")}` : ""} · dependências entre as importadas, sem fechar ciclo.</p>
    <div class="arqtab"><table class="dt"><thead><tr><th><input type="checkbox" id="ai_all"${sel.length === P.length ? " checked" : ""} aria-label="Todas"></th><th>WBS</th><th>Atividade</th><th>Início</th><th>Fim</th><th>Esforço</th><th>%</th><th>Resp.</th><th>Pred.</th><th></th></tr></thead><tbody>${lin}</tbody></table>${P.length > 500 ? `<p class="muted small">Mostrando 500 de ${P.length}; a importação leva todas as marcadas.</p>` : ""}</div>
    <div class="dlgfoot"><div>${I.prop ? `<span class="muted small">Proposta do PMO: importar aqui conta como aprovada.</span>` : ""}</div><div class="row"><button type="button" class="btn" data-arqx="1">Cancelar</button><button type="button" class="btn primary" data-act="arqimpok"${sel.length ? "" : " disabled"}>${ic("check")}Importar ${sel.length}</button></div></div>`;
}
function arqImpPaint() { const f = $("#arqimpf"); if (!f) return; const tb = $(".arqtab", f), sc = tb?.scrollTop || 0; f.innerHTML = arqImpHTML(); const t2 = $(".arqtab", f); if (t2) t2.scrollTop = sc; }
function arqImpOk() {
  const I = ARQ.imp; if (!I) return; const a = arqL().find(x => x.id === I.id); if (!a) return;
  if (I.proj === "__novo" && !I.novo.trim()) { toast("Dê um nome ao projeto novo."); return; }
  const r = arqImporta(a, arqImpOpts()); if (r.erro) { toast(r.erro); return; }
  if (!a.projeto && r.projeto) a.projeto = r.projeto;
  const msg = `Cronograma importado: ${plural(r.novas, "tarefa nova", "tarefas novas")}${r.atual ? `, ${r.atual} atualizadas` : ""}${r.marcos ? `, ${plural(r.marcos, "marco", "marcos")}` : ""}`;
  const keys = ["ckTar", "ck", "ckArq"]; if (I.prop?.p && I.prop.p.status === "pendente") { I.prop.p.status = "aceita"; I.prop.p.ref = `${r.novas} tarefas`; keys.push("mentores"); }
  $("#dlg").close(); touch(...keys, { label: `${msg} (${a.nome})` }); undoToast(msg);
}

/* ---------------------------------------------------------------- eventos */
function arqClick(t) {
  const ds = t.dataset, a = ds.act;
  if (a === "arqpick") { ($("#arq_file2") && $("#dlg").open ? $("#arq_file2") : $("#ck_file"))?.click(); return true; }
  if (a === "arqdlg") { arqDlg(); return true; }
  if (a === "arqavalia") { askMentor("ck", $("#m_in")?.value.trim() || ARQ_AVALIA); return true; }
  if (ds.anxdel) { ARQ.pend = ARQ.pend.filter(p => p.id !== ds.anxdel); arqPaintPend(); if (ARQ.dlg) arqDlgPaint(); return true; }
  if (ds.arqx) { $("#dlg").close(); return true; }
  if (ds.arqver != null && !t.closest("#arqf")) { if (!ds.arqver) return true; arqDlg(); ARQ.ver = ds.arqver; arqDlgPaint(); setTimeout(() => $(".arqr.on")?.scrollIntoView({ block: "nearest" }), 30); return true; }
  if (ds.arqver != null) { ARQ.ver = ds.arqver || null; arqDlgPaint(); return true; }
  if (ds.arqanexa) { const x = arqL().find(z => z.id === ds.arqanexa); if (x && !ARQ.pend.some(p => p.id === x.id)) ARQ.pend.push({ id: x.id, nome: x.nome, st: "ok", msg: arqResumoCurto(x), ext: x.ext, anexa: true }); if (!CK.chat) { CK.chat = true; CK_LS("chat", "1"); } $("#dlg").close(); if (PAGE !== "trabalho") setHash("trabalho", "hoje"); else render(); setTimeout(() => { arqPaintPend(); $("#m_in")?.focus(); }, 50); return true; }
  if (ds.arqdel) { if (ARQ.del !== ds.arqdel) { ARQ.del = ds.arqdel; arqDlgPaint(); return true; } ARQ.del = null; $("#dlg").close(); arqApaga(ds.arqdel); return true; }
  if (ds.arqcopy) { const x = arqL().find(z => z.id === ds.arqcopy); navigator.clipboard?.writeText(arqTxt(x)).then(() => toast("Texto copiado."), () => toast("Não consegui copiar.")); return true; }
  if (ds.arqmais) { arqMaisPaginas(ds.arqmais); return true; }
  if (ds.arqimp) { const pr = ds.arqprop ? (() => { const [mid, mi, pid] = ds.arqprop.split("|"), p = mstate(mid).conversa[+mi]?.acoes?.find(x => x.id === pid); return p ? { p } : null; })() : null; arqImpDlg(ds.arqimp, pr); return true; }
  if (a === "arqimpok") { arqImpOk(); return true; }
  if (t.id === "ai_all") { const I = ARQ.imp, a2 = arqL().find(x => x.id === I?.id); if (!I || !a2) return true; I.sel = t.checked ? new Set((arqCrono(a2) || []).filter(z => !z.resumo).map(z => z.ref)) : new Set(); arqImpPaint(); return true; }
  if (ds.aisel != null) { const I = ARQ.imp; if (I) { t.checked ? I.sel.add(ds.aisel) : I.sel.delete(ds.aisel); arqImpPaint(); } return true; }
  if (t.id === "ai_marcos" || t.id === "ai_abertas") { const I = ARQ.imp; if (I) { I[t.id === "ai_marcos" ? "marcos" : "abertas"] = t.checked; arqImpPaint(); } return true; }
  return false;
}
function arqChange(t) {
  if (t.id === "ck_file" || t.id === "arq_file2") { const fs = [...t.files]; t.value = ""; arqLerMuitos(fs); return true; }
  if (t.dataset.arqproj != null) { const a = arqL().find(x => x.id === t.dataset.arqproj); if (a) { a.projeto = t.value; touch("ckArq", { label: `Projeto do arquivo ${a.cod}`, noRender: true }); } return true; }
  if (t.id === "ai_proj") { ARQ.imp.proj = t.value; arqImpPaint(); return true; }
  if (t.id === "ai_resp") { ARQ.imp.resp = t.value; arqImpPaint(); return true; }
  return false;
}
function arqInput(t) {
  if (t.id === "arq_q") { ARQ.q = t.value; const l = $("#arq_l"); if (l) l.innerHTML = arqListaHTML(); return true; }
  if (t.id === "ai_novo") { if (ARQ.imp) ARQ.imp.novo = t.value; return true; }
  return false;
}
/* arrastar e soltar no Cockpit; colar arquivos na caixa de mensagem do PMO */
/* fora do Cockpit, um arquivo solto por engano não tira a pessoa do app (o navegador abriria o arquivo no lugar da página);
   soltar em cima de um campo de arquivo continua funcionando */
document.addEventListener("dragover", e => {
  if (!e.dataTransfer?.types?.includes?.("Files") || e.target.closest?.("input[type=file]")) return; e.preventDefault();
  if (PAGE !== "trabalho") { e.dataTransfer.dropEffect = "none"; return; } e.dataTransfer.dropEffect = "copy";
  if (!ARQ.over) { ARQ.over = 1; document.body.classList.add("arqdrop"); } clearTimeout(ARQ.ot); ARQ.ot = setTimeout(() => { ARQ.over = 0; document.body.classList.remove("arqdrop"); }, 250);
});
document.addEventListener("drop", e => {
  if (!e.dataTransfer?.files?.length || e.target.closest?.("input[type=file]")) return; e.preventDefault(); ARQ.over = 0; document.body.classList.remove("arqdrop");
  if (PAGE !== "trabalho") { toast("Para anexar arquivos ao PMO, abra o Cockpit de Trabalho e solte lá."); return; }
  if ($("#dlg").open && !$("#arqf")) { toast("Feche a janela aberta para anexar."); return; } arqLerMuitos(e.dataTransfer.files);
});
document.addEventListener("paste", e => {
  const t = e.target; if (!(t?.id === "m_in" && t.closest?.(".ckchat")) && t?.id !== "arq_q") return; const fs = [...(e.clipboardData?.files || [])]; if (!fs.length) return;
  e.preventDefault(); arqLerMuitos(fs.map((f, i) => f.name && f.name !== "image.png" ? f : new File([f], `colado-${iso(new Date())}-${i + 1}.${arqExt(f.name) || (f.type.split("/")[1] || "png").replace("jpeg", "jpg")}`, { type: f.type })));
});
