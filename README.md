# Gogul · AI & Software Engineer

**[Step into my room →](https://mashedheaven.github.io/portfolio/)**  ·  [Skip straight to the portfolio](https://mashedheaven.github.io/portfolio/Main.dc.html)

My portfolio's front door is a little 3D room. Look around, say hi, switch the lights to night, and click the computer to open the portfolio right there on the monitor.

![My 3D room: a desk with the portfolio on screen, bookshelf, bed, bike, TV and a poster, with me waving hello and my dog beside me](assets/readme/room-day.jpg)

| Click the computer | Click the poster |
| --- | --- |
| ![The portfolio open on the room's monitor](assets/readme/room-computer.jpg) | ![Close-up of the poster: volunteering, hobbies and the YouTube channels I watch](assets/readme/room-poster.jpg) |

![The same room at night: moonlit window, glowing desk lamp and string lights](assets/readme/room-night.jpg)

## What's in the room

- **The computer** opens the full portfolio on its monitor. Press Esc to step back.
- **The poster** covers volunteering, hobbies and the YouTube channels I watch.
- **The TV** flips through the kinds of movies and series I unwind with.
- **Day and night.** Press **N**, tap the moon button, or click the desk lamp. It also follows your clock, so evening visitors get the night version.
- **Me, my dog and a red panda.** I wander around and have something to say about most things you click. The dog follows me everywhere.
- **Shareable views.** `#computer`, `#poster` and `#tv` open straight onto that view, for example [`/#poster`](https://mashedheaven.github.io/portfolio/#poster).

## The portfolio

[`Main.dc.html`](Main.dc.html) is the portfolio itself: what I do, selected work, experience, a recruiting report and a contact form. It stands on its own, works on phones, and is what the room's computer shows.

## How it's built

- **Three.js r160** loaded from a CDN with an import map. No build step and no bundler: it's plain HTML, CSS and JavaScript.
- **Everything in the room is made in code.** The furniture is built from simple shapes, and every texture (the poster, TV, monitor, night sky and wooden floor) is drawn on a canvas when the page loads. There are no 3D model files.
- **Contact form** via Formspree, protected by Cloudflare Turnstile, and sent without leaving the page.
- **Hosted** on GitHub Pages, with link-preview images, icons and a custom 404 page.

Small things that took care:

- Every clickable object is also a button in the dock, so the room works with a keyboard and a screen reader.
- Honours "reduce motion": camera moves become instant cuts.
- Renders lighter on phones, and mostly pauses the 3D scene while the portfolio covers it.
- If a browser can't do WebGL, it shows a link to the portfolio instead of a blank page.

## Run it locally

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Opening the files directly won't work, because browsers block module scripts on `file://` pages.

## Project layout

```text
index.html        the 3D room (landing page)
room/room.js      scene, characters, camera and interactions
room/room.css     on-screen controls, captions and loader
Main.dc.html      the portfolio
_runtime/         small runtime the portfolio page needs
404.html          the "wrong door" page
assets/           icons, share images, artwork and these screenshots
```

To change what the poster, TV or YouTube list say, edit the `CONTENT` object at the top of `room/room.js`.
