# Fenora marketing skills

Skills are small instruction packs that tell the agent how to do a job: a
workflow, a tone, a checklist. They live in this repo so every chat can use
them.

## Where they are

| Location | What it is |
| --- | --- |
| `.agents/skills/` | 18 marketing skills, one folder each, with `SKILL.md` and references. `ads-audit` and `ads-competitor` are pointers to the plugin below |
| `.agents/claude-ads/` | The full claude-ads paid-ads plugin (v3.0.0, commit `c2b4bd3`): 33 skills, shared references, audit worker agents, scripts and the `claude_ads_core` tool |
| `.claude/skills/impeccable/` | Impeccable 4.13.16: skill, 44 references plus a degraded set, command-line tool |
| `.github/skills/impeccable/` | The same Impeccable copy for VS Code and Copilot |
| `.github/agents/`, `.claude/agents/` | Five Impeccable reviewer agents |
| `skills-lock.json` | Lockfile: source, commit and hash of every skill |
| `.agents/product-marketing.md` | Fenora's shared context: ICP, voice, off-limits list |

The account-level copies (the Skills list in Settings) are what load
automatically. Each one is a short control file: it says read the repo file
and gives the Fenora rules. The full method is always in the repo.

## Categories

### 1. Foundation (read first, every time)

| Skill | Source | Use it for | Start with |
| --- | --- | --- | --- |
| `product-marketing` | coreyhaines31 | The shared context every other skill reads: ICP, positioning, voice | Ask to update `.agents/product-marketing.md` |
| `brand-guidelines` | Anthropic | On-brand visuals. **It ships Anthropic's colours and fonts**, so for Fenora use it for structure only and take colours and fonts from `content/style.md` | "Check this graphic against Fenora's brand rules" |

### 2. Social media and content

| Skill | Source | Use it for | Start with |
| --- | --- | --- | --- |
| `voice-builder` | Charlie Hills | Build the voice profile (`about-me.md`, `voice.md`) from an interview plus 3 to 5 samples | "Build Fenora's voice profile" |
| `content-matrix` | Charlie Hills | 24 to 40 post ideas from 3 to 5 pillars times 8 formats | "Give me a content matrix for The Break Room" |
| `post-writer` | Charlie Hills | Draft posts in the voice profile | "Write a LinkedIn post from this idea" |
| `graphic-designer` | Charlie Hills | Post graphics: HTML/CSS or an image prompt | "Make a graphic for this post" |
| `linkedin-marketing` | sergebulaev | LinkedIn posts, hooks, comments, plan and audit | "Plan a week of LinkedIn posts" |
| `content-strategy` | coreyhaines31 | Editorial calendar, topic clusters, what to post next | "Plan next month's posts" |
| `content-research-writer` | ComposioHQ | Research with sources before writing an article or post | "Research and draft a post on X" |

Other Charlie Hills skills in the same repo, not installed:
`profile-optimizer`, `post-scorer`, `reels-scripting`, `youtube-thumbnail`,
`pinned-comment`, `hook-generator`, `post-formatter`, `niche-research`,
`gemini-infographic`, `gemini-carousel`, `quote-post`, `newsletter-voice`,
`analytics-dashboard`. Install one with
`npx skills add charlie947/social-media-skills@<name> -p -y -a universal`.

### 3. Email marketing and lifecycle

| Skill | Source | Use it for | Start with |
| --- | --- | --- | --- |
| `email-marketing-bible` | CosmoBlk (George Hartley) | Email campaigns, newsletters, welcome and win-back flows, deliverability, compliance | "Plan a welcome email series" |

It has hard send-safety gates: it never sends to more than one recipient
until the user types "send it" after seeing the audience, count and content.

### 4. Promotion, launches and ads

