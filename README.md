# Dophil Roofing Systems: public website

The public website of **Dophil Roofing Systems**, roofing sheet manufacturer and installer in East Legon, Accra, Ghana.

**Live site:** https://napoleonkofie.github.io/dophil-website/

Visitors can book a free inspection, get an estimate, design a roof in the Roof Studio, apply for Roof Now, Pay Later, and track their order. It is a static site (HTML, CSS and plain JavaScript) with nothing to run on a server. DophilOne, the back office, runs separately on its own address.

## Editing: change `_build/`, then rebuild

The root `*.html` files are **generated**. Don't edit them by hand. Edit the sources instead, then run:

```
python _build/build.py
```

| Source | What it is |
|---|---|
| `_build/pages/*.html` | One file per page. The first line sets the title, description and active nav item: `<!--meta title="…" desc="…" nav="about" -->` |
| `_build/partials/head.html`, `header.html`, `footer.html` | Shared on every page. The footer includes the scroll-to-top button and the WhatsApp button |
| `_build/partials/studio.html` | The Roof Studio, inserted wherever a page has `{{studio}}` |
| `_build/partials/tview.html` | The tracker display, inserted wherever a page has `{{tview}}` |
| `_build/partials/ghana.html` | The Ghana map on the homepage (`{{ghana}}`): 16 regions, with the regions Dophil has worked in shaded green. Regions to shade and pin positions are set in the script that generated it; to change one, edit the `class="on"` on its path |

## Pages

| Page | Contents |
|---|---|
| `index.html` | First screen with the five key actions: Book Free Inspection, Get Free Estimate, Buy Roofing Now, Roof Now Pay Later, Track My Roof. Below it: stat cards and the Ghana map, the Dophil Way tiles, the factory with its video, Roof Now Pay Later with its video, and a projects slider |
| `about.html` | Story, mission and vision, figures, the factory (`#factory`), the five-step process (`#system`) |
| `solutions.html` | "Buy roofing now". Contains the Roof Studio (`#studio`), the product range (`#range`), the "best roofing sheet" video (`#guide`) and Ecophil (`#ecophil`) |
| `projects.html` | Photo mosaic, list of institutional projects, clients, testimonials |
| `pay-later.html` | Roof Now, Pay Later with Société Générale: the video, terms, CEO quote and how it works |
| `contact.html` | Free inspection form, which sends the request to WhatsApp. A Google map of the office (`#visit`) loads after consent or a click on "Show the map". A roof chosen in the Studio carries over to this form |
| `track.html` | Customer tracker. Point SMS and receipt links here: `track.html?ref=DRS-2026-00452` fills in the number |
| `cookies.html` | Cookie policy: every cookie and storage item the site uses, and a Cookie settings button |
| `game.html` | Beat the Rain, a daily roofing game (`js/game.js`). The day's roof, sheet count, speed and wind come from the date, so everyone plays the same roof. Scores and streak are kept in local storage (`dophil.rain`). "Challenge a friend" shares a WhatsApp link with `?beat=<score>` |

Shared files: `css/site.css` (brand tokens at the top), `js/site.js` and `assets/img/`.

## Identity

- **Colours.** Forest `#0C4137`, pine `#13362C`, mint `#D9F8CE`, and the logo's leaf green `#6FB43F`.
- **Type.** Plus Jakarta Sans only (bold headings, light body text), no italics. Display and section headings are set in capitals, as on the current site.
- **Layout.** Heroes, dark sections and the footer are framed, rounded panels. Buttons are capsules with a round arrow. The header is a floating capsule with About and Solutions dropdowns; it turns white once you scroll.
- **Videos.** Both come from Dophil's YouTube channel: Roof Now, Pay Later (`e1-fHaekRwM`) and The best roofing sheet to buy now (`h4D6-66tA1o`). The page shows a local poster (`assets/img/video-*.jpg`) and loads YouTube (youtube-nocookie.com) only when someone presses play. To use another video, change `data-yt` and the poster.

## Cookies

- **Consent banner.** Shown on the first visit, bottom left. Options: Accept all, Essential only, or Manage (two switches: Essential, which is always on, and Videos). "Cookie settings" in the footer reopens it.
- **Where the choice is stored.** In the first-party cookie `dophil_consent` (12 months), for example `{"media":false}`.
- **Videos.** YouTube loads only with consent. Without it, pressing play explains that YouTube may set cookies and offers "Play this video", "Always allow videos" or "Watch on YouTube instead".
- **Adding a tracker.** If you add analytics or a pixel later, add a category to the banner (`_build/partials/footer.html`), gate the script on it in `js/site.js` (listen for the `dophil:consent` event), and list it in `cookies.html`.
- **Font.** Plus Jakarta Sans is self-hosted from `assets/fonts/`, so pages make no request to Google Fonts.

## Connecting to DophilOne

`_build/partials/head.html` contains this line:

```html
<meta name="dophil-one" content="https://one.dophilroofingsystems.com">
```

Set it to the real DophilOne address and rebuild.

- **Tracker.** It calls `GET <address>/api/public/track?num=…&phone=…`. That endpoint already exists, needs no login, checks the last 4 digits of the customer's phone, and is rate-limited.

## Hosting

The site is published with **GitHub Pages** from the `main` branch. Every push to `main` updates the live site within a minute or two. GitHub Pages skips folders whose names start with `_`, so `_build/` is never published.

To publish a change:

```
python _build/build.py
git add -A
git commit -m "Describe the change"
git push
```

**Using Dophil's own domain** (for example `www.dophilroofingsystems.com`): in the repository's *Settings → Pages*, enter the domain under *Custom domain*. Then, at the domain's DNS provider, add a `CNAME` record pointing `www` to `napoleonkofie.github.io`. Tick *Enforce HTTPS* once the certificate is ready.

The site also works on any other static host (Netlify, Cloudflare Pages, cPanel): upload everything except `_build/`.

## Still to do before launch

- **Photos.** The images from the profile PDF are 600 to 1,400 px wide. A professional drone and factory shoot would sharpen the large images. New photos can replace the old ones under the same file names.
- **Colour swatches.** The Roof Studio colours are approximations, named after DophilOne's colour-stock list. Check them against real coil samples and update `COLOURS` in `js/site.js`.
- **Product photos.** Replace the product index images with real shots of each profile.
- **Facts to confirm.** The founder's name spelling, the figures on the About page, and the Pay Later "how it works" steps.
