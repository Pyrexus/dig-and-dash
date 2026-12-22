# Dig & Dash

**Dig & Dash** is an AI-powered subterranean cave exploration and survival game built for the web browser. Descend 1,000 meters beneath the poor village of Emberfall as **Bram**, a stubborn miner hunting the legendary **Hollow Crown**, guided by **Lumi**, a small glowing cave ghost whose voice and tactical suggestions are powered by Groq AI on Cloudflare Workers.

## Highlights
- **3D Unrolling Parchment Map Intro & Live Map** (`Three.js` + `React Three Fiber` + `GSAP`): Coffee-brown parchment scroll unrolls in 3D, sweeps to Mount Veyra, and dives into the cave mouth. Press `M` or click the rotating top-left minimap anytime to inspect your explored descent in 3D.
- **Four Hand-Tuned Subterranean Layers** (`Phaser 4`):
  1. **Mossy Overburden** (0–250m) — warm greens, roots, mushrooms, glowing moss
  2. **Sunken Slate** (250–520m) — cold blue slate, echoing galleries, flooded siphons
  3. **Ember Veins** (520–800m) — basalt fissures, volcanic vents, orange-crimson glow
  4. **The Crystal Core** (800–1,000m) — singing violet-cyan geodes & the Twin Doors
- **Eight Fixed Depth Obstacles with AI Companion Choices**: Swamp (trust scene), Bat Swarm, Spider Ambush, Flooded Tunnel, Cave-In, Sulfur Gas Pocket, Rising Magma River, and Awakened Stone Guardian. Each offers two priced trade-off tools pitched by Lumi (pre-fetched via `/api/companion` with a 2.5s timeout & instant scripted fallback) plus a risky free route so you never softlock.
- **Rewarding Economy & Progression**: Start with 1,000 coins; earn coins on every dig strike with up to 3× streak multipliers, hidden gem veins, abandoned mine carts, checkpoint treasure chests (1,000–10,000 coins), and an underground shop (Tempered Shovel, Clockwork Drill, Prism Headlamp, Pressurized O₂ Tank, Emberfall Tonic, Prospector's Lodestone).
- **Two Memorable Endings at 1,000m**: Take the Ascent Door home with your haul, or open the Hollow Crown vault.

## Controls
- **Desktop**: `A`/`D` or `←`/`→` move · `Space`/`W` jump · `Shift` sprint · Hold `Left Click` or `J` dig · `E` interact · `1`/`2`/`3` pick obstacle choice · `M` full 3D map · `Esc` pause · `F1`–`F4` judge demo jump between layers
- **Mobile & Tablet**: Left virtual joystick · Right `DIG`, `JUMP`, `DASH`, `USE` buttons · Landscape rotation prompt

## Local Development & Deploy
```bash
npm install
cp .dev.vars.example .dev.vars
# Paste your GROQ_API_KEY in .dev.vars (never commit .dev.vars!)
npm run dev
```

Deploy to Cloudflare Workers with static assets:
```bash
npx wrangler secret put GROQ_API_KEY
npm run build && npx wrangler deploy
```
