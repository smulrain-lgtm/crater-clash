# Crater Clash

A turn-based artillery game for phones: your squad against a CPU squad across destructible terrain, seventeen battlegrounds unlocked one by one on a rising difficulty curve, and fifteen weapons with limited ammo.

Play: https://crater.mulras.uk/

On iPhone, open it in Safari, tap Share, then **Add to Home Screen** to play full screen.

Everything is one static file (`index.html`), so there is no build step.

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
- If WebGL is unavailable, or the effects pass drops the game below about 40 fps, it switches itself off for the session and the normal picture is used instead.

### URL switches

Add these after `#` in the address, separated by commas (for example `#unlockall,fps`):

| Switch | Effect |
|---|---|
| `fps` | Shows frame rate and frame time |
| `nofx2` | Turns off the atmosphere effects, for before-and-after comparison |
| `nogl` | Turns off the WebGL effects |
| `glforce` | Keeps the WebGL effects on even on a slow device (testing only) |

The graphics roadmap, with what was done and why, is in [ROADMAP.md](ROADMAP.md).
