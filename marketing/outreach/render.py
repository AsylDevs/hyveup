"""Render the organizer one-pager to PDF and a PNG preview.

    python3 marketing/outreach/render.py [--sender partner@hyveup.de] [--lang en] [--variant v2]

`--lang en` renders the English copy (`one-pager-en.html` → `one-pager-en.pdf`/`.png`).

`--variant v2` renders an experiment variant (`visuals/v2.html` or `visuals/v2-en.html`, see
`experiments.md`) next to its HTML; without it, v1 (the one-pager in this folder).

`--sender` puts that address into the footer of the PDF (the HTML keeps the old one).

Needs `npm install` (the Rubik fonts come from node_modules) and Playwright with Chromium.
"""
import argparse
import asyncio
import pathlib

from playwright.async_api import async_playwright

HERE = pathlib.Path(__file__).resolve().parent


async def main(sender, lang, variant):
    base = 'one-pager' if variant == 'v1' else f'visuals/{variant}'
    stem = f'{base}-en' if lang == 'en' else base
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={'width': 794, 'height': 1123}, device_scale_factor=2)
        await page.goto((HERE / f'{stem}.html').as_uri())
        if sender:
            await page.evaluate('s => { document.getElementById("sender").textContent = s }', sender)
        await page.evaluate('document.fonts.ready')
        await page.pdf(path=str(HERE / f'{stem}.pdf'), format='A4', print_background=True)
        await page.screenshot(path=str(HERE / f'{stem}.png'), full_page=False)
        await browser.close()


parser = argparse.ArgumentParser()
parser.add_argument('--sender', help='e-mail address for the footer')
parser.add_argument('--lang', choices=['de', 'en'], default='de')
parser.add_argument('--variant', default='v1')
args = parser.parse_args()
asyncio.run(main(args.sender, args.lang, args.variant))
