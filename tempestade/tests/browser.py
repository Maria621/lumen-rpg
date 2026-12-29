"""Check the complete campaign against the built site with a real IndexedDB."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread

from playwright.sync_api import expect, sync_playwright


def adventure(page, renderer):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(60000)
    expect.set_options(timeout=60000)
    page.goto(BASE)
    expect(page.locator("canvas")).to_have_attribute("data-renderer", renderer)
    page.locator("#rush").tap()
    page.locator("#actions button").first.tap()
    page.keyboard.press("q")
    expect(page.locator("#burst")).to_have_text("Pegue o cristal")
    page.locator("#dodge").tap()
    page.locator("#pauseArena").tap()
    page.get_by_text("Sair da arena").tap()
    page.locator("#new").tap()
    page.locator(".hero").first.tap()
    page.locator("#actions button").first.click()

    def choose(label):
        print(label, flush=True)
        page.locator("#actions button").filter(has_text=label).first.click()

    def visit(label):
        expect(page.locator("#goal")).to_contain_text(label)
        page.locator("#goal").tap()

    def duel():
        choose("Combate por turnos")
        for _ in range(10):
            page.wait_for_selector("dialog[open]")
            if page.locator("#title").inner_text() == "Diário atualizado":
                choose("Continuar")
                return
            choose("Defender" if "Golpe pesado" in page.locator("#content").inner_text() else "Atacar")
        raise AssertionError("Duel did not finish")

    for key in ["rotate", "zoom", "inventory"]:
        page.locator("#" + key).tap()
    choose("Voltar")
    visit("Converse")
    choose("Aceitar")
    for i in range(3):
        visit(str(i) + "/3")
    visit("Entregue")
    choose("Entregar")
    expect(page.locator("#name")).to_contain_text("Nv. 2")
    expect(page.locator("#saved")).to_contain_text("Salvo")
    page.reload()
    page.locator("#continue").tap()
    visit("artesão")
    choose("Procurar")
    visit("Derrote")
    duel()
    visit("Devolva")
    choose("Restaurar")
    visit("enigma")
    choose("A sombra")
    choose("Continuar")
    visit("enigma")
    choose("A maré")
    choose("Continuar")
    visit("Vença")
    duel()
    visit("Acenda")
    expect(page.locator("#title")).to_contain_text("O farol vive")
    choose("Continuar")
    page.locator("#shop").tap()
    choose("Lança solar")
    choose("Cota de gelo")
    choose("Voltar")
    page.locator("#inventory").tap()
    choose("Equipamentos")
    choose("Retirar · Lança")
    choose("Equipar · Lança")
    choose("Voltar")
    choose("Voltar")
    page.locator("#map").tap()
    choose("Seguir missão")
    choose("Investigar")
    visit("semente")
    choose("Recolher")
    visit("Espinheira")
    duel()
    visit("Vera")
    choose("Buscar o selo")
    visit("Garra")
    duel()
    visit("Eclipse")
    duel()
    visit("portal")
    expect(page.locator("#title")).to_have_text("O arquipélago renasce")
    choose("Continuar")
    page.locator("#options").click()
    with page.expect_download() as download:
        choose("Exportar")
    page.locator("#options").click()
    choose("Tela inicial")
    page.locator("#file").set_input_files(download.value.path())
    choose("Importar e jogar")
    expect(page.locator("#goal")).to_contain_text("Ilhas restauradas")
    assert not errors, errors


with ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory="dist")) as http:
    Thread(target=http.serve_forever, daemon=True).start()
    BASE = f"http://127.0.0.1:{http.server_port}/"
    with sync_playwright() as pw:
        for renderer, flag in [("webgl2", "--enable-unsafe-swiftshader"),
                               ("software", "--disable-webgl")]:
            browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=[flag])
            adventure(browser.new_page(viewport={"width": 390, "height": 780},
                                       device_scale_factor=.5, has_touch=True), renderer)
            browser.close()
    http.shutdown()
