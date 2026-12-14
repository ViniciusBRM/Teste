"""Finanças › Orçamento semanal: planejado × executado (dados fictícios).
Executado por semana e por categoria, variáveis e fixas, receitas e aportes fora, data futura como agendado,
tabela do mês com as semanas cortadas nos dias do mês (a soma bate com o teto e com o gasto do mês),
clique na semana abre o detalhe, mês de início do plano (osemDesde) e celular sem rolagem lateral."""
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
        L(4, "2026-11-05", "Moradia", 500, desc="Aluguel (teste)"), L(5, "2026-11-10", "Mercado", 55.5), L(6, "2026-11-12", "Contas da casa", 60, desc="Luz (teste)"),
        L(7, "2026-11-12", "Compras", 30), L(8, "2026-11-16", "Restaurantes & cafés", 12.3), L(9, "2026-11-17", "Mercado", 20, conta="Cartão de crédito"),
        L(10, "2026-11-20", "Contas da casa", 45, desc="Gás (teste)"), L(11, "2026-11-10", "Salário", 2000, tipo="Receita"),
        L(12, "2026-11-11", "Reserva de emergência", 300, tipo="Aporte"), L(13, "2026-12-01", "Mercado", 99)]
ORC = {"Mercado": 200, "Restaurantes & cafés": 100, "Compras": 30, "Moradia": 500, "Contas da casa": 100}
SEED = {U + "s_cfg": {"v": {"nome": "Teste", "salarioPlano": 2000, "buonoDia": 7, "osemDesde": "2026-11"}, "at": 1, "r": "C0"},
        U + "s_orc": {"v": ORC, "at": 1, "r": "O0"}, U + "s_lanc": {"v": LANC, "at": 1, "r": "L0"}, U + "s_assin": {"v": [], "at": 1, "r": "A0"}}
CFG = {"realBoot": True, "seedStore": json.dumps(SEED), "now": "2026-11-18T10:00:00"}
TXT = "document.querySelector('main').innerText"
ROWS = "[...document.querySelectorAll('.ostb')[0].querySelectorAll('tbody tr')].map(r => ({ sem: r.dataset.sem || '', on: r.classList.contains('on'), c: [...r.children].map(c => c.innerText.split('\\n')[0].trim()), ag: r.innerText.includes('agendado') }))"
num = lambda s: None if s.strip() in ("–", "") else float(s.replace("€", "").replace("−", "-").replace("+", "").replace(".", "").replace(",", ".").replace(" ", "").strip())

