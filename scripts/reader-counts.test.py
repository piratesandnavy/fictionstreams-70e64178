"""Live reader-count regression. Run after lovable auth-session --json --self.

Uses the signed-in account to genuinely read one existing public story.
No wallet actions or invented reader records are performed.
"""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context

ORIGIN = "http://localhost:8080"
STORY = "low-orbit"
TITLE = "low orbit"
SHOTS = Path("/tmp/browser/reader-counts")

async def snapshot(page):
    return await page.evaluate("""async (story) => {
      const {supabase} = await import('/src/integrations/supabase/client.ts');
      const {data: {user}} = await supabase.auth.getUser();
      const {data: s, error} = await supabase.from('stories').select('readers_count').eq('id', story).single();
      if (error) throw Error(error.message);
      const {data: reads, error: readError} = await supabase.from('story_reads').select('branch_id').eq('story_id', story);
      if (readError) throw Error(readError.message);
      return {signedIn: !!user, count: s.readers_count, ownReads: reads.length};
    }""", STORY)

async def main():
    SHOTS.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await signed_in_context(browser, viewport={"width": 393, "height": 722})
        page = await context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        await page.goto(ORIGIN, wait_until="networkidle")
        before = await snapshot(page)
        assert before["signedIn"], "The test requires a signed-in account"
        # A short viewport isolates the header from the drop text below it.
        await page.set_viewport_size({"width": 393, "height": 300})
        await page.get_by_role("link").filter(has_text=TITLE).first.click()
        await page.wait_for_url(f"**/s/{STORY}/read")
        await page.locator("[data-bid]").first.wait_for()
        # The cover alone must not count as reading.
        # Returning readers may auto-resume, so explicitly stay on the cover.
        await page.wait_for_timeout(300)
        await page.evaluate("window.scrollTo({top: 0, behavior: 'instant'})")
        await page.wait_for_timeout(1500)
        assert (await snapshot(page))["count"] == before["count"], "Opening a cover counted as a drop read"
        await page.set_viewport_size({"width": 393, "height": 722})
        drops = page.locator("[data-bid]")
        first_id = await drops.first.get_attribute("data-bid")
        await drops.first.scroll_into_view_if_needed()
        expected = before["count"] + (0 if before["ownReads"] else 1)
        for _ in range(20):
            after = await snapshot(page)
            if after["ownReads"] == 1 and after["count"] == expected:
                break
            await page.wait_for_timeout(500)
        assert after["ownReads"] == 1, "Viewing one canon drop did not record a reader"
        assert after["count"] == expected, "One reader must add exactly one to the story count"
        await page.screenshot(path=str(SHOTS / "read.png"))
        # Repeat reads, and a different canon drop, must not inflate the count.
        ids = [first_id]
        if await drops.count() > 1:
            ids.append(await drops.nth(1).get_attribute("data-bid"))
        for branch in ids * 2:
            result = await page.evaluate("""async ({story, branch}) => {
              const {supabase}=await import('/src/integrations/supabase/client.ts');
              const {data,error}=await supabase.rpc('record_story_read',{_story_id:story,_branch_id:branch});
              return {count:data,failed:!!error};
            }""", {"story": STORY, "branch": branch})
            assert not result["failed"] and result["count"] == expected, "Repeat drops inflated readership"
        rejected = await page.evaluate("""async (story) => {
          const {supabase}=await import('/src/integrations/supabase/client.ts');
          return !!(await supabase.rpc('record_story_read',{_story_id:story,_branch_id:'not-a-canon-drop'})).error;
        }""", STORY)
        assert rejected, "Nonexistent/non-canon drops must not qualify"
        await page.goto(ORIGIN, wait_until="networkidle")
        trending = page.locator("section").filter(has_text="TRENDING").first
        card = trending.get_by_role("link").filter(has_text=TITLE).first
        await card.get_by_label(f"{expected} {'reader' if expected == 1 else 'readers'}", exact=True).wait_for()
        await trending.screenshot(path=str(SHOTS / "trending.png"))
        assert await page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "Mobile page overflows"
        await page.set_viewport_size({"width": 1440, "height": 1000})
        await page.locator(f'[aria-label="{expected} {"reader" if expected == 1 else "readers"}"]:visible').first.wait_for()
        await page.screenshot(path=str(SHOTS / "desktop.png"))
        guest = await browser.new_context(viewport={"width": 393, "height": 722})
        guest_page = await guest.new_page()
        await guest_page.goto(f"{ORIGIN}/s/{STORY}/read", wait_until="networkidle")
        await guest_page.locator("[data-bid]").first.scroll_into_view_if_needed()
        await guest_page.wait_for_timeout(2000)
        assert (await snapshot(page))["count"] == expected, "Guest view inflated signed-in readership"
        assert not errors, f"Browser runtime errors: {errors}"
        print("PASS: cover-only visit ignored; one drop counts once; repeats and extra drops deduplicated; invalid drop rejected; badge reads back on mobile/desktop; guests do not inflate count.")
        await browser.close()

asyncio.run(main())