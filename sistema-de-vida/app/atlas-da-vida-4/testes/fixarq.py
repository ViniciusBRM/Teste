"""Arquivos de teste do PMO (conteúdo fictício), gerados só com a biblioteca padrão do Python (sem Office nem LibreOffice):
PDF com texto e PDF só com desenho (digitalizado), Word, Excel (cronograma com datas de verdade do Excel), PowerPoint,
OpenDocument (texto e planilha), CSV em Windows-1252, MS Project XML, Primavera XER, BCF, IFC, DXF, e-mail, PNG, ZIP,
texto grande (acima do limite guardado) e um .doc antigo (não suportado)."""
import datetime, io, pathlib, struct, zipfile, zlib

TEAM = {"luca": "Luca", "giulia": "Giulia"}   # nomes da equipe do Exemplo (fictícia)
D = lambda s: datetime.date.fromisoformat(s)
SERIAL = lambda d: (d - datetime.date(1899, 12, 30)).days
ESC = lambda s: s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")
CRONO = [  # id, wbs, nome, durata, inizio, fine, predecessori, risorse, %
    (1, "1", "Progettazione PFTE (prova)", "30 g", "2026-10-12", "2026-11-20", "", "", 20),
    (2, "1.1", "Rilievo topografico di prova", "5 g", "2026-10-12", "2026-10-16", "", "Luca", 100),
    (3, "1.2", "Modello BIM stradale di prova", "10 g", "2026-10-19", "2026-10-30", "2", "Luca", 40),
    (4, "1.3", "Relazione idraulica di prova", "8 g", "2026-10-26", "2026-11-04", "2FS+5 g", "Giulia", 0),
    (5, "1.4", "Verifica interferenze di prova", "3 g", "2026-11-02", "2026-11-04", "3;4", "Mario Bianchi (esterno)", 0),
    (6, "1.5", "Consegna PFTE di prova", "0 g", "2026-11-20", "2026-11-20", "5", "", 0),
    (7, "2", "Progetto esecutivo (prova)", "40 g", "2026-11-23", "2027-01-29", "6", "", 0),
    (8, "2.1", "Computo metrico di prova", "15 g", "2026-11-23", "2026-12-11", "6", "Luca", 0),
    (9, "2.2", "Elenco elaborati di prova", "5 g", "2026-12-14", "2026-12-18", "8", "Giulia", 0)]


def _zip(path, files, stored_first=None):
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        if stored_first: z.writestr(zipfile.ZipInfo(stored_first[0]), stored_first[1], compress_type=zipfile.ZIP_STORED)
        for n, d in files: z.writestr(n, d)


def xlsx(path):
    ss, idx = [], {}
    def s(t):
        if t not in idx: idx[t] = len(ss); ss.append(t)
        return idx[t]
    rows = [[("s", "Cronoprogramma lavori · SP 99 Variante di Borgo Esempio (dati di prova)")], [], [("s", h) for h in ["ID", "WBS", "Nome attività", "Durata", "Inizio", "Fine", "Predecessori", "Nomi risorse", "% completamento"]]]
    for (i, w, n, du, a, b, p, r, pc) in CRONO:
        rows.append([("n", i), ("s", w), ("s", n), ("s", du), ("d", SERIAL(D(a))), ("d2", SERIAL(D(b))), ("s", p) if p else None, ("s", r) if r else None, ("p", pc / 100)])
    col = lambda c: "ABCDEFGHIJ"[c]
    def cell(r, c, v):
        if v is None: return ""
        t, x = v; ref = f"{col(c)}{r}"
        if t == "s": return f'<c r="{ref}" t="s"><v>{s(x)}</v></c>'
        if t == "d": return f'<c r="{ref}" s="1"><v>{x}</v></c>'
        if t == "d2": return f'<c r="{ref}" s="2"><v>{x}</v></c>'
        if t == "p": return f'<c r="{ref}" s="3"><v>{x}</v></c>'
        return f'<c r="{ref}"><v>{x}</v></c>'
    sheet = "".join(f'<row r="{r}">' + "".join(cell(r, c, v) for c, v in enumerate(row)) + "</row>" for r, row in enumerate(rows, 1))
    sh1 = f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>{sheet}</sheetData></worksheet>'
    sh2 = '<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Nota: la consegna IFC 4.3 è richiesta con il PFTE (prova).</t></is></c></row></sheetData></worksheet>'
    sst = '<?xml version="1.0" encoding="UTF-8"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' + "".join(
        (f"<si><r><t>{ESC(t[:5])}</t></r><r><t>{ESC(t[5:])}</t></r><rPh><t>X</t></rPh></si>" if t == "Nome attività" else f"<si><t>{ESC(t)}</t></si>") for t in ss) + "</sst>"
    sty = '<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy;@"/></numFmts><cellXfs count="4"><xf numFmtId="0"/><xf numFmtId="14" applyNumberFormat="1"/><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="9" applyNumberFormat="1"/></cellXfs></styleSheet>'
    wb = '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Cronoprogramma" sheetId="1" r:id="rId1"/><sheet name="Note" sheetId="2" r:id="rId2"/></sheets></workbook>'
    rels = '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="/xl/worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>'
    ct = '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/></Types>'
    root = '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'
    _zip(path, [("[Content_Types].xml", ct), ("_rels/.rels", root), ("xl/workbook.xml", wb), ("xl/_rels/workbook.xml.rels", rels), ("xl/styles.xml", sty), ("xl/sharedStrings.xml", sst), ("xl/worksheets/sheet1.xml", sh1), ("xl/worksheets/sheet2.xml", sh2)])


