"""Cockpit de Trabalho: arquivos no chat do PMO e o Pomodoro.
Arquivos: leitura no navegador de PDF (com texto e digitalizado), Word, Excel, PowerPoint, OpenDocument, CSV, MS Project XML,
Primavera XER, BCF, IFC, DXF, e-mail, ZIP e imagem; cronograma em tabela do Word, tabela de slide e porcentagem; anexos pelo clipe, arrastando e colando; o texto vai na mensagem dentro do
limite do pedido; ler_arquivo; propostas novas (importar cronograma, marco, projeto) com o projeto novo valendo na mesma resposta;
janela de importação com prévia, reimportação sem duplicar e desfazer; biblioteca (busca no texto, projeto, apagar e desfazer);
sobrevive a recarregar (texto grande em partes); privacidade; modo sem ferramentas.
Pomodoro: relógio por instantes (pausa, +5, anular, concluir agora), fim de fase com o app aberto e com o app fechado, pausa longa
a cada série, modo estrito, interrupções com Para depois e lembrete de retorno, plano do dia contra a capacidade, métricas e CSV,
mini relógio nas outras abas, Espaço, Secretário quieto no foco, desfazer um ajuste sem perder o relógio, plano proposto pelo PMO,
botão de pomodoro no cartão da tarefa e estimativa no formulário, celular."""
import asyncio, json, pathlib
import harness
from harness import *
import fixarq
ok = 0; bad = 0
def chk(c, msg):
    global ok, bad
    if c: ok += 1; print("PASS", msg)
    else: bad += 1; print("FAIL", msg)
U = "data/users/u_test/"
FIX = pathlib.Path(__file__).parent / "out" / "fix50"
NOMES = fixarq.tudo(FIX)
F = lambda n: str(FIX / n)
CK = {"perfil": {"nome": "Andrea Teste", "profissao": "Engenheiro (teste)"}, "membros": [{"id": "eu", "eu": True, "nome": "Andrea", "nivel": "Coordenador", "horas": 20, "ativo": True}, {"id": "m1", "nome": "Luca", "nivel": "Médio", "horas": 36, "ativo": True}, {"id": "m2", "nome": "Giulia", "nivel": "Júnior", "horas": 36, "ativo": True}],
      "projetos": [{"id": "p1", "nome": "Variante SP 23 (teste)", "fase": "PFTE", "ativo": True, "cor": "var(--a-car)"}], "marcos": [], "pdi": {}, "seq": {"T": 3}, "cfg": {}}
TAR = [{"id": "t1", "cod": "T1", "titulo": "Relazione generale (teste)", "projeto": "p1", "resp": "eu", "prazo": "2026-10-16", "esforco": 6, "feito": 0, "status": "a fazer", "prio": "alta", "impacto": "alto", "deps": [], "tags": [], "criada": "2026-10-01", "hist": []},
       {"id": "t2", "cod": "T2", "titulo": "Modello federato (teste)", "projeto": "p1", "resp": "eu", "prazo": "2026-10-20", "esforco": 12, "feito": 0, "status": "em andamento", "prio": "média", "impacto": "alto", "deps": [], "tags": [], "criada": "2026-10-01", "hist": []},
       {"id": "t3", "cod": "T3", "titulo": "Computo (teste)", "projeto": "p1", "resp": "m1", "prazo": "2026-10-23", "esforco": 8, "feito": 0, "status": "a fazer", "prio": "baixa", "impacto": "médio", "deps": [], "tags": [], "criada": "2026-10-01", "hist": []}]
SEED = {U + "s_cfg": {"v": {"nome": "Teste"}, "at": 1, "r": "C0"}, U + "s_ck": {"v": CK, "at": 1, "r": "K0"}, U + "s_ckTar": {"v": TAR, "at": 1, "r": "T0"}}
harness.MOCK = "(() => { try { const s = sessionStorage.getItem('__persist'); if (s && window.__MOCKCFG) window.__MOCKCFG.seedStore = s; const n = sessionStorage.getItem('__now'); if (n && window.__MOCKCFG) window.__MOCKCFG.now = n; } catch {} })();" + harness.MOCK
GUARDA = "sessionStorage.setItem('__persist', JSON.stringify(window.__store)); sessionStorage.setItem('__now', new Date().toISOString())"
TOAST = "(() => { const t = [...document.querySelectorAll('.toast')].find(x => !x.hidden); return t ? t.innerText.replace(/\\n/g, ' | ') : ''; })()"
ARQ = "n => { const a = arqL().find(x => x.nome === n); return a ? { cod: a.cod, chars: a.chars, k: a.estr && a.estr.k, n: a.estr && a.estr.n, info: a.estr && a.estr.info, aviso: a.aviso, ia: a.ia, cortado: a.cortado, pag: a.pag, t: arqTxt(a), cr: arqCrono(a) } : null; }"

async def espera_anexos(pg, n, t=30):
    for _ in range(t * 4):
        await pg.wait_for_timeout(250)
        st = await pg.evaluate("ARQ.pend.map(p => p.st)")
        if len(st) >= n and all(s != "lendo" for s in st): return st
    return await pg.evaluate("ARQ.pend.map(p => p.st)")

async def espera_ia(pg):
    for _ in range(80):
        await pg.wait_for_timeout(200)
        if not await pg.evaluate("!!MST.live"): return

