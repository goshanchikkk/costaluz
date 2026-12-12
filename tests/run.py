"""Inject checks only into an in-memory bundle. No release files are touched."""
from pathlib import Path
import shutil
import subprocess
from playwright.sync_api import sync_playwright

script = Path('build.cjs').read_text()
script = script.replace("  '}',", "  read('tests/simulation.js'), '}',")
script = script.replace("const source = name => read('src/' + name)", """
const source = name => {
  let src=read("src/"+name)
  if(name==="base.js")src=src.replace('await authenticate()','{}')
  if(name==="ui.js")src=src.split('function frame(t)')[0]
  return src
}""")
script = script.split('async function build()')[0] + 'process.stdout.write(html)'
html = subprocess.check_output(['node'],input=script,text=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True,
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    page = browser.new_page(viewport=dict(width=800,height=460))
    errors = []
    page.on('console', lambda m: errors.append(m.text[:512]) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_content(html)
    page.wait_for_function('window.regression || document.getElementById("loadtext").textContent.includes("Не удалось")',timeout=120000)
    assert not errors, errors
    results = page.evaluate('window.regression')
    assert results
    print(len(results), 'passed', ', '.join(results))
    browser.close()
