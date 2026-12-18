# Crater Clash roadmap

Tracks planned and completed work on Crater Clash. Phases 1–3 (graphics) are complete. Phases 4–7 cover engineering, accessibility, further polish and gameplay. The game stays a single static file with no build step that runs smoothly on an iPhone.

Status key: `[ ]` not started · `[~]` in progress · `[x]` done · `[-]` dropped

## Ground rules

- No build step for the game, and no external assets beyond the existing Google Fonts link. The automated checks may use development tools (Node and Playwright); the game never does.
- Frame budget: well under 16 ms per frame (60 fps) on the oldest supported iPhone.
- `npm test` must pass before a change is pushed, and GitHub runs it again on every push (see Phase 4).
- **On-device check is the performance gate.** Headless tests run WebGL on a software GPU and cannot measure real frame cost. Any visual or performance change is checked on the target iPhone with `#fps` in the URL, before and after, and the numbers are recorded in the device log below.
- New looks are prototyped on **Frostfang Peaks** (plus other maps where the effect needs them) first, with before-and-after screenshots, and rolled out to all 17 maps only after sign-off.

## Device performance log

On-device readings from `#fps`, recorded at each sign-off. Fill in from the target iPhone.

| Date | Change | Map | Without (ms / fps) | With (ms / fps) | Device |
|------|--------|-----|--------------------|-----------------|--------|
| 2026-12-14 | Phase 1 terrain shading | Frostfang Peaks | n/a | Reported fine, not measured | Not recorded |
| 2026-12-15 | Phase 3 WebGL effects pass | Four prototype maps | n/a | Reported fine, not measured | Not recorded |

# Graphics (complete)

## Graphics tooling

- [x] Hidden frame-time readout: add `#fps` to the URL.
- [x] Graphics setting, High / Low, in the menu. Low turns off the heavier per-frame effects.

## Phase 1: biggest gains, little risk (complete)

| # | Item | Status | Notes |
|---|------|--------|-------|
| 1.1 | Terrain shading: light-facing edge highlights, shade on edges facing away (overhangs), depth darkening below the surface | `[x]` | Live on all 17 maps. Light direction is set per map (`lx`), and `#noshade` turns shading off for comparison. Adds about 60–90 ms to map loading |
| 1.2 | Crater rims lit the same way as the original terrain | `[x]` | Only the area around each new crater is relit |
| 1.3 | Soft drop shadow from the terrain onto the background | `[x]` | Silhouette canvas, one extra draw per frame, cast away from the light; off on Graphics: Low |
| 1.4 | Explosions: glowing fireball, lingering wind-blown smoke, debris coloured from the terrain that was hit, shockwave | `[x]` | All maps. Also fixed a long-standing bug that stopped the shockwave ring from ever drawing |
| 1.5 | Critter animation: squash and stretch on landing, blinking, idle bob, walk cycle, white hit flash | `[x]` | All maps |
| 1.6 | Cached critter and helmet drawings, drawn once and reused | `[x]` | Drawn at 4× resolution so they stay sharp when zoomed in |
| 1.7 | Sign-off on the Frostfang Peaks prototype, then roll terrain shading out to all 17 maps | `[x]` | Approved after an on-device check that performance was fine. Rolled out on 2026-12-14 |

## Phase 2: atmosphere (complete)

| # | Item | Status | Notes |
|---|------|--------|-------|
| 2.1 | Colour tint per map and soft darkening at the screen edges | `[x]` | Per-map `LOOK` table (tint colour, vignette strength, haze colour). |
| 2.2 | Glows: lava, lasers, fire geysers, lit windows, muzzle flash | `[x]` | Muzzle flash on every shot; Skyline windows get a halo |
| 2.3 | Background layers fade into haze with distance; richer backgrounds | `[x]` | Extra far ridge per map (not Skyline, Pirate Cove, Beach or Theme Park); haze between layers |
| 2.4 | Water and liquids: shimmer, shoreline foam, ripples where things land | `[x]` | Ripples on shots and on critters falling in; lava gets a glow band instead of foam |
| 2.5 | Sharper close zoom: detail texture at screen resolution, or rebuilding only the area on screen at a higher resolution | `[x]` | Doubling the 2000×1000 terrain image would cost about 32 MB, too risky on older phones. Chosen: a grain texture drawn at screen resolution when zoomed in past about 2.2× device pixels |

