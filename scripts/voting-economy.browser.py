import asyncio
import json
from pathlib import Path
from playwright.async_api import async_playwright

async def main():
    fixture = json.loads(Path('/tmp/browser/votes/test-session.json').read_text())
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(viewport={'width': 393, 'height': 722}, storage_state={
            'cookies': [], 'origins': [{'origin': 'http://localhost:8080', 'localStorage': [{
                'name': fixture['storageKey'], 'value': json.dumps(fixture['session'])
            }]}]
        })
        page = await context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        story = fixture['storyId']
        await page.goto(f'http://localhost:8080/s/{story}/read', wait_until='networkidle')
        await page.locator('#pending').scroll_into_view_if_needed()
        await page.get_by_role('button', name='Vote for this branch', exact=True).first.click()
        await page.get_by_role('button', name='Voted for this branch', exact=True).wait_for()
        await page.screenshot(path='/tmp/browser/votes/1-voted.png')
        await page.get_by_role('button', name='Vote for this branch', exact=True).click()
        await page.get_by_role('button', name='Voted for this branch', exact=True).wait_for()
        await page.screenshot(path='/tmp/browser/votes/2-switched.png')
        await page.reload(wait_until='networkidle')
        await page.locator('#pending').scroll_into_view_if_needed()
        voted = page.get_by_role('button', name='Voted for this branch', exact=True)
        await voted.wait_for()
        assert 'a ship waited' in await voted.locator('xpath=../../..').inner_text()
        await page.get_by_role('button', name='bet on this branch', exact=True).first.click()
        await page.get_by_role('button', name='stake 5 ★', exact=True).click()
        await page.get_by_text('staked 5 ★', exact=False).wait_for()
        await page.screenshot(path='/tmp/browser/votes/3-bet.png')
        await page.goto(f'http://localhost:8080/s/{story}', wait_until='networkidle')
        await page.locator('#pending').scroll_into_view_if_needed()
        await page.get_by_role('button', name='Vote on the next drop', exact=False).click()
        await page.get_by_role('button', name='Voted for this branch', exact=True).wait_for()
        await page.screenshot(path='/tmp/browser/votes/4-regular.png')
        await page.set_viewport_size({'width': 1440, 'height': 1000})
        await page.locator('#pending').scroll_into_view_if_needed()
        await page.get_by_role('button', name='Voted for this branch', exact=True).last.wait_for()
        await page.screenshot(path='/tmp/browser/votes/5-desktop.png')
        assert not errors, errors
        print('Signed-in browser: voted, switched, persisted, bet 5 stars, and verified both views on mobile and desktop.')
        await browser.close()

asyncio.run(main())