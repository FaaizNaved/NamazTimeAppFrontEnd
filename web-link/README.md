# The page behind shared dua links

Duas are shared as `https://mdazam26.github.io/dua/#d=...`. The whole dua is inside the link, after `#`,
which browsers never send to the website. These files only hand it to the app; nothing is stored.

Put the contents of this folder in the root of the public GitHub repository `mdazam26.github.io`
(it must have exactly this name) and turn on Settings > Pages > Deploy from branch.

- `dua/index.html`: shows the dua, with a button that opens the app.
- `.well-known/assetlinks.json`: lets Android open the links in the app at once, without the page.
  It holds the fingerprint of the key that signs the APK. If the key changes, add the new one here.
- `.nojekyll`: without it GitHub Pages leaves out `.well-known`.

To use another address, change `SHARE_PAGE` in `src/utils/dua-link.ts` and `host` in `app.json`.
