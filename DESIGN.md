# Design

Two pages, one idea: every project starts from the question behind it. `index.html` plays four of those questions as scenes. `page.html` lists all nine. Plain HTML, CSS and JavaScript modules in `home/q`, with no build step. An earlier version, a night drive through the work, is in the Git history.

## Principles

1. **Show the work.** Every picture is a photograph, a product screen or an object from the product. No decorative illustration.
2. **Each project owns its screen.** Colour, type and layout come from the product.
3. **Start from the question.** It must be short, honest, and answered by the product.
4. **Say where it stands.** Every project states whether it is a demo, a prototype or in development. Check claims against the code before publishing them.

## Smooth first, sharp second

Nothing may jolt. Scenes draw only while they're on screen, and lower their sharpness before they drop frames. If a scene can't start, or its graphics crash, a still version takes its place and stays usable. People who ask for less motion get the still version from the start.

## Type

Each project uses its own typeface, self-hosted in `home/fonts` with its licence beside it. Handwriting in the service book changes with each owner.

## Avoid

Pills, gradients and glows as decoration, monospace labels, numbered eyebrows, and anything that could belong to any other portfolio.

## Questions (the home page)

Each project opens with the question behind it, and the answer is the real product. Four scenes exist so far: Datum Atelier, iTHINK, The Driver of God and CivicFlow. `drive.html` keeps the night city as an unlinked experiment.

Scenes are written in screens and played 1.25 times faster than that (`PACE` in `kit.js`); if you change it, change the four heights at the top of `scene.css` too. The first screen says who the work is by. The menu (`nav.js`) slides away while you read on, comes back when you scroll up, and underlines where you are. The page ends on the five projects that don't have a scene, each on its own ground, then the contact section.

- `home/q/scene.js` turns scrolling into a film: the question, the service book, the record. `home/q/shader.js` lights a flat page and an exact pen in one pass; `home/q/paper.js` writes the book.
- The car's story comes from Datum Atelier's own film, and the record follows that app's timeline: Archivo, IBM Plex Mono, Inter, crimson only for the line, its symbols and the one main button. Follow Datum's wording rules: a person is a keeper, and nothing is called verified.
- `home/q/kit.js` is what scenes share: the one-rectangle drawing, the gliding scroll and the drop in sharpness when a device is slow. Start a new scene from it.
- `home/q/glass.js` is iTHINK: thoughts written on a fogged window, then the app's own "fire a thought" exercise, where the visitor is asked to do nothing. Keep iTHINK's honesty: no scores, no claims to read the brain, nothing typed is stored or sent. Don't use glowing brains.
- `home/q/reins.js` is The Driver of God. The horse is Daisy, from Eadweard Muybridge's cyanotype sheet of 1884-86 (Smithsonian National Museum of American History, PG.003856.0758, public domain, `SIA-2004-47553`). `daisy.webp` holds one stride as 72 pictures, 8 across: the 20 originals sit three apart, the in-betweens were computed, and pictures 58 to 71 bridge a gap in the original sheet. Write "Daisy", not "she": the museum doesn't say.
- The four links and their quotes come from the essay. The Sanskrit is Katha Upanishad 1.3.3 only; don't cite 1.3.4 unless its text is there too.
- `home/q/road.js` is CivicFlow. `twelve.webp` is twelve real photographs of one pothole from Rui Fan's stereo pothole datasets (MIT, licence in `home/q/LICENSE-pothole-photographs`; set 1, frames 4 9 6 13 1 10 5 12 7 3 11 8). They were matched by the stones in them, and `ROAD` holds where each one falls on the road. `road.webp` and `tarmac.webp` are the same road from above, made from those photographs. The set has thirteen views of this hole; frame 2 is left out.
- In the sorting exercise (`same.webp`: frames 17 14 9, then 20 13 22), 17 14 20 22 are one hole and 9 13 are the other. `TURN` lays each over the first so the pale stone lands in the ring. Don't reorder the pictures without changing `SAME` and `TURN`.
- CivicFlow is an interface study: its council, reports and numbers are samples, and it does not match photographs itself. Keep saying so. Overpass is a road-sign typeface, for the lettering and headings; the white card, navy and lime are the product's.
- Use photographs or real product screens. If something can only be shown as a toy, leave it out.
- Without motion or 3D graphics, the same story stands still on the page.

## All work (`page.html`)

It opens on nine questions, one for each project, each in that project's own type. The ground behind the list follows the question you're on; it runs through all nine once by itself and then waits. Below, every project gets a screen of its own and, where the home page doesn't already do it, a small working piece. Styles and script are `home/q/all.css` and `home/q/all.js`.

| Project | Ground | Type | What you can do |
|---|---|---|---|
| Datum Atelier | workshop photograph | Archivo | link to its scene |
| Vedic Tree OS | `#fbf8ef`, ink `#0b2f29` | Plus Jakarta Sans | ask as principal, teacher or parent (the demo's sample data) |
| Rulers Language | `#b79cff` | Inter | take parts out of a request |
| Hidden Leaf Studio | `#cf0f1c` | Anek | follow rhymes (the app's word atlas; Hindi spellings added here) |
| CivicFlow | road from its scene | Overpass | link to its scene |
| Datum ADAS | the iTHINK road, recoloured to dusk | Archivo, wide and light | change speed and surface |
| Checkmate | `#35d463` | Bodoni Moda | set both sides; its own harmonic-mean rule |
| iTHINK | rain from its scene | Nothing You Could Do | link to its scene |
| The Driver of God | `#f1ecdc`, ink `#10315f` | Newsreader | link to its scene |

- Stopping distances are the Highway Code's typical ones, doubled when wet. They sit on the road at scale: `y = 773 + 2773 / metres` was fitted to the painted dashes, taken as 9 m apart. Past about 55 m the road drops out of sight.
- Movement tied to scrolling is CSS (`animation-timeline: view()`), so nothing in script runs while you scroll. Browsers without it show the page still.
- Without JavaScript everything is readable; only the working pieces stop.
