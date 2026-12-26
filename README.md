# My closet

A closet app for the iPhone Home Screen. Clothes hang on rails that swing as you scroll, tap one to turn it around, and mix pieces into outfits.

The site is the `docs` folder, with no build step. Clothes and photos are stored only in the browser of the phone that added them. If a city is set for the weather, its name and position go to Open-Meteo, and nothing else does.

**Install:** open the site in Safari, tap Share, then Add to Home Screen.

**Change something:** edit the files in `docs`, then run `node tools/finish.mjs`. It redraws the icons and updates the offline copy, so installed apps pick up the change. `node tools/clothes.mjs` redraws the sample clothes. Both need Playwright and Chrome.
