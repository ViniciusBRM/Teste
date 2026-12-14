"""Finanças › Orçamento semanal: planejado × executado por categoria (dados fictícios).
Quadro do mês com uma linha por categoria e uma coluna por semana (cortada nos dias do mês), subtotais de variáveis e
fixas, coluna do mês = tetos; tabela da semana com Planejado, Executado e Sobra; receitas e aportes fora; data futura
como agendado; categoria só mensal fora das semanas (linha à parte) e a caixa para marcar; clique na semana; mês de
início do plano (osemDesde); celular sem rolagem lateral."""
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
        L(12, "2026-11-11", "Reserva de emergência", 300, tipo="Aporte"), L(13, "2026-12-01", "Mercado", 99), L(14, "2026-11-10", "Família", 180, desc="Envio mensal (teste)")]
ORC = {"Mercado": 200, "Restaurantes & cafés": 100, "Compras": 30, "Moradia": 500, "Contas da casa": 100, "Família": 150}
SEED = {U + "s_cfg": {"v": {"nome": "Teste", "salarioPlano": 2000, "buonoDia": 7, "osemDesde": "2026-11", "osemMensais": ["Família"]}, "at": 1, "r": "C0"},
        U + "s_orc": {"v": ORC, "at": 1, "r": "O0"}, U + "s_lanc": {"v": LANC, "at": 1, "r": "L0"}, U + "s_assin": {"v": [], "at": 1, "r": "A0"}}
CFG = {"realBoot": True, "seedStore": json.dumps(SEED), "now": "2026-11-18T10:00:00"}
TXT = "document.querySelector('main').innerText"
# quadro do mês: {categoria: [[executado, planejado, agendado?] por coluna]}
MX = """(() => { const t = document.querySelector('.osmx'); if (!t) return null; const out = {};
  for (const r of t.querySelectorAll('tbody tr:not(.osgrp)')) { const c = [...r.children]; out[c[0].innerText.trim()] = c.slice(1).map(td => [td.querySelector('b')?.innerText || '', (td.innerText.match(/de (€ [\\d.,]+)/) || [])[1] || '', /agend/.test(td.innerText)]); }
  return { rows: out, head: [...t.querySelectorAll('thead th')].map(th => th.innerText.trim()), on: [...t.querySelectorAll('thead th')].findIndex(th => th.classList.contains('on')) }; })()"""
WK = "Object.fromEntries([...document.querySelectorAll('.oswk tbody tr')].map(r => [...r.children]).map(c => [c[0].childNodes[0].textContent.trim(), c.slice(1).map(x => x.innerText.trim())]))"
num = lambda s: None if s.strip() in ("–", "") else float(s.replace("€", "").replace("−", "-").replace("+", "").replace(".", "").replace(",", ".").replace(" ", "").strip())