def docx(path):
    W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
    NUM = '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>'
    sty = lambda st: '<w:pStyle w:val="%s"/>' % st if st else ""
    p = lambda t, st=None, num=False: '<w:p><w:pPr>' + sty(st) + (NUM if num else "") + '</w:pPr><w:r><w:t xml:space="preserve">' + ESC(t) + '</w:t></w:r></w:p>'
    tc = lambda t: f"<w:tc><w:p><w:r><w:t>{ESC(t)}</w:t></w:r></w:p></w:tc>"
    tab = "<w:tbl>" + "".join("<w:tr>" + "".join(tc(c) for c in r) + "</w:tr>" for r in [["Elaborato", "Data"], ["Relazione generale (prova)", "15/12/2026"], ["Planimetria 1:2000 (prova)", "18/12/2026"]]) + "</w:tbl>"
    body = (p("Capitolato informativo di prova", "Titolo1") + p("La consegna del PFTE è prevista entro il 15/12/2026, con il modello IFC 4.3.") + p("Requisiti principali", "Heading2")
            + p("Federazione dei modelli settimanale", num=True) + p("Clash detection Stradale × Idraulica", num=True)
            + '<w:p><w:r><w:t xml:space="preserve">Parola </w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>divisa</w:t></w:r><w:r><w:tab/><w:t>dopo tab</w:t></w:r><w:del><w:r><w:delText>testo cancellato</w:delText></w:r></w:del></w:p>' + tab)
    doc = f'<?xml version="1.0" encoding="UTF-8"?><w:document {W}><w:body>{body}</w:body></w:document>'
    com = f'<?xml version="1.0" encoding="UTF-8"?><w:comments {W}><w:comment w:id="0" w:author="Revisore di prova"><w:p><w:r><w:t>Verificare la data con il RUP.</w:t></w:r></w:p></w:comment></w:comments>'
    ct = '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'
    _zip(path, [("[Content_Types].xml", ct), ("word/document.xml", doc), ("word/comments.xml", com)])


