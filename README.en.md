# Story Logic Studio — Full-Lifecycle Narrative & Script Logic Workbench

[简体中文](README.md) | **English**

[![Python 3.10+](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)](engine/story_audit.py)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero%20(Stdlib%20Only)-059669)](docs/DESIGN.md)
[![MCP Ready](https://img.shields.io/badge/MCP-14%20Tools%20%7C%20stdio-0071E3)](mcp_server/README.md)
[![Agent Skill](https://img.shields.io/badge/Agent%20Skill-Antigravity%20%7C%20Claude%20%7C%20Codex-6366F1)](SKILL.md)
[![ComfyUI-Style WebUI](https://img.shields.io/badge/WebUI-Light%20%26%20Dark%20Canvas-0F172A)](#visual-story-canvas-track-3-webui)
[![License: MIT](https://img.shields.io/badge/License-MIT-D97706)](LICENSE)

> **Engineering "no silent hallucination" into a deterministic audit & authoring engine: turn an idea into a verified flowchart or deconstruct great articles into reusable templates, compile anti-spoiler chapter beat sheets (`🚫 Do-Not-Leak Locks`) and generate constrained prose in 1 click, save 85%–98% context tokens via Live Write-to-Graph, and connect any Agent over zero-dependency MCP.**

**Story Logic Studio** is an open-source, full-lifecycle story construction, reverse-outlining, logic auditing, and constrained prose workbench. All three tracks share a single source of truth (`story_ledger.json` v2.0), a reusable blueprint library (`assets/blueprints/`), and a **100% Python 3.10+ stdlib-only engine** (`engine/story_audit.py`):

- **End-to-End Creative Loop · Idea / Deconstruct Great Articles → Flowchart Audit → Chapter Outline → 1-Click Prose**: Start from a raw idea to build and audit your flowchart, or paste any standout chapter/short-drama script to strip names, locations, and props into reusable `{{ROLE_1}}` / `{{LOC_1}}` / `{{PROP_1}}` slots saved to `assets/blueprints/` and bind your own setting. Then compile constrained chapter beat sheets (with automatic **`🚫 Do-Not-Leak` anti-spoiler locks**, required facts, foreshadow plants/payoffs, and chapter hooks) and generate novel, mystery, screenplay, or vertical short-drama prose in one click.
- **Track 1 · Cross-Platform AI Agent Skill ([`SKILL.md`](SKILL.md))**: Works with Antigravity, Claude Code, Codex, and OpenClaw across Guided Building, Reverse Extraction, Blueprint Reuse, Flowchart-to-Prose Compilation, Three-Sieve Auditing, and Designer-vs-Detective Adversarial Review.
- **Track 2 · Zero-Dependency MCP Server ([`mcp_server/server.py`](mcp_server/README.md))**: Standard JSON-RPC 2.0 over `stdio` exposing **14 logic & authoring tools**, **17+ static/dynamic resources**, and **6 workflow prompts** to any MCP-compatible Agent platform.
- **Track 3 · ComfyUI-Style Visual Canvas (`webui/`)**: Zero Node.js and zero external CDN dependencies with **1-click Light & Dark studio themes**, a **Flowchart → Chapter Outline → Prose Studio**, **Live Write-to-Graph** (saving **85%–98% context tokens**), a **Docked Persistent AI Sidebar**, and an integrated **Blueprints Library**.

---

## Video Overview

### 1. Real Case Walkthrough: *Beyond Sunset* (*《落日之外》*) — From Raw Note to Audited Script Prose (90s)

[![Story Logic Studio Beyond Sunset Hands-On Walkthrough](assets/showcase/beyond_sunset_demo_poster.png)](assets/showcase/story_logic_studio_beyond_sunset_demo.mp4)

> **[▶ Watch the 90-Second Real Case Walkthrough (1920×1080 · 30fps · H.264 + Stereo Audio)](assets/showcase/story_logic_studio_beyond_sunset_demo.mp4)**  
> Built directly on a real 4-player campus mystery note (`assets/examples/example_beyond_sunset.json`): maps clues into typed cards (`Fact`, `Claim`, `Red Herring`, `Gap`) → catches 3 real draft issues on canvas (closed curtain undermining eyewitness `P_honest`, explicit `GAP_flagpole` mechanism gap, photo-date vs. closed-building `HARD_CONFLICT`) → bipolar support resolution & 4-suspect FactorGraph check → compiles 4-round chapter outlines (26 `🚫 Do-Not-Leak` locks) and Round 1 prose draft → abstracts into a reusable mystery blueprint.

### 2. Feature Walkthrough: Idea / Template Extraction → Flowchart → Chapter Outline & Prose (80s)

[![Story Logic Studio Idea and Template to Prose Walkthrough](assets/showcase/flow_to_prose_poster.png)](assets/showcase/story_logic_studio_flow_to_prose.mp4)

> **[▶ Watch the 80-Second Feature Walkthrough (1920×1080 · 30fps · H.264 + Stereo Audio)](assets/showcase/story_logic_studio_flow_to_prose.mp4)**  
> Demonstrates both creative starting points (building and auditing a flowchart from an idea vs. deconstructing a great article into a parameterized blueprint and binding new characters) → compiling anti-spoiler chapter beat sheets (`🚫 Do-Not-Leak`) → generating novel, screenplay, and vertical short-drama prose in 1 click.

### 3. Full Platform Overview (86s)

[![Story Logic Studio Full Platform Overview](assets/showcase/keynote_poster.png)](assets/showcase/story_logic_studio_keynote.mp4)

> **[▶ Watch the 86-Second Full Platform Overview (1920×1080 · 30fps · H.264 + Stereo Audio)](assets/showcase/story_logic_studio_keynote.mp4)**  
> Walks through long-form writing failure modes, node provenance & bipolar argumentation fixed-point switching, epistemic leak radar, Swanson bridges & FactorGraph LOO/group clue sensitivity, Live Write-to-Graph (saving up to **98.2%** context tokens vs. 50k-character manuscripts), blueprint extraction/reuse, MCP connectivity, and Light/Dark theme switching. Animation source lives in `promo/`.

---

## 30-Second Quick Guide

Start using the workbench immediately in **3 simple steps**:

| Step | What You Do | What the Engine Does |
| :-: | :--- | :--- |
| **1. Deconstruct & Reuse / Write Live** | Paste a great article in **`📚 Blueprints`** to save a reusable skeleton and bind your own characters, or write paragraph-by-paragraph in **`✍️ Write-to-Graph`** / pick the starter tutorial | Abstracts reference works into parameterized templates or grows typed cards cleanly to the right without fabricating causality — **compact graph nodes save 85%–98% tokens vs. full prose** |
| **2. Wire Logic & Co-Write Side-by-Side** | Arrange cards and drag semantic wires on the canvas (**`☀️ Light` / `🌙 Dark`** toggleable) while the docked **`✦ AI Assistant`** stays open beside your graph | Externalizes plot memory into 2D space; click **`📖 Legend`** anytime for a 1-page visual reference of all colors and shortcuts |
| **3. Audit, Compile Beat Sheet & Generate Prose** | Click **`▶ Run Audit`** to fix leaks via Focus Spotlight, then open **`✨ Generate Outline/Prose`** to compile beat sheets and draft full chapters | Injects `🚫 Do-Not-Leak` anti-spoiler locks, required facts, and payoffs automatically — works offline with structured draft scaffolds or copies the constrained prompt |

```powershell
# Launch the local zero-dependency studio (Python 3.10+, loads the spacious 2-scene/7-node tutorial & 6-step guided tour)
uv run python webui/server.py --port 8765 --open
```

---

## Architecture Overview & Design Document

> **📄 For exact data structures, Cayrol (2005) bipolar support semantics, FactorGraph single + group leave-out formulas, known caps/limitations, and evaluation plan, read: [`docs/DESIGN.md`](docs/DESIGN.md)**

```mermaid
flowchart LR
    subgraph CORE["Zero-Dependency Core (Python 3.10+ Stdlib)"]
        LEDGER["story_ledger.json v2.0 + assets/blueprints/ Library"]
        ENGINE["engine/story_audit.py (5-Slot Epistemic · Bipolar & Dung Graph · 3 Sieves · FactorGraph · Priority Heap · Compact Context)"]
        LEDGER <--> ENGINE
    end

    subgraph TRACKS["Three Interoperable Tracks"]
        T1["Track 1 · AI Agent Skill (SKILL.md + 4 Genre Corpora + Mode 4 Adversarial Review)"]
        T2["Track 2 · Standard MCP Server (mcp_server/server.py · 14 Tools · 17+ Resources · 6 Prompts)"]
        T3["Track 3 · ComfyUI Light/Dark WebUI (Live Write-to-Graph · Docked AI · Blueprints · Prose Studio)"]
    end

    ENGINE <--> T1
    ENGINE <--> T2
    ENGINE <--> T3
```

**Five Core Engineering Mechanisms**:
1. **Deconstruct Great Articles → Save Templates → Recreate New Stories**: Entity-invariant abstraction strips concrete characters, locations, and props from any strong chapter or script into `{{ROLE_1}}` / `{{LOC_1}}` / `{{PROP_1}}` slots saved to `assets/blueprints/`, preserving causal and epistemic topology for 1-click reuse on your next story.
2. **Strict Provenance Discipline**: Separates objective `Fact`, speaker-attributed `Claim` (auto-gated by attackable `P_honest`), world `Rule`, `Foreshadow`, and explicit `Gap`. AI-derived `Candidate`/`Hyp` nodes remain `pending` until explicitly promoted by the author.
3. **Chronological Knowledge Set-Union & Spatiotemporal Audit**: Walks scenes in causal `order` tracking each character's cumulative learned set to flag `EPISTEMIC_LEAK` (`0.98`) and `SPATIOTEMPORAL_CONFLICT` (`0.94`).
4. **Bipolar Argumentation (Cayrol 2005) + Dung (1995) Fixed Points**: `supports` derives transitive supported attacks to resolve contradictions cleanly without harming unattacked targets; solves Grounded and Preferred extensions with honest truncation reporting (`PREFERRED_TRUNCATED` when `|U| > 24` or `80,000` steps).
5. **Three Sieves, Group Clue Sensitivity & Graph-Memory Compression**: Sieve 1 catches retcons and cascades; Sieve 2 (with set-union multi-rule provenance) separates forgotten Chekhov's Guns from intentional `red_herring` / `cold_backup` nodes and surfaces **Swanson ABC** bridges; Sieve 3 flags Deus Ex Machina / OOC risks and runs **LOO + small-group leave-out** (`jointly_necessary_groups`) in `FactorGraph`; incremental writing passes only compact graph nodes (saving **85%–98%** tokens vs. 50k-character prose).

---

## Visual Story Canvas (Track 3 WebUI)

```powershell
uv run python webui/server.py --port 8765 [--host 127.0.0.1] [--open]
```

- **Flowchart → Chapter Outline → Prose Studio (`✨ Generate Outline/Prose`)**: Accessible from the left Writer pane, Blueprint apply CTA (`Apply & Generate Outline/Prose`), right AI chips, or File menu. Compiles chronological beat cards showing required facts, character claims (flagging later-undermined lies for subtle subtext), expandable **`🚫 Do-Not-Leak` anti-spoiler locks**, foreshadow plants/payoffs, and chapter hooks; generates single chapters or sequential full drafts across 4 styles (`novel`, `mystery`, `screenplay`, `short_drama`) with clean `previous_ending` continuity, plus 1-click **offline structured drafts** and **copy constrained prompt** when no API key is set.
- **Top `Blueprints` Library (`assets/blueprints/` — Deconstruct & Recreate)**: Paste any strong chapter/script (AI or **1-click offline extraction**) or abstract your current canvas into reusable parameterized slots. Ships with 3 curated starter blueprints (mystery alibi reversal, 10-episode vertical short-drama hook, web-novel golden-3-chapter rules twist); fill in your new characters/setting and click **Apply Blueprint** or **Apply & Generate Outline/Prose** to start writing immediately.
- **Left Dual-Tab Pane (`Node Library` ↔ `Live Write-to-Graph`)**: Write paragraph-by-paragraph and watch nodes & edges grow to the right without disturbing existing positions. Supports **LLM incremental extraction**, **zero-API-key instant offline extraction**, a 1-click 3-paragraph live demo, auto-sync on blank line, clickable synced paragraph stream with Focus Spotlight, and full manuscript export.
- **Right Persistent 3-Tab Pane (`AI Assistant` | `Inspector` | `Audit Radar`)**: Stays docked beside the canvas without blocking it. Displays live token-savings metrics, 1-hop focus context toggle, inspectable compact prompt preview, 5 context-aware action chips, and inline **"Add to Canvas (Pending)"** buttons on AI patch bubbles. Fully usable offline without an API key; optional OpenAI/DeepSeek/Ollama/OpenRouter keys stay strictly in browser `localStorage` and proxy via `/api/llm/proxy`.
- **Light & Dark Studio Themes + Guided Onboarding**: Instant flicker-free **Gallery Light** (`#f5f6f8`) / **Obsidian Dark** (`#0f1117`) switching (`sls_theme` in `localStorage`) with theme-aware SVG wires and `<canvas>` minimap; includes Welcome Launcher, 6-Step Interactive Spotlight Guided Tour, Visual Legend modal, Focus Spotlight dimming with `[Show All]`, and responsive layouts verified at both `1280×800` and `1440×900`.

---

## MCP Server Quick Setup (Track 2 · Zero-Dependency)

[`mcp_server/server.py`](mcp_server/README.md) implements standard **Model Context Protocol (JSON-RPC 2.0 over `stdio`)** using **100% Python stdlib** (supports both NDJSON and `Content-Length` input framing with strict UTF-8 binary I/O). Exposes **14 Tools** (including `story_extract_blueprint`, `story_apply_blueprint`, `story_generate_chapter_plan`, and `story_build_prose_prompt`), **17+ static/dynamic Resources**, and **6 Workflow Prompts** (see full reference in [`mcp_server/README.md`](mcp_server/README.md)).

Replace `<PATH_TO_REPO>` with your local absolute path to this repository:

- **Antigravity** (`~/.gemini/antigravity/mcp_config.json`), **Claude Desktop**, **Cursor** (`.cursor/mcp.json`), **Windsurf**:
  ```json
  {
    "mcpServers": {
      "story-logic-studio": {
        "command": "uv",
        "args": ["run", "python", "<PATH_TO_REPO>/mcp_server/server.py"]
      }
    }
  }
  ```
- **Claude Code (1-line CLI registration)**:
  ```bash
  claude mcp add story-logic-studio -- uv run python "<PATH_TO_REPO>/mcp_server/server.py"
  ```
- **Codex (`~/.codex/config.toml`)**:
  ```toml
  [mcp_servers.story-logic-studio]
  command = "uv"
  args = ["run", "python", "<PATH_TO_REPO>/mcp_server/server.py"]
  ```
- **Run full subprocess E2E test suite**:
  ```powershell
  uv run python mcp_server/test_mcp.py
  ```

---

## Industry Corpora & Adversarial Review

Agents progressively load domain-specific reference corpora on demand under `references/corpora/` and support Mode 4 dual-agent stress testing:

| Reference File | Target Domain | Highlights |
| :--- | :--- | :--- |
| [`webnovel_patterns.md`](references/corpora/webnovel_patterns.md) | Serialized Web Novels | Golden 3 Chapters, 5-step payoff loops, 4 cliffhanger hooks, 5 genre retcon pitfalls, Swanson long-arc callback patterns |
| [`screenplay_and_shortdrama.md`](references/corpora/screenplay_and_shortdrama.md) | Screenplays · Short Dramas · Mystery Scripts | 3-Act & Save the Cat 15-beat ledger mapping, 60–100 ep vertical short-drama paywall structures, 6 continuity blunder templates |
| [`mystery_tricks_and_reversals.md`](references/corpora/mystery_tricks_and_reversals.md) | Mystery & Plot-Twist Fiction | 6 impossibility categories, 21 classic reference works, physics/psychology trick templates, 5 reversal types, anti-cliché checklists |
| [`adversarial-review.md`](references/adversarial-review.md) | **Mode 4 · Designer vs. Detective** | Strictly information-isolated Mode A (6-axis flaw hunting) + Mode B (blind deduction without spoilers) + 5-axis 50-point rubric |
| [`literature_foundations.md`](references/corpora/literature_foundations.md) | Background References | Cognitive, argumentation, probabilistic graph, and narratology reference notes |

---

## Quick Start (Agent Skill & CLI)

### 1. Install as an AI Agent Skill (Track 1)
Copy this repository directory into your platform's Skills folder:
- **Antigravity**: `~/.gemini/antigravity/skills/story-logic-studio` (or workspace `.agents/skills/story-logic-studio`)
- **Claude Code / Codex / OpenClaw**: the corresponding `skills/story-logic-studio` directory

### 2. Run the Zero-Dependency CLI Engine (5 Built-in Examples + 3 Starter Blueprints)
```powershell
# Validate and run full logic audit (5 examples: quickstart_tutorial / beyond_sunset / mystery_novel / short_drama / webnovel_arc)
uv run python engine/story_audit.py validate assets/examples/example_beyond_sunset.json
uv run python engine/story_audit.py audit assets/examples/example_beyond_sunset.json --top-k 5

# Deconstruct a reference story/ledger into a reusable blueprint & instantiate a new story from it
uv run python engine/story_audit.py blueprint-extract assets/examples/example_mystery_novel.json --name "Alibi Reversal Skeleton" --out my_bp.json
uv run python engine/story_audit.py blueprint-apply assets/blueprints/bp_mystery_alibi_reversal.json --title "Fog Island Lighthouse" --bind ROLE_1=Lin --bind LOC_1=Lighthouse --out new_story.json

# Compile anti-spoiler chapter beat sheets & generate constrained prose prompts / offline drafts (4 styles)
uv run python engine/story_audit.py chapter-plan assets/examples/example_mystery_novel.json --style mystery --word-target 1500 --out chapter_plan.md
uv run python engine/story_audit.py prose-prompt assets/examples/example_mystery_novel.json --scene sc_01 --style mystery --out ch01_draft.md

# Build compact token-saving graph context (optional 1-hop --focus & savings estimate)
uv run python engine/story_audit.py context assets/examples/example_mystery_novel.json --focus H_wpn_brass,H_wpn_ice --raw-chars 50000

# Swanson bridges and Markdown outline/report export
uv run python engine/story_audit.py bridges assets/examples/example_short_drama.json --limit 10
uv run python engine/story_audit.py outline assets/examples/example_webnovel_arc.json --out outline.md
uv run python engine/story_audit.py report assets/examples/example_webnovel_arc.json --top-k 10 --out report.md
```

<details>
<summary>Sample Live CLI Audit Output (<code>example_mystery_novel.json</code>)</summary>

```text
=== Story Logic Studio Audit: 雪夜钟楼密室案 (mystery_script) ===
Stats: nodes=19 edges=14 scenes=5 | epistemic_leaks=1 hard_conflicts=0 spatiotemporal=0 cascade=0 preferred_exts=2 unpaid_fs=1 islands=0 deus=0 bridges=10

--- Top-5 Priority Focus Queue (Max-Heap) ---
1. [0.98][EPISTEMIC_LEAK] Character char_lin relies on F08 in sc_02 (order=2) before learning it in sc_04 (order=4)
2. [0.78][MULTI_INTERPRETATION_TIEBREAK] 2 competing Preferred extensions (H_wpn_brass vs H_wpn_ice)
3. [0.68][UNPAID_FORESHADOW] Unpaid Chekhov's Gun: FS02 antique brass pocket watch engraved "1998"
4. [0.62][PENDING_APPROVAL] Candidate node Cand_entered awaiting author promotion
5. [0.58][REDUNDANT_CLUE] Low-sensitivity clue obs_pine_branch (|ΔlogOdds|=0.0000 < 0.05)

--- FactorGraph Posteriors ---
  P(culprit_shen=1 | evidence) = 0.9789 | P(shen_honest=1 | evidence) = 0.0938 | P(used_secret_door=1 | evidence) = 0.9996
```
</details>

---

## Project Directory Tree

```text
story-logic-studio/
├── README.md                                    # Simplified Chinese Overview & Quick Start
├── README.en.md                                 # English Overview & Quick Start
├── SKILL.md                                     # Track 1 · Cross-Platform AI Agent Skill Entry
├── LICENSE                                      # MIT License
├── .gitignore                                   # Git ignore rules
├── docs/
│   └── DESIGN.md                                # System Design Document (Algorithms, Bipolar Semantics, Limits & Eval Plan)
├── engine/
│   ├── __init__.py                              # Engine package exports
│   └── story_audit.py                           # Zero-dependency Python 3.10+ audit, incremental sync, blueprint & CLI engine
├── mcp_server/
│   ├── __init__.py                              # Track 2 · MCP Server package
│   ├── server.py                                # Zero-dependency MCP JSON-RPC 2.0 stdio server (14 Tools / 17+ Resources / 6 Prompts)
│   ├── README.md                                # Platform setup configs & full MCP contract reference
│   └── test_mcp.py                              # Subprocess stdio end-to-end test suite
├── tests/
│   ├── test_review_fixes.py                     # Regression tests for bipolar support, group leave-out & truncation
│   └── test_prose_patch.py                      # Regression tests for chapter plan, anti-spoiler locks & 4-style prose compiler
├── webui/
│   ├── server.py                                # Track 3 · Zero-dependency local WebUI, audit, blueprint & LLM proxy server
│   ├── index.html                               # ComfyUI-style Light/Dark visual canvas shell
│   ├── styles.css                               # Gallery Light & Obsidian Dark studio stylesheets
│   ├── canvas.js                                # Infinite canvas, Bezier wires, fuzzy search, auto-layout & minimap
│   ├── llm_client.js                            # Optional OpenAI-compatible extractor/co-pilot client (with offline copy/paste)
│   └── app.js                                   # State management, Focus Spotlight radar, Write-to-Graph & Blueprints UI
├── references/
│   ├── ledger-schema.md                         # story_ledger.json v2.0 & Blueprint v1.0 specification
│   ├── audit-rules.md                           # Three-Sieve rubric, bipolar reduction & multi-option repair patterns
│   ├── extraction-guide.md                      # Mode 2 chunked Map-Reduce reverse-extraction protocol
│   ├── adversarial-review.md                    # Mode 4 Designer-vs-Detective adversarial review & 50-point rubric
│   └── corpora/
│       ├── literature_foundations.md            # Background cognitive & narratology reference notes
│       ├── mystery_tricks_and_reversals.md      # 6 impossibility categories, 21 classic works, physics/psychology tricks & reversals
│       ├── webnovel_patterns.md                 # Web-novel Golden 3 Chapters, payoff loops, pitfalls & foreshadow callbacks
│       └── screenplay_and_shortdrama.md         # Screenplay 3-Act/15-Beat, 60–100 ep vertical short-drama & mystery script corpora
├── promo/                                       # Remotion 4 animated overview source & stereo audio script
└── assets/
    ├── story_ledger.template.json               # Blank story_ledger.json v2.0 template
    ├── reverse_outline.template.md              # Standard Markdown reverse-outline template
    ├── audit_report.template.md                 # Standard Markdown audit report template
    ├── showcase/
    │   ├── story_logic_studio_beyond_sunset_demo.mp4 # 1920x1080 90s Beyond Sunset real case walkthrough (H.264 + AAC)
    │   ├── beyond_sunset_demo_poster.png             # 1920x1080 Beyond Sunset walkthrough cover poster
    │   ├── story_logic_studio_flow_to_prose.mp4      # 1920x1080 80s idea/template-to-prose walkthrough video (H.264 + AAC)
    │   ├── flow_to_prose_poster.png                  # 1920x1080 walkthrough cover poster
    │   ├── story_logic_studio_keynote.mp4            # 1920x1080 86s full platform overview video (H.264 + AAC)
    │   └── keynote_poster.png                        # 1920x1080 overview cover poster
    ├── blueprints/
    │   ├── bp_mystery_alibi_reversal.json            # Built-in Blueprint 1: Mystery Alibi & Locked-Room Reversal
    │   ├── bp_short_drama_10ep_hook.json             # Built-in Blueprint 2: Vertical Short-Drama 10-Ep Hook & Reveal
    │   └── bp_webnovel_golden3_rules.json            # Built-in Blueprint 3: Web-Novel Golden 3 Chapters & Rules Twist
    └── examples/
        ├── example_quickstart_tutorial.json          # Starter Tutorial: The Butler's Red Mud (2 scenes, 7 nodes)
        ├── example_beyond_sunset.json                # Real Case Study: Beyond Sunset (4-Player Campus Honkaku Mystery)
        ├── example_mystery_novel.json                # Example 1: Clocktower Locked-Room Mystery (+ FactorGraph)
        ├── example_short_drama.json                  # Example 2: Vertical Short-Drama Revenge Arc (Ep 1–10)
        └── example_webnovel_arc.json                 # Example 3: Rules-Horror Web-Novel Arc
```
