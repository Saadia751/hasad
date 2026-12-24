[العربية](README.md)

# حصاد · Hasad

Turn your year into a single story, ready to share. Hasad is an open-source project from the [ACROSS](https://joinacross.org) community, “From one to every one”.

Add up to ten achievements, attach photos if you like and play your recap. Export it as a video for your story or as a still image.

## What makes Hasad different?

- Everything runs in your browser. You don't need a server, an external database or an account.
- Your entries and photos stay on your device in IndexedDB.
- Hasad draws each screen on a 1080 × 1920 canvas so the export matches the preview.
- The Arabic interface reads from right to left and uses ACROSS branding and the locally bundled Readex Pro font.

## Requirements

All you need is a modern browser. There are no build steps or dependencies. Video export requires MediaRecorder support. For MP4 output, try Safari or Chrome.

## Run locally

Open `index.html` directly in your browser or start a local server.

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy to GitHub Pages

In the repository settings, select **Pages → Deploy from a branch**, then choose `main` and `/ (root)`. Each push to `main` will publish the site.

## Project structure

```
index.html        page shell (RTL)
css/style.css     ACROSS identity: colors, type, layout
js/strings.js     every text on the page and in the story
js/db.js          IndexedDB storage (local only)
js/screens.js     story screens + color themes, drawn on canvas  <- start here to add/change screens
js/player.js      story player + PNG / video export (MediaRecorder)
js/app.js         editor, state, wiring
assets/           ACROSS logo marks, favicons
fonts/            Readex Pro (SIL OFL 1.1)
```

Each screen is a function of `(ctx, p, d)`. The progress value `p` runs from 0 to 1 while the screen is visible, and `d` holds its data.

At the end of `js/screens.js`, `plan()` builds the story from your entries. It starts with an introduction and a count, then lists your achievements across as many screens as needed. Each achievement with a photo gets its own screen. Your goal for next year and a closing screen round off the story. Empty screens are skipped. To add a screen, write its function and include it in `plan()`.

Follow the ACROSS brand guidelines. Use the approved palette, choose the logo colour to suit the background, leave clear space around it and keep it off photos.

## Roadmap

- [x] v0.1 — Add up to ten achievements with photos and export images and videos
- [x] Improve screen layouts and animation
- [x] Add navy, blue, black and light themes in the brand palette
- [x] Give each photo its own screen, split long lists and include next year's goal
- [x] Share stories directly from a phone

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md), then open an issue or a pull request. Join the discussion in the Telegram group «نقاش أكروس».

Hashtag — #من_مبرمج_واحد_إلى_مجتمع_واسع

## Licence

The code uses the MIT licence and the font uses the SIL Open Font License 1.1. The ACROSS community owns its logo and brand identity.