def ata(path):
    """ata com o cronograma numa tabela: linha de título mesclada (gridSpan 4) e “a definir” ocupando Início e Fim (gridSpan 2)"""
    W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
    p = lambda t, st=None: '<w:p><w:pPr>' + (f'<w:pStyle w:val="{st}"/>' if st else "") + '</w:pPr><w:r><w:t xml:space="preserve">' + ESC(t) + '</w:t></w:r></w:p>'
    tc = lambda t, span=1: '<w:tc>' + (f'<w:tcPr><w:gridSpan w:val="{span}"/></w:tcPr>' if span > 1 else "") + f'<w:p><w:r><w:t>{ESC(t)}</w:t></w:r></w:p></w:tc>'
    linhas = [[("Cronograma acordado (prova)", 4)], [("Atividade", 1), ("Início", 1), ("Fim", 1), ("Responsável", 1)],
              [("Fundação do bloco (prova)", 1), ("03/11/2026", 1), ("13/11/2026", 1), ("Luca", 1)],
              [("Concretagem do bloco (prova)", 1), ("14/11/2026", 1), ("14/11/2026", 1), ("Luca", 1)],
              [("Entrega do bloco (prova)", 1), ("20/11/2026", 1), ("20/11/2026", 1), ("Giulia", 1)],
              [("Sondagem complementar (prova)", 1), ("a definir", 2), ("Giulia", 1)]]
    tab = "<w:tbl>" + "".join("<w:tr>" + "".join(tc(t, n) for t, n in r) + "</w:tr>" for r in linhas) + "</w:tbl>"
    mv = lambda tag: f'<w:p><w:{tag} w:id="1" w:author="Revisor (prova)"><w:r><w:t>Texto movido (prova).</w:t></w:r></w:{tag}></w:p>'   # controle de alterações: o mesmo texto sai de um lugar e entra em outro
    body = p("Ata de reunião de obra (prova)", "Title") + mv("moveFrom") + p("Antecipar a concretagem do bloco (prova).", "ListBullet") + p("Revisar o projeto elétrico (prova).", "ListBullet") + tab + mv("moveTo")
    doc = f'<?xml version="1.0" encoding="UTF-8"?><w:document {W}><w:body>{body}</w:body></w:document>'
    _zip(path, [("word/document.xml", doc)])


def pptx(path):
    A = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
    tbl = lambda rows: '<p:graphicFrame><a:graphic><a:graphicData><a:tbl>' + "".join("<a:tr>" + "".join(f"<a:tc><a:txBody><a:p><a:r><a:t>{ESC(c)}</a:t></a:r></a:p></a:txBody></a:tc>" for c in r) + "</a:tr>" for r in rows) + '</a:tbl></a:graphicData></a:graphic></p:graphicFrame>'
    sl = lambda ps, rows=None: f'<?xml version="1.0" encoding="UTF-8"?><p:sld {A}><p:cSld><p:spTree><p:sp><p:txBody>' + "".join(f"<a:p><a:r><a:t>{ESC(x)}</a:t></a:r></a:p>" for x in ps) + "</p:txBody></p:sp>" + (tbl(rows) if rows else "") + "</p:spTree></p:cSld></p:sld>"
    pres = f'<?xml version="1.0" encoding="UTF-8"?><p:presentation {A}><p:sldIdLst><p:sldId id="256" r:id="rId2"/><p:sldId id="257" r:id="rId3"/></p:sldIdLst></p:presentation>'
    rel = lambda items: '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + "".join(f'<Relationship Id="{i}" Type="x" Target="{t}"/>' for i, t in items) + "</Relationships>"
    notes = f'<?xml version="1.0" encoding="UTF-8"?><p:notes {A}><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>Ricordare il rischio sottoservizi (prova)</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:notes>'
    _zip(path, [("ppt/presentation.xml", pres), ("ppt/_rels/presentation.xml.rels", rel([("rId2", "slides/slide1.xml"), ("rId3", "slides/slide2.xml")])),
                ("ppt/slides/slide1.xml", sl(["Kick-off SP 99 (prova)", "Obiettivo: PFTE entro dicembre"])), ("ppt/slides/slide2.xml", sl(["Rischi (prova)", "Interferenza con la rete gas"], [["Rischio", "Prob.", "Impatto"], ["Rete gas (prova)", "Alta", "Alto"], ["Meteo (prova)", "Media", "Medio"]])),
                ("ppt/slides/_rels/slide2.xml.rels", rel([("rId1", "../notesSlides/notesSlide2.xml")])), ("ppt/notesSlides/notesSlide2.xml", notes)])


def odt(path):
    N = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0"'
    c = f'<?xml version="1.0" encoding="UTF-8"?><office:document-content {N}><office:body><office:text><text:h text:outline-level="1">Verbale di riunione (prova)</text:h><text:p>Presenti: Luca,<text:s text:c="2"/>Giulia</text:p><text:list><text:list-item><text:p>Azione: aggiornare il modello entro il 30/10/2026</text:p></text:list-item></text:list><table:table table:name="T1"><table:table-row><table:table-cell><text:p>Chi</text:p></table:table-cell><table:table-cell><text:p>Cosa</text:p></table:table-cell></table:table-row><table:table-row><table:table-cell><text:p>Giulia</text:p></table:table-cell><table:table-cell><text:p>Relazione idraulica</text:p></table:table-cell></table:table-row></table:table></office:text></office:body></office:document-content>'
    _zip(path, [("content.xml", c)], stored_first=("mimetype", "application/vnd.oasis.opendocument.text"))


