# Harsh Vardhan Gupta — Portfolio

A single-page personal portfolio with a musical backdrop: my own photo of the piano glows
behind the landing page and the contact section, and below the landing page **flowing
staves carry notes that fly along as you scroll**. Click or tap a note and it rings like a
soft piano; hover and it swells and sparks (with the speaker button in the nav switched on,
it chimes on hover too).

The staves re-route chapter by chapter so they stay out of the reading column: down the
empty half of each full-screen chapter, into the page margins for reading sections, and in
a swirl around the contact block. The landing page itself has no staves.

The palette is ivory and ebony: each section is one or the other, and the page switches
light/dark to match as you scroll. There is no manual theme toggle.

Static site — **no build step.** Plain HTML/CSS/JS. The only runtime dependency is
Three.js from a CDN, used solely for the travel globe in "Off the clock".

## Preview locally

> ⚠️ **Use a local server, not a double-click.** The globe is an ES module, and browsers
> block module scripts when you open a file directly (`file://`).

```bash
python3 -m http.server 8137 --bind 127.0.0.1
```

Then visit **http://localhost:8137**.

## Deploy

Hosted on **GitHub Pages**: https://harshelite2503.github.io/ — commit and push to `main`;
Pages rebuilds in about a minute.

## Structure

```
index.html                      # all content; sections carry data-tone="ivory|ebony",
                                #   and <i class="key" data-scene="…"> marks where each
                                #   route of the score belongs
assets/css/styles.css           # base components (nav, cards, timeline, gallery, lightbox…)
assets/css/score.css            # the theme layer: ivory/ebony tokens, display type,
                                #   chapters, panels, the piano layers — loaded after styles.css
assets/js/notes.js              # the score: staves, flying notes, sparks, sound, scroll routes
assets/js/fx.js                 # preloader, ivory/ebony switching, piano fade, chapter reveals
assets/js/main.js               # nav, reveals, count-ups, lightbox, "Off the clock" renderer
assets/js/lab.js                # the foam chapter's slider + density/buoyancy readout
assets/js/beyond-data.js        # ← THE FILE YOU EDIT for "Off the clock" content
assets/js/globe.js              # the interactive 3D travel globe (Three.js)
assets/img/                     # photos, favicon, OG image
assets/img/beyond/music/piano-1 # the piano photo used behind the hero and contact
```

**Changing the choreography:** routes live in the `ROUTE` table at the top of `notes.js`
(`hero`, `sideA`, `sideB`, `rush`, `margin`, `coda`), each as six control points in
fractions of the viewport. Put an `<i class="key" data-scene="name" data-side="left|right">`
inside a section and the staves flow to that route as the marker reaches the middle of the
screen. To show the piano behind another section, add a `.piano` element with
`data-for="<section id>"`.

## ✏️ Editing "Off the clock" — everything is in `assets/js/beyond-data.js`

That one file controls the stats, the globe pins, and the four sections
(**Exploring cities · Furry friends · Activities · At the piano**). The top of the file has
step-by-step comments. The essentials:

**Add a photo to a section**
1. Drop the image into the matching folder, e.g. `assets/img/beyond/cities/tokyo.jpg`
   (optionally make a `.webp` next to it for speed: `magick tokyo.jpg -quality 82 tokyo.webp`)
2. Add one line to that section's `items` array:
   ```js
   { img: "assets/img/beyond/cities/tokyo.jpg", w: 1200, h: 1600,
     location: "Tokyo", caption: "Shibuya crossing", alt: "Neon crossing at night" }
   ```
   `w`/`h` are the image's pixel dimensions (they prevent layout jump).

**Add a new section** — copy one of the category blocks in `categories: [ ... ]` and give it a
new `id`, `kicker`, `title`, `blurb`, and `items`.

**Edit the travel numbers** — change the `stats` array at the top.

**Add/remove globe pins** — edit the `places` array (`{ lat, lng, label }`; `home: true` glows amber).

## 🎹 The Music section

Already wired up: two piano photos plus three inline video players pulled from your
**public** Google Drive folder (the folder must stay shared as *"Anyone with the link"*).

**Add another recording** — put the clip in the Drive folder, grab its file ID (the part after
`/file/d/` in its share link), and add a line to `music.videos`:
```js
{ type: "drive", id: "DRIVE_FILE_ID", title: "Song name" }
```
YouTube works too and plays the smoothest: `{ type: "youtube", id: "VIDEO_ID", title: "..." }`.

**Add another photo** — drop it in `assets/img/beyond/music/` and add it to `music.items`
(same format as the other sections).

## Still to personalize  ⚠️

Search the code for `TODO Harsh`:
1. **Travel numbers** (`beyond-data.js` → `stats`) — set your real counts.

(Music is done — the Drive folder is public and three covers are embedded.)

Everything else (email, phone, experience, projects, publications, captions) is already filled in.

## Quality notes

- The score is a 2D canvas (no WebGL), capped at 2× pixel ratio and paused in hidden tabs.
  Notes are stamped from pre-painted sprites (glow baked in) rather than blurred per frame,
  and the ivory/ebony switch is a cut rather than a page-wide cross-fade — both were measured
  causes of dropped frames between sections.
  Under `prefers-reduced-motion` it is drawn static.
- Note sound is synthesised in the browser; no audio files are loaded. It only ever plays
  from a click/tap on a note, or on hover once the nav speaker button is switched on. The G clef is one glyph from Noto Music (Google Fonts, subset to that glyph).
- Preloader with a CSS failsafe (auto-hides even if a script fails).
- Interactive **3D globe** (Three.js) with location pins — falls back to a CSS sphere if WebGL
  is unavailable, and stops auto-spinning under `prefers-reduced-motion`.
- Subtle **3D tilt** on gallery photos (pointer devices only, motion-safe).
- Keyboard-accessible nav, gallery, and lightbox (Esc / ← / →).
- Lazy-loaded images with reserved dimensions (no layout shift); WebP with JPG fallback.
- Responsive from 360px phones to large desktops.