async def main():
    async with async_playwright() as p:
        b, pg, errs = await open_page(p, w=1440, h=950, hash_="fin.semana", cfg=CFG)
        await pg.wait_for_timeout(1200)
        rows = await pg.evaluate(ROWS)
        corpo, tot = rows[:-1], rows[-1]
        chk(len(corpo) == 6, f"novembro tem 6 semanas cortadas no mês ({len(corpo)})")
        chk(corpo[0]["c"][0] == "01/11 a 01/11" and corpo[-1]["c"][0] == "30/11 a 30/11", f"primeira e última semana cortadas nos dias do mês ({corpo[0]['c'][0]} · {corpo[-1]['c'][0]})")
        chk(abs(num(tot["c"][5]) - sum(ORC.values())) < 0.01, f"planejado do mês = soma dos tetos ({tot['c'][5]})")
        chk(abs(sum(num(r["c"][5]) for r in corpo) - num(tot["c"][5])) < 0.03, "semanas somam o planejado do mês")
        # executado até hoje (18/11): 10 + 25 + 500 + 55,5 + 60 + 30 + 12,3 + 20 = 712,8; 20/11 (45) é agendado; 31/10, receita, aporte e dezembro fora
        chk(abs(num(tot["c"][6]) - 712.8) < 0.01, f"executado do mês sem receita, aporte, outro mês e data futura ({tot['c'][6]})")
        chk(tot["ag"] and "45,00 agendado" in (await pg.evaluate("document.querySelector('.ostb tr.ostot').innerText")), "gasto de data futura aparece como agendado")
        w2 = next(r for r in corpo if r["sem"] == "2026-11-09")
        chk(abs(num(w2["c"][2]) - 85.5) < 0.01 and abs(num(w2["c"][4]) - 60) < 0.01, f"semana 09–15/11: variáveis 85,50 e fixas 60,00 ({w2['c'][2]} · {w2['c'][4]})")
        chk(next(r for r in corpo if r["on"])["sem"] == "2026-11-16", "a semana aberta fica marcada na tabela")
        fut = next(r for r in corpo if r["sem"] == "2026-11-23")
        chk(fut["c"][6] == "–" and fut["c"][7] == "–", "semana futura sem executado nem sobra")
        w1 = next(r for r in corpo if r["sem"] == "2026-11-02")
        chk(num(w1["c"][7]) < 0 and "st-crit" in await pg.evaluate("document.querySelector('tr[data-sem=\"2026-11-02\"] td:last-child span').className"), "semana do aluguel passa do plano e fica em vermelho")
        km = await pg.evaluate("[...document.querySelectorAll('.km')].map(k => k.innerText)")
        ex = next((k for k in km if k.upper().startswith("EXECUTADO NA SEMANA")), "")
        chk("32,30" in ex and "45" in ex, f"cartão do executado da semana: 12,30 + 20,00 e o agendado ({ex.replace(chr(10), ' / ')})")
        await pg.click('tr[data-sem="2026-11-09"]'); await pg.wait_for_timeout(300)
        chk((await pg.evaluate("document.querySelector('.osnav b').innerText")) == "Semana de 09/11 a 15/11", "clique na semana abre o detalhe dela")
        cats = await pg.evaluate("Object.fromEntries([...document.querySelectorAll('.orcr.osx:not(.osh)')].map(r => [r.querySelector('span').childNodes[0].textContent.trim(), [r.querySelector('em').innerText, r.querySelector('b').innerText, r.querySelector('em').className]]))")
        chk(cats.get("Mercado", [""])[0] == "€ 55,50" and cats.get("Compras", [""])[0] == "€ 30,00", f"executado por categoria ({cats.get('Mercado')} · {cats.get('Compras')})")
        chk("st-crit" in cats.get("Compras", ["", "", ""])[2], "categoria acima da cota da semana em vermelho")
        chk("Luz (teste)" in await pg.evaluate("[...document.querySelectorAll('.osres')].at(-1).innerText"), "conta fixa paga aparece em Pago nesta semana")
        await pg.click('[data-act="osemhoje"]'); await pg.wait_for_timeout(300)
        chk((await pg.evaluate("document.querySelector('.osnav b').innerText")) == "Semana de 16/11 a 22/11", "Esta semana volta para hoje")
        # mês de início do plano depois do mês aberto: sem comparação
        await pg.fill('[data-cfg="osemDesde"]', "2026-12"); await pg.dispatch_event('[data-cfg="osemDesde"]', "change"); await pg.wait_for_timeout(500)
        t = await pg.evaluate(TXT)
        chk("O plano começou em" in t and not await pg.evaluate("[...document.querySelectorAll('.km')].some(k => k.innerText.toUpperCase().startsWith('EXECUTADO'))"), "antes do mês de início não há comparação")
        await pg.click('[data-act="osemnext"]'); await pg.click('[data-act="osemnext"]'); await pg.wait_for_timeout(300)
        chk(await pg.evaluate("!!document.querySelector('.ostb tr[data-sem]')"), "no mês de início a tabela volta")
        e2 = [e for e in errs if "Failed to load resource" not in e]; chk(not e2, f"sem erros {e2[:2]}")
        await pg.screenshot(path="lab51_semana.png", full_page=True); await b.close()

        b, pg, errs = await open_page(p, w=390, h=844, hash_="fin.semana", cfg=CFG)
        await pg.wait_for_timeout(1200)
        ov = await overflow(pg); chk(ov[0] <= ov[1], f"celular sem rolagem lateral {ov}")
        chk(await pg.evaluate("getComputedStyle(document.querySelector('.orcr.osx:not(.osh)')).gridTemplateColumns.split(' ').length") == 3, "celular: categoria, executado e planejado (sem a barra)")
        e2 = [e for e in errs if "Failed to load resource" not in e]; chk(not e2, f"celular sem erros {e2[:2]}")
        await pg.screenshot(path="lab51_celular.png", full_page=True); await b.close()
    print(f"\n{ok} ok, {bad} falhas")

asyncio.run(main())