def ods(path):
    N = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0"'
    cell = lambda v: (f'<table:table-cell office:value-type="date" office:date-value="{v[1]}"><text:p>{v[1]}</text:p></table:table-cell>' if isinstance(v, tuple) and v[0] == "d"
                      else f'<table:table-cell office:value-type="percentage" office:value="{v[1]}"><text:p>{round(v[1] * 100)}%</text:p></table:table-cell>' if isinstance(v, tuple)
                      else f'<table:table-cell office:value-type="float" office:value="{v}"><text:p>{v}</text:p></table:table-cell>' if isinstance(v, (int, float))
                      else f'<table:table-cell office:value-type="string"><text:p>{ESC(v)}</text:p></table:table-cell>')
    rows = [["Attività", "Inizio", "Fine", "Durata", "% completamento"]] + [[n, ("d", a), ("d", b), du, ("p", pc / 100)] for (_, _, n, du, a, b, _p, _r, pc) in CRONO[1:5]]
    body = "".join("<table:table-row>" + "".join(cell(v) for v in r) + '<table:table-cell table:number-columns-repeated="1000"/></table:table-row>' for r in rows) + '<table:table-row table:number-rows-repeated="1048000"><table:table-cell table:number-columns-repeated="1024"/></table:table-row>'
    c = f'<?xml version="1.0" encoding="UTF-8"?><office:document-content {N}><office:body><office:spreadsheet><table:table table:name="Programma">{body}</table:table></office:spreadsheet></office:body></office:document-content>'
    _zip(path, [("content.xml", c)], stored_first=("mimetype", "application/vnd.oasis.opendocument.spreadsheet"))


def csv(path):
    lin = ["Attività;Inizio;Fine;Durata;Predecessori;Risorse;% completamento"]
    for (i, w, n, du, a, b, p, r, pc) in CRONO[1:6]:
        fa = lambda s: f"{s[8:]}/{s[5:7]}/{s[:4]}"
        lin.append(f'"{n}";{fa(a)};{fa(b)};{du};"{p}";{r};{pc}%')
    pathlib.Path(path).write_bytes("\r\n".join(lin).encode("cp1252"))


def msp(path):
    t = lambda uid, i, wbs, n, a, b, dur_h, pc, lvl, summ=0, mile=0, preds=(): f'<Task><UID>{uid}</UID><ID>{i}</ID><Name>{ESC(n)}</Name><WBS>{wbs}</WBS><OutlineLevel>{lvl}</OutlineLevel><Start>{a}T08:00:00</Start><Finish>{b}T17:00:00</Finish><Duration>PT{dur_h}H0M0S</Duration><Work>PT{dur_h}H0M0S</Work><PercentComplete>{pc}</PercentComplete><Summary>{summ}</Summary><Milestone>{mile}</Milestone>' + "".join(f"<PredecessorLink><PredecessorUID>{p}</PredecessorUID><Type>{ty}</Type><LinkLag>0</LinkLag></PredecessorLink>" for p, ty in preds) + "</Task>"
    tasks = (t(0, 0, "0", "Progetto di prova", "2026-10-12", "2027-01-29", 600, 10, 0, 1) + t(1, 1, "1", "Fase A (prova)", "2026-10-12", "2026-11-20", 240, 30, 1, 1)
             + t(2, 2, "1.1", "Attività A1 di prova", "2026-10-12", "2026-10-23", 80, 100, 2) + t(3, 3, "1.2", "Attività A2 di prova", "2026-10-26", "2026-11-06", 80, 50, 2, preds=[(2, 1)])
             + t(4, 4, "1.3", "Milestone A di prova", "2026-11-20", "2026-11-20", 0, 0, 2, mile=1, preds=[(3, 1)]) + t(5, 5, "2", "Attività B di prova", "2026-11-23", "2026-12-04", 80, 0, 1, preds=[(4, 3)]))
    x = f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Project xmlns="http://schemas.microsoft.com/project"><Name>Progetto di prova.xml</Name><Title>Cronoprogramma MSP di prova</Title><Tasks>{tasks}</Tasks><Resources><Resource><UID>1</UID><Name>Luca</Name></Resource><Resource><UID>2</UID><Name>Consulente esterno</Name></Resource></Resources><Assignments><Assignment><TaskUID>2</TaskUID><ResourceUID>1</ResourceUID></Assignment><Assignment><TaskUID>3</TaskUID><ResourceUID>2</ResourceUID></Assignment></Assignments></Project>'
    pathlib.Path(path).write_text(x, encoding="utf-8")