async def arquivos(p):
    b, pg, errs = await open_page(p, w=1440, h=950, hash_="trabalho.hoje", cfg={"realBoot": True, "seedStore": json.dumps(SEED), "sampleImages": True})
    try:
        await pg.evaluate("sessionStorage.removeItem('__persist')")
        await pg.wait_for_timeout(400)
        chk(await pg.evaluate("ckT().length") == 3 and not await pg.evaluate("IS_EXAMPLE"), "Cockpit de teste aberto com 3 tarefas (dados reais, não o Exemplo)")
        await pg.evaluate("CK.chat = true; render()"); await pg.wait_for_timeout(250)
        r = await pg.evaluate("[!!$('[data-act=arqpick]'), $('#ck_file')?.multiple, ($('#ck_file')?.accept || '').includes('.xer'), !!$('[data-act=arqdlg]')]")
        chk(r == [True, True, True, True], f"painel do PMO: clipe, seletor de vários arquivos (aceita .xer etc.) e botão Arquivos ({r})")

        # 1) leitura de cada formato
        lote = ["cronoprogramma_prova.xlsx", "capitolato_prova.docx", "kickoff_prova.pptx", "verbale_prova.odt", "programma_prova.ods", "elenco_attivita.csv", "progetto_msp.xml", "programma_p6.xer", "clash_prova.bcfzip", "modello_prova.ifc", "tavola_prova.dxf", "richiesta_prova.eml"]
        await pg.set_input_files("#ck_file", [F(n) for n in lote])
        st = await espera_anexos(pg, len(lote))
        chk(st == ["ok"] * len(lote), f"12 arquivos lidos ao mesmo tempo, cada um vira um anexo pronto ({st})")
        x = await pg.evaluate(ARQ, "cronoprogramma_prova.xlsx"); cr = x["cr"] or []
        chk(x["k"] == "cronograma" and x["n"] == 7 and len(cr) == 9, f"Excel: cronograma reconhecido com 7 atividades e 2 resumos ({x['k']}, {x['n']}, {len(cr)})")
        a = next((t for t in cr if t["wbs"] == "1.3"), {})
        chk(a.get("ini") == "2026-10-26" and a.get("fim") == "2026-11-04" and a.get("h") == 64 and a.get("resp") == "Giulia" and a.get("preds") == [{"ref": "2", "tipo": "FS", "lag": 5}] and a.get("pai") == "Progettazione PFTE (prova)", f"Excel: datas do Excel (série com formato de data), duração 8 g = 64 h, recurso, predecessora 2FS+5 g e a fase ({a})")
        m = next((t for t in cr if t["wbs"] == "1.5"), {})
        chk(m.get("marco") is True and not m.get("resumo"), "Excel: duração 0 g vira marco; atividade com filhas vira resumo")
        chk("Nome attività" in x["t"] and "X" not in x["t"].split("Nome attività")[0][-3:] and "Nota: la consegna IFC 4.3" in x["t"], "Excel: texto com várias partes (rich text) junto, sem a leitura fonética, e a segunda planilha (texto em linha)")
        x = await pg.evaluate(ARQ, "capitolato_prova.docx")
        chk(x["t"].startswith("# Capitolato informativo di prova") and "## Requisiti principali" in x["t"] and "- Federazione dei modelli" in x["t"] and "Parola divisa\tdopo tab" in x["t"] and "testo cancellato" not in x["t"] and "Relazione generale (prova) | 15/12/2026" in x["t"] and "Revisore di prova: Verificare la data" in x["t"],
            "Word: títulos, lista, tabulação, tabela, comentário de revisão; texto riscado (controle de alterações) fica de fora")
        x = await pg.evaluate(ARQ, "kickoff_prova.pptx")
        chk(x["n"] == 2 and "=== slide 1: Kick-off SP 99 (prova) ===" in x["t"] and "[notas] Ricordare il rischio sottoservizi" in x["t"], f"PowerPoint: 2 slides na ordem da apresentação, com as notas ({x['n']})")
        x = await pg.evaluate(ARQ, "verbale_prova.odt")
        chk("# Verbale di riunione (prova)" in x["t"] and "Luca,  Giulia" in x["t"] and "- Azione: aggiornare" in x["t"] and "Giulia | Relazione idraulica" in x["t"], "OpenDocument texto: título, espaços repetidos, lista e tabela")
        x = await pg.evaluate(ARQ, "programma_prova.ods")
        chk(x["k"] == "cronograma" and x["n"] == 4 and x["chars"] < 2000, f"OpenDocument planilha: cronograma com 4 atividades; o milhão de linhas vazias repetidas não pesa ({x['n']}, {x['chars']} caracteres)")
        x = await pg.evaluate(ARQ, "elenco_attivita.csv"); cr = x["cr"] or []
        v = next((t for t in cr if "Verifica" in t["nome"]), {})
        chk(x["k"] == "cronograma" and x["n"] == 5 and "Attività" in x["t"] and [p["ref"] for p in v.get("preds", [])] == ["3", "4"] and v.get("ini") == "2026-11-02", f"CSV em Windows-1252 com ponto e vírgula: acentos certos, datas dd/mm/aaaa, predecessoras “3;4” entre aspas ({x['n']}, {v.get('preds')})")
        x = await pg.evaluate(ARQ, "progetto_msp.xml"); cr = x["cr"] or []
        b5 = next((t for t in cr if t["ref"] == "5"), {})
        chk(x["k"] == "cronograma" and x["n"] == 4 and next((t for t in cr if t["ref"] == "2"), {}).get("resp") == "Luca" and b5.get("preds") == [{"ref": "4", "tipo": "SS", "lag": 0}] and next((t for t in cr if t["ref"] == "4"), {}).get("marco"), f"MS Project XML: 4 atividades (o resumo do projeto fica de fora), recurso pela atribuição, vínculo tipo 3 = SS e marco ({x['n']})")
        x = await pg.evaluate(ARQ, "programma_p6.xer"); cr = x["cr"] or []
        mk = next((t for t in cr if t["wbs"] == "M1000"), {})
        chk(x["k"] == "cronograma" and x["n"] == 3 and mk.get("marco") and mk.get("preds") == [{"ref": "1002", "tipo": "FS", "lag": 2}] and next((t for t in cr if t["wbs"] == "A1010"), {}).get("resp") == "Giulia" and mk.get("pai") == "Progettazione (prova)", "Primavera XER: atividades, marco, folga de 16 h = 2 dias, recurso e a WBS como fase")
        x = await pg.evaluate(ARQ, "clash_prova.bcfzip")
        chk(x["k"] == "bcf" and x["n"] == 2 and "(1 abertos)" in x["t"] and x["t"].count("Spostare il tombino") == 1 and "prioridade High" in x["t"], "BCF: 2 tópicos, 1 aberto, responsável, prazo e o comentário uma vez só")
        x = await pg.evaluate(ARQ, "modello_prova.ifc")
        chk("IFC4X3_ADD2" in x["t"] and "PROJECT: SP 99 Variante di prova" in x["t"] and "Livello è zero" in x["t"] and "IFCWALL 3" in x["t"] and "Pset_RoadCommon" in x["t"], "IFC: esquema, nome do projeto, pavimento com acento (\\X2\\), contagem de paredes e conjuntos de propriedades")
        x = await pg.evaluate(ARQ, "tavola_prova.dxf")
        chk("Camadas (2): STR_ASSE, IDR_TUBAZIONI" in x["t"] and "Tombino DN800 quota 245.30 (prova)" in x["t"] and "ENDSEC" not in x["t"], "DXF: camadas e textos (MTEXT com quebra), sem contar os marcadores de seção como entidades")
        x = await pg.evaluate(ARQ, "richiesta_prova.eml")
        chk("Assunto: Richiesta di integrazione – SP 99 (prova)" in x["t"] and "entro il 06/11/2026 (prova). Grazie, così." in x["t"] and "Anexos (não lidos): allegato.pdf" in x["t"], "E-mail .eml: assunto codificado, corpo quoted-printable com acento e a lista dos anexos")

        # 2) PDF, PDF digitalizado e imagem (o Claude lê na hora de anexar), ZIP, texto grande, formato antigo, repetido
        n0 = await pg.evaluate("window.__calls.filter(c => c.kind === 'sample').length")
        lote2 = ["relazione_prova.pdf", "scansione_prova.pdf", "foto_cantiere.png", "pacchetto_prova.zip", "lungo_prova.txt", "vecchio.doc"]
        await pg.set_input_files("#ck_file", [F(n) for n in lote2])
        await espera_anexos(pg, len(lote) + len(lote2), 60)
        x = await pg.evaluate(ARQ, "relazione_prova.pdf")
        chk(x and x["pag"] == 2 and "=== p. 1 ===" in x["t"] and "=== p. 2 ===\nPagina 2" in x["t"] and "SOTTOSERVIZI" in x["t"] and not x["ia"], f"PDF com texto: lido pelo pdf.js no navegador, página por página ({x and x['pag']})")
        x = await pg.evaluate(ARQ, "scansione_prova.pdf")
        imgs = await pg.evaluate(f"window.__calls.filter(c => c.kind === 'sample').slice({n0}).map(c => c.imgs)")
        chk(x and x["ia"] and "=== p. 2 ===" in x["t"] and "CARTIGLIO" in x["t"] and 2 in imgs, f"PDF digitalizado (sem texto): as páginas viram imagem e o Claude transcreve, numa chamada só ({imgs})")
        x = await pg.evaluate(ARQ, "foto_cantiere.png")
        chk(x and x["ia"] and "Descrição:" in x["t"] and 1 in imgs, "imagem: transcrita e descrita pelo Claude; o texto fica guardado, a imagem não")
        pr = await pg.evaluate("window.__imgPrompts.at(-1)")
        chk("Transcreva TODO o texto visível" in pr and "Não invente" in pr, "o pedido de leitura da imagem pede transcrição fiel, descrição útil ao planejamento e [ilegível] no que não der")
        x = await pg.evaluate(ARQ, "pacchetto_prova.zip")
        chk(x and "=== ZIP com 3 itens ===" in x["t"] and "=== dati/elenco.csv ===" in x["t"] and "Rilievo topografico di prova" in x["t"], "ZIP: lista o conteúdo e lê o que é legível dentro")
        x = await pg.evaluate(ARQ, "lungo_prova.txt")
        chk(x and x["cortado"] and 300000 <= x["chars"] <= 300200 and "PAROLA_CHIAVE_FINALE" not in x["t"], f"texto acima de 300 mil caracteres: guarda 300 mil e marca como cortado ({x and x['chars']})")
        r = await pg.evaluate("ARQ.pend.find(p => p.nome === 'vecchio.doc')")
        chk(r and r["st"] == "erro" and "salve como .docx" in r["msg"], f"formato antigo do Word: o anexo mostra o que fazer ({r and r['msg']})")
        await pg.set_input_files("#ck_file", [F("relazione_prova.pdf")]); await pg.wait_for_timeout(1500)
        chk(await pg.evaluate("arqL().filter(a => a.nome === 'relazione_prova.pdf').length") == 1, "o mesmo arquivo de novo não duplica (reusa o que já está na biblioteca)")
        r = await pg.evaluate("[$('#ck_anx').hidden, $$('#ck_anx .anx').length, $$('#ck_anx .anx.erro').length, !!$('#ck_anx [data-act=arqavalia]'), $('#ck_arqn').textContent]")
        chk(r[0] is False and r[1] == 18 and r[2] == 1 and r[3] and r[4] == "17", f"chips dos anexos acima da caixa (17 prontos, 1 com erro), Avaliar e integrar, contador de arquivos ({r})")
        await pg.click("#ck_anx .anx.erro [data-anxdel]"); await pg.wait_for_timeout(150)
        chk(await pg.evaluate("ARQ.pend.length") == 17, "o X tira um anexo da mensagem")
        # deixa só dois anexos para a mensagem
        await pg.evaluate("ARQ.pend = ARQ.pend.filter(p => ['cronoprogramma_prova.xlsx', 'lungo_prova.txt'].includes(p.nome)); arqPaintPend()")

        # 3) enviar: o texto vai na mensagem, dentro do limite; ferramentas e propostas
        await pg.evaluate("""window.__arqPlan = [
          ["ler_arquivo", { arquivo: "lungo_prova.txt", buscar: "limite del testo" }],
          ["ler_arquivo", { arquivo: "relazione_prova.pdf", pagina: 2 }],
          ["ler_arquivo", { arquivo: "lungo_prova.txt", de: 200000 }],
          ["ler_arquivo", { buscar: "SOTTOSERVIZI" }],
          ["importar_cronograma", { arquivo: "cronoprogramma_prova.xlsx", projeto_novo: "SP 99 Variante (teste)" }],
          ["criar_marco", { nome: "Consegna PFTE (relazione)", data: "2026-12-15", tipo: "consegna", projeto: "SP 99 Variante (teste)", fonte: "A? p. 1" }],
          ["criar_tarefa", { titulo: "Verificare sottoservizi (teste)", projeto: "SP 99 Variante (teste)", responsavel: "Luca", prazo: "2026-11-10", esforco_h: 6 }],
          ["criar_marco", { nome: "Sem data" }],
          ["ler_arquivo", { arquivo: "nao_existe.pdf" }]]""")
        await pg.fill("#m_in", ""); await pg.click("[data-act=arqavalia]"); await espera_ia(pg)
        P = await pg.evaluate("window.__arqPrompt"); inp = await pg.evaluate("window.__calls.filter(c => c.kind === 'sample').at(-1).input")
        tot = sum(len(t["content"].encode()) for t in inp)
        chk("ARQUIVOS ANEXADOS A ESTA MENSAGEM" in P and "Rilievo topografico di prova" in P and "continue com ler_arquivo" in P, "a mensagem leva o texto dos anexos; o arquivo grande vai cortado, com a posição para continuar")
        chk(tot <= 262144, f"o pedido inteiro fica dentro do limite de 256 KB ({tot} bytes)")
        chk("ARQUIVOS ANEXADOS (biblioteca do Cockpit" in inp[0]["content"] and "FERRAMENTAS:" in inp[0]["content"], "o ESTADO lista a biblioteca de arquivos com os códigos")
        chk(inp[-1]["content"].startswith("Avalie os arquivos anexados e integre ao planejamento"), "enviar sem escrever pede a avaliação padrão (o que é, o que muda, conflitos, propostas)")
        tools = (await pg.evaluate("window.__arqOpts"))["tools"]
        chk(tools[0] == "ler_arquivo" and "importar_cronograma" in tools and "criar_marco" in tools and len(tools) <= 10, f"com anexo, ler_arquivo vem primeiro e as propostas de documento entram no limite de 10 ferramentas ({tools})")
        out = dict((i, v) for i, (n, v) in enumerate(await pg.evaluate("window.__arqOut")))
        chk(out[0].get("ocorrencias", 0) >= 1 and out[0]["trechos"][0]["trecho"], f"ler_arquivo busca um termo e devolve trechos ({out[0].get('ocorrencias')})")
        chk(out[1].get("texto", "").startswith("=== p. 2 ===") and out[1].get("continua") is False, "ler_arquivo lê uma página")
        chk(out[2].get("de") == 200000 and out[2].get("continua") is True and len(out[2].get("texto", "")) == 14000, "ler_arquivo continua de uma posição, 14 mil caracteres por vez")
        chk(any("relazione_prova.pdf" in t["arquivo"] for t in out[3].get("trechos", [])), "ler_arquivo sem arquivo busca em todos")
        chk(out[4].get("ok") and out[5].get("ok") and out[6].get("ok"), f"o projeto novo da importação vale para o marco e a tarefa da mesma resposta ({out[5]}, {out[6]})")
        chk(out[7].get("ok") is False and "data" in out[7].get("erro", ""), "marco sem data volta com erro para o PMO corrigir")
        chk("não existe" in out[8].get("throw", ""), "arquivo que não existe: erro claro")
        r = await pg.evaluate("(() => { const c = mget('ck').conversa; return [c.at(-2).arqs?.length, c.at(-1).acoes.map(a => a.tipo), ARQ.pend.length]; })()")
        chk(r == [2, ["importar_cronograma", "criar_marco", "criar_tarefa"], 0], f"a mensagem guarda os anexos, 3 propostas pendentes e os chips saem da caixa ({r})")
        chk(await pg.locator(".msg.me .anxs .anx").count() == 2 and await pg.locator("[data-arqprop]").count() == 1, "a bolha mostra os anexos e a proposta de importação tem Revisar antes")
        await pg.click("[data-act=ckapall]"); await pg.wait_for_timeout(400)
        r = await pg.evaluate("""(() => { const p = ckD().projetos.find(x => x.nome === 'SP 99 Variante (teste)'); const ts = ckT().filter(t => t.projeto === p?.id);
          return { p: !!p, n: ts.length, imp: ts.filter(t => t.origem?.arq).length, deps: ts.find(t => t.titulo.startsWith('Verifica interferenze'))?.deps.length, resp: ts.find(t => t.titulo.startsWith('Relazione idraulica'))?.resp,
                   fora: ts.find(t => t.titulo.startsWith('Verifica interferenze'))?.resp, nota: ts.find(t => t.titulo.startsWith('Verifica interferenze'))?.notas, conc: ts.find(t => t.titulo.startsWith('Rilievo'))?.status,
                   marcos: ckD().marcos.filter(m => m.projeto === p?.id).map(m => m.nome).sort(), status: mget('ck').conversa.at(-1).acoes.map(a => a.status) }; })()""")
        chk(r["p"] and r["n"] == 7 and r["imp"] == 6 and r["deps"] == 2 and r["resp"] == "m2" and r["fora"] == "" and "recurso no arquivo: Mario Bianchi" in (r["nota"] or "") and r["conc"] == "concluída", f"aprovar tudo: projeto criado, 6 tarefas importadas com dependências, responsável da equipe, recurso de fora vai para as notas, 100% concluída ({r})")
        chk(r["marcos"] == ["Consegna PFTE (relazione)", "Consegna PFTE di prova"] and r["status"] == ["aceita"] * 3, f"marco do cronograma e marco proposto; as 3 propostas aceitas ({r['marcos']})")

        # 4) janela de importação: reimportar o mesmo arquivo atualiza (não duplica); desfazer
        await pg.evaluate("arqImpDlg(arqL().find(a => a.nome === 'cronoprogramma_prova.xlsx').id)"); await pg.wait_for_timeout(250)
        pid = await pg.evaluate("ckD().projetos.find(x => x.nome === 'SP 99 Variante (teste)').id")
        await pg.select_option("#ai_proj", pid); await pg.wait_for_timeout(200)
        r = await pg.evaluate("$('#ai_res').innerText")
        chk("0 tarefas novas" in r and "6 já existem" in r, f"reimportar no mesmo projeto: as 6 já existem e só têm datas e progresso atualizados ({r})")
        await pg.click("#dlg [data-arqx]"); await pg.wait_for_timeout(150)
        n0 = await pg.evaluate("ckT().length")
        await pg.evaluate("arqImpDlg(arqL().find(a => a.nome === 'progetto_msp.xml').id)"); await pg.wait_for_timeout(250)
        await pg.select_option("#ai_proj", "p1"); await pg.select_option("#ai_resp", "m2"); await pg.wait_for_timeout(150)
        await pg.locator("#dlg [data-aisel]").first.click(); await pg.wait_for_timeout(150)
        r = await pg.evaluate("[$('#ai_res').innerText, $('[data-act=arqimpok]').innerText]")
        chk("2 tarefas novas" in r[0] and "1 marco" in r[0] and "Importar 3" in r[1], f"prévia: desmarcar uma atividade, escolher projeto e responsável ({r})")
        await pg.click("[data-act=arqimpok]"); await pg.wait_for_timeout(300)
        r = await pg.evaluate(f"[ckT().length - {n0}, ckT().filter(t => t.origem?.arq?.startsWith('progetto_msp.xml')).map(t => t.resp), ckD().marcos.some(m => m.nome === 'Milestone A di prova' && m.projeto === 'p1')]")
        chk(r[0] == 2 and r[1] == ["m2", "m2"] and r[2], f"importado: 2 tarefas da Giulia e o marco no projeto escolhido ({r})")
        await pg.keyboard.press("Control+z"); await pg.wait_for_timeout(300)
        chk(await pg.evaluate(f"ckT().length") == n0 and not await pg.evaluate("ckD().marcos.some(m => m.nome === 'Milestone A di prova')"), "Ctrl+Z desfaz a importação inteira")

        # 5) biblioteca: busca dentro do texto, projeto, ver texto, apagar e desfazer
        await pg.click("[data-act=arqdlg]"); await pg.wait_for_timeout(200)
        await pg.fill("#arq_q", "SOTTOSERVIZI"); await pg.wait_for_timeout(150)
        r = await pg.evaluate("[...document.querySelectorAll('#arq_l .arqr b')].map(b => b.innerText)")
        chk(len(r) >= 1 and any("relazione_prova.pdf" in x for x in r) and await pg.locator("#arq_l .arqhit").count() >= 1, f"busca dentro do texto acha o PDF e mostra o trecho ({r})")
        await pg.select_option("#arq_l [data-arqproj]", "p1"); await pg.wait_for_timeout(150)
        chk(await pg.evaluate("arqL().find(a => a.nome === 'relazione_prova.pdf').projeto") == "p1", "o arquivo fica ligado a um projeto")
        await pg.click("#arq_l [data-arqver]"); await pg.wait_for_timeout(150)
        chk("SOTTOSERVIZI" in await pg.evaluate("$('#arq_l .arqpre')?.innerText || ''"), "Ver texto mostra o texto extraído")
        await pg.click("#arq_l [data-arqdel]"); await pg.wait_for_timeout(100); await pg.click("#arq_l [data-arqdel]"); await pg.wait_for_timeout(300)
        r = await pg.evaluate("[arqL().some(a => a.nome === 'relazione_prova.pdf'), !!Object.values(arqT()).find(x => x.del)]")
        chk(r == [False, True], f"apagar pede confirmação, tira da biblioteca e marca o texto para sair ({r})")
        await pg.evaluate(TOAST); await pg.keyboard.press("Control+z"); await pg.wait_for_timeout(300)
        r = await pg.evaluate("(() => { const a = arqL().find(a => a.nome === 'relazione_prova.pdf'); return [!!a, (arqTxt(a) || '').includes('SOTTOSERVIZI')]; })()")
        chk(r == [True, True], f"Ctrl+Z traz o arquivo de volta, com o texto ({r})")

        # 6) arrastar e soltar; colar na caixa de mensagem
        await pg.evaluate("""(() => { const dt = new DataTransfer(); dt.items.add(new File(["Nota arrastata: riunione il 12/11/2026 (teste)"], "nota_arrastata.txt", { type: "text/plain" }));
          document.querySelector('.ckmain').dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
          document.querySelector('.ckmain').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt })); })()""")
        await pg.wait_for_timeout(800)
        chk(await pg.evaluate("arqL().some(a => a.nome === 'nota_arrastata.txt')"), "arrastar um arquivo para o Cockpit anexa")
        await pg.evaluate("""(() => { const dt = new DataTransfer(); dt.items.add(new File(["Testo incollato (teste)"], "image.png", { type: "text/plain" })); const ta = document.querySelector('#m_in'); ta.focus();
          ta.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt })); })()""")
        await pg.wait_for_timeout(800)
        chk(await pg.evaluate("arqL().some(a => a.nome.startsWith('colado-2026-10-09'))"), "colar um arquivo na caixa de mensagem anexa (nome com a data quando vem sem nome)")

        # 7) recarregar: biblioteca, texto grande em partes e conversa voltam do banco
        await pg.wait_for_timeout(1500)
        partes = await pg.evaluate("Object.keys(window.__store).filter(k => k.includes('s_ckArqTxt.')).length")
        maior = await pg.evaluate("Math.max(...Object.values(window.__store).map(v => JSON.stringify(v).length))")
        chk(partes >= 2 and maior <= 262144 and not await pg.evaluate("SAVE_ERR"), f"o texto dos arquivos (mais de 180 KB) foi gravado em partes, nenhum documento passa de 256 KB e não houve erro ao gravar ({partes} partes, maior {maior} bytes)")
        n_arq = await pg.evaluate("arqL().length")
        await pg.evaluate(GUARDA)
        await pg.reload(); await pg.wait_for_timeout(1800)
        r = await pg.evaluate("[arqL().length, arqUso() > 300000, (arqTxt(arqL().find(a => a.nome === 'relazione_prova.pdf')) || '').includes('SOTTOSERVIZI'), mget('ck').conversa.some(x => x.arqs?.length === 2)]")
        chk(r == [n_arq, True, True, True], f"depois de recarregar: {n_arq} arquivos, o texto (inclusive o grande) e a conversa com os anexos ({r})")
        await pg.evaluate("sessionStorage.removeItem('__persist'); sessionStorage.removeItem('__now')")

        # 8) privacidade: Carreira fora da IA → a imagem não vai ao Claude
        await pg.evaluate("S.priv.semIA = ['Carreira']; touch('priv', { noUndo: true })"); await pg.wait_for_timeout(100)
        n1 = await pg.evaluate("window.__calls.filter(c => c.kind === 'sample').length")
        await pg.evaluate("CK.chat = true; render()"); await pg.wait_for_timeout(200)
        await pg.evaluate("arqLerMuitos([new File([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='), c => c.charCodeAt(0))], 'privata.png', { type: 'image/png' })])"); await pg.wait_for_timeout(800)
        r = await pg.evaluate(f"[window.__calls.filter(c => c.kind === 'sample').length - {n1}, arqL().find(a => a.nome === 'privata.png')?.aviso || '']")
        chk(r[0] == 0 and "Privacidade" in r[1], f"Carreira fora da IA: a imagem não é enviada e o arquivo diz por quê ({r})")
        await pg.evaluate("S.priv.semIA = []; touch('priv', { noUndo: true })")
        chk(not [e for e in errs if "favicon" not in e], f"arquivos: sem erros no console ({errs[:3]})")
    finally:
        await pg.screenshot(path="lab50_arquivos.png"); await b.close()

