import argparse
import json
import sys
import time
from pathlib import Path
from orchestrator import web

BASE_DIR = Path(__file__).resolve().parent
PROMPTS_PATH = BASE_DIR / "prompts.json"
IMAGES_DIR = BASE_DIR / "images"
LOG_PATH = BASE_DIR / "generation_log.jsonl"
REF_IMAGE = "B:/silicon_wars_anime_girls/characters/marvell/character_sheet.png"

SCRIPT = r"""async page => {
  const cfg = __CFG__;
  let stage = 'Open Gemini Images';
  try {
    await page.goto('https://gemini.google.com/image', { waitUntil: 'domcontentloaded' });
    const composer = page.locator('rich-textarea [contenteditable=true]').first();
    await composer.waitFor({ timeout: 30000 });
    const intro = page.getByRole('button', { name: 'Try it', exact: true });
    if (await intro.isVisible().catch(() => false)) await intro.click();

    if (cfg.modelName) {
      stage = 'Select model ' + cfg.modelName;
      const modelBtn = page.locator('button', { hasText: /Auto|Hydrogen|Neon|Carbon/i }).last();
      if (await modelBtn.isVisible().catch(() => false)) {
        const currentText = (await modelBtn.innerText()).trim();
        if (!currentText.toLowerCase().includes(cfg.modelName.toLowerCase())) {
          await modelBtn.click();
          await page.waitForTimeout(400);
          await page.locator('[role=menuitem], [role=menuitemradio], [role=option]', { hasText: cfg.modelName }).first().click();
          await page.waitForTimeout(300);
        }
      }
    }

    if (cfg.references.length) {
      stage = 'Attach reference images';
      const attachments = 'gem-media-attachment';
      const before = await page.locator(attachments).count();
      await page.getByRole('button', { name: 'Upload and tools', exact: true }).click();
      await page.locator('images-files-uploader input[type=file][accept*=".py"]')
        .setInputFiles(cfg.references, { timeout: 10000 });
      await page.keyboard.press('Escape');
      await page.waitForFunction(({ attachments, before, count }) => {
        const chips = [...document.querySelectorAll(attachments)];
        return chips.length >= before + count && !chips.some(chip =>
          [...chip.querySelectorAll('[role=progressbar], mat-progress-spinner, mat-progress-bar')]
            .some(progress => progress.getClientRects().length));
      }, { attachments, before, count: cfg.references.length }, { timeout: 30000 });
    }

    stage = 'Send prompt';
    await composer.fill(cfg.prompt);
    const replies = page.locator('model-response');
    const previous = await replies.count();
    await page.getByRole('button', { name: 'Send message', exact: true }).click({ timeout: 20000 });

    stage = 'Wait for Gemini to generate image';
    const reply = replies.nth(previous);
    const download = reply.locator('button[aria-label*="Download" i], [role="button"][aria-label*="Download" i]').first();
    const moreBtn = reply.locator('generated-image button[aria-label="More options"]').first();
    const genImg = reply.locator('generated-image img').first();
    const deadline = Date.now() + cfg.timeoutMs;
    let idleTextTicks = 0;
    let useMoreMenu = false;
    while (true) {
      if (await download.isVisible().catch(() => false)) break;
      if (await moreBtn.isVisible().catch(() => false)) {
        const imgReady = await genImg.evaluate(el => el.complete && el.naturalWidth > 0).catch(() => false);
        if (imgReady) {
          useMoreMenu = true;
          break;
        }
      }
      if (Date.now() >= deadline) {
        return { ok: false, reason: stage + ': timed out', url: page.url() };
      }
      const stopVisible = await page.locator("button[aria-label='Stop response']").first().isVisible().catch(() => false);
      const busyVisible = await reply.locator("[aria-busy='true']").first().isVisible().catch(() => false);
      if (!stopVisible && !busyVisible && await reply.count() > 0) {
        const text = await reply.evaluate(el => {
          const md = el.querySelector('message-content .markdown') || el.querySelector('message-content') || el;
          return (md.innerText || '').trim();
        }).catch(() => '');
        const hasImg = await reply.locator('generated-image, img[src*="googleusercontent"]').count().catch(() => 0);
        if (text && !hasImg) {
          const isRefusal = /limit resets|usage in Settings|guidelines|not able to generate|depict minors|cannot create|can't create/i.test(text);
          if (isRefusal) {
            idleTextTicks++;
            if (idleTextTicks >= 3) {
              return { ok: false, reason: 'No image generated: ' + text.slice(0, 200), url: page.url() };
            }
          }
        } else {
          idleTextTicks = 0;
        }
      } else {
        idleTextTicks = 0;
      }
      await page.waitForTimeout(1500);
    }

    stage = 'Download image';
    let clickTarget = download;
    if (useMoreMenu) {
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
    return { ok: true, path: outPath, suggested: suggested, url: page.url() };
  } catch (error) {
    return { ok: false, reason: stage + ': ' + String(error.message).split('\n')[0], url: page.url() };
  }
}"""