def xer(path):
    L = ["ERMHDR\t19.12\t2026-10-01\tProject\tadmin\tPrimavera\tDatabase\tProject Management\tEUR",
         "%T\tPROJECT", "%F\tproj_id\tproj_short_name", "%R\t100\tSP99-PROVA",
         "%T\tPROJWBS", "%F\twbs_id\tproj_id\tproj_node_flag\tparent_wbs_id\twbs_name", "%R\t1\t100\tY\t\tSP99", "%R\t2\t100\tN\t1\tProgettazione (prova)",
         "%T\tTASK", "%F\ttask_id\tproj_id\twbs_id\ttask_code\ttask_name\ttask_type\tstatus_code\ttarget_start_date\ttarget_end_date\ttarget_drtn_hr_cnt\tphys_complete_pct",
         "%R\t1001\t100\t2\tA1000\tRilievo (prova)\tTT_Task\tTK_Complete\t2026-10-12 08:00\t2026-10-16 17:00\t40\t100",
         "%R\t1002\t100\t2\tA1010\tModello stradale (prova)\tTT_Task\tTK_Active\t2026-10-19 08:00\t2026-10-30 17:00\t80\t45",
         "%R\t1003\t100\t2\tM1000\tConsegna (prova)\tTT_FinMile\tTK_NotStart\t2026-11-20 17:00\t2026-11-20 17:00\t0\t0",
         "%T\tTASKPRED", "%F\ttask_pred_id\ttask_id\tpred_task_id\tpred_type\tlag_hr_cnt", "%R\t1\t1002\t1001\tPR_FS\t0", "%R\t2\t1003\t1002\tPR_FS\t16",
         "%T\tRSRC", "%F\trsrc_id\trsrc_name", "%R\t7\tGiulia", "%T\tTASKRSRC", "%F\ttaskrsrc_id\ttask_id\trsrc_id", "%R\t1\t1002\t7", "%E"]
    pathlib.Path(path).write_bytes("\r\n".join(L).encode("cp1252"))


def bcf(path):
    mk = lambda g, title, st, pr, who, due, desc, coms: f'<?xml version="1.0" encoding="UTF-8"?><Markup><Topic Guid="{g}" TopicType="Clash" TopicStatus="{st}"><Title>{ESC(title)}</Title><Priority>{pr}</Priority><CreationDate>2026-10-05T09:00:00Z</CreationDate><CreationAuthor>coordinatore@example.com</CreationAuthor><AssignedTo>{who}</AssignedTo><DueDate>{due}T00:00:00Z</DueDate><Description>{ESC(desc)}</Description></Topic>' + "".join(f"<Comment Guid=\"c{i}\"><Date>2026-10-0{6 + i}T10:00:00Z</Date><Author>revisore@example.com</Author><Comment>{ESC(c)}</Comment></Comment>" for i, c in enumerate(coms)) + "</Markup>"
    _zip(path, [("bcf.version", '<?xml version="1.0"?><Version VersionId="2.1"/>'),
                ("1f6a2b3c-0000-4000-8000-000000000001/markup.bcf", mk("1f6a2b3c-0000-4000-8000-000000000001", "Tombino DN800 interferisce con la fondazione (prova)", "Open", "High", "luca@example.com", "2026-10-30", "Clash tra idraulica e strutture al km 1+250 (prova)", ["Spostare il tombino di 2 m (prova)"])),
                ("1f6a2b3c-0000-4000-8000-000000000002/markup.bcf", mk("1f6a2b3c-0000-4000-8000-000000000002", "Quota del cordolo errata (prova)", "Closed", "Normal", "giulia@example.com", "2026-10-20", "Risolto nella rev. B (prova)", []))])


