---
layout: project
permalink: /projects/operation-save-barkley/
title: "Operation: Save Barkley!"
description: "An original, mobile-first pixel-art platformer across 8 main worlds, 4 unlockable Barkley bonus levels, and 6 boss fights."
summary: "An original, mobile-first pixel-art platformer built for a seven-year-old to rescue his own dog across 8 handcrafted worlds, 4 unlockable Barkley bonus levels, and 6 boss fights."
meta:
  - "2026"
  - "Pixel-art platformer"
  - "TypeScript & HTML5 Canvas"
video: /assets/videos/Operation-Save-Barkley-Showcase.mp4
video_poster: /assets/images/projects/operation-save-barkley.webp
video_caption: "Gameplay showcase captured in-game at 60 fps with original chiptune music and sound effects."
header:
  og_image: /assets/images/projects/operation-save-barkley.webp
---

*Operation: Save Barkley!* started with a simple goal: build a real, replayable platformer for a seven-year-old who is already very good at platformers, starring his own dog. The game opens with Barkley—a golden-tan dog in a bright red collar—curled up asleep on the living room couch. A purple portal opens, a goofy crowned dragon named King Chomp scoops him up, and the chase is on.

The design aims for a main route that feels fair and encouraging while rewarding curiosity and mastery with optional high routes, hidden collectibles, and harder challenges.

## The adventure

- **8 handcrafted main worlds** — Sunny Side Meadows, Crystal Caverns, Haunted Hollow, Robot Factory, Sky High Stadium, Cosmic Chaos, Dragon Kingdom, and King Chomp’s Castle, each with distinct mechanics like wall-jump shafts, mine carts, ghost-lit disappearing platforms, basketball shoes that supercharge jumps, and low-gravity asteroid hops.
- **Hidden collectibles and upgrades** — 24 hidden paw prints across the main campaign, golden bones to spend in the Bone shop on cosmetic outfits and Stadium shoes, mystery trophies, and Easy, Medium, and Hard difficulty modes.
- **Playtime & playable Barkley** — Rescuing Barkley unlocks two post-game *Playtime* minigames (*Berry Bounce* and *Best Buds Rally*) on the world map. Finding all 24 paw prints opens a bonus map where Barkley himself is playable across four extra levels—*Barkley’s Dream*, *Barkley’s Revenge*, *Barkley’s Backyard*, and a two-boss finale, *Barkley’s Last Stand*—complete with zoomies, digging, and midair bark pulses.

## Built for phones first

The game is designed to play in landscape on an iPhone, iPad, or Android browser (with full desktop keyboard support) using responsive multitouch thumb controls, coyote time, and jump buffering. There are no accounts, ads, or analytics.

It can be added to the Home Screen as a standalone web app, caches itself via a service worker for offline play, and exports versioned text save codes and QR codes so progress can be transferred between browsers or devices without a backend.

## Architecture

The entire game ships with **zero runtime dependencies**—just TypeScript, HTML5 Canvas, and the Web Audio API bundled with Vite into a relative-path static site.

- **Deterministic simulation & rendering** — Physics, coyote time, 120 ms jump buffering, wall-jump grace windows, and moving platforms run on a fixed `1/120`s timestep (`motion.ts`, `mechanisms.ts`) decoupled from rendering. Moving platforms update before collision checks and draw from the exact same coordinates used for hitboxes, keeping jump arcs and landings identical across 60 Hz and 120 Hz screens.
- **Build-time sprite atlas pipeline** — Source artwork stays outside the shipped bundle. A build script (`scripts/assets.mjs`) renders and packs sprites into lossless/near-lossless WebP atlases (`src/atlas.ts`) at their exact drawing resolution, paired with procedural canvas animation for flags, particles, water, and bosses.
- **Procedural Web Audio engine** — Each world’s theme, boss track, and sound effects are synthesized live via the Web Audio API from compact note/harmony patterns (`music.ts`, `audio.ts`) rather than shipping large audio files, with independent music and SFX toggles.
- **Local-first saves & zero-dependency QR transfers** — A versioned `Journal` (`save.ts`) is the single writer to `localStorage` (with an in-memory fallback if storage is blocked) and handles forward migrations across save schema updates. To move progress between devices without a backend or accounts, `transfer.ts` packs unlocks, paws, trophies, and hints into compact bitsets encoded in base32 with a CRC-16 typo checksum, rendered as a scannable QR code by a custom ISO/IEC 18004 QR encoder with Reed–Solomon error correction (`qr.ts`).
- **Offline service worker & deployment** — After Vite builds the bundle, `scripts/offline.mjs` hashes every asset with SHA-256 and generates a versioned service worker (`sw.js`) for airplane-mode play. Tag-driven GitHub Actions workflows build immutable public artifacts (stripping dev hooks and the `/admin/` test menu), deploy them to Cloudflare Workers, verify the live site, and roll back automatically if checks fail.
- **Automated playtesting** — Logic changes are covered by Node unit tests, while Playwright browser suites drive real keyboard and simulated multitouch inputs through recorded campaign routes, boss fights, save transfers, and mobile viewports in Chrome—asserting both gameplay outcomes and frame times.