async def sem_ferramentas(p):
    b, pg, errs = await open_page(p, w=1280, h=900, hash_="trabalho.hoje", cfg={"realBoot": True, "seedStore": json.dumps(SEED), "noTools": True})
    try:
        await pg.wait_for_timeout(400); await pg.evaluate("CK.chat = true; render()"); await pg.wait_for_timeout(200)
        await pg.set_input_files("#ck_file", [F("relazione_prova.pdf")]); await espera_anexos(pg, 1)
        await pg.evaluate("window.__arqBlock = [{ tipo: 'criar_marco', dados: { nome: 'Consegna PFTE (fallback)', data: '2026-12-15', tipo: 'consegna', projeto: 'Variante SP 23 (teste)', fonte: 'A1 p. 1' } }]")
        await pg.click("[data-act=arqavalia]"); await espera_ia(pg)
        P = await pg.evaluate("window.__arqPrompt")
        r = await pg.evaluate("mget('ck').conversa.at(-1).acoes.map(a => [a.tipo, a.status, a.erro || ''])")
        chk("SOTTOSERVIZI" in P and "nesta visualização você não tem ler_arquivo" in P and r == [["criar_marco", "pendente", ""]], f"sem ferramentas: o texto vai na mensagem e o bloco atlas vira a proposta de marco ({r})")
        chk(not [e for e in errs if "favicon" not in e], f"sem ferramentas: sem erros no console ({errs[:3]})")
    finally:
        await b.close()

