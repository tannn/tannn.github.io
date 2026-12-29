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

## Under the hood

Built in TypeScript on HTML5 Canvas with Vite—no game engine framework—running a deterministic `1/120`s fixed-timestep simulation alongside original pixel art and procedural Web Audio chiptune themes and sound effects.

To keep movement physics, mobile viewports, and boss fights reliable as the game grew, the repository pairs unit tests with automated Playwright browser suites that replay full levels, boss encounters, and multitouch inputs in Chrome while checking frame timings and visual captures.
