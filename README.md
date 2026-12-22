<div align="center">

<img src="docs/media/banner.png" alt="Dig & Dash — AI-Powered Subterranean Survival Adventure Banner" width="100%" />

# ⛏️ DIG &amp; DASH

### *Descend 1,000 meters beneath Emberfall. Outwit eight ancient hazards. Decide what the Hollow Crown is truly worth.*

[![Play Live on Cloudflare](https://img.shields.io/badge/▶_PLAY_LIVE-dig--and--dash.100coldice.workers.dev-f6c453?style=for-the-badge&logo=cloudflare&logoColor=120d05)](https://dig-and-dash.100coldice.workers.dev)
[![Phaser 4](https://img.shields.io/badge/Phaser-4.3.0-5ef2ff?style=for-the-badge)](https://phaser.io/)
[![Three.js + R3F](https://img.shields.io/badge/Three.js-3D_Parchment_Map-8affc1?style=for-the-badge)](https://threejs.org/)
[![Groq AI](https://img.shields.io/badge/Groq_AI-Lumi_Companion-ff7a33?style=for-the-badge)](https://groq.com/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-Hono_API-f38020?style=for-the-badge&logo=cloudflareworkers&logoColor=white)](https://workers.cloudflare.com/)

</div>

---

## 🌐 Play Instantly in Your Browser

> **Live Deployment:** **[https://dig-and-dash.100coldice.workers.dev](https://dig-and-dash.100coldice.workers.dev)**
>
> Runs at **60 FPS** directly in desktop and mobile browsers—no downloads, no sign-up, instant audio after first tap, and a built-in **Judge Demo Layer Jump (`F1`–`F4`)** to explore all four subterranean biomes immediately.

---

## 📸 Live Gameplay Gallery

| Title Screen & Atmosphere | 3D Unrolling Parchment Intro (`Three.js` + `GSAP`) |
| :---: | :---: |
| <img src="docs/media/screenshot-title.png" alt="Dig & Dash Title Screen" width="100%" /> | <img src="docs/media/screenshot-intro-3d.png" alt="3D Unrolling Parchment Map Intro" width="100%" /> |

| Layer I · Mossy Overburden & Lumi Companion | Layer IV · The Crystal Core (800m–1,000m) |
| :---: | :---: |
| <img src="docs/media/screenshot-gameplay.png" alt="Mossy Overburden Gameplay with Lumi" width="100%" /> | <img src="docs/media/screenshot-crystal-core.png" alt="The Crystal Core Gameplay" width="100%" /> |

| Interactive 3D Full Parchment Chart (`M`) | Subterranean Outfitter Shop (`E`) |
| :---: | :---: |
| <img src="docs/media/screenshot-3d-map.png" alt="Full Interactive 3D Parchment Map" width="100%" /> | <img src="docs/media/screenshot-shop.png" alt="Cavern Gear and Supplies Shop" width="100%" /> |

---

## 📖 The Story

In the soot-grey village of **Emberfall**, **Bram**—a stubborn, big-hearted miner—trades his last silver for a creased, coffee-brown parchment map pointing toward the **Hollow Crown**, a legendary hoard sleeping 1,000 meters beneath Mount Veyra.

- The map **unrolls in 3D**, sweeps across Mount Veyra, and dives straight into the cave mouth.
- Inside the entrance, Bram discovers **Lumi**, a tiny translucent cave ghost whose inner light is cracked and fading.
- After you repair Lumi's light, Bram still refuses help—until he sinks waist-deep into **The Sinking Bog**. Lumi pitches two clever ways out, saves his skin, and earns his trust for the rest of the descent.
- From then on, **Lumi moves organically**—perching on Bram's shoulder, darting ahead into dark shafts, peeking around bends, hiding behind Bram when rocks fall, and spinning with joy over treasure chests.
- At **1,000 meters**, with only **20% stamina** and **10% oxygen** left, Bram stands before **two monumental doors** while Lumi pleads with him to leave:
  1. **The Ascent Door** — Return home safely to Emberfall with every coin you mined.
  2. **The Hollow Crown** — Step into a cathedral of impossible gold as breath and strength quietly fade, with Lumi's warm light staying faithfully beside him.

---

## ✨ Key Features

### 🧭 Four Distinct Subterranean Layers
| Layer | Depth | Palette & Mood | Hazards & Highlights |
| :--- | :---: | :--- | :--- |
| **I · Mossy Overburden** | `0m – 250m` | Warm emerald & soil brown | Glowing mushrooms, Sinking Bog trust scene, Screeching Bat Swarm, roots & timber arches |
| **II · Sunken Slate** | `250m – 520m` | Cold blue slate & mist | Silk-Weave Spider Ambush, Drowned Siphon Tunnel (underwater muffled audio + O₂ drain) |
| **III · Ember Veins** | `520m – 800m` | Molten orange & crimson | Thundering Cave-In, Sulfur Gas Pocket, rising ember particles, mine-cart viaducts |
| **IV · The Crystal Core** | `800m – 1,000m` | Singing violet & cyan | Rising Magma River, Awakened Stone Guardian, and the Twin Doors finale |

### 🤖 AI-Powered Companion (`Groq` + `Cloudflare Workers`)
- Powered by a secure **Hono** endpoint (`/api/companion`) on Cloudflare Workers using **`qwen/qwen3.8-27b`** (`reasoning_effort: "none"`) with automatic failover to **`openai/gpt-oss-20b`**.
- **Pre-fetched ahead of every obstacle** so Lumi's contextual dialogue and item pitches appear with zero wait.
- Strict **Zod schema validation**, per-IP sliding-window rate limiting, and a **2.5s timeout fallback** to handcrafted scripted dialogue so gameplay never stalls.
- The AI writes Lumi's personality and tactical pitches; the game engine strictly owns prices, damage, salvage bonuses, and outcomes.

### 💎 Rewarding Economy & Progression Loop
- **1,000 starting coins** + **every dig strike pays coins** with unbroken **Dig Streak Multipliers (up to 3×)**.
- **Hidden Gem Veins**, **Abandoned Mine Carts**, **Expedition Milestone Bounties**, and **Checkpoint Treasure Chests** yielding a random **1,000 to 10,000 coins** while saving progress.
- **Cavern Outfitter Shop**: *Tempered Shovel*, *Clockwork Drill* (3× faster digging + sparks), *Prism Headlamp* (steadies light during shadow flickers), *Pressurized O₂ Tank*, *Emberfall Tonic*, and *Prospector's Lodestone* (+25% chest luck).
- **Zero Softlocks**: Every one of the 8 fixed obstacles offers two priced trade-off solutions *plus* a slow, risky **free way through**.

### 🔊 Hybrid Procedural Audio Engine (`ZzFX` + `Web Audio API`)
- Tactile **ZzFX** synthesis for digging, drill buzz, coin chimes, gem bursts, jumps, chests, flamethrowers, scatterguns, and UI clicks.
- Real-time **Web Audio** layer-crossfading cave ambience & generative music (water drips, slate echoes, lava bubbles, crystal chimes), **underwater low-pass muffling**, **cavern feedback echo**, and a **low-health heartbeat**.
- Independent volume sliders (Master, SFX, Music, Ambience) + Reduced Screen Shake toggle.

---

## 🎮 Controls

| Platform | Action | Input |
| :--- | :--- | :--- |
| **Desktop** | Move Left / Right | `A` / `D` or `←` / `→` |
| **Desktop** | Jump | `Space` or `W` or `↑` |
| **Desktop** | Sprint | `Shift` |
| **Desktop** | Dig / Drill (Hold) | `Left Click` or `J` |
| **Desktop** | Interact (Lumi, Shop, Notes, Carts, Forks) | `E` |
| **Desktop** | Pick Obstacle Solution / Free Fallback | `1` / `2` / `3` |
| **Desktop** | Open Full 3D Parchment Map | `M` (or click Top-Left Minimap) |
| **Desktop** | Pause | `Esc` |
| **Desktop** | **Judge Demo Jump** (Soil / Slate / Magma / Core) | `F1` / `F2` / `F3` / `F4` |
| **Mobile & Tablet** | Move & Actions | Left Virtual Joystick · Right `DIG`, `JUMP`, `DASH`, `USE` · Landscape prompt |

---

## 🏗️ Architecture & Tech Stack

```text
dig-and-dash/
├── src/
│   ├── game/          # Phaser 4 CaveScene, 5-layer ParallaxBackdrop, LumiController, ObstacleRenderer, procedural textures, rewards
│   ├── cinematic/     # Lazy-loaded Three.js + R3F + GSAP 3D unrolling parchment intro & full interactive 3D map
│   ├── ui/            # React 19 HUD, rotating minimap, AI choice cards, native <dialog> shop/forks/notes/settings, mobile controls
│   ├── audio/         # Hybrid ZzFX + Web Audio crossfading cave ambience, music, underwater filter & heartbeat
│   ├── state/         # Zustand game store & typed Phaser ↔ React event bus
│   ├── services/      # /api/companion pre-fetcher with 2.5s timeout & Zod validation
│   └── data/          # Zod-validated JSON for layers, 8 obstacles, shop items, forks, notes & dual endings
├── worker/
│   └── index.ts       # Cloudflare Worker + Hono /api/companion & /api/health with Groq AI & rate limiting
├── scripts/
│   └── prepare-wrangler-assets.mjs
└── docs/media/        # Hero banner & live gameplay screenshots
```

---

## 🚀 Run Locally & Deploy to Cloudflare

```bash
# 1. Install dependencies
npm install

# 2. Configure local Groq secret (never committed)
cp .dev.vars.example .dev.vars
# Add GROQ_API_KEY=... inside .dev.vars

# 3. Start local dev server (Vite + Cloudflare Worker)
npm run dev

# 4. Deploy live to Cloudflare Workers
npx wrangler secret put GROQ_API_KEY
npm run build && npx wrangler deploy
```

---

## 📜 Credits & License

All sprites, cave layers, 3D parchment textures, and procedural sound effects are original. See [CREDITS.md](CREDITS.md) for full open-source library and font attributions.