def ifc(path):
    ents = ["#1=IFCPROJECT('0YvctVUKr0kugbFTf53O9L',$,'SP 99 Variante di prova',$,$,$,$,$,$);", "#2=IFCSITE('1YvctVUKr0kugbFTf53O9L',$,'Sito di prova',$,$,$,$,$,.ELEMENT.,$,$,$,$,$);",
            "#3=IFCROAD('2YvctVUKr0kugbFTf53O9L',$,'Asse principale di prova',$,$,$,$,$,$,$);", "#4=IFCALIGNMENT('3YvctVUKr0kugbFTf53O9L',$,'Asse 1',$,$,$,$,$);",
            "#5=IFCBUILDINGSTOREY('4YvctVUKr0kugbFTf53O9L',$,'Livello \\X2\\00E8\\X0\\ zero',$,$,$,$,$,.ELEMENT.,0.);"]
    ents += [f"#{10 + i}=IFCWALL('5YvctVUKr0kugbFTf53O{i:02d}',$,'Muro {i}',$,$,$,$,$,$);" for i in range(3)]
    ents += [f"#{20 + i}=IFCPIPESEGMENT('6YvctVUKr0kugbFTf53O{i:02d}',$,'Tubo {i}',$,$,$,$,$,$);" for i in range(2)]
    ents += ["#30=IFCPROPERTYSET('7YvctVUKr0kugbFTf53O9L',$,'Pset_RoadCommon',$,(#31));", "#31=IFCPROPERTYSINGLEVALUE('Classe',$,IFCLABEL('C1'),$);"]
    txt = "ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('ViewDefinition [ReferenceView]'),'2;1');\nFILE_NAME('SP99_STR_PFTE.ifc','2026-10-01T10:00:00',('Autore di prova'),('Studio di prova'),'IfcOpenShell','Programma di prova','');\nFILE_SCHEMA(('IFC4X3_ADD2'));\nENDSEC;\nDATA;\n" + "\n".join(ents) + "\nENDSEC;\nEND-ISO-10303-21;\n"
    pathlib.Path(path).write_text(txt, encoding="latin-1")


def dxf(path):
    g = lambda *kv: "".join(f"{k}\n{v}\n" for k, v in zip(kv[::2], kv[1::2]))
    s = (g(0, "SECTION", 2, "HEADER", 9, "$ACADVER", 1, "AC1027", 0, "ENDSEC") + g(0, "SECTION", 2, "TABLES", 0, "TABLE", 2, "LAYER", 0, "LAYER", 2, "STR_ASSE", 70, 0, 0, "LAYER", 2, "IDR_TUBAZIONI", 70, 0, 0, "ENDTAB", 0, "ENDSEC")
         + g(0, "SECTION", 2, "ENTITIES", 0, "TEXT", 8, "STR_ASSE", 1, "Progressiva 0+250 (prova)", 0, "MTEXT", 8, "IDR_TUBAZIONI", 1, "Tombino DN800\\Pquota 245.30 (prova)", 0, "LINE", 8, "STR_ASSE", 10, 0, 20, 0, 11, 10, 21, 0, 0, "ENDSEC") + g(0, "EOF"))
    pathlib.Path(path).write_text(s, encoding="utf-8")


def eml(path):
    s = ("From: =?UTF-8?Q?Ufficio_Tecnico_di_Prova?= <rup@example.com>\r\nTo: coordinatore@example.com\r\nDate: Mon, 05 Oct 2026 09:30:00 +0200\r\nSubject: =?UTF-8?Q?Richiesta_di_integrazione_=E2=80=93_SP_99_(prova)?=\r\nMIME-Version: 1.0\r\n"
         "Content-Type: multipart/mixed; boundary=\"XYZ\"\r\n\r\n--XYZ\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\nBuongiorno,\r\nsi richiede l'integrazione della relazione idraulica entro il 06/11/2026 (pro=\r\nva). Grazie, cos=C3=AC.\r\n\r\n"
         "--XYZ\r\nContent-Type: application/pdf; name=\"allegato.pdf\"\r\nContent-Disposition: attachment; filename=\"allegato.pdf\"\r\nContent-Transfer-Encoding: base64\r\n\r\nJVBERi0xLjQK\r\n--XYZ--\r\n")
    pathlib.Path(path).write_bytes(s.encode("ascii"))


