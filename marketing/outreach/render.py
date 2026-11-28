"""Render the organizer one-pager to PDF and a PNG preview.

    python3 marketing/outreach/render.py [--sender partner@hyveup.de]

`--sender` puts that address into the footer of the PDF (the HTML keeps the old one).

Needs `npm install` (the Rubik fonts come from node_modules) and Playwright with Chromium.
"""
import argparse
import asyncio
import pathlib

from playwright.async_api import async_playwright

HERE = pathlib.Path(__file__).resolve().parent


async def main(sender):
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={'width': 794, 'height': 1123}, device_scale_factor=2)
        await page.goto((HERE / 'one-pager.html').as_uri())
        if sender:
            await page.evaluate('s => { document.getElementById("sender").textContent = s }', sender)
        await page.evaluate('document.fonts.ready')
        await page.pdf(path=str(HERE / 'one-pager.pdf'), format='A4', print_background=True)
        await page.screenshot(path=str(HERE / 'one-pager.png'), full_page=False)
        await browser.close()


parser = argparse.ArgumentParser()
parser.add_argument('--sender', help='e-mail address for the footer')
asyncio.run(main(parser.parse_args().sender))
