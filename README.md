# Muster — U.S. Uniform Studio

[Browse Muster on GitHub Pages](https://jackscottie.github.io/Muster-Public/)

Explore 94 present-day military portraits (including 19 outerwear and cold-weather jackets, 7 flight-deck, shipboard and field gear ensembles, and 21 special units), 75 historical examples and 16 public-service portraits. The gallery includes 75 silent motion previews. These AI illustrations depict fictional people. Garments, insignia and historical details may differ from the sources linked in **Uniform details**.

## Special units and roles

[Open the collection](https://jackscottie.github.io/Muster-Public/#army-ranger) or choose **Gallery → Special units**. These 21 examples include airborne and specialist roles as well as special operations forces. Field clothing varies by mission. The Afghanistan depiction illustrates a historical grooming exception.

## Browse

- Swipe horizontally across a portrait, use the arrows or press the left and right arrow keys. The sequence wraps around. The branch name opens a branch picker.
- **Gallery** searches the whole collection. Filter by branch, type, period or video availability. Choose a result to browse just those matches. Use **Clear filters** for the whole collection.
- **History** opens earlier examples for the selected uniform. **Back to today** restores the exact current variant.
- **Uniform details** includes components, references and, where available, a 3D model or designer. The 3D mannequin now has a realistic face (Google's open GNM Head model) by default. Use **New face** for a different person, or **Mannequin head** to go back to the sculpted head; the designer uses the same face. The designer saves concepts on the current device and exports JSON. Its simplified models can represent multiple variants.
- **Share** opens the system share sheet or copies a link to the displayed uniform. The social preview represents all six military branches.

## Run locally

Use Node.js 20 or later. Run `npm start` and open [the local viewer](http://127.0.0.1:5250/). The app serves its own media and Three.js. No install step is needed. Add `?demo=1` for a hands-off slideshow.

Run `npm run check` to check the server, catalog, assets and history. With Playwright and Google Chrome available, `node scripts/check-card.cjs` also exercises desktop and touch navigation.

## Publish

The public site deploys from the `public/` directory of [Muster-Public](https://github.com/JackScottie/Muster-Public) using GitHub Actions. The viewer reads `public/js/studies.js`. Each entry needs a full-size portrait and a matching `public/thumbs/<id>.webp`. A video is optional. Use `node scripts/prepare-study-loops.mjs --manifest-only` to index existing previews.
