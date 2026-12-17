# claude-ads paid-ads plugin

Source: https://github.com/AgriciDaniel/claude-ads
Commit: c2b4bd3f2194a4d8de8b9f015d9806b0cb71f9e8 (v3.0.0)
Path in the source repo: `plugins/paid-ads/`
Licence: MIT (see `LICENSE`)

This folder is the full `paid-ads` plugin from that commit: the 33 skills, the
shared `skills/ads/references/`, the `agents/` audit workers, the `scripts/`
tools and the zero-dependency `claude_ads_core` Python package (Python 3.11+).

## Why it is here

`npx skills` copied only the two `SKILL.md` files for `ads-audit` and
`ads-competitor`. Both need the shared references and scripts in this plugin.
`.agents/skills/ads-audit/SKILL.md` and `.agents/skills/ads-competitor/SKILL.md`
now point to this folder.

## Run the tool

From the repo root:

```
PYTHONPATH=.agents/claude-ads python3 -m claude_ads_core --help
```

`scripts/fetch_page.py` and `scripts/diagnose_portable.py` also run with
Python 3.11+. PDF rendering needs the optional `weasyprint` package.

Read-only: none of these tools change an ad account, budget or campaign.
