# DAYLEN — Launch Film

> *Think less. Live more.* — A Lixi Development product.

A 60-second cinematic launch film for **Daylen**, built entirely in code with
[Remotion](https://www.remotion.dev) (React → video), Three.js / React Three Fiber,
and an original, procedurally synthesized score.

Every UI pixel in the film comes from the **real Daylen app**: the production build is
driven by Playwright with a realistic dataset, and screens and individual components are
captured at 3× (and positioned from their real layout boxes) so they can be assembled,
exploded and animated in 3D. Interactive pieces that move in the film — the date strip,
the focus TimerRing, the "now" line, the TaskCheck, the toast — are ports of the app's own
components with the same metrics and styles. Nothing shown is a feature Daylen doesn't have.

## Deliverables (`out/`)

| File | Format |
| --- | --- |
| `daylen-launch-1080p.mp4` | 1920×1080 · 60 fps · 60 s · H.264 (CRF 16, BT.709) · AAC 320 kb/s |
| `daylen-launch-4k.mp4` | 3840×2160 (not rendered here — `npm run render:4k`) |
| `daylen-story-tr.mp4` | 1080×1920 · 60 fps · 60 s — **Turkish** story edition (Turkish copy and Turkish app UI) |
| `daylen-vertical.mp4` | 1080×1920 English vertical (not rendered by default — `npm run render:vertical`) |
| `daylen-teaser-15s.mp4` | 1920×1080 · 60 fps · 15 s — The Reveal → The Hero Moment |
| `daylen-thumbnail.png` | 1920×1080 still from the hero moment |

## Languages

All on-screen copy lives in [`src/lib/lang.tsx`](src/lib/lang.tsx) (`en`, `tr`). The Turkish edition
uses Turkish captures of the real app (`public/ui-tr`, `src/ui-layout-tr.json`, captured with
`LANG_UI=tr npm run capture`). The brand line *Make every day yours.* stays in English in both, as it
does in the app.

## Film structure

Music: 120 BPM (1 beat = 30 frames). All picture and sound cues live in
[`src/timeline.json`](src/timeline.json), which both the React scenes and the Python score
read — that file is the single source of truth for sync.

| # | Scene | Time | What happens |
| --- | --- | --- | --- |
| 01 | The Origin | 0–5 s | ~2,600 particles sampled from the typeset wordmark condense into **LIXI DEVELOPMENT · PRESENTS**; light sweep; the word streams into the camera |
| 02 | The Chaos | 5–11 s | CSS-3D tunnel of tasks, dates, calendars, notes and alerts; speed ramp, depth of field, motion smear; glitch typography on the beat; hard stop and silence |
| 03 | The Reveal | 11–19 s | WebGL: a transmissive glass coil (dispersion = real chromatic aberration) is drawn out of light, a sun ignites, the coil unwinds into the Daylen mark; impact; **Meet Daylen.** |
| 04 | Your Day, Reimagined | 19–27 s | Real dashboard cards fly in and land on their real positions in a 3D phone; exploded-layer view; recombine; push into the screen |
| 05 | Plan With Clarity | 27–35 s | Pull out of the screen into the real planner; ported date strip glides to Thu 3; events land on the beat; the live "now" line draws at 10:41; dive into it |
| 06 | Find Your Focus | 35–43 s | Breakdown: a giant TimerRing; the camera passes through it into a real focus session that completes; toast; the task is checked off |
| 07 | Small Steps, Big Change | 43–49 s | Real habit, goal and insight cards on a beat-locked carousel; charts draw as they reach the front |
| 08 | The Hero Moment | 49–56 s | Three real screens in 3D over the glass coil; **Think less. Live more.**; the Daylen mark builds; *A Lixi Development product* |
| 09 | The Signature | 56–60 s | **daylen.** · Make every day yours. · Designed and developed by **LIXI DEVELOPMENT** |

## Project layout

```
film/
├─ src/
│  ├─ Film.tsx            main film + 15 s teaser (both orientations use the same scenes)
│  ├─ Root.tsx            compositions: DaylenLaunch, DaylenVertical, DaylenTeaser, per-scene previews
│  ├─ timeline.json       scene ranges and every cue (seconds) — shared with the score
│  ├─ ui-layout.json      real layout boxes of captured components (written by capture-ui)
│  ├─ scenes/             S01Origin … S09Signature
│  ├─ components/         Phone (CSS-3D device), Kinetic typography, TimerRing, LogoMark, Atmosphere
│  ├─ three/GlassLogo.tsx glass coil ↔ Daylen mark morph (MeshPhysicalMaterial transmission + dispersion)
│  └─ lib/                timing/easing helpers, theme & fonts
├─ public/
│  ├─ ui/                 real app captures (3×), generated
│  ├─ audio/daylen-score.wav
│  ├─ fonts/Geist.woff2   the app's typeface (SIL OFL)
│  └─ textures/           grain tile, logo
├─ audio/compose.py       original score + sound design (numpy/scipy), stems in audio/stems/
└─ scripts/
   ├─ seed-data.cjs       demo dataset (Thursday 3 Dec 2026, 10:41)
   ├─ capture-ui.cjs      captures the real app UI with Playwright
   └─ render-all.sh       renders every deliverable
```

## Rebuilding

```bash
cd film
npm install
pip install numpy scipy          # for the score

# 1) (optional) re-capture the real UI from the Daylen app
cd .. && npm run build && npx vite preview --port 4173 &   # in the Daylen repo root
cd film && npm run capture

# 2) score
npm run score

# 3) preview & render
npx remotion studio
bash scripts/render-all.sh              # 1080p, vertical, teaser, thumbnail
RENDER_4K=1 bash scripts/render-all.sh  # + 4K master
```

Rendering without a GPU uses SwiftShader (`--gl=swangle`). On a machine with a GPU, use
`GL=angle bash scripts/render-all.sh` for much faster WebGL scenes.

## Techniques used (where they add something)

Kinetic typography (masked word rises with de-blur), CSS-3D camera moves and parallax,
depth of field and speed smear (S02), speed ramping, glass refraction with physical
transmission and dispersion (chromatic aberration), procedural particles (S01, S03),
volumetric light rays, object morphing (coil → mark), UI decomposition into 3D layers,
match cuts (screen → screen, now-dot → focus ring), light sweeps, beat-synchronized
carousel, film grain and vignette. Animations are frame-driven (`useCurrentFrame`), so every
render is deterministic.

## Licences

- **Score & sound design:** original, procedurally generated — see `audio/LICENSE-AUDIO.md`.
- **Geist** typeface: SIL Open Font License 1.1 (Vercel).
- **Daylen UI, logo and copy:** © Lixi Development.
- **Remotion** is free for individuals and companies of up to 3 people; larger companies need a
  [company licence](https://www.remotion.dev/license).
- Three.js, React Three Fiber, drei: MIT.
