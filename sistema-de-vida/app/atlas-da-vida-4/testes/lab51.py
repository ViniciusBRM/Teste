"""Finanças › Orçamento semanal: planejado × executado por categoria (dados fictícios).
Semanas seg–dom do mês da quinta-feira (4 ou 5 por mês); categorias semanais com teto ÷ semanas do mês, igual em todas;
categorias mensais (padrão: as fixas; caixa para marcar) só no mês inteiro; quadro do mês com uma coluna por semana;
tabela da semana com Planejado, Executado e Sobra e, embaixo, os lançamentos que alimentaram cada categoria (subtotal =
executado); lista das mensais do mês; receitas e aportes fora; data futura como agendado; clique na semana; mês de início
do plano (osemDesde); celular sem rolagem lateral."""
import asyncio, json
from harness import *
ok = 0; bad = 0
def chk(c, msg):
    global ok, bad
    if c: ok += 1; print("PASS", msg)
    else: bad += 1; print("FAIL", msg)
U = "data/users/u_test/"
L = lambda i, d, cat, v, tipo="Despesa", conta="Conta corrente", desc="": {"id": f"t{i:03d}", "data": d, "tipo": tipo, "cat": cat, "valor": v, "conta": conta, "desc": desc or f"{cat} (teste)"}
LANC = [L(1, "2026-10-31", "Mercado", 40), L(2, "2026-11-01", "Mercado", 10), L(3, "2026-11-03", "Restaurantes & cafés", 25),
        L(4, "2026-11-05", "Moradia", 500, desc="Aluguel (teste)"), L(5, "2026-11-10", "Mercado", 55.5, desc="Feira (teste)"), L(6, "2026-11-12", "Contas da casa", 60, desc="Luz (teste)"),
        L(7, "2026-11-12", "Compras", 30), L(8, "2026-11-16", "Restaurantes & cafés", 12.3), L(9, "2026-11-17", "Mercado", 20, conta="Cartão de crédito"),
        L(10, "2026-11-20", "Contas da casa", 45, desc="Gás (teste)"), L(11, "2026-11-10", "Salário", 2000, tipo="Receita"),
        L(12, "2026-11-11", "Reserva de emergência", 300, tipo="Aporte"), L(13, "2026-12-01", "Mercado", 99), L(14, "2026-11-10", "Família", 180, desc="Envio mensal (teste)"),
        L(15, "2026-11-30", "Mercado", 7)]
ORC = {"Mercado": 200, "Restaurantes & cafés": 100, "Compras": 30, "Moradia": 500, "Contas da casa": 100, "Família": 150}
SEED = {U + "s_cfg": {"v": {"nome": "Teste", "salarioPlano": 2000, "buonoDia": 7, "osemDesde": "2026-11"}, "at": 1, "r": "C0"},
        U + "s_orc": {"v": ORC, "at": 1, "r": "O0"}, U + "s_lanc": {"v": LANC, "at": 1, "r": "L0"}, U + "s_assin": {"v": [], "at": 1, "r": "A0"}}
CFG = {"realBoot": True, "seedStore": json.dumps(SEED), "now": "2026-11-18T10:00:00"}
TXT = "document.querySelector('main').innerText"
MX = """(() => { const t = document.querySelector('.osmx'); if (!t) return null; const out = {};
  for (const r of t.querySelectorAll('tbody tr:not(.osgrp)')) { const c = [...r.children]; out[c[0].innerText.trim()] = c.slice(1).map(td => [td.querySelector('b')?.innerText || '', (td.innerText.match(/de (€ [\\d.,]+)/) || [])[1] || '', /agend/.test(td.innerText), td.colSpan]); }
  return { rows: out, head: [...t.querySelectorAll('thead th')].map(th => th.innerText.trim()), on: [...t.querySelectorAll('thead th')].findIndex(th => th.classList.contains('on')) }; })()"""