async def pomodoro(p):
    b, pg, errs = await open_page(p, w=1440, h=950, hash_="trabalho.pomodoro", cfg={"realBoot": True, "seedStore": json.dumps(SEED)})
    try:
        await pg.evaluate("sessionStorage.removeItem('__persist'); sessionStorage.removeItem('__now')"); await pg.wait_for_timeout(400)
        r = await pg.evaluate("[!!$('#pomo_root'), $('#pomo_t').innerText, $$('.pomof').length, !!$('[data-act=pomogo]'), [...document.querySelectorAll('.subtabs a')].some(x => x.innerText.trim() === 'Pomodoro' && x.classList.contains('on'))]")
        chk(r[0] and r[1] == "25:00" and r[2] == 3 and r[3] and r[4], f"aba Pomodoro no Cockpit: relógio em 25:00, as 3 fases e Iniciar ({r})")
        # plano do dia
        await pg.select_option("#pomo_add", "t1"); await pg.click("[data-act=pomoaddok]"); await pg.wait_for_timeout(150)
        await pg.select_option("#pomo_add", "t2"); await pg.fill("#pomo_addn", "6"); await pg.click("[data-act=pomoaddok]"); await pg.wait_for_timeout(150)
        await pg.fill("#pomo_addtxt", "Responder e-mails (teste)"); await pg.click("[data-act=pomoaddtxt]"); await pg.wait_for_timeout(150)
        r = await pg.evaluate("pomoPlano().map(it => [it.tarefa || it.txt, it.est])")
        chk(r == [["t1", 4], ["t2", 6], ["Responder e-mails (teste)", 1]], f"plano de hoje: tarefa com o padrão (o que cabe, até 4), com número escolhido e atividade escrita ({r})")
        chk(await pg.evaluate("ckT().find(t => t.id === 't1').pomEst") == 14, "a tarefa ganha a estimativa total pelo esforço (6 h × 60 ÷ 25 min ≈ 14)")
        chk("11 de 8" in await pg.evaluate("$('.pomoplh .pill').innerText") and await pg.locator("#pomo_plano .note.st-warn").count() == 1, "plano acima da capacidade (11 de 8): aviso para tirar ou adiar")
        await pg.click("[data-pomoplest$='|-1'] >> nth=1"); await pg.click("[data-pomoplest$='|-1'] >> nth=1"); await pg.click("[data-pomoplest$='|-1'] >> nth=1"); await pg.wait_for_timeout(100)
        await pg.click("[data-pomoplmv$='|1'] >> nth=0"); await pg.wait_for_timeout(100)
        r = await pg.evaluate("[pomoPlano().map(it => [it.tarefa || it.txt, it.est]), $('.pomoplh .pill').innerText]")
        chk(r[0][0] == ["t2", 3] and r[1].startswith("8 de 8"), f"− e ↓ ajustam o plano; cabe na capacidade ({r})")
        # iniciar: começa pela primeira do plano
        await pg.evaluate("pomoD().run.tarefa = ''; pomoD().run.txt = ''")
        await pg.click("[data-act=pomogo]"); await pg.wait_for_timeout(1200)
        r = await pg.evaluate("[pomoRun().st, pomoRun().fase, pomoRun().tarefa, !!pomoRun().pl, $('#pomo_t').innerText]")
        chk(r[:4] == ["rodando", "foco", "t2", True] and r[4] in ("25:00", "24:59", "24:58"), f"Iniciar: foco de 25 min na primeira tarefa do plano ({r})")
        tt = await pg.evaluate("document.title"); chk(tt.startswith("● 25:00 · Foco") or tt.startswith("● 24:5"), f"o tempo aparece no título da aba ({tt})")
        # pausar, +5, retomar
        await pg.click("[data-act=pomopausa]"); await pg.evaluate("__clock.shift(120000)"); await pg.wait_for_timeout(1100)
        r1 = await pg.evaluate("[pomoRun().st, $('#pomo_t').innerText, pomoRun().pausas]")
        await pg.click("[data-act=pomomais]"); await pg.click("[data-act=pomogo]"); await pg.wait_for_timeout(1100)
        r2 = await pg.evaluate("[pomoRun().st, Math.round(pomoResta() / 60000)]")
        chk(r1[0] == "pausado" and r1[1].startswith("24:5") and r1[2] == 1 and r2 == ["rodando", 30], f"Pausar congela o relógio (2 min parados não contam), +5 min estende, Retomar continua ({r1}, {r2})")
        # interrupções: interna vai para Para depois; externa cria lembrete de retorno
        await pg.click("[data-pomoint=i]"); await pg.fill("#pomo_nota", "Ideia: checar o e-mail do RUP (teste)"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(150)
        await pg.click("[data-pomoint=e]"); await pg.fill("#pomo_nota", "Luca pediu o arquivo (teste)"); await pg.fill("#pomo_hora", "11:30"); await pg.click("[data-act=pomonotaok]"); await pg.wait_for_timeout(200)
        r = await pg.evaluate("[pomoRun().int, pomoD().notas.map(n => [n.tipo, n.txt]), S.secretario.lembretes.filter(l => l.texto.startsWith('Retornar:')).map(l => [l.texto, l.quando])]")
        chk(r[0] == {"i": 1, "e": 1} and len(r[1]) == 2 and r[2] == [["Retornar: Luca pediu o arquivo (teste)", "2026-10-09T11:30"]], f"interrupções contadas; a interna fica em Para depois; a externa vira lembrete de retorno às 11:30 ({r})")
        # Secretário quieto durante o foco (os lembretes com hora continuam)
        await pg.evaluate("SEC.nudge = null; secTick()"); q1 = await pg.evaluate("SEC.nudge")
        chk(q1 is None, "durante o foco o Secretário não mostra os avisos do dia")
        # recarregar no meio do foco: o relógio continua certo
        rest0 = await pg.evaluate("pomoResta()")
        await pg.wait_for_timeout(1200); await pg.evaluate(GUARDA)
        await pg.reload(); await pg.wait_for_timeout(1600)
        r = await pg.evaluate("[pomoRun().st, pomoRun().fase, pomoRun().tarefa, Math.round(pomoResta() / 1000)]")
        chk(r[:3] == ["rodando", "foco", "t2"] and abs(r[3] - (rest0 / 1000 - 3)) <= 4, f"recarregar no meio do foco: continua rodando, na mesma tarefa, com o tempo certo ({r}, antes {round(rest0 / 1000)} s)")
        await pg.evaluate("sessionStorage.removeItem('__persist'); sessionStorage.removeItem('__now')")
        # fim do foco com o app aberto: registra, começa a pausa curta, revisão
        await pg.evaluate("__clock.shift(pomoResta() + 1500)"); await pg.wait_for_timeout(1300)
        r = await pg.evaluate("[pomoRun().fase, pomoRun().st, pomoRun().n, pomoLog().length, pomoLog().at(-1).ok, pomoLog().at(-1).min, pomoLog().at(-1).tarefa, pomoLog().at(-1).int, pomoLog().at(-1).pausas]")
        chk(r == ["curta", "rodando", 1, 1, True, 30, "t2", {"i": 1, "e": 1}, 1], f"fim do foco: registrado (30 min, tarefa, interrupções, 1 pausa) e a pausa curta começa sozinha ({r})")
        chk(await pg.locator(".pomorev").count() == 1 and await pg.locator("#pomo_plano .pomobox i.ok").count() == 1, "aparece a revisão do pomodoro e o quadradinho do plano fica preenchido")
        await pg.click("[data-pomoq$='|3']"); await pg.fill("#pomo_revnota", "Modelo federado: disciplina idraulica (teste)"); await pg.keyboard.press("Tab"); await pg.wait_for_timeout(150)
        chk(await pg.evaluate("[pomoLog().at(-1).q, pomoLog().at(-1).nota]") == [3, "Modelo federado: disciplina idraulica (teste)"], "como foi o foco e o que fez ficam no registro")
        await pg.evaluate("SEC.nudge = null; secTick()")
        chk(await pg.evaluate("!!SEC.nudge") is True, "na pausa o Secretário volta a avisar")
        # fim da pausa: foco seguinte espera (começar o foco sozinho está desligado)
        await pg.evaluate("__clock.shift(pomoResta() + 1500)"); await pg.wait_for_timeout(1300)
        chk(await pg.evaluate("[pomoRun().fase, pomoRun().st, pomoRun().pronto]") == ["foco", "parado", True], "fim da pausa: o próximo foco fica pronto, esperando")
        # mais 3 focos: o 4º leva à pausa longa; pular pausa
        for k in range(3):
            await pg.evaluate("pomoIniciar()"); await pg.evaluate("__clock.shift(pomoResta() + 1200)"); await pg.wait_for_timeout(1250)
            if k < 2: await pg.evaluate("pomoAnular('pausa pulada')")
        chk(await pg.evaluate("[pomoRun().fase, pomoRun().n]") == ["longa", 4], "o 4º pomodoro da série leva à pausa longa")
        await pg.click("[data-act=pomopula]"); await pg.wait_for_timeout(150)
        chk(await pg.evaluate("[pomoRun().fase, pomoRun().n, pomoRun().st]") == ["foco", 0, "parado"], "pular a pausa longa começa uma série nova")
        # anular e concluir agora
        await pg.evaluate("pomoIniciar()"); await pg.evaluate("__clock.shift(5*60000)"); await pg.wait_for_timeout(1100)
        await pg.click("[data-act=pomoanula]"); await pg.click("[data-act=pomoanula]"); await pg.wait_for_timeout(150)
        r = await pg.evaluate("[pomoLog().at(-1).ok, pomoLog().at(-1).min, pomoRun().st]")
        chk(r == [False, 5, "parado"], f"Anular (com confirmação): o pomodoro fica no registro como anulado e não conta ({r})")
        await pg.evaluate("pomoIniciar()"); await pg.evaluate("__clock.shift(20*60000)"); await pg.wait_for_timeout(1100)
        await pg.click("[data-act=pomoagora]"); await pg.wait_for_timeout(200)
        r = await pg.evaluate("[pomoLog().at(-1).ok, pomoLog().at(-1).min, pomoLog().at(-1).motivo, pomoRun().fase]")
        chk(r == [True, 20, "encurtado", "curta"], f"Concluir agora conta o pomodoro com os minutos reais e marca como encurtado ({r})")
        await pg.evaluate("pomoAnular('pausa pulada')")
        # modo estrito: sem Pausar
        await pg.check("[data-pomocfg=estrito]"); await pg.wait_for_timeout(150)
        await pg.evaluate("pomoIniciar()"); await pg.wait_for_timeout(200)
        chk(await pg.locator("[data-act=pomopausa]").count() == 0, "modo estrito: não existe Pausar durante o foco")
        await pg.keyboard.press("Escape"); await pg.evaluate("document.activeElement.blur()")
        await pg.keyboard.press(" "); await pg.wait_for_timeout(200)
        chk(await pg.evaluate("pomoRun().st") == "parado", "Espaço no modo estrito interrompe (anula) o foco: não existe pausa")
        await pg.uncheck("[data-pomocfg=estrito]"); await pg.wait_for_timeout(100); await pg.evaluate("document.activeElement.blur()")
        await pg.keyboard.press(" "); await pg.wait_for_timeout(200)
        r1 = await pg.evaluate("pomoRun().st"); await pg.keyboard.press(" "); await pg.wait_for_timeout(200); r2 = await pg.evaluate("pomoRun().st")
        chk([r1, r2] == ["rodando", "pausado"], f"Espaço inicia e pausa na aba Pomodoro ({r1}, {r2})")
        # desfazer um ajuste sem perder o relógio (o relógio gravou depois)
        await pg.fill("[data-pomocfg=foco]", "30"); await pg.press("[data-pomocfg=foco]", "Tab"); await pg.wait_for_timeout(150)
        await pg.evaluate("pomoIniciar()"); await pg.wait_for_timeout(300)
        id0 = await pg.evaluate("pomoRun().id")
        await pg.evaluate("document.activeElement.blur()"); await pg.keyboard.press("Control+z"); await pg.wait_for_timeout(300)
        r = await pg.evaluate("[pomoCfg().foco, pomoRun().st, pomoRun().id]")
        chk(r == [25, "rodando", id0], f"Ctrl+Z desfaz o ajuste (30 → 25 min) sem parar o relógio que gravou depois ({r})")
        # mini relógio nas outras abas; botão na barra do Cockpit
        await pg.evaluate("location.hash = 'hoje'"); await pg.wait_for_timeout(500)
        r = await pg.evaluate("[!$('#pomini').hidden, $('#pomini b').innerText, !!$('#pomini [data-act=pomopausa]')]")
        chk(r[0] and r[1].count(":") == 1 and r[2], f"mini relógio em outra aba, com Pausar ({r})")
        await pg.click("#pomini [data-act=pomopausa]"); await pg.wait_for_timeout(150)
        chk(await pg.evaluate("pomoRun().st") == "pausado", "o mini relógio pausa")
        await pg.click("#pomini [data-act=pomoabre]"); await pg.wait_for_timeout(500)
        chk(await pg.evaluate("[location.hash, $('#pomini').hidden]") == ["#trabalho.pomodoro", True], "tocar no mini relógio abre a aba Pomodoro (e ele some ali)")
        await pg.evaluate("location.hash = 'trabalho.kanban'"); await pg.wait_for_timeout(500)
        chk(await pg.locator("#ck_pomopill").count() == 1, "na barra do Cockpit, o botão do Pomodoro com o tempo")
        # anular para seguir; o botão do cartão começa um pomodoro naquela tarefa
        await pg.evaluate("pomoAnular()")
        await pg.click("[data-pomotar=t3]"); await pg.wait_for_timeout(300)
        chk(await pg.evaluate("[pomoRun().st, pomoRun().tarefa]") == ["rodando", "t3"], "o botão de relógio no cartão da tarefa começa um pomodoro nela")
        # fim de fase com o app fechado: registra na hora certa e não encadeia
        await pg.wait_for_timeout(1300); await pg.evaluate(GUARDA)
        fim = await pg.evaluate("pomoRun().t0 + pomoRun().dur")
        await pg.reload(); await pg.evaluate("__clock.shift(2*3600e3)"); await pg.wait_for_timeout(1800)
        r = await pg.evaluate(f"[pomoRun().fase, pomoRun().st, pomoLog().at(-1).tarefa, pomoLog().at(-1).ok, Math.abs(pomoLog().at(-1).fim - {fim}) < 2000]")
        chk(r == ["curta", "parado", "t3", True, True], f"com o app fechado 2 h: o pomodoro conta na hora em que acabou e a pausa espera (não encadeia) ({r})")
        await pg.evaluate("sessionStorage.removeItem('__persist'); sessionStorage.removeItem('__now')")
        # métricas e CSV
        await pg.evaluate("location.hash = 'trabalho.pomodoro'"); await pg.wait_for_timeout(500)
        k = await pg.evaluate("[...document.querySelectorAll('.pomokpi')].map(x => x.innerText.split('\\n')[0] + '=' + x.innerText.split('\\n')[1])")
        chk(any(x.startswith("Pomodoros=6") for x in k) and any(x.startswith("Concluídos=") for x in k) and await pg.locator("#pomo_stats svg").count() >= 1 and await pg.locator(".pomoheat .pomohc").count() >= 7 * 12, f"métricas: contagem, taxa de conclusão, gráfico por dia e mapa por hora ({k[:4]})")
        await pg.click("[data-act=pomocsv]"); await pg.wait_for_timeout(300)
        sv = await pg.evaluate("window.__saved.at(-1)")
        import base64
        csv = base64.b64decode(sv["b64"]).decode("utf-8") if sv else ""
        chk(sv and sv["filename"] == "pomodoros-2026-10-09.csv" and csv.count("\n") == 7 and "T2 Modello federato (teste)" in csv, f"Exportar o registro em CSV ({sv and sv['filename']}, {csv.count(chr(10))} linhas)")
        # PMO: plano de foco proposto e aprovado; o ESTADO traz o FOCO
        await pg.evaluate("window.__focoPlan = { itens: [{ tarefa: 'T1', pomodoros: 2 }, { texto: 'Revisar pranchas (teste)', pomodoros: 1 }] }")
        await pg.click("[data-act=pomopmo]"); await espera_ia(pg)
        P = await pg.evaluate("window.__focoPrompt")
        chk("FOCO (Pomodoro de 25 min; capacidade do dia: 8)" in P and "Plano de hoje:" in P, "o PMO lê o FOCO: capacidade, feitos de hoje, plano e histórico")
        await pg.click("[data-act=ckapall]"); await pg.wait_for_timeout(300)
        chk(await pg.evaluate("pomoPlano().map(it => [it.tarefa || it.txt, it.est])") == [["t1", 2], ["Revisar pranchas (teste)", 1]], "aprovar o plano de foco do PMO substitui o plano de hoje")
        # formulário da tarefa: estimativa em pomodoros
        await pg.evaluate("ckTarForm('t3')"); await pg.wait_for_timeout(200)
        await pg.fill("#dlg [name=pomEst]", "5"); await pg.click("#dlg button.primary"); await pg.wait_for_timeout(200)
        chk(await pg.evaluate("ckT().find(t => t.id === 't3').pomEst") == 5, "o formulário da tarefa tem Estimativa (pomodoros)")
        chk(not [e for e in errs if "favicon" not in e], f"pomodoro: sem erros no console ({errs[:3]})")
    finally:
        await pg.screenshot(path="lab50_pomodoro.png", full_page=True); await b.close()

async def celular(p):
    b, pg, errs = await open_page(p, w=390, h=844, hash_="trabalho.pomodoro", cfg={"realBoot": True, "seedStore": json.dumps(SEED)})
    try:
        await pg.wait_for_timeout(400); await pg.evaluate("CK.chat = true; render()"); await pg.wait_for_timeout(250)
        chk(await overflow(pg) == [390, 390], "celular: a aba Pomodoro cabe na largura, com o PMO aberto")
        r = await pg.evaluate("(() => { const t = $('#pomo_timer').getBoundingClientRect().top, c = $('.ckside').getBoundingClientRect().top; return t < c; })()")
        chk(r, "celular: na aba Pomodoro o relógio vem antes do chat")
        await pg.click("[data-act=pomogo]"); await pg.evaluate("location.hash = 'hoje'"); await pg.wait_for_timeout(500)
        r = await pg.evaluate("(() => { const e = $('#pomini').getBoundingClientRect(); return [e.left >= 0, e.right <= innerWidth, e.bottom <= innerHeight]; })()")
        chk(r == [True, True, True], f"celular: o mini relógio fica dentro da tela ({r})")
        await pg.evaluate("location.hash = 'trabalho.hoje'"); await pg.wait_for_timeout(400)
        await pg.set_input_files("#ck_file", [F("cronoprogramma_prova.xlsx")]); await espera_anexos(pg, 1)
        chk(await overflow(pg) == [390, 390] and await pg.locator("#ck_anx .anx").count() == 1, "celular: chips de anexo sem rolar para o lado")
        await pg.evaluate("arqImpDlg(arqL()[0].id)"); await pg.wait_for_timeout(250)
        r = await pg.evaluate("(() => { const d = $('#dlg').getBoundingClientRect(); return [d.left >= 0, d.right <= innerWidth]; })()")
        chk(r == [True, True], f"celular: a importação cabe na tela (a tabela rola dentro) ({r})")
        chk(not [e for e in errs if "favicon" not in e], f"celular: sem erros no console ({errs[:3]})")
    finally:
        await pg.screenshot(path="lab50_celular.png"); await b.close()

async def exemplo(p):
    b, pg, errs = await open_page(p, w=1440, h=950, hash_="trabalho.pomodoro")
    try:
        await pg.wait_for_timeout(500)
        r = await pg.evaluate("[IS_EXAMPLE, pomoLog().length > 40, pomoPlano().length, arqL().map(a => a.nome), (() => { const s = pomoStats(30); return [s.ok > 20, s.mae != null, s.tarefas.length > 1]; })()]")
        chk(r[0] and r[1] and r[2] == 4 and r[3] == ["verbale_coordinamento_esempio.txt"] and r[4] == [True, True, True], f"Exemplo: 4 semanas de pomodoros, plano de hoje, estimativas e um verbale anexado ({r[:4]})")
        P = await pg.evaluate("ckPrompt(false)")
        chk("FOCO (Pomodoro de 25 min" in P and "A1 “verbale_coordinamento_esempio.txt”" in P, "Exemplo: o PMO lê o FOCO e a lista de arquivos no ESTADO")
        chk(await pg.locator(".pomokpi").count() >= 6 and await pg.locator("#pomo_plano .pomopl li").count() == 4, "Exemplo: métricas e plano na tela")
        chk(not [e for e in errs if "favicon" not in e], f"Exemplo: sem erros no console ({errs[:3]})")
    finally:
        await b.close()

async def xss(p):
    """nome e conteúdo de arquivo com HTML não viram código em nenhuma tela (chips, biblioteca, texto, importação, chat, tarefas)"""
    d = FIX / "xss"; d.mkdir(exist_ok=True)
    (d / "maligno.xml").write_text('<?xml version="1.0" encoding="UTF-8"?><Project xmlns="http://schemas.microsoft.com/project"><Name>&lt;img src=x onerror="window.__xss=1"&gt;</Name><Tasks><Task><UID>1</UID><ID>1</ID><Name>&lt;img src=x onerror="window.__xss=2"&gt;</Name><WBS>1&lt;b&gt;</WBS><Start>&lt;img src=x</Start><Finish>2026-11-01T17:00:00</Finish><Duration>PT8H0M0S</Duration><Summary>0</Summary><Milestone>0</Milestone></Task><Task><UID>2</UID><ID>2</ID><Name>Normale</Name><Start>2026-11-02T08:00:00</Start><Finish>2026-11-03T17:00:00</Finish><Duration>PT16H0M0S</Duration><Summary>0</Summary><Milestone>0</Milestone><PredecessorLink><PredecessorUID>1&lt;svg onload=window.__xss=3&gt;</PredecessorUID><Type>1</Type></PredecessorLink></Task></Tasks></Project>', encoding="utf-8")
    (d / "x<img src=x onerror=window.__xss=6>.csv").write_text('Attività;Inizio;Fine\n"<img src=x onerror=window.__xss=4>";01/11/2026;02/11/2026\n"<script>window.__xss=5</script>";03/11/2026;04/11/2026\n', encoding="utf-8")
    b, pg, errs = await open_page(p, w=1440, h=900, hash_="trabalho.hoje")
    try:
        await pg.evaluate("CK.chat = true; render()"); await pg.wait_for_timeout(300)
        await pg.set_input_files("#ck_file", [str(x) for x in sorted(d.iterdir())]); await espera_anexos(pg, 2)
        await pg.evaluate("arqDlg(); ARQ.ver = arqL().find(a => a.ext === 'xml').id; arqDlgPaint()"); await pg.wait_for_timeout(200)
        await pg.evaluate("$('#dlg').close(); arqImpDlg(arqL().find(a => a.ext === 'csv').id)"); await pg.wait_for_timeout(200)
        await pg.evaluate("$('#dlg').close(); window.__arqPlan = [['importar_cronograma', { arquivo: arqL().find(a => a.ext === 'xml').cod, projeto: 'Variante SP 23' }]]")
        await pg.click("[data-act=arqavalia]"); await espera_ia(pg); await pg.click("[data-act=ckapall]"); await pg.wait_for_timeout(300)
        for h in ["trabalho.lista", "trabalho.pomodoro", "trabalho.kanban"]: await pg.evaluate(f"location.hash = '{h}'"); await pg.wait_for_timeout(350)
        r = await pg.evaluate("[window.__xss ?? null, document.querySelectorAll('img[onerror], svg[onload]').length, ckT().find(t => t.titulo.startsWith('<img'))?.inicio ?? null]")
        chk(r == [None, 0, ""], f"HTML no nome e no conteúdo do arquivo não executa em nenhuma tela; data de início inválida fica vazia ({r})")
    finally:
        await b.close()

async def formatos(p):
    """detalhes de leitura: cronograma numa tabela do Word (células mescladas, marco só pelo nome), lista por estilo, tabela de slide em linhas, porcentagem do Excel e do OpenDocument"""
    b, pg, errs = await open_page(p, w=1440, h=900, hash_="trabalho.hoje")
    try:
        await pg.evaluate("CK.chat = true; render()"); await pg.wait_for_timeout(300)
        lote = ["ata_prova.docx", "kickoff_prova.pptx", "cronoprogramma_prova.xlsx", "programma_prova.ods"]
        await pg.set_input_files("#ck_file", [F(n) for n in lote]); st = await espera_anexos(pg, len(lote))
        chk(st == ["ok"] * len(lote), f"4 arquivos lidos ({st})")
        x = await pg.evaluate(ARQ, "ata_prova.docx"); cr = {t["nome"]: t for t in (x["cr"] or [])}
        c, e, s = cr.get("Concretagem do bloco (prova)", {}), cr.get("Entrega do bloco (prova)", {}), cr.get("Sondagem complementar (prova)", {})
        chk(x["k"] == "cronograma" and x["n"] == 4 and "tabela 1 do documento" in (x["info"] or ""), f"Word: a tabela de cronograma da ata vira cronograma importável ({x['k']}, {x['n']}, {x['info']})")
        chk(c.get("marco") is False and c.get("h") == 8 and e.get("marco") is True, f"mesmo dia sem duração: “Concretagem” é atividade de 1 dia, “Entrega” é marco (pelo nome) ({c.get('marco')}, {c.get('h')}, {e.get('marco')})")
        chk(s.get("resp") == "Giulia" and s.get("ini") == "" and s.get("fim") == "", f"célula mesclada (“a definir” em Início e Fim) não empurra o Responsável para a coluna errada ({s.get('resp')}, {s.get('ini')!r})")
        chk("\n- Antecipar a concretagem do bloco (prova)." in x["t"] and "Cronograma acordado (prova)\nAtividade | Início | Fim | Responsável" in x["t"], "Word: item de lista pelo estilo (sem numeração própria) e a linha de título da tabela sem barras sobrando")
        chk(x["t"].count("Texto movido (prova).") == 1 and x["t"].rstrip().endswith("Texto movido (prova)."), "Word: texto movido com controle de alterações aparece uma vez, no lugar novo")
        r = await pg.evaluate("(() => { const a = arqL().find(a => a.nome === 'ata_prova.docx'); return arqImpPlano(a).map(x => [x.t.nome, x.marco]); })()")
        chk(r == [["Fundação do bloco (prova)", False], ["Concretagem do bloco (prova)", False], ["Entrega do bloco (prova)", True], ["Sondagem complementar (prova)", False]], f"importação da ata: 3 tarefas e 1 marco ({r})")
        x = await pg.evaluate(ARQ, "kickoff_prova.pptx")
        chk("Rischio | Prob. | Impatto\nRete gas (prova) | Alta | Alto\nMeteo (prova) | Media | Medio" in x["t"] and "Interferenza con la rete gas" in x["t"], "PowerPoint: tabela do slide sai linha a linha (a | b | c)")
        x = await pg.evaluate(ARQ, "cronoprogramma_prova.xlsx"); m = next((t for t in (x["cr"] or []) if t["wbs"] == "1.2"), {})
        chk("| Luca | 40%" in x["t"] and "| 100%" in x["t"] and m.get("pct") == 40, f"Excel: célula com formato de porcentagem aparece como 40% (não 0.4) e o progresso continua 40 ({m.get('pct')})")
        x = await pg.evaluate(ARQ, "programma_prova.ods"); m = next((t for t in (x["cr"] or []) if t["nome"].startswith("Modello BIM")), {})
        chk("| 40%" in x["t"] and m.get("pct") == 40 and x["chars"] < 2000, f"OpenDocument planilha: porcentagem como 40% e progresso 40 ({m.get('pct')}, {x['chars']})")
        chk(not [e for e in errs if "favicon" not in e], f"sem erros no console ({errs[:3]})")
    finally:
        await b.close()

async def pomo_aba(p):
    """aba escondida: o fim da fase tem despertador próprio (setTimeout armado no clique e ao esconder a aba), não depende só do tique de 1 s que o navegador espaça"""
    b, pg, errs = await open_page(p, w=1280, h=850, hash_="trabalho.pomodoro")
    try:
        await pg.wait_for_timeout(300)
        r = await pg.evaluate("""(() => { const o = []; pomoIniciar('foco'); o.push(!!POMO.fimT); const t1 = POMO.fimT; pomoMais(5); o.push(!!POMO.fimT && POMO.fimT !== t1); pomoPausar(); o.push(POMO.fimT === null); pomoIniciar(); o.push(!!POMO.fimT);
            clearTimeout(POMO.fimT); POMO.fimT = null; Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); o.push(!!POMO.fimT);
            delete document.hidden; return o; })()""")
        chk(r == [True, True, True, True, True], f"despertador do fim da fase: arma ao iniciar, rearma no +5, desarma na pausa, arma ao esconder a aba ({r})")
        r = await pg.evaluate("""new Promise(res => { const run = pomoRun(), n0 = pomoLog().length; run.dur = pomoDecorrido(run) + 1200; pomoArma();
            const k = setInterval(() => { if (pomoLog().length > n0) { clearInterval(k); res([pomoLog().at(-1).ok, pomoRun().fase, !!POMO.fimT]); } }, 50); setTimeout(() => { clearInterval(k); res(null); }, 6000); })""")
        chk(r == [True, "curta", True], f"a fase acaba na hora marcada, o pomodoro é registrado e a pausa que começou sozinha já tem o despertador dela ({r})")
        chk(not [e for e in errs if "favicon" not in e], f"sem erros no console ({errs[:3]})")
    finally:
        await b.close()

async def main():
    async with async_playwright() as p:
        await xss(p)
        await exemplo(p)
        await arquivos(p)
        await formatos(p)
        await sem_ferramentas(p)
        await pomodoro(p)
        await pomo_aba(p)
        await celular(p)
    print(f"{ok} ok, {bad} falhas")

asyncio.run(main())
