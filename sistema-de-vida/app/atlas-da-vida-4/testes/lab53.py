"""Finanças: gastos por conta até hoje, na semana e no mês (dados fictícios).
Só despesas (receitas e aportes fora); semana de segunda até hoje, mesmo começando no mês anterior; mês do dia 1 até hoje;
despesa futura do mês como agendado, fora das somas; conta sem despesa na semana nem no mês não aparece; "lançado até" =
último lançamento da conta até hoje; total; lista dos lançamentos que entram nas somas; o painel aparece em Lançamentos
e no Orçamento semanal; um lançamento novo muda as somas na hora; celular sem rolagem lateral."""
import asyncio, json
from harness import *
ok = 0; bad = 0
def chk(c, msg):
    global ok, bad
    if c: ok += 1; print("PASS", msg)
    else: bad += 1; print("FAIL", msg)
U = "data/users/u_test/"
A, B, C = "Cartão Teste A", "Conta Teste B", "Conta Teste C"
L = lambda i, d, v, conta=A, tipo="Despesa", cat="Mercado": {"id": f"g{i:03d}", "data": d, "tipo": tipo, "cat": cat, "valor": v, "conta": conta, "desc": f"Item {i} (teste)"}
LANC = [L(1, "2026-11-29", 10), L(2, "2026-11-30", 20), L(3, "2026-12-01", 5), L(4, "2026-12-02", 7), L(5, "2026-12-10", 100),
        L(6, "2026-12-01", 500, tipo="Receita", cat="Salário"), L(7, "2026-12-01", 50, tipo="Aporte", cat="Reserva de emergência"),
        L(8, "2026-12-01", 3, conta=B), L(9, "2026-12-02", 900, conta=B, tipo="Receita", cat="Salário"), L(10, "2026-11-15", 40, conta=C)]
SEED = {U + "s_cfg": {"v": {"nome": "Teste"}, "at": 1, "r": "C0"}, U + "s_lanc": {"v": LANC, "at": 1, "r": "L0"},
        U + "s_listas": {"v": {"contas": ["Cartão de débito", A, B, C]}, "at": 1, "r": "LI0"}}
CFG = {"realBoot": True, "seedStore": json.dumps(SEED), "now": "2026-12-02T10:00:00"}
TB = """(() => { const t = document.querySelector('.gct'); if (!t) return null; const r = {};
  for (const tr of t.querySelectorAll('tbody tr')) { const c = [...tr.children]; r[tr.dataset.gc || 'Total'] = [c[0].innerText, c[1].innerText, c[2].innerText]; }
  return { rows: r, order: [...t.querySelectorAll('tbody tr[data-gc]')].map(x => x.dataset.gc), head: [...t.querySelectorAll('thead th')].map(x => x.innerText),
    title: t.closest('.pn').querySelector('h2').innerText, itens: Object.fromEntries([...t.closest('.pn').querySelectorAll('.gcd .osgl')].map(g => [g.querySelector('.osgh b').textContent, g.querySelectorAll('.osli').length])) }; })()"""
num = lambda s: float(s.replace("€", "").replace("−", "-").replace(".", "").replace(",", ".").replace(" ", "").strip())

async def main():
    async with async_playwright() as p:
        b, pg, errs = await open_page(p, w=1440, h=950, hash_="fin.lanc", cfg=CFG)
        await pg.wait_for_timeout(1200)
        T = await pg.evaluate(TB); R = T["rows"]
        chk(T["order"] == [A, B], f"só contas com despesa na semana ou no mês, maior gasto do mês primeiro ({T['order']})")
        chk([num(R[A][1]), num(R[A][2])] == [32, 12], f"A: semana 30/11–02/12 = 20 + 5 + 7 = 32; mês 01–02/12 = 12 (receita, aporte e 29/11 fora) ({R[A][1:]})")
        chk("lançado até 02/12" in R[A][0] and "+ € 100,00 agendado" in R[A][0], f"A: lançado até 02/12 e 100 de 10/12 como agendado ({R[A][0]!r})")
        chk([num(R[B][1]), num(R[B][2])] == [3, 3] and "lançado até 02/12" in R[B][0], f"B: 3 na semana e no mês; a receita de 02/12 conta para 'lançado até' ({R[B]})")
        chk([num(R["Total"][1]), num(R["Total"][2])] == [35, 15] and "+ € 100,00 agendado no mês" in R["Total"][0], f"total: semana 35, mês 15, agendado 100 ({R['Total']})")
        chk("30/11 → hoje" in T["head"][1] and "01/12 → hoje" in T["head"][2], f"cabeçalho com o começo da semana e do mês ({T['head'][1:]})")
        chk("dados até 02/12" in T["title"], f"título com a data do último lançamento ({T['title']})")
        chk(T["itens"] == {A: 3, B: 1}, f"lista para conferir: A 3 lançamentos (30/11, 01/12, 02/12), B 1 ({T['itens']})")
        await pg.fill("#ql_in", "4,50 Café @conta teste b"); await pg.click('[data-act="qlanc"]'); await pg.wait_for_timeout(500)
        last = await pg.evaluate("S.lanc.at(-1)"); R2 = (await pg.evaluate(TB))["rows"]
        chk(last["conta"] == B and num(R2[B][1]) == 7.5 and num(R2[B][2]) == 7.5, f"lançamento novo muda a soma na hora: B 3 + 4,50 = 7,50 ({last['conta']} · {R2[B][1:]})")
        e = [x for x in errs if "Failed to load resource" not in x]; chk(not e, f"sem erros no console {e[:2]}")
        await pg.screenshot(path="lab53_lanc.png", full_page=False)
        await pg.evaluate("location.hash = 'fin.semana'"); await pg.wait_for_timeout(800)
        T3 = await pg.evaluate(TB)
        chk(T3 is not None and T3["order"] == [A, B] and num(T3["rows"]["Total"][2]) == 19.5, f"o mesmo painel no Orçamento semanal ({T3 and T3['order']})")
        await b.close()

        b, pg, errs = await open_page(p, w=390, h=844, hash_="fin.semana", cfg=CFG)
        await pg.wait_for_timeout(1200)
        ov = await overflow(pg); chk(ov[0] <= ov[1], f"celular sem rolagem lateral {ov}")
        fit = await pg.evaluate("(() => { const t = document.querySelector('.gct'); return [t.scrollWidth, t.parentElement.clientWidth]; })()")
        chk(fit[0] <= fit[1] + 1, f"celular: tabela cabe sem rolar {fit}")
        e = [x for x in errs if "Failed to load resource" not in x]; chk(not e, f"celular sem erros {e[:2]}")
        await pg.screenshot(path="lab53_celular.png", full_page=False); await b.close()
    print(f"\n{ok} ok, {bad} falhas")

asyncio.run(main())