def pdf(path, pages, title="Relazione di prova"):
    objs = {1: "<< /Type /Catalog /Pages 2 0 R >>", 3: "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>", 4: f"<< /Title ({title}) >>"}
    kids, n = [], 5
    for content in pages:
        stream = content.encode("latin-1")
        objs[n] = f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents {n + 1} 0 R >>"
        objs[n + 1] = b"<< /Length %d >>\nstream\n" % len(stream) + stream + b"\nendstream"
        kids.append(f"{n} 0 R"); n += 2
    objs[2] = f"<< /Type /Pages /Kids [{' '.join(kids)}] /Count {len(kids)} >>"
    out = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n"); off = {}
    for k in sorted(objs):
        off[k] = len(out); v = objs[k]; out += f"{k} 0 obj\n".encode() + (v if isinstance(v, bytes) else v.encode("latin-1")) + b"\nendobj\n"
    x = len(out); out += f"xref\n0 {max(objs) + 1}\n0000000000 65535 f \n".encode() + "".join(f"{off[k]:010d} 00000 n \n" for k in range(1, max(objs) + 1)).encode()
    out += f"trailer\n<< /Size {max(objs) + 1} /Root 1 0 R /Info 4 0 R >>\nstartxref\n{x}\n%%EOF\n".encode()
    pathlib.Path(path).write_bytes(bytes(out))


def png(path, w=48, h=24):
    raw = b"".join(b"\x00" + b"".join(bytes((x * 5 % 256, y * 10 % 256, 128)) for x in range(w)) for y in range(h))
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    pathlib.Path(path).write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))


def tudo(pasta):
    d = pathlib.Path(pasta); d.mkdir(parents=True, exist_ok=True)
    xlsx(d / "cronoprogramma_prova.xlsx"); docx(d / "capitolato_prova.docx"); ata(d / "ata_prova.docx"); pptx(d / "kickoff_prova.pptx"); odt(d / "verbale_prova.odt"); ods(d / "programma_prova.ods")
    csv(d / "elenco_attivita.csv"); msp(d / "progetto_msp.xml"); xer(d / "programma_p6.xer"); bcf(d / "clash_prova.bcfzip"); ifc(d / "modello_prova.ifc"); dxf(d / "tavola_prova.dxf"); eml(d / "richiesta_prova.eml")
    pdf(d / "relazione_prova.pdf", ["BT /F1 14 Tf 72 770 Td (Relazione tecnica di prova - pagina 1) Tj 0 -24 Td (La consegna del PFTE e' prevista entro il 15/12/2026.) Tj ET",
                                    "BT /F1 12 Tf 72 770 Td (Pagina 2: rischio di interferenza con la condotta del gas \\(prova\\).) Tj 0 -20 Td (Parola chiave: SOTTOSERVIZI) Tj ET"])
    pdf(d / "scansione_prova.pdf", ["0.2 0.2 0.2 rg 72 700 300 30 re f 72 640 200 20 re f", "0.4 0.4 0.4 rg 72 700 250 30 re f"], "Scansione")
    png(d / "foto_cantiere.png")
    with zipfile.ZipFile(d / "pacchetto_prova.zip", "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("leggimi.txt", "Pacchetto di prova: contiene l'elenco attività.\n"); z.writestr("dati/elenco.csv", (d / "elenco_attivita.csv").read_bytes()); z.writestr("immagini/foto.png", (d / "foto_cantiere.png").read_bytes())
    frase = "Testo lungo di prova per verificare il limite del testo conservato nel banco. "
    (d / "lungo_prova.txt").write_text(frase * 5200 + "\nPAROLA_CHIAVE_FINALE alla fine del documento.\n", encoding="utf-8")
    (d / "vecchio.doc").write_bytes(bytes.fromhex("D0CF11E0A1B11AE1") + b"\x00" * 600)
    return sorted(p.name for p in d.iterdir())


if __name__ == "__main__":
    import sys
    print(tudo(sys.argv[1] if len(sys.argv) > 1 else "out/fix"))
