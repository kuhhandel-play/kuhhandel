# Build & deploy (Kuhhandel)

The site (GitHub Pages) serves the files at the repo root: `index.html`, `app.js`, `app.css`, `preview.jpg`, `version.txt`.
The TypeScript/React source is in `src/` and builds into exactly those files.

## Build

    npm ci
    npx esbuild src/main.tsx --bundle --minify --jsx=transform \
      --loader:.jpg=dataurl --loader:.mp3=dataurl --outfile=app.js
    cp src/style.css app.css

- `--jsx=transform` is required (classic JSX runtime); automatic produces a different bundle.
- Images (10 animal jpgs) and audio (34 mp3s) are inlined as base64, so app.js is self-contained.
- app.css is a plain copy of src/style.css.

## Deploy

Commit app.js, app.css, index.html, version.txt to main. Bump the version stamp in both
index.html (?v=STAMP on app.css/app.js and the inline `var v="STAMP"`) and version.txt
on every deploy, so open browsers reload once.
Live site: https://kuhhandel-play.github.io/kuhhandel/

## External pieces (not in this repo)

- Supabase project zcxvlnrszunyknzyyudm: auth (username->@example.com emails), table
  kuh_progress (user_id, pts, wins, losses, RLS: own row only; anon key gets 401),
  realtime broadcast topics kuhhandel-lobby-v1 / kuhhandel-room-v1-<code> (live play relay, no history).
  The publishable key in src is public by design.
- The old Instinct-hosted build at https://files.instinct.com/vbu0rabi68zv (frozen at gen 18).
