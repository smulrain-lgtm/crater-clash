# Crater Clash

A turn-based artillery game for phones: your squad against a CPU squad across destructible terrain, seventeen battlegrounds unlocked one by one on a rising difficulty curve, and fifteen weapons with limited ammo.

Play: https://crater.mulras.uk/

On iPhone, open it in Safari, tap Share, then **Add to Home Screen** to play full screen. After the first visit it also works offline.

The game is one static file (`index.html`), so there is no build step. `sw.js` keeps a copy on the device for offline play.

Winning a battleground unlocks the next one. Add `#unlockall` to the URL to open every map for that visit.

## Graphics

All of the graphics are drawn in code inside `index.html`: there are no image files and no libraries.

- **Lit terrain:** every map's ground is shaded from its own light direction, with rounded highlights along edges, darker depths and a soft drop shadow. Craters you blast are relit straight away.
- **Explosions:** each blast has a glowing core, fire, a shockwave ring, debris in the colours of the ground it hit and smoke that drifts with the wind.
- **Animated critters:** they walk, bob, blink, squash when they land and flash when hit.
- **Atmosphere:** each map has its own colour tint, softly darkened screen edges, distant ridges fading into haze, and glowing lava, lasers, geysers and windows. Every shot has a muzzle flash. Water shimmers, foams at the shore and ripples where things land. Terrain stays sharp when you zoom in close.
- **WebGL effects:** where the device supports WebGL, a final pass adds bloom (bright things bleed light), light from explosions and muzzle flashes on nearby ground and critters, heat shimmer over lava and fire, and a ripple from each shockwave.

### Settings and fallbacks

- **Graphics: High / Low** in the menu. Low turns off the heavier effects, including all of the atmosphere and WebGL effects, for older phones.
- If WebGL is unavailable, or the effects pass drops the game below about 40 fps, it switches itself off for the session and the normal picture is used instead. A note under the Graphics setting says why.

### URL switches

Add these after `#` in the address, separated by commas (for example `#unlockall,fps`):

| Switch | Effect |
|---|---|
| `fps` | Shows frame rate and frame time |
| `nogl` | Turns off the WebGL effects |
| `glforce` | Keeps the WebGL effects on even on a slow device (testing only) |
| `glslow` | Makes the slow-device safety net trip straight away (testing only) |
| `fastcpu` | Removes the CPU's pause before each turn (testing only) |

The graphics roadmap, with what was done and why, is in [ROADMAP.md](ROADMAP.md).

## Automated checks

The `tests/` folder plays every battleground in headless Chromium:

- **Smoke test:** all 17 maps build, place both squads and survive blasts with the WebGL effects on. Also checks the fallback without WebGL and the slow-device safety net. Saves a screenshot of each map to `tests/out/`.
- **Mechanics:** fog of war, Pirate Cove's ships and burning wood, Moon gravity and Desert Canyon fall damage.
- **Offline:** the game starts and plays with the network cut.
- **Soak:** the CPU plays both squads to the end on every map, stepped faster than real time. The whole suite takes about 3 minutes.

Run them with Node 18 or later:

```bash
npm install
npx playwright install chromium   # first time only
npm test
```

To check that a code tidy-up has not changed how anything looks, `node tests/compare.js` renders all 17 maps from your working copy and from the last commit and reports any map whose pixels differ (add a revision such as `HEAD~3` to compare against an older one).

GitHub runs the same checks on every push (`.github/workflows/test.yml`). Headless tests run WebGL on a software GPU, so they cannot measure real performance: check that on a phone with `#fps`.
