# Portfolio design

The home page is a flight through space: `index.html`, `home/space.css` and `home/space/` (Three.js, no build step). `page.html` holds the same work as a page to read.

Each project is a place that shows its problem: a hull whose service record wears away, chaos that settles into four orbits, a nebula that parts with clear instructions, rhyming words written in stars, twelve signals on one crater, passing thoughts, and a black hole that takes the controls.

- `path.js`: the route. Everything is placed by distance flown.
- `sets.js`: the places. Planets are painted once by the graphics card, then reused.
- `dragon.js`: the dragon you ride. Mostly darkness, with galaxies and stars inside it, a thin bright outline and gold eyes; keep it from going pink or milky. Built in code and moved in the vertex shader; it folds its wings at speed and breathes fire at the start, at gates and on jumps.
- `ship.js`: the Formula 1 rockets it races.
- `main.js`: light and colour (`PLACES`), words (`CAPS`), camera moves (`SHOTS`), controls and the race.

Speed comes first. `TIERS` in `main.js` sets three quality levels; the page times itself before take-off, picks one, and lowers it if frames run slow. Clouds and the black hole are painted small and blended in (`softLayer`). Check any new effect against that budget. `?full` forces the best picture and `?light` the lightest.

Keep it real: light comes from one sun, surfaces have wear, and words stay few. No cartoon shapes, no neon panels.

The race is a daydream, not a project, and its captions say so. Everything before it is real work.

Nothing may jolt. The flight cruises on its own, slows wherever there is a link to read (`slowAt`), rolls up to the start line, and dissolves between places when you jump. Scrolling sets a speed rather than kicking the dragon.

Visitors who ask for reduced motion get no blur, warp, shake or camera swings.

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

**Anek**, by the Indian foundry Ek Type, self-hosted in `home/fonts`. English and Hindi are drawn as one family. The flight uses it at medium weight and normal width, and narrow for lettering on the hull and ship. `page.html` uses it wide and heavy for headlines.

## Avoid

Cards, pills, rounded boxes, gradients, monospace labels and numbered eyebrows.
