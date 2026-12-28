# Tripbook

A shared, static travel itinerary. Madrid opens first, followed by China and Barcelona in the destination bar. HTML, CSS, JavaScript, JSON and local SVGs are served directly. There is no build, backend, tracking or external service required for rendering.

## Local preview

From the repository root run `python3 -m http.server 8000 --bind 127.0.0.1`. Visit [localhost](http://127.0.0.1:8000/). Opening index.html directly can prevent JSON loading.

## Editing a schedule

1. Edit the matching file in `data/`. Use `data/trip.json` for destination order and metadata. The first entry is the default. Use a unique lowercase ID containing letters, digits, underscores or hyphens. The ID determines the JSON filename and share link. Use an IANA timezone. Country and flag are optional.
2. Destination files contain optional `startDate` and `endDate`, an array of plain text `notes` and an ordered `days` array. Leave unavailable dates null. Use local ISO dates (YYYY-MM-DD) and local 24-hour times (HH:mm). The viewer's timezone never shifts the schedule.
3. Each day needs a unique stable `id` and an `activities` array. Add `date` and `title` when known. Keep days and activities in chronological order, placing flexible activities among fixed times as appropriate. Array order determines display order. Day numbers follow the array and can change without breaking links.
4. Visit `#madrid`, `#china` or `#barcelona` after the site URL. Day links use `#madrid/<day-id>`. Select a day and use Share to copy the current link. An unknown day opens the first available day.
5. Validate, preview and review the diff before committing. Never include personal information, booking references, private ticket links or tokens. GitHub Pages serves static files publicly, including JSON and documentation.

### Activity fields

All fields are optional. Use strings unless indicated. Omit unknown values.

| Fields | Use |
| --- | --- |
| `id` | Stable identifier unique in this destination |
| `startTime`, `endTime`, `timeWindow` | Local times and an optional approximate window in words |
| `title`, `description` | Plain text |
| `category` | sightseeing, restaurant, transportation, flight, train, accommodation, check-in, shopping, free-time or other. Custom values get a generic icon. |
| `locationName`, `address` | Venue and street address |
| `googleMapsUrl`, `websiteUrl`, `reservationUrl` | Public HTTP(S) links. Use public booking pages only. |
| `navigationUrls` | Array of objects with `label` and `url` for local navigation providers |
| `transportation`, `travelDuration`, `notes` | Directions, estimated travel time and logistical notes |
| `status` | confirmed, booked, fixed, planned, flexible, optional, tentative or pending |
| `credentials` | Text displayed in a highlighted ID reminder above the activity description |
| `privateTicketUrl` | Optional HTTPS link for booked activities. Leave unset until a restricted-access file URL is provided. |

Every URL in this repository is public. Only use a private ticket link if the file provider requires sign-in and checks traveler permissions. Never commit access tokens, anyone-with-the-link URLs, tickets, QR codes or personal information.

### Parallel activities and photos

For simultaneous plans, give each activity the same `parallelGroup` slug, `startTime` and `endTime`. Add a short `participants` label to each, such as “One traveler” or “Other three travelers”. Keep the activities adjacent in chronological order. They share one timeline marker. Use `fixed` for an immovable commitment and `optional` for a choice. Other cards can also use `participants`, for example “Everyone”.

An optional `image` object contains `src` (a local WebP, JPEG or PNG under assets/images/), `alt`, `caption`, `author`, `sourceUrl`, `license`, `licenseUrl` and a description of any `changes`. Set `illustrative` to true for representative photos. Verify reuse rights before committing. Tap a thumbnail to see the full frame and credits.

The Madrid photos come from Wikimedia Commons. Each optimized copy retains its corresponding Creative Commons license. See [the Madrid data](data/madrid.json) for individual author, source, modifications and license links.

### Travel days and time zones

Use a day’s optional `label` to distinguish arrival and return from sightseeing days. Destination `previews` use the same photo objects as activity images and appear outside the timeline.

For timed activities in Barcelona, set `startZone` and, for a flight, `endZone` alongside the airport-local times. The destination’s `utcOffsets` are minutes east of UTC for these January dates. The renderer uses them for `referenceZones` and marks date changes. Recheck offsets when changing trip dates. Use `approximate: true` for an estimated time and `timeWindow` for an untimed plan.

### Extending the site

Add a destination to trip.json and create its data file with the same structure. Optional destination artwork goes in `assets/images/<id>.svg` and flags in `assets/icons/<flag>.svg`. Keep logistics in destination notes. The heading, schedule and activity renderers in js/app.js are independent functions. Photos use local assets and display credits when enlarged. Map and calendar embeds are intentionally absent and require explicit approval.

## Checks

Use Node.js 20+ for `node tests/validate.mjs` and `node --check js/app.js`. The validator checks JSON, IDs, date order, local times, statuses and external links.

For repeatable browser checks, install Python Playwright in a development environment with `python3 -m pip install playwright` and run `python3 -m playwright install chromium` if Chromium is unavailable. Run `python3 tests/browser.py` at the repository root. It serves a temporary /winter2026-vacation/ project path and uses browser-only fixtures to test day links, time display, statuses, missing fields and retry behavior at 320, 390, 620 and 1280 pixels. These tools are only for development.

## Publish on GitHub Pages

1. Create an empty public GitHub repository named `winter2026-vacation` under `VioletWesting08`. Skip automatic README, license and .gitignore creation.
2. From the committed repository, add the remote if absent with `git remote add origin https://github.com/VioletWesting08/winter2026-vacation.git`. Run `git push -u origin main`. If using a source ZIP without .git, first extract it and run `git init -b main`, `git add .` and `git commit -m "Set up Tripbook"` in the folder containing index.html.
3. Open **Settings → Pages → Build and deployment**. Choose **Deploy from a branch**, select **main** and **/(root)** and click **Save**. Keep .nojekyll in the root.
4. Wait for the Pages deployment in **Actions** to succeed. Open <https://violetwesting08.github.io/winter2026-vacation/> and check the three destination links. Subsequent pushes to main republish automatically.
