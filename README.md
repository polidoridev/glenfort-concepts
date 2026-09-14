# Glenfort: three website directions

Client presentation: [View all three concepts](https://polidoridev.github.io/glenfort-concepts/).

Each concept is a responsive homepage built in plain HTML, CSS and JavaScript, with local photography and fonts. GitHub Pages publishes the root of the `main` branch. Pushing changes to `main` updates the live presentation automatically.

For the best video experience, serve this folder:

```sh
python3 serve.py --port 4173
```

Then visit http://127.0.0.1:4173/ .

- **Cinematic Architecture** (`concept-01/index.html`): expansive film, dark architectural palette and large project photography.
- **Contemporary Studio** (`concept-02/index.html`): light, typographic direction with an asymmetrical hero and project filters.
- **Natural Legacy** (`concept-03/index.html`): deep forest, expressive serif typography and a craft-led narrative.

These are client presentation homepage concepts. Navigation, scroll-scrubbed video, full-film playback, project filters/accordions and direct contact links work. Project detail links open Glenfort’s existing site.

The shared 15-second architectural film is `assets/glenfort-film.mp4`, generated with Higgsfield from Glenfort’s Hog’s Head clubhouse photograph. A close oak connection locks together, the camera retreats, and roof planes settle into the completed architecture. This is a conceptual architectural animation, not documentary construction footage. Silent intentionally for use as a website background.

Brand imagery and project photography come from Glenfort's supplied assets and existing website. The architectural film uses the [Hog’s Head clubhouse photograph](https://www.glenfort.com/portfolio_item/club-house-hogs-head-golf-club/) as its reference.

No build step, framework, external font requests, analytics, or form service is required. Keep the assets folder beside the three concept folders when moving the presentation.

## Scroll film

Scrolling through each film module advances the video; scrolling upward rewinds it. CSS sticky positioning preserves normal page scrolling. The shared controller is in `assets/scrub.js`. Reduced-motion preferences use a static frame and retain manual full-film playback. The local MP4 is encoded with independent frames for smooth seeking; both the Higgsfield original and website version are 1920×1080 at 24 fps. The headline in Concept 1 fades as scrubbing begins; mobile layouts preserve the full film composition.
