"""Finanças › Lançamentos: saldo das contas (dados fictícios).
O usuário informa o saldo de uma conta no fim de um dia; o saldo atual soma as receitas e tira as despesas e os aportes
lançados nessa conta depois desse dia (até hoje); data futura fica como prevista; lançamento do próprio dia, de antes ou
de outra conta não mexe; o formulário grava em Ajustes › saldos; @conta no Lançar rápido escolhe a conta e o saldo muda
na hora; @ que não é conta não muda a conta; tirar o saldo; celular sem rolagem lateral."""
import asyncio, json
from harness import *
ok = 0; bad = 0
def chk(c, msg):
    global ok, bad
    if c: ok += 1; print("PASS", msg)
    else: bad += 1; print("FAIL", msg)
U = "data/users/u_test/"
V, O = "Vale Teste", "Outra Conta Teste"
L = lambda i, d, v, tipo="Despesa", conta=V, cat="Mercado": {"id": f"s{i:03d}", "data": d, "tipo": tipo, "cat": cat, "valor": v, "conta": conta, "desc": f"Item {i} (teste)"}
LANC = [L(1, "2026-11-10", 20), L(2, "2026-11-15", 5), L(3, "2026-11-16", 8), L(4, "2026-11-17", 50, "Receita", cat="Benefícios"),
        L(5, "2026-11-18", 10, "Aporte", cat="Reserva de emergência"), L(6, "2026-11-25", 7), L(7, "2026-11-16", 99, conta=O)]
SEED = {U + "s_cfg": {"v": {"nome": "Teste", "saldos": {V: {"v": 100, "d": "2026-11-15"}}}, "at": 1, "r": "C0"},
        U + "s_listas": {"v": {"contas": ["Conta corrente", "Cartão de débito", V, O]}, "at": 1, "r": "LI0"},
        U + "s_lanc": {"v": LANC, "at": 1, "r": "L0"}}
CFG = {"realBoot": True, "seedStore": json.dumps(SEED), "now": "2026-11-18T10:00:00"}
ROWS = "Object.fromEntries([...document.querySelectorAll('.sldr')].map(r => [r.dataset.sld, [r.querySelector('.sldv').innerText, r.querySelector('.sldh small').innerText, [...r.querySelectorAll('.osli')].length]]))"
num = lambda s: float(s.replace("€", "").replace("−", "-").replace(".", "").replace(",", ".").replace(" ", "").strip())

async def main():
    async with async_playwright() as p:
        b, pg, errs = await open_page(p, w=1440, h=950, hash_="fin.lanc", cfg=CFG)
        await pg.wait_for_timeout(1200)
        R = await pg.evaluate(ROWS)
        chk(list(R) == [V], f"só a conta com saldo informado aparece ({list(R)})")
        chk(num(R[V][0]) == 132, f"100 no fim de 15/11 − 8 + 50 (receita) − 10 (aporte) = 132 ({R[V][0]})")
        chk("+€ 32,00 em 3 lançamentos" in R[V][1], f"resumo do que mudou desde o saldo informado ({R[V][1]})")
        chk("previsto € 125,00" in R[V][1], f"despesa de 25/11 (futura) fica como prevista: 132 − 7 = 125 ({R[V][1]})")
        chk(R[V][2] == 4, f"lista para conferir: 3 lançamentos + 1 previsto ({R[V][2]})")
        await pg.select_option("#sld_conta", O); await pg.fill("#sld_v", "45,50"); await pg.fill("#sld_d", "2026-11-15")
        await pg.click('[data-act="sldset"]'); await pg.wait_for_timeout(500)
        R = await pg.evaluate(ROWS); st = await pg.evaluate("S.cfg.saldos")
        chk(st.get(O) == {"v": 45.5, "d": "2026-11-15"}, f"formulário grava em Ajustes › saldos ({st.get(O)})")
        chk(num(R[O][0]) == 45.5 - 99, f"outra conta: 45,50 − 99 (16/11) = −53,50, a despesa de outra conta não entra na primeira ({R[O][0]} · {R[V][0]})")
        chk(await pg.evaluate(f"document.querySelector('.sldr[data-sld=\"{O}\"] .sldv').classList.contains('st-crit')"), "saldo negativo em vermelho")
        await pg.fill("#ql_in", "12,5 Almoço @vale"); await pg.click('[data-act="qlanc"]'); await pg.wait_for_timeout(500)
        last = await pg.evaluate("S.lanc.at(-1)"); R = await pg.evaluate(ROWS)
        chk(last["conta"] == V and last["desc"] == "Almoço" and last["valor"] == 12.5, f"@vale no Lançar rápido escolhe a conta ({last['conta']} · {last['desc']})")
        chk(num(R[V][0]) == 119.5, f"saldo muda na hora: 132 − 12,50 = 119,50 ({R[V][0]})")
        await pg.fill("#ql_in", "3 Café @ninguem"); await pg.click('[data-act="qlanc"]'); await pg.wait_for_timeout(500)
        last = await pg.evaluate("S.lanc.at(-1)")
        chk(last["conta"] == "Cartão de débito" and last["desc"] == "Café", f"@ que não é conta: conta padrão, como antes ({last['conta']} · {last['desc']})")
        await pg.click(f'[data-act="sldrm"][data-conta="{O}"]'); await pg.wait_for_timeout(400)
        R = await pg.evaluate(ROWS)
        chk(list(R) == [V] and O not in await pg.evaluate("S.cfg.saldos"), "tirar o saldo de uma conta")
        e = [x for x in errs if "Failed to load resource" not in x]; chk(not e, f"sem erros no console {e[:2]}")
        await pg.screenshot(path="lab52_desktop.png", full_page=False); await b.close()

        b, pg, errs = await open_page(p, w=390, h=844, hash_="fin.lanc", cfg=CFG)
        await pg.wait_for_timeout(1200)
        ov = await overflow(pg); chk(ov[0] <= ov[1], f"celular sem rolagem lateral {ov}")
        e = [x for x in errs if "Failed to load resource" not in x]; chk(not e, f"celular sem erros {e[:2]}")
        await pg.screenshot(path="lab52_celular.png", full_page=True); await b.close()
    print(f"\n{ok} ok, {bad} falhas")

asyncio.run(main())
