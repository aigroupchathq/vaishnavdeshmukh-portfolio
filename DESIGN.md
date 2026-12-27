# Portfolio design

The home page is a drive: `index.html`, `home/drive.css` and `home/drive.js` (Three.js, no build step). `page.html` holds the same work as a page to read, for visitors who prefer it or can't run WebGL.

In the drive, each project is a coloured world that makes you feel its problem: ink fades, paperwork swirls, fog lifts, words fall, reports pile up, the steering is taken away. Captions change with distance in `CAPS`; colours, light and weather are in `WORLDS`.

The drive is one city, on one night, after rain. Each project is a district lit in its own colour (`neon` in `WORLDS`). `home/city.js` holds the street: wet road, buildings, signs, bridge and tunnel. `home/look.js` holds the sky, the car and the planets. Things that matter glow; everything else stays dark, so the project's light does the talking. The road is a real mirror: things lying flat on it go in layer 1, which the mirror skips. A single invalid colour turns the whole screen black through the glow, so never raise a negative number to a power in a shader.

The last world is a daydream, not a project: Formula 1 with rockets. Its captions say so. Keep that line clear, because everything before it is real work.

The rest of this file describes `page.html`.

## Principles

1. **Show the work.** Every picture is a real product screen or an object from the product. No decorative illustration.
2. **Each project owns its spread.** It gets one flat colour, edge to edge, and a layout that suits it. Colours come from the product.
3. **Say the problem in plain words.** Headlines describe the situation someone is in.
4. **Say where it stands.** Every project states whether it is a demo, a prototype or in development. Check claims against the code before publishing them.
5. **Few, not many.** Four main projects, a few in progress, a few experiments.

## Colours

| Spread | Ground | Text |
|---|---|---|
| Datum Atelier, contact | `#b31e30` | `#ffffff` |
| Vedic Tree OS | `#0b342b` | `#fbf3dc` |
| Rulers Language | `#b79cff` | `#160b33` |
| Hidden Leaf Studio | `#ffe885` | `#140d08`, words in `#d3101c` |
| CivicFlow | `#c8ef62` | `#0d2a33` |
| iTHINK | `#12162f` | `#efeaff` |
| The Driver of God | `#fbf9f5` | `#1a0f08` |

## Type

**Anek**, by the Indian foundry Ek Type, self-hosted in `home/fonts`. English and Hindi are drawn as one family, and a width axis runs from narrow to wide.

- Wide and heavy (125, 800): headlines and the letters you knock over.
- Narrow (75): words painted on the road and mileage boards, as real road lettering is.
- Normal (100): reading text.
- The name in the header widens with the car's speed.

The service book uses a different handwriting for each owner: Homemade Apple, Nothing You Could Do, Reenie Beanie, Shadows Into Light, and Over the Rainbow for the note.

## Avoid

Cards, pills, rounded boxes, gradients, monospace labels and numbered eyebrows.

Nothing may jolt. The car drives itself, slows wherever there is a link to read (`slowAt`), rolls up to the start line, and dissolves between worlds when you jump. Scrolling sets a speed rather than kicking the car. If the drive cannot start, `window.engine` in `index.html` says so instead of leaving a blank page.

**Smooth first, sharp second.** While loading, the drive times its heaviest places on the visitor's own device and picks one of six settings (`TIERS`) that leaves time to spare. If frames still run late it steps down. Never start high and hope. Press F, or tap the name or the miles, to see how it is running.

## Questions (the home page)

Each project opens with the question behind it, and the answer is the real product. Four scenes exist so far: Datum Atelier, iTHINK, The Driver of God and CivicFlow. `drive.html` keeps the night city as an unlinked experiment.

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
