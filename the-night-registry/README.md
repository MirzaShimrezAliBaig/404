# THE NIGHT REGISTRY
### Department of Misplaced Addresses

**A missing address gets a file. A lost visitor gets a way home.**

The Night Registry is a creative 404 experience built for the 404 Hackathon. When someone reaches a URL that does not exist, the server returns a genuine HTTP 404 and presents a mysterious, semi-haunted archival scene. The requested path becomes the subject of a physical-looking case file. A `READ ME` stamp lands on the card; opening it reveals a short note from the Night Registrar.

The experience is designed to make being lost feel like a discovery—without hiding the error or trapping the visitor.

---

## What visitors experience

1. **A quiet arrival.** A dark archive atmosphere, restrained light, paper texture and a clear `Error 404` message.
2. **A record made for their path.** The actual missing pathname is placed on the card, with a deterministic registry reference.
3. **The signature moment.** Within about 1.55 seconds, the `READ ME` stamp lands on the card.
4. **A small discovery.** Activating the stamp opens the document and reveals the Registrar's note. The note can be resealed.
5. **A clear exit.** `RETURN HOME` and the Night Registry logo link directly to `/`, even when the card is closed.

Sound effects are ON by default and can be turned OFF using the visible sound toggle on the 404 experience. The experience uses distinct sounds for the stamp impact, paper opening, paper closing and the homepage's address-inspection light sweep. The preference is saved in versioned `localStorage` and persists across page navigation and reloads. Browsers may require the visitor's first pointer or keyboard interaction before audio can play; this playback restriction never silently changes the saved ON/OFF preference.

## Judge-supplied address intake

The homepage offers **Enter the Archive** and **Inspect a Misplaced Address**. A judge can enter the path they want to test. The site navigates to that same-origin path; if it does not exist, Express serves the custom page with HTTP 404.

There are no preloaded sample dockets, fake catalogue counts or fabricated visitor records.

The Judge Preview Studio at `/preview` has the same address-intake approach. It lets a judge switch between Homepage and 404 Experience, then select a Desktop, Laptop or iPhone viewport. The 404 preview waits for the judge to enter a path rather than loading a fixed demo URL.

## Judging criteria

| Category | Weight | Product response |
|---|---:|---|
| Weirdness & Originality | 30 | The visitor's own missing URL becomes an archival object, with a delayed physical stamp and hidden note. |
| Helpfulness While Lost | 20 | Clear error copy, prominent Return Home action and a clickable home logo. |
| Craft & Code Quality | 20 | Genuine server-side 404 handling, escaped path rendering, organized Express app and a working preview studio. |
| Delight & Interaction | 15 | Stamp animation, document reveal/reseal, optional tactile audio and a light-sweep transition. |
| Accessibility & Performance | 15 | Keyboard controls, visible focus, reduced-motion support, responsive layouts and no required audio. |

## Routes and expected HTTP status

| Route | Expected response |
|---|---:|
| `/` | `200 OK` — homepage |
| `/preview` | `200 OK` — Judge Preview Studio |
| Any judge-entered nonexistent path | `404 Not Found` — custom 404 experience |
| Existing static asset | `200 OK` |

The preview studio does not fake a 404 inside JavaScript. It loads the judge-entered path in an iframe and separately checks the actual server response.

## Project structure

```text
the-night-registry/
├── package.json
├── package-lock.json
├── server.js
├── vercel.json
├── generate-audio.js
├── test.js
├── README.md
├── views/
│   ├── home.html
│   ├── 404.html
│   └── preview.html
└── public/
    ├── favicon.svg
    ├── css/
    │   └── styles.css
    ├── js/
    │   ├── atmosphere.js
    │   └── audio-controller.js
    └── audio/
        ├── stamp-impact.wav
        ├── paper-open.wav
        ├── paper-close.wav
        └── light-sweep.wav
```

## Run locally

```bash
npm install
npm start
```

Open `http://localhost:3000`.

Run the automated checks:

```bash
npm test
```

Regenerate the original WAV effects if required:

```bash
npm run generate:audio
```

## Deploy to Vercel

Import the project folder/repository into Vercel, or use the Vercel CLI from the project root:

```bash
npx vercel
npx vercel --prod
```

The repository includes a root-level `vercel.json` for the Express server and static assets.

## Audio and asset credits

The sound effects are original, locally generated PCM WAV assets created by `generate-audio.js`; no remote audio service is required. The favicon is an original project mark. Fonts are loaded from Google Fonts (Playfair Display, IBM Plex Mono and Inter); an internet connection is required for those remote font files, with local system fallbacks defined in CSS.

## Verification notes

The local automated suite currently runs 52 checks covering homepage and preview routes, genuine shallow and nested 404 responses, path escaping, static audio delivery, accessibility markup, sound-controller persistence hooks and a 100-request concurrency check. These are local test results; the deployed Vercel URL must still be checked independently before submission.