| Skill | Source | Use it for | Start with |
| --- | --- | --- | --- |
| `ads` | coreyhaines31 | Paid ads judgement: are ads worth it, budget split, why cost per result rose | "Should Fenora run Meta ads, and with what budget" |
| `ads-audit` | AgriciDaniel/claude-ads | Full multi-platform ad account audit (Google, Meta, TikTok and more). Read-only. Full skill in `.agents/claude-ads/`; tool needs Python 3.11+ only | "Audit our Meta ads account" |
| `ads-competitor` | AgriciDaniel/claude-ads | Research competitor ads from the Meta Ad Library and Google Ads Transparency. Read-only. Full skill in `.agents/claude-ads/` | "What are competitors running on Meta" |
| `launch` | coreyhaines31 | Feature or product launch planning and checklists | "Plan the launch of X" |
| `marketing-ideas` | coreyhaines31 | 139 growth tactics for little time or budget | "What should we try next to grow followers" |
| `marketing-psychology` | coreyhaines31 | Why buyers behave as they do; honest persuasion | "Why would this hook work" |

The brief's "Competitive Ads Extractor" is the same job as `ads-competitor`.
The brief's "Claude Ads Audit" is the same job as `ads-audit`.

**How the ads plugin runs.** `npx skills` copied only the two `SKILL.md`
files, but these skills need the rest of the claude-ads plugin. The full
plugin is in `.agents/claude-ads/` (190 files, 2.1 MB; see
`.agents/claude-ads/SOURCE.md`). Start at
`.agents/claude-ads/skills/ads-audit/SKILL.md`. Its shared references are in
`.agents/claude-ads/skills/ads/references/`, and the audit workers are in
`.agents/claude-ads/agents/`. The `claude_ads_core` tool needs Python 3.11+
and no extra packages:

```
PYTHONPATH=.agents/claude-ads python3 -m claude_ads_core --help
```

The guarded page fetch and the CSV diagnosis script are in
`.agents/claude-ads/scripts/` (`fetch_page.py`, `diagnose_portable.py`).
PDF output needs the optional `weasyprint` package.

### 5. Editing and removing "AI slop"

| Skill | Source | Use it for | Start with |
| --- | --- | --- | --- |
| `humanizer` | blader | Rewrite AI-sounding text without changing the meaning | "Humanise this caption" |
| `beautiful-prose` | SHADOWPR0 | A strict prose style for articles and long copy. Start the request with "Apply the Beautiful Prose skill." | "Apply the Beautiful Prose skill. Write the about page" |
| `copy-editing` | coreyhaines31 | Tighten or proofread existing copy, line by line | "Tighten this post" |
| `copywriting` | coreyhaines31 | Write or rewrite page copy, headlines, calls to action | "Write the homepage headline" |

`unslop` is a separate cursor/plugins skill with a similar job to `humanizer`.
It was not installed.

### 6. Interface and visual design

| Skill | Source | Use it for | Start with |
| --- | --- | --- | --- |
| `impeccable` | Paul Bakaus | Design, critique, audit, polish or harden any interface: the desk, pages, landing pages | "Critique the posts desk page" |

Impeccable sub-commands: `shape`, `init`, `document`, `extract`, `critique`,
`audit`, `polish`, `bolder`, `quieter`, `distill`, `harden`, `onboard`,
`animate`, `colorize`, `typeset`, `layout`, `delight`, `overdrive`, `clarify`,
`adapt`, `optimize`, and `live` and `generate` for the browser. It covers
interfaces, not posters or captions. It has a command-line tool at
`.claude/skills/impeccable/scripts/impeccable`.

## How to start any of them

In this chat, say what you want in plain words. "Use the content matrix to
give me 24 ideas", "humanise this caption", "critique the desk page". The
agent picks the skill by its description. You can also name the skill.

In the terminal or on a machine with the `skills` tool:

```
npx skills use <owner/repo@skill>      # load one into an agent without installing
npx skills add <owner/repo@skill> -p -y -a universal   # install into the repo
npx skills update                       # update all installed skills
```

## What is installed in the account list