## Phase 3: optional, larger investment (complete)

| # | Item | Status | Notes |
|---|------|--------|-------|
| 3.1 | Hand-drawn original art for critters, props and backgrounds, embedded in the file | `[-]` | Not pursued. Samples of cartoon ink, painterly, pixel art and an ink-plus-painterly mix were reviewed on 2026-12-15; the current art was kept |
| 3.2 | WebGL renderer (for example PixiJS): proper lighting, bloom, shaders | `[x]` | Done as a WebGL effects pass, not a rewrite: hand-written, no library. The finished 2D frame is copied into WebGL, which adds bloom, light from blasts and muzzle flashes, heat shimmer over lava and around fire, and shockwave ripples. Per-map strength in `GLK`. On every map since 2026-12-15. Switches itself off if it drops the game below about 40 fps, and falls back to 2D without WebGL or on Low graphics |

# Next phases

## Phase 4: engineering foundations

| # | Item | Status | Notes |
|---|------|--------|-------|
| 4.1 | Automated checks kept in the repository | `[x]` | `tests/`: smoke test of all 17 maps (squads placed, blasts, WebGL pass, fallback without WebGL, safety-net notice), map mechanics, offline start, and CPU-vs-CPU soak games stepped faster than real time through `__cc.tick` (with the test-only `#fastcpu` switch). The full suite takes about 3 minutes. Run with `npm install` once, then `npm test`. Map screenshots go to `tests/out/` |
| 4.2 | Checks run on GitHub on every push and pull request | `[x]` | `.github/workflows/test.yml`; map screenshots kept as a downloadable artifact. Optional follow-up: switch GitHub Pages to publish from a workflow, so the site only updates after the checks pass (a repository settings change) |
| 4.3 | Works offline from the Home Screen | `[~]` | `sw.js` service worker. The page is fetched network-first with a 3 s timeout, so updates show when online; icons and fonts are served from the store. Bump `VERSION` in `sw.js` to discard old stored copies. Passes the automated offline test; awaiting an on-device check from the Home Screen with flight mode on |
| 4.4 | Say when the effects pass switches itself off | `[x]` | Note under the Graphics setting when WebGL is missing, fails to start, or the frame-rate safety net trips |
| 4.5 | Tidy-up: move the per-map `LOOK` and `GLK` settings into each level's definition; retire the `nofx2` comparison switch once no longer needed | `[x]` | Each level now carries its own `look` (atmosphere) and `fx` (WebGL) settings, documented above the levels list; the hard-coded list of maps without a far ridge became `look.noRidge`. Retired `#nofx2` and `#noshade`. Verified pixel-identical on all 17 maps with the new `tests/compare.js`, which renders the working copy and a git revision with frozen clocks and compares every pixel. Not moved: the hand-drawn background code in `drawBG`, which is drawing logic rather than settings |

## Phase 5: accessibility and comfort

| # | Item | Status | Notes |
|---|------|--------|-------|
| 5.1 | Respect the device's Reduce Motion setting for screen shake, heat shimmer, shockwave ripples and flashes | `[ ]` | Today it only affects menu animations |
| 5.2 | Limit full-screen flashes: cap the nuke flash at about 60% and fade it in | `[ ]` | Photosensitivity. The nuke currently flashes the whole screen white at full strength |
| 5.3 | Colour-blind safe teams: a shape marker or pattern for each team as well as blue and red | `[ ]` | Red-green colour blindness |

## Phase 6: further polish

| # | Item | Status | Notes |
|---|------|--------|-------|
| 6.1 | Steady light sources in the WebGL pass: lava, geysers, lasers and lit windows light their surroundings | `[ ]` | Lighting code already exists; small cost |
| 6.2 | Weather and particles per map: snow on Frostfang Peaks, ash on Mount Cinder, rain at Pirate Cove, light patterns underwater in Coral Abyss | `[ ]` | |
| 6.3 | Big-moment camera: brief slow motion and zoom on knockouts, nukes and MOABs | `[ ]` | |
| 6.4 | Sound design: layered generated sounds instead of simple tones, still with no audio files | `[ ]` | |

## Phase 7: gameplay (candidates, to be prioritised)

