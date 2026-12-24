# Working on Silicon Wars

- Read the [series bible](bible/story_bible.md) and the relevant profiles in the [roster](characters/INDEX.md) before editing a chapter.
- Keep character identity, scene state, and lettering separate. Preserve stable panel IDs and record accepted generation inputs beside the render.
- Use a branch and show before/after art in the pull request. Compare reading order, costume continuity, and lettering at the intended reading size.
- Treat the original posters under scratchpad/originals/ as archival files. Save new assets under the appropriate character or chapter folder.
- Scope dependency changes to the requested submodules. Record the upstream revision when changing a pin.
- `aao` = `any-agent-orchestrator` (`B:\any-agent-orchestrator`) — use its web CLI (`B:\any-agent-orchestrator\.venv\Scripts\aao.exe`) for external web-based generation workflows (e.g., `aao web image`, `aao web video gemini`, `aao web video flow`).
  - Run `aao web` / `aao flow` commands from `B:\any-agent-orchestrator` as the working directory (with sandbox bypassed for network/browser access) so `@playwright/cli` stays connected.
  - Before retrying a failed or timed-out generation, always check whether the previous submission already completed (`aao web library gemini` for Gemini, or `aao flow read <project>` for Flow) and download from there instead of re-submitting.
  - Reuse the same chat (`--chat <chat_id_or_url>`) for short multi-image batches (~5 images per chat) in Gemini to save tokens and keep character consistency, **while still passing `--reference` on each turn** so Gemini never drops visual conditioning and drifts off-model. If a character sheet contains a brand wordmark (e.g., `Google`) that triggers safety/refusal filters, erase the wordmark on a temporary copy in scratch and omit the brand name from the prompt.
  - If you hit a Gemini 5-hour rate limit, set a schedule (`schedule` tool) to wake yourself up when the quota/token window resets and continue the remaining work automatically.
  - If `@playwright/cli` reports a closed browser/socket, run `aao web close` before starting a new command, and avoid running concurrent `aao` commands against the same browser target (`gemini` and `flow` share the `gemini` session). When other AI sessions may be using AAO/Chrome at the same time, do **not** run `aao web close --all` or force-close shared Chrome windows — only close the stale target if you know no other session is actively using it.
- YouTube uploads for this project go to the **Silicon Wars Anime Girls** channel (`UCqM_k2pjja7_WSWNcotx-8A`, `https://studio.youtube.com/channel/UCqM_k2pjja7_WSWNcotx-8A`) — never upload to the personal `陳馬打機` channel (`UCRAXq95A6kv13A0ylqhsjRg`).