The "In account" column of the table below is the record of the Skills list
in the account. As of 17 Dec 2026 every skill in the table is in the account
except three: `beautiful-prose`, `copy-editing` and `brand-guidelines`. The
account skills that were there before this install (`impeccable`,
`copywriting`, `frontend-design`, `claude-seo` and others) stay there.

The account allows 5 skill changes per agent run. The last three skills need
one more run. That run can also update two older entries: re-save
`linkedin-marketing` with a draft-only description, and point `ads-audit` at
`.agents/claude-ads/` (Python 3.11+, no extra packages).

The account `ads-audit` entry reads `.agents/skills/ads-audit/SKILL.md`. That
file is a pointer to the full skill in `.agents/claude-ads/`.

## Order for a Fenora content job

1. `product-marketing` context (`.agents/product-marketing.md`) and
   `content/style.md`.
2. Plan with `content-strategy`, `content-matrix` or `marketing-ideas`.
3. Draft with `post-writer` or `copywriting`, respecting the Fenora rules.
4. Edit with `humanizer`, then `copy-editing`.
5. Make the visual with `graphic-designer` and `brand-guidelines` (Fenora
   colours), or the poster renderer.
6. Check with `impeccable` for any interface change.

## Sources checked on 17 Dec 2026

| Brief name | What it is | In repo | In account |
| --- | --- | --- | --- |
| `product-marketing-context` | `coreyhaines31/marketingskills@product-marketing` (the skill was renamed) | yes | yes |
| `brand-guidelines` | `anthropics/skills@brand-guidelines` | yes | no; see Warnings to know |
| Charlie Hills Social Media Skills | `charlie947/social-media-skills` (17 skills) | 4 of 17 | yes (all 4) |
| LinkedIn Skills | `sergebulaev/linkedin-skills` (12 skills) | `linkedin-marketing` | yes |
| `content-strategy` | `coreyhaines31/marketingskills@content-strategy` | yes | yes |
| `content-research-writer` | `composiohq/awesome-claude-skills@content-research-writer` | yes | yes |
| Email Marketing Bible | `cosmoblk/email-marketing-bible@email-marketing-bible` | yes | yes |
| `copywriting` | `coreyhaines31/marketingskills@copywriting` | yes | yes (already there) |
| `launch-strategy` | `coreyhaines31/marketingskills@launch` (the skill is named `launch`) | yes | yes |
| `marketing-ideas` | `coreyhaines31/marketingskills@marketing-ideas` | yes | yes |
| `marketing-psychology` | `coreyhaines31/marketingskills@marketing-psychology` | yes | yes |
| Competitive Ads Extractor | `AgriciDaniel/claude-ads@ads-competitor` | yes, in `.agents/claude-ads/` | yes |
| Claude Ads Audit | `AgriciDaniel/claude-ads@ads-audit` | yes, in `.agents/claude-ads/` | yes |
| Humanizer | `blader/humanizer@humanizer` | yes | yes |
| `beautiful-prose` | `shadowpr0/beautiful_prose@beautiful-prose` | yes | no |
| `copy-editing` | `coreyhaines31/marketingskills@copy-editing` | yes | no |
| Impeccable | `npx impeccable install --project --yes --no-hooks` | yes (`.claude` and `.github`) | yes (already there) |

Email Marketing Skill is the same thing as Email Marketing Bible. Unslop is not
installed.

## Warnings to know

- `brand-guidelines` is Anthropic's own brand: dark `#141413`, orange `#d97757`,
  Poppins and Lora. Using it on Fenora work would make the brand wrong. Turn
  it off in Settings or ignore its colours and fonts.
- An account skill holds its main text. Extra files (references, scripts, the
  Impeccable tool) do not load from the account copy; they load from this
  repo. A skill that needs them must be run from a chat with this repo.
- Impeccable's security audits on skills.sh show a Snyk critical warning and
  one Socket alert. Review them before it edits any code.
- Skills run with full agent permission. Read one before you trust it.
