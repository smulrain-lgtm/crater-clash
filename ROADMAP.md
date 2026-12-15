# Crater Clash graphics roadmap

The aim is to raise visual quality while keeping the game a single static file that runs smoothly on an iPhone. Most improvements are worked out once, when a map is built, so they cost little or nothing per frame.

Status key: `[ ]` not started · `[~]` in progress · `[x]` done · `[-]` dropped

## Ground rules

- No build step, no external assets beyond the existing Google Fonts link.
- Frame budget: well under 16 ms per frame (60 fps) on the oldest supported iPhone.
- Every phase keeps the automated checks green: overview screenshots, mechanic tests and CPU-vs-CPU soak runs.
- New looks are prototyped on **Frostfang Peaks** first, with before-and-after screenshots, and rolled out to all 17 maps only after sign-off.

## Tooling

- [x] Hidden frame-time readout: add `#fps` to the URL.
- [x] Graphics setting, High / Low, in the menu. Low turns off the heavier per-frame effects.

## Phase 1: biggest gains, little risk

| # | Item | Status | Notes |
|---|------|--------|-------|
| 1.1 | Terrain shading: light-facing edge highlights, shade on edges facing away (overhangs), depth darkening below the surface | `[x]` | Live on all 17 maps. Light direction is set per map (`lx`), and `#noshade` turns shading off for comparison. Adds about 60–90 ms to map loading |
| 1.2 | Crater rims lit the same way as the original terrain | `[x]` | Only the area around each new crater is relit |
| 1.3 | Soft drop shadow from the terrain onto the background | `[x]` | Silhouette canvas, one extra draw per frame, cast away from the light; off on Graphics: Low |
| 1.4 | Explosions: glowing fireball, lingering wind-blown smoke, debris coloured from the terrain that was hit, shockwave | `[x]` | All maps. Also fixed a long-standing bug that stopped the shockwave ring from ever drawing |
| 1.5 | Critter animation: squash and stretch on landing, blinking, idle bob, walk cycle, white hit flash | `[x]` | All maps |
| 1.6 | Cached critter and helmet drawings, drawn once and reused | `[x]` | Drawn at 4× resolution so they stay sharp when zoomed in |
| 1.7 | Sign-off on the Frostfang Peaks prototype, then roll terrain shading out to all 17 maps | `[x]` | Approved after an on-device check that performance was fine. Rolled out on 2026-12-14 |

## Phase 2: atmosphere

| # | Item | Status | Notes |
|---|------|--------|-------|
| 2.1 | Colour tint per map and soft darkening at the screen edges | `[x]` | Per-map `LOOK` table (tint colour, vignette strength, haze colour). |
| 2.2 | Glows: lava, lasers, fire geysers, lit windows, muzzle flash | `[x]` | Muzzle flash on every shot; Skyline windows get a halo |
| 2.3 | Background layers fade into haze with distance; richer backgrounds | `[x]` | Extra far ridge per map (not Skyline, Pirate Cove, Beach or Theme Park); haze between layers |
| 2.4 | Water and liquids: shimmer, shoreline foam, ripples where things land | `[x]` | Ripples on shots and on critters falling in; lava gets a glow band instead of foam |
| 2.5 | Sharper close zoom: detail texture at screen resolution, or rebuilding only the area on screen at a higher resolution | `[x]` | Doubling the 2000×1000 terrain image would cost about 32 MB, too risky on older phones. Chosen: a grain texture drawn at screen resolution when zoomed in past about 2.2× device pixels |

## Phase 3: optional, larger investment

| # | Item | Status | Notes |
|---|------|--------|-------|
| 3.1 | Hand-drawn original art for critters, props and backgrounds, embedded in the file | `[-]` | Not pursued. Samples of cartoon ink, painterly, pixel art and an ink-plus-painterly mix were reviewed on 2026-12-15; the current art was kept |
| 3.2 | WebGL renderer (for example PixiJS): proper lighting, bloom, shaders | `[x]` | Done as a WebGL effects pass, not a rewrite: hand-written, no library. The finished 2D frame is copied into WebGL, which adds bloom, light from blasts and muzzle flashes, heat shimmer over lava and around fire, and shockwave ripples. Per-map strength in `GLK`. On every map since 2026-12-15. Switches itself off if it drops the game below about 40 fps, and falls back to 2D without WebGL or on Low graphics |

## Change log

- 2026-12-14: Roadmap created. Phase 1 prototype started.
- 2026-12-14: Phase 1 prototype complete (1.1–1.6). Terrain shading is on for Frostfang Peaks only, pending sign-off. Explosions and critter animation apply to every map. Added the Graphics High/Low setting and the `#fps` readout. All mechanic tests and CPU-vs-CPU soak runs pass, with shading forced on every map.
- 2026-12-14: Phase 1 complete. Terrain shading rolled out to all 17 maps, with the light direction set per map (Sunset Beach is lit from the left) and the drop shadow cast away from the light. Mechanic tests, perf checks and CPU-vs-CPU soak runs pass. Next up: Phase 2.
- 2026-12-15: Phase 2 prototype complete (2.1–2.5), on Frostfang Peaks, Mount Cinder, Hell and Skyline only, pending sign-off. Preview every map with `#fx2all` in the URL; `#nofx2` turns Phase 2 off for comparison. All of it is off on the Low graphics setting. Headless frame time rises from about 16.5 to 19.3 ms with Phase 2 forced on every map. Mechanic tests and CPU-vs-CPU soak runs pass.
- 2026-12-15: Phase 2 complete. Approved and rolled out to all 17 maps; `#fx2all` is no longer needed and `#nofx2` still turns it off for comparison. Mechanic tests and CPU-vs-CPU soak runs pass on every map. Phase 3 (hand-drawn art, WebGL) remains optional.
- 2026-12-15: Phase 3. Art direction reviewed and the current art kept (3.1 not pursued). 3.2 prototype complete as a WebGL effects pass on Frostfang Peaks, Mount Cinder, Hell and Skyline, pending an on-device check and sign-off. `#glall` previews every map, `#nogl` turns it off, `#glforce` skips the frame-rate safety net (testing only). Headless tests emulate the GPU in software, so they cannot measure its real cost; the safety net covers slow devices. Mechanic tests, fallback without WebGL and CPU-vs-CPU soak runs pass.
- 2026-12-15: Phase 3 complete. WebGL effects pass approved after an on-device check that performance was fine, and rolled out to all 17 maps; `#glall` is no longer needed and `#nogl` still turns it off. Mechanic tests and CPU-vs-CPU soak runs pass on every map with the pass forced on. All roadmap phases are now closed.
