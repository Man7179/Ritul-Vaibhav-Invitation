# Ritul & Vaibhav Wedding Invitation

A static invitation with an animated cover, calendar, countdown, directions, and optional background music. No build step or framework is required.

```text
assets/       Original temple, deity, floral, and venue artwork
config.js     Editable invitation content and settings
index.html    Page structure
script.js     Rendering and interactions
style.css     Layout, animations, and responsive styles
```

Edit `window.INVITE_CONFIG` in **config.js**:

- `details`: names, parents, date, time, venue, address, Maps link, dinner, reception, couple photo, and messages. Dates use `YYYY-MM-DD`; time uses 24-hour `HH:mm` in India Standard Time (+05:30). Existing details are preserved, including the placeholder venue address; replace it before sharing.
- `text`: headings, religious verses, button labels, countdown labels, and calendar wording. Text supports Unicode and is rendered as plain text.
- `images` / `imageAlt`: original cover temple, background, deity portraits, toran, bells, dividers, elephants, kalash, lotus, temple arch, and venue artwork paths and descriptive image text. `details.photo` accepts a local path or an HTTP(S) image URL. External images need CORS permission for standalone export.
- `theme`: the primary CSS colors.
- `features`: show or hide the browser editor, music, countdown, and month calendar. The editor is hidden by default for guests. Enable `editor` to customize, share a guest link, or download a standalone HTML copy.
- `locale` / `weekdays`: date formatting locale and seven calendar headings, starting on Sunday.
- `music`: MP3 path (`music/music.mp3`), volume from 0 to 1, and looping. Music starts when the guest taps “Tap to open”; the music button pauses/resumes it.

Leave `dinner`, `reception`, or `photo` empty to hide that item. Leave `map` empty to generate a Google Maps search from the venue and address. The date drives the displayed dates, month calendar, countdown, and calendar download.

## Preview

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. Serve over HTTP so the standalone export can fetch its files. Browser editor changes are saved only in that browser; editing `config.js` changes the published defaults and starts a fresh editor draft. Shared guest links carry their own wedding details.

## Hosting

Upload `index.html`, `style.css`, `script.js`, `config.js`, and the `assets/` and `music/` folders together to your static host. No deployment is performed by this refactor. Keep the two scripts in order: `config.js` before `script.js`.

The layout follows the live reference: a sliding illustrated cover, toran and gopuram hero, temple arch invitation, maroon deity section, couple cards, date/countdown, venue cards, and closing panel. `images.doors` and `images.lamps` use artwork extracted from that reference. All artwork loads from local files; the reference couple’s photographs are not included. Set `details.photo` to show your own photo, and `images.closing` to change the portrait at the bottom of the invitation.

Animations include sliding cover doors, staggered hero text, swaying garlands and bells, opening petals, scroll reveals, and a reading progress bar. Reduced-motion preferences disable decorative movement. Standalone HTML exports embed the configured MP3 along with the artwork.
