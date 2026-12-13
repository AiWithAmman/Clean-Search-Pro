# Clean Search Pro

A free Chrome extension that blocks ads and hides AI answers in search.

- `extension/`: load this folder unpacked in `chrome://extensions`
- `site/`: landing page and privacy policy (set this as the Vercel root directory)
- `store/`: Chrome Web Store listing and screenshots

`extension/scene.js` is built from `extension/src/scene.js`:

    npm i three esbuild
    npx esbuild extension/src/scene.js --bundle --minify --format=iife --outfile=extension/scene.js
