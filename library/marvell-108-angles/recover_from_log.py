import json
from pathlib import Path
from orchestrator import web

BASE_DIR = Path(__file__).resolve().parent
IMAGES_DIR = BASE_DIR / "images"
LOG_PATH = BASE_DIR / "generation_log.jsonl"

SCRIPT = r"""async page => {
  const cfg = __CFG__;
  try {
    await page.goto(cfg.url, { waitUntil: 'domcontentloaded' });
    const img = page.locator('generated-image, model-response img[src*="googleusercontent"]').first();
    await img.waitFor({ timeout: 15000 });
    await img.hover().catch(() => {});
    const directDownload = page.locator('model-response button[aria-label*="Download" i], model-response [role="button"][aria-label*="Download" i]').first();
    let clickTarget = directDownload;
    if (!(await directDownload.isVisible().catch(() => false))) {
      const moreBtn = page.locator('model-response generated-image button[aria-label="More options"]').first();
      await moreBtn.waitFor({ timeout: 10000 });
      await moreBtn.click();
      clickTarget = page.locator('[role=menuitem], [role=menu] button, .mat-mdc-menu-item').filter({ hasText: /^Download$/i }).first();
      await clickTarget.waitFor({ timeout: 5000 });
    }
    const [file] = await Promise.all([
      page.waitForEvent('download', { timeout: 30000 }), clickTarget.click(),
    ]);
    const suggested = file.suggestedFilename();
    const ext = suggested.includes('.') ? suggested.split('.').pop() : 'jpeg';
    const outPath = cfg.outBase + '.' + ext;
    await file.saveAs(outPath);
    return { ok: true, path: outPath };
  } catch (e) {
    return { ok: false, reason: String(e.message).split('\n')[0] };
  }
}"""


def existing_output(slug: str):
    for ext in ("jpeg", "jpg", "png", "webp"):
        p = IMAGES_DIR / f"{slug}.{ext}"
        if p.exists() and p.stat().st_size > 10000:
            return p
    return None


def main():
    urls = {}
    for line in LOG_PATH.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        entry = json.loads(line)
        slug = entry["slug"]
        if existing_output(slug):
            continue
        res = entry.get("result") or {}
        url = res.get("url", "")
        if "/app/" in url and "limit resets" not in res.get("reason", ""):
            urls[slug] = url

    print(f"Found {len(urls)} missing slugs with saved /app/ URLs: {list(urls.keys())}")
    if not urls:
        return

    ok, _, err = web.open_target("gemini")
    if not ok:
        print("open_target failed:", err)
        return
    try:
        for slug, url in urls.items():
            cfg = {"url": url, "outBase": str(IMAGES_DIR / slug).replace("\\", "/")}
            res = web.run_script("gemini", SCRIPT.replace("__CFG__", json.dumps(cfg), 1), 60)
            print(f"[RECOVER] {slug} -> {res}", flush=True)
    finally:
        web.release("gemini")


if __name__ == "__main__":
    main()
