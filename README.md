# Mukbang Live 3D 🍜📱🍗

A 3D food-vlogger (mukbang) game that runs in the phone browser.

You are a food vlogger. A phone on a tripod films you live. Pick food and drinks from the menu, eat on camera, and get more views.

## Play on phone

1. Open the game URL in Chrome or Safari.
2. Tap the browser menu → **Add to Home Screen** / **Install app**.
3. The game opens fullscreen with its own icon, like a normal phone game.
4. After the first load it also works offline.

## Controls

- Tap **Food** or **Juice** at the bottom-left, then tap **Use**.
- Noodles: tap the bowl. A spoon scoops the noodles.
- Chicken: tap it to pick it up, then tap again to bite.
- Pizza, cake, ice-cream, rice, fried rice, burger: tap to eat.
- Drinks: tap the glass to sip. Drinks cool down the spice.

## Files

- `index.html` — UI and styles
- `game1.js` … `game4.js` — game logic (Three.js), loaded in order
- `manifest.webmanifest`, `sw.js`, `icons/` — installable phone app (PWA)
- Three.js r170 loads from the jsDelivr CDN

## Run on a computer

Serve the folder with any static web server, for example:

```
python3 -m http.server 3000
```

Then open http://localhost:3000
