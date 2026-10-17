"""Render the organizer one-pager to PDF and a PNG preview.

    python3 marketing/outreach/render.py

Needs `npm install` (the Rubik fonts come from node_modules) and Playwright with Chromium.
"""
import asyncio
import pathlib

from playwright.async_api import async_playwright

HERE = pathlib.Path(__file__).resolve().parent


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={'width': 794, 'height': 1123}, device_scale_factor=2)
        await page.goto((HERE / 'one-pager.html').as_uri())
        await page.evaluate('document.fonts.ready')
        await page.pdf(path=str(HERE / 'one-pager.pdf'), format='A4', print_background=True)
        await page.screenshot(path=str(HERE / 'one-pager.png'), full_page=False)
        await browser.close()


asyncio.run(main())