async def main():
    async with async_playwright() as p:
        b, pg, errs = await open_page(p, w=1440, h=950, hash_="fin.semana", cfg=CFG)
        await pg.wait_for_timeout(1200)
        M = await pg.evaluate(MX); R = M["rows"]
        chk(len(M["head"]) == 8 and M["head"][1].startswith("01/11–01/11") and M["head"][6].startswith("30/11–30/11"), f"novembro: 6 semanas cortadas no mês e a coluna do mês ({M['head']})")
        chk(set(R) >= {"Mercado", "Restaurantes & cafés", "Compras", "Moradia", "Contas da casa", "Subtotal variáveis", "Subtotal fixas", "Total"}, f"uma linha por categoria, subtotais e total ({list(R)})")
        chk("Família" not in R, "categoria só mensal fora do quadro das semanas")
        chk(num(R["Total"][-1][1]) == 930 and num(R["Mercado"][-1][1]) == 200, f"coluna do mês = tetos sem a só mensal ({R['Total'][-1][1]} · {R['Mercado'][-1][1]})")
        chk(abs(sum(num(c[1]) for c in R["Mercado"][:-1]) - 200) < 0.03, "semanas do Mercado somam o teto")
        # executado até 18/11: Mercado 10 + 55,5 + 20; 31/10 e 01/12 fora; receita, aporte e Família fora; 20/11 (45) agendado
        chk(num(R["Mercado"][-1][0]) == 85.5 and num(R["Total"][-1][0]) == 712.8, f"executado do mês por categoria e total ({R['Mercado'][-1][0]} · {R['Total'][-1][0]})")
        chk(R["Contas da casa"][-1][2] and num(R["Contas da casa"][-1][0]) == 60, "gasto de data futura aparece como agendado, fora do executado")
        chk(num(R["Moradia"][1][0]) == 500 and "st-crit" in await pg.evaluate("document.querySelectorAll('.osmx tbody tr')[[...document.querySelectorAll('.osmx tbody tr')].findIndex(r => r.cells[0].innerText.trim() === 'Moradia')].cells[2].querySelector('b').className"), "semana do aluguel em vermelho na linha da Moradia")
        chk(R["Mercado"][4][0] == "–" or R["Mercado"][5][0] == "–", "semana futura sem executado")
        chk(M["on"] == 4, f"a semana aberta fica marcada no quadro (coluna {M['on']})")
        nota = await pg.evaluate("document.querySelector('.osmx').closest('.pn').innerText")
        chk("Só mensal, fora das semanas" in nota and "Família € 180,00 de € 150,00" in nota.replace("\n", " "), "linha à parte com a categoria só mensal no mês inteiro")
        km = await pg.evaluate("[...document.querySelectorAll('.km')].map(k => k.innerText)")
        ex = next((k for k in km if k.upper().startswith("EXECUTADO NA SEMANA")), "")
        chk("32,30" in ex and "45" in ex, f"cartão do executado da semana: 12,30 + 20,00 e o agendado ({ex.replace(chr(10), ' / ')})")
        await pg.click('.osmx button[data-sem="2026-11-09"]'); await pg.wait_for_timeout(300)
        chk((await pg.evaluate("document.querySelector('.osnav b').innerText")) == "Semana de 09/11 a 15/11", "clique na data da semana abre o detalhe dela")
        W = await pg.evaluate(WK)
        chk(W.get("Mercado") == ["€ 46,67", "€ 55,50", "−€ 8,83"], f"tabela da semana com Planejado, Executado e Sobra ({W.get('Mercado')})")
        chk(W.get("Compras", ["", "", ""])[1] == "€ 30,00" and W.get("Total", ["", ""])[1] == "€ 85,50", f"Compras e total da semana ({W.get('Compras')} · {W.get('Total')})")
        chk("Família" not in W, "categoria só mensal fora da tabela da semana")
        chk("Luz (teste)" in await pg.evaluate("[...document.querySelectorAll('.osres')].at(-1).innerText"), "conta fixa paga aparece em Pago nesta semana")
        # desmarcar a só mensal: volta para as semanas; marcar de novo: sai
        await pg.click('[data-osemm="Família"]'); await pg.wait_for_timeout(500)
        chk(await pg.evaluate("[...document.querySelectorAll('.osmx tbody tr')].some(r => r.cells[0].innerText.trim() === 'Família')") and await pg.evaluate("!(S.cfg.osemMensais || []).includes('Família')"), "desmarcar devolve a categoria às semanas")
        await pg.click('[data-osemm="Família"]'); await pg.wait_for_timeout(500)
        chk(await pg.evaluate("(S.cfg.osemMensais || []).includes('Família') && ![...document.querySelectorAll('.osmx tbody tr')].some(r => r.cells[0].innerText.trim() === 'Família')"), "marcar de novo tira das semanas")
        await pg.click('[data-act="osemhoje"]'); await pg.wait_for_timeout(300)
        chk((await pg.evaluate("document.querySelector('.osnav b').innerText")) == "Semana de 16/11 a 22/11", "Esta semana volta para hoje")
        await pg.fill('[data-cfg="osemDesde"]', "2026-12"); await pg.dispatch_event('[data-cfg="osemDesde"]', "change"); await pg.wait_for_timeout(500)
        chk("O plano começou em" in await pg.evaluate(TXT) and await pg.evaluate(MX) is None, "antes do mês de início não há comparação")
        await pg.click('[data-act="osemnext"]'); await pg.click('[data-act="osemnext"]'); await pg.wait_for_timeout(300)
        chk(await pg.evaluate(MX) is not None, "no mês de início o quadro volta")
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
