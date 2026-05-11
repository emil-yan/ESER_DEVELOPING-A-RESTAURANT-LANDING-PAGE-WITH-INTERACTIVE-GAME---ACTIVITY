# Chibugbog — Filipino Boodle Fight Restaurant

> *Kain tayo. Sabay.* — Eat together. Right now.

A restaurant landing page + interactive 2D clicking game, built as a static site deployable on GitHub Pages.

---

## Folder Structure

```
chibugbog/
├── index.html          ← Main HTML: all sections (hero, story, menu, game)
├── css/
│   └── style.css       ← Custom CSS: variables, animations, components
├── js/
│   ├── main.js         ← Site logic: navbar, menu filter, scroll reveal
│   └── game.js         ← 2D game: Bugbog Kainan clicking battle
└── README.md
```

---

## Stack

- **HTML5** — semantic, accessible structure
- **Tailwind CSS** (CDN) — utility-first layout and spacing
- **Custom CSS** — design tokens, animations, game wrapper
- **Vanilla JavaScript** — no build step, no frameworks
- **Google Fonts** — Bebas Neue, Lora, Barlow Condensed

---

## Game: Bugbog Kainan

A 30-second 2D clicking battle:

- **Left half** = Player's side — click food items as fast as you can
- **Right half** = AI Bot's side — the bot auto-clicks its food
- Food spawns randomly on each side with different point values
- The AI speeds up over time — click faster!
- Whoever earns more points when the timer hits 0 wins

### Controls
- **Click / Tap** food items on your (left) half to eat them
- Click anywhere to start or restart

---

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository
2. Go to **Settings → Pages**
3. Set source to `main` branch, `/ (root)`
4. Your site will be live at `https://<username>.github.io/<repo>/`

No build step required — all files are static.

---

## Restaurant Concept

**Chibugbog** is a Filipino fast food concept built around the *Boodle Fight* tradition — a communal feast served on banana leaves where everyone eats together with their hands. The name combines *chibog* (street slang for eating) and *bugbog* (all-out effort/competition), capturing the spirit of eating together while fighting for the best pieces.

### Menu Highlights
- Lechon Paksiw Rice Bowl *(Best Seller)*
- Sugpo sa Gata
- Inihaw na Bangus
- Tapsilog Royale
- Kare-Kare Pata
- Adobo Flakes Garlic Rice
- Crispy Bagnet
- Longsilog Hamonado
- Salabat Lemonade
- Buko Pandan Shake *(House Special)*

### Boodle Fight Packages
- **Maliit** (4 pax) — ₱699
- **Katamtaman** (6 pax) — ₱999
- **Malaki** (10 pax) — ₱1,599
