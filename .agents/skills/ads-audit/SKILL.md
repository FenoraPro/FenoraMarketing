---
name: ads-audit
description: "Run a complete multi-platform paid advertising account audit with deterministic diagnostics, platform workers, partial-audit weighting, and unscored beta checks. Read-only."
---

# Ads Audit: pointer

This skill comes from the claude-ads plugin. The full skill and everything it
needs are in `.agents/claude-ads/`.

Read `.agents/claude-ads/skills/ads-audit/SKILL.md` and follow it. Its
references resolve from there: `../ads/references/` is
`.agents/claude-ads/skills/ads/references/`, the audit workers are in
`.agents/claude-ads/agents/`, and the tool is `claude-ads-core` run from
`.agents/claude-ads/` (see `.agents/claude-ads/SOURCE.md`).

Read-only. Never change a campaign, budget or spend.