def existing_output(slug: str):
    for ext in ("jpeg", "jpg", "png", "webp"):
        p = IMAGES_DIR / f"{slug}.{ext}"
        if p.exists() and p.stat().st_size > 10000:
            return p
    return None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--start", type=int, default=1)
    parser.add_argument("--end", type=int, default=108)
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--retries", type=int, default=1)
    args = parser.parse_args()

    IMAGES_DIR.mkdir(parents=True, exist_ok=True)
    prompts = json.loads(PROMPTS_PATH.read_text(encoding="utf-8"))
    selected = [p for p in prompts if args.start <= int(p["id"]) <= args.end]

    ok, _, err = web.open_target("gemini")
    if not ok:
        print(json.dumps({"ok": False, "reason": err}))
        sys.exit(1)

    completed = 0
    failed = []
    try:
        for item in selected:
            slug = item["slug"]
            if not args.force:
                prev = existing_output(slug)
                if prev is not None:
                    print(f"[SKIP] {slug} -> {prev.name}", flush=True)
                    completed += 1
                    continue

            cfg = {
                "modelName": "Neon",
                "references": [REF_IMAGE],
                "prompt": item["image_prompt"],
                "outBase": str(IMAGES_DIR / slug).replace("\\", "/"),
                "timeoutMs": 180000,
            }

            res = None
            quota_hit = False
            for attempt in range(args.retries + 1):
                res = web.run_script("gemini", SCRIPT.replace("__CFG__", json.dumps(cfg), 1), 240)
                if res and res.get("ok"):
                    break
                reason = (res or {}).get("reason", "")
                url = (res or {}).get("url", "")
                if "limit resets" in reason or "usage in Settings" in reason or "google.com/sorry" in url:
                    print(f"[STOP] Stopping batch at {slug}: {reason} ({url})", flush=True)
                    quota_hit = True
                    break
                print(f"[RETRY {attempt + 1}] {slug}: {res}", flush=True)
                time.sleep(2)

            log_entry = {
                "id": item["id"],
                "slug": slug,
                "jp_label": item["jp_label"],
                "result": res,
                "ts": time.strftime("%Y-%m-%dT%H:%M:%S"),
            }
            with LOG_PATH.open("a", encoding="utf-8") as f:
                f.write(json.dumps(log_entry, ensure_ascii=False) + "\n")

            if res and res.get("ok"):
                print(f"[OK] {slug} -> {res.get('path')}", flush=True)
                completed += 1
            else:
                print(f"[FAIL] {slug}: {res}", flush=True)
                failed.append(slug)
                if quota_hit:
                    break
    finally:
        web.release("gemini")

    print(json.dumps({"completed": completed, "total": len(selected), "failed": failed}, ensure_ascii=False))


if __name__ == "__main__":
    main()