| # | Item | Status | Notes |
|---|------|--------|-------|
| 7.1 | Two players on one phone, passing it between turns | `[ ]` | |
| 7.2 | Daily challenge: a fixed map, wind and weapon set each day | `[ ]` | |
| 7.3 | Stats and achievements: wins, best shots, longest knockback | `[ ]` | |
| 7.4 | Replay of the last shot | `[ ]` | |

## Change log

- 2026-12-14: Roadmap created. Phase 1 prototype started.
- 2026-12-14: Phase 1 prototype complete (1.1–1.6). Terrain shading is on for Frostfang Peaks only, pending sign-off. Explosions and critter animation apply to every map. Added the Graphics High/Low setting and the `#fps` readout. All mechanic tests and CPU-vs-CPU soak runs pass, with shading forced on every map.
- 2026-12-14: Phase 1 complete. Terrain shading rolled out to all 17 maps, with the light direction set per map (Sunset Beach is lit from the left) and the drop shadow cast away from the light. Mechanic tests, perf checks and CPU-vs-CPU soak runs pass. Next up: Phase 2.
- 2026-12-15: Phase 2 prototype complete (2.1–2.5), on Frostfang Peaks, Mount Cinder, Hell and Skyline only, pending sign-off. Preview every map with `#fx2all` in the URL; `#nofx2` turns Phase 2 off for comparison. All of it is off on the Low graphics setting. Headless frame time rises from about 16.5 to 19.3 ms with Phase 2 forced on every map. Mechanic tests and CPU-vs-CPU soak runs pass.
- 2026-12-15: Phase 2 complete. Approved and rolled out to all 17 maps; `#fx2all` is no longer needed and `#nofx2` still turns it off for comparison. Mechanic tests and CPU-vs-CPU soak runs pass on every map. Phase 3 (hand-drawn art, WebGL) remains optional.
- 2026-12-15: Phase 3. Art direction reviewed and the current art kept (3.1 not pursued). 3.2 prototype complete as a WebGL effects pass on Frostfang Peaks, Mount Cinder, Hell and Skyline, pending an on-device check and sign-off. `#glall` previews every map, `#nogl` turns it off, `#glforce` skips the frame-rate safety net (testing only). Headless tests emulate the GPU in software, so they cannot measure its real cost; the safety net covers slow devices. Mechanic tests, fallback without WebGL and CPU-vs-CPU soak runs pass.
- 2026-12-15: Phase 3 complete. WebGL effects pass approved after an on-device check that performance was fine, and rolled out to all 17 maps; `#glall` is no longer needed and `#nogl` still turns it off. Mechanic tests and CPU-vs-CPU soak runs pass on every map with the pass forced on. All roadmap phases are now closed.
- 2026-12-16: Roadmap widened from graphics to the whole game: Phases 4–7 added, the on-device check made the formal performance gate, and a device performance log started. Phase 4 started: automated checks moved into `tests/` with a GitHub workflow, offline support added, and the effects-off notice added.
- 2026-12-16: The new soak test found a real bug on Ice Planet: a critter sliding in a narrow dip could rock back and forth forever, so the turn never ended and the game froze. Fixed (sliding stops after three changes of direction, plus a 6 s backstop) and covered by a regression check in `tests/mechanics.js`.
- 2026-12-16: Phase 4 items 4.1, 4.2 and 4.4 complete; the GitHub workflow passes (71 checks, about 3 minutes locally). 4.3 (offline) passes its automated test and awaits an on-device check. 4.5 (tidy-up) not started.
- 2026-12-18: 4.5 complete. Per-map graphics settings moved into each level's definition, `#nofx2` and `#noshade` retired, and `tests/compare.js` added to prove refactors leave every pixel unchanged (all 17 maps identical). Phase 4 complete apart from the on-device offline check for 4.3.
- 2026-12-18: Test reliability on GitHub. A run that appeared to hang for 20 minutes on Ice Planet was traced to the tests, not the game: on CI's slow software rendering, little game time passes per real second, so a real-time wait expired while Ice Planet critters were still settling (up to about 3 s of game time), and the failed test left its browser open, which kept the job alive. The tests now wait in game time, exit on any error, limit each page call to 60 s and each test group to 8 minutes. The safety-net check's `#glslow` switch now also shortens its sample to 10 frames. Separately hardened the CPU aim loop, which could spin forever on an infinite angle.
