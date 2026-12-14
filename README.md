# Glenfort website

The Glenfort website, built from the Contemporary Studio direction the client chose. Live at [polidoridev.github.io/glenfort-concepts](https://polidoridev.github.io/glenfort-concepts/).

GitHub Pages publishes the root of the `main` branch, so pushing to `main` updates the live site.

## Pages

| Page | File | What's on it |
| --- | --- | --- |
| Home | `index.html` | Scroll-built 3D house hero, approach, selected work, Structures in 3D viewer, process, materials, contact call |
| Work | `work.html` | Four case studies with sector filters, and an on-site gallery |
| Process | `process.html` | Design, structural engineering, manufacture and installation; "Play the build"; links into the 3D viewer |
| About | `about.html` | Family business, values, sustainability |
| Contact | `contact.html` | Email, phone, address, map link and an enquiry form |

The enquiry form has no form service. Submitting it opens the visitor's own email app with the enquiry written out to info@glenfort.com.

## Running locally

The 3D scenes are ES modules, so the site must be served over HTTP:

```sh
python3 serve.py --port 4173
```

Then visit http://127.0.0.1:4173/ .

## Structure

```
index.html, work.html, process.html, about.html, contact.html
assets/css/site.css        shared styles (tokens, layout, components, responsive)
assets/js/site.js          menu, scroll reveals, work filters, enquiry form
assets/js/build-film.js    home hero build and the "Play the build" dialog
assets/js/plans.js         Structures in 3D viewer
assets/js/structures.js    procedural models, materials, crane, scaffold, stage lighting
assets/vendor/three/       three.js r183 (MIT), vendored: nothing loads from a CDN
assets/*.jpg, logo.svg, manrope.woff2
```

No build step, framework, analytics or external requests. The pages share the same header and footer markup; when changing navigation, update all five files.

## 3D

- **Hero build:** scrolling builds an oak-frame house: slab, stone walls, oak posts, a crane lift of the feature king-post truss, interior trusses, rafters, slate, glazing and the finished house. It is modelled on the site photograph `assets/truss.jpg`. On wide screens the camera framing shifts to leave room for the headline and the end card. Reduced-motion users see the finished house.
- **Structures in 3D:** an orbitable viewer with an oak-frame house, a garden building, a large-span glulam hall and an oak entrance canopy (based on `assets/deerpark.jpg`). Views are Complete, Frame, Exploded and Plan (a horizontal section). Hovering the component list highlights each part. Links such as `index.html#structures-hall` open the viewer on a given model.
- All geometry and textures are procedural. The models are illustrative and are not construction drawings.

## Content

Copy uses only facts verified in `assets/SOURCES.md` (local, not committed). Don't add claims, figures, awards or dates without a source. The photographs `truss.jpg`, `deerpark.jpg` and `interior.jpg` are shown without project credits because their projects aren't confirmed.
