# Dandelion hero

An interactive hero for my portfolio homepage. A patch of dithered dandelions grows in beside my name. Move your pointer through it and the seeds break off and drift the way you move. Press **regrow** and the patch grows back, with a couple of flowers in new colors.

**[Play with it live](https://kalibirdsall.github.io/dandelion-hero/)**

![The dandelion hero: my name on the left, and a patch of blue dithered dandelions on the right with seeds drifting away](images/preview.jpg)

## Why I made it

Most people speed-scroll past a portfolio homepage, so I wanted to give visitors a reason to slow down: a small, playful thing to do for a minute or two before they look at my work.

It also sets expectations. If the first thing you see reacts to you, you'll guess the rest of the site will too, and it does. My case studies have their own interactive moments, like a painting you decode and flowers you can hear.

It's also a way to show how I work. I designed the look and the behavior myself and built it with AI as my coding partner. I directed every detail, from how the seeds fall to how the letters respond.

## What it does

- **Seeds you can blow away.** Each dandelion head is a sphere of seeds. Your pointer acts like wind: move fast and seeds break off and fly in the direction you moved.
- **A dithered, hand-made look.** Everything is drawn as tiny dots using ordered dithering, a print technique, so it feels more like an illustration than a 3D render.
- **Letters that notice you.** The dots in my name and title grow and turn blue as your pointer gets close.
- **Small invitations.** If nobody touches it for a while, a few seeds drift off on their own as a hint that you can play.
- **Regrow.** One click grows the patch back, and two of the flowers return in a new color, from pink to purple.

## How it's built

- Plain HTML, CSS and JavaScript. No libraries, no build step.
- One `<canvas>` drawn at a low resolution and scaled up with crisp pixels, so the dithered style stays sharp.
- The flowers are simple 3D shapes. Seeds are placed on each head with a golden-angle spiral, the same pattern real seed heads follow, and projected onto the screen.
- Stems and flower groups sway with spring physics, and loose seeds are carried by a wind that follows your pointer's speed and direction.
- The dotted letters are a CSS trick: each letter is filled with a grid of dots, and JavaScript changes the dot size and color as the pointer moves.

## Accessibility

- The drawing has a text description for screen readers, and the name and title are read as normal words, not letter by letter.
- It follows the "reduce motion" setting on your device: the patch stays still and only responds when you move your pointer.
- Regrow is a real button you can reach with the keyboard.

## Files

| File | What it is |
|---|---|
| `index.html` | The page |
| `styles.css` | Page styles and the dotted letter effect |
| `main.js` | The dandelions, the seed physics and the letter effect |
| `images/` | The screenshot above |

Design and code by Kali Birdsall. See the rest of my work at [kalibirdsall.com](https://kalibirdsall.com).