WK = "Object.fromEntries([...document.querySelectorAll('.oswk tbody tr')].map(r => [...r.children]).map(c => [c[0].childNodes[0].textContent.trim(), c.slice(1).map(x => x.innerText.trim())]))"
LST = "(i) => Object.fromEntries([...document.querySelectorAll('.oslanc')[i].querySelectorAll('.osgl')].map(g => [g.querySelector('.osgh b').innerText, [g.querySelector('.osgh span').innerText, [...g.querySelectorAll('.osli')].map(x => x.innerText.replace(/\\s+/g, ' ').trim())]]))"
num = lambda s: None if s.strip() in ("–", "") else float(s.replace("€", "").replace("−", "-").replace("+", "").replace(".", "").replace(",", ".").replace(" ", "").strip())

async def main():
    async with async_playwright() as p:
        b, pg, errs = await open_page(p, w=1440, h=950, hash_="fin.semana", cfg=CFG)
        await pg.wait_for_timeout(1200)
        M = await pg.evaluate(MX); R = M["rows"]
        chk(M["head"][1:5] == ["02/11–08/11", "09/11–15/11", "16/11–22/11", "23/11–29/11"] and len(M["head"]) == 6, f"novembro tem 4 semanas: a semana é do mês da quinta-feira ({M['head']})")
        chk([num(c[1]) for c in R["Mercado"][:4]] == [50, 50, 50, 50] and num(R["Mercado"][4][1]) == 200, "semanal: teto 200 ÷ 4 semanas = 50 em todas, e o mês soma 200")
        chk(num(R["Restaurantes & cafés"][0][1]) == 25 and num(R["Compras"][0][1]) == 7.5, "cada categoria semanal com o próprio teto ÷ 4")
        chk("Família" in R and num(R["Família"][0][1]) == 37.5, "categoria variável sem marca entra como semanal")
        chk(R["Moradia"][0][3] == 4 and num(R["Moradia"][1][1]) == 500 and num(R["Moradia"][1][0]) == 500, "fixa (padrão) é mensal: sem colunas de semana, teto 500 contra o mês")
        chk(R["Contas da casa"][1][2] and num(R["Contas da casa"][1][0]) == 60, "mensal: data futura como agendado, fora do executado")
        # Mercado: 10/11 55,5 e 17/11 20; 31/10 e 01/11 são da semana de outubro; 30/11 e 01/12 são da semana de dezembro
        chk([R["Mercado"][i][0] for i in range(3)] == ["€ 0,00", "€ 55,50", "€ 20,00"] and R["Mercado"][3][0] == "–", f"executado por semana, sem as datas de semanas de outro mês ({[c[0] for c in R['Mercado']]})")
        chk(num(R["Total semanal"][4][0]) == 322.8 and num(R["Total semanal"][4][1]) == 480, f"total semanal do mês ({R['Total semanal'][4][:2]})")
        chk(R["Total do mês"][0][3] == 4 and num(R["Total do mês"][1][1]) == 1080, f"total do mês = todos os tetos ({R['Total do mês'][1][1]})")
        chk(M["on"] == 3, f"a semana aberta fica marcada no quadro (coluna {M['on']})")
        km = await pg.evaluate("[...document.querySelectorAll('.km')].map(k => k.innerText)")
        ex = next((k for k in km if k.upper().startswith("EXECUTADO NA SEMANA")), "")
        chk("32,30" in ex, f"cartão do executado da semana: 12,30 + 20,00 ({ex.replace(chr(10), ' / ')})")
        W = await pg.evaluate(WK)
        chk(W.get("Mercado") == ["€ 50,00", "€ 20,00", "+€ 30,00"] and W.get("Total", [""])[0] == "€ 120,00", f"tabela da semana: Planejado, Executado e Sobra ({W.get('Mercado')} · {W.get('Total')})")
        chk("Moradia" not in W and "Contas da casa" not in W, "mensais fora da tabela da semana")
        LS = await pg.evaluate(LST, 0)
        chk(list(LS) == ["Mercado", "Restaurantes & cafés"] and LS["Mercado"][0] == "€ 20,00" and LS["Restaurantes & cafés"][0] == "€ 12,30", f"embaixo, os lançamentos por categoria com o subtotal do quadro ({ {k: v[0] for k, v in LS.items()} })")
        chk(any("Cartão de crédito" in x and "20,00" in x for x in LS["Mercado"][1]), "cada lançamento com data, descrição, conta e valor")
        LM = await pg.evaluate(LST, 1)
        chk(LM.get("Moradia", [""])[0] == "€ 500,00" and "agendado" in LM.get("Contas da casa", ["", []])[0] and any("Gás (teste)" in x for x in LM["Contas da casa"][1]), f"lista das mensais do mês, com o agendado ({ {k: v[0] for k, v in LM.items()} })")
        await pg.click('.osmx button[data-sem="2026-11-09"]'); await pg.wait_for_timeout(300)
        chk((await pg.evaluate("document.querySelector('.osnav b').innerText")) == "Semana de 09/11 a 15/11", "clique na data da semana abre o detalhe dela")
        LS = await pg.evaluate(LST, 0)
        chk(LS.get("Família", [""])[0] == "€ 180,00" and LS.get("Mercado", [""])[0] == "€ 55,50" and "Moradia" not in LS, "semana 09–15: lista com Mercado, Compras e Família (semanal); sem receita, aporte e mensais")
        await pg.click('[data-osemm="Família"]'); await pg.wait_for_timeout(500)
        M2 = await pg.evaluate(MX)
        chk(M2["rows"]["Família"][0][3] == 4 and await pg.evaluate("S.cfg.osemMensais.includes('Família') && S.cfg.osemMensais.includes('Moradia')"), "marcar Família como mensal: sai das semanas (e as fixas continuam mensais)")
        chk("Família" not in await pg.evaluate(LST, 0), "mensal some da lista da semana")
        await pg.click('[data-osemm="Moradia"]'); await pg.wait_for_timeout(500)
        M3 = await pg.evaluate(MX)
        chk(num(M3["rows"]["Moradia"][0][1]) == 125, "desmarcar Moradia: vira semanal, 500 ÷ 4 = 125")
        await pg.click('[data-osemm="Moradia"]'); await pg.wait_for_timeout(400)
        await pg.click('[data-act="osemhoje"]'); await pg.wait_for_timeout(300)
        chk((await pg.evaluate("document.querySelector('.osnav b').innerText")) == "Semana de 16/11 a 22/11", "Esta semana volta para hoje")
        for _ in range(2): await pg.click('[data-act="osemnext"]'); await pg.wait_for_timeout(200)
        M4 = await pg.evaluate(MX)
        chk(M4 and M4["head"][1] == "30/11–06/12" and len(M4["head"]) == 7, f"dezembro tem 5 semanas, começando em 30/11 ({M4 and M4['head']})")
        await pg.fill('[data-cfg="osemDesde"]', "2026-12"); await pg.dispatch_event('[data-cfg="osemDesde"]', "change"); await pg.wait_for_timeout(500)
        await pg.click('[data-act="osemhoje"]'); await pg.wait_for_timeout(300)
        chk("O plano começou em" in await pg.evaluate(TXT) and await pg.evaluate(MX) is None and await pg.evaluate("document.querySelectorAll('.oslanc').length") == 0, "antes do mês de início não há comparação")
        e2 = [e for e in errs if "Failed to load resource" not in e]; chk(not e2, f"sem erros {e2[:2]}")
        await pg.screenshot(path="lab51_semana.png", full_page=True); await b.close()

        b, pg, errs = await open_page(p, w=390, h=844, hash_="fin.semana", cfg=CFG)
        await pg.wait_for_timeout(1200)
        ov = await overflow(pg); chk(ov[0] <= ov[1], f"celular sem rolagem lateral {ov}")
        chk(await pg.evaluate("getComputedStyle(document.querySelector('.osmx td')).position") == "sticky", "celular: a coluna da categoria fica parada ao rolar o quadro")
        fit = await pg.evaluate("(() => { const t = document.querySelector('.oswk'); return [t.scrollWidth, t.parentElement.clientWidth]; })()")
        chk(fit[0] <= fit[1] + 1, f"celular: tabela da semana cabe sem rolar {fit}")
        e2 = [e for e in errs if "Failed to load resource" not in e]; chk(not e2, f"celular sem erros {e2[:2]}")
        await pg.screenshot(path="lab51_celular.png", full_page=True); await b.close()
    print(f"\n{ok} ok, {bad} falhas")

asyncio.run(main())
