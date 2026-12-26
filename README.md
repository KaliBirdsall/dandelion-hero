# Dandelion hero

The interactive garden from my portfolio homepage hero. A patch of dithered dandelions grows in. Move your pointer through it and the seeds break off and drift the way you move. Press **regrow** and the patch grows back, with a couple of flowers in new colors.

**[Play with it live](https://kalibirdsall.github.io/dandelion-hero/)**

![A garden of blue dithered dandelions with seeds drifting away](images/preview.jpg)

## Why I made it

Most people speed-scroll past a portfolio homepage, so I wanted to give visitors a reason to slow down: a small, playful thing to do for a minute or two before they look at my work.

It also sets expectations. If the first thing you see reacts to you, you'll guess the rest of the site will too, and it does. My case studies have their own interactive moments, like a painting you decode and flowers you can hear.

It's also a way to show how I work. I designed the look and the behavior myself and built it with AI as my coding partner. I directed every detail, from how the seeds break off to how they drift and land.

## What it does

- **Seeds you can blow away.** Each dandelion head is a sphere of seeds. Your pointer acts like wind: move fast and seeds break off and fly in the direction you moved.
- **A dithered, hand-made look.** Everything is drawn as tiny dots using ordered dithering, a print technique, so it feels more like an illustration than a 3D render.
- **Small invitations.** If nobody touches it for a while, a few seeds drift off on their own as a hint that you can play.
- **Regrow.** One click grows the patch back, and two of the flowers return in a new color, from pink to purple.

## How it's built

- Plain HTML, CSS and JavaScript. No libraries, no build step.
- One `<canvas>` drawn at a low resolution and scaled up with crisp pixels, so the dithered style stays sharp.
- The flowers are simple 3D shapes. Seeds are placed on each head with a golden-angle spiral, the same pattern real seed heads follow, and projected onto the screen.
- Stems and flower groups sway with spring physics, and loose seeds are carried by a wind that follows your pointer's speed and direction.

## Accessibility

- The drawing has a text description for screen readers.
- It follows the "reduce motion" setting on your device: the patch stays still and only responds when you move your pointer.
- Regrow is a real button you can reach with the keyboard.

## Files

| File | What it is |
|---|---|
| `index.html` | The page |
| `styles.css` | Page styles |
| `main.js` | The dandelions and the seed physics |
| `images/` | The screenshot above |

Design and code by Kali Birdsall. See the rest of my work at [kalibirdsall.com](https://kalibirdsall.com).
