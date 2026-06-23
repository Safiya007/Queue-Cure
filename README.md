# Queue Cure '26 🏥

**Wooble Hackathon · Full Stack Development**  
Built by **Safiya Begam** — B.Tech IT, DSEC

---

## What it solves

76% of India's 1.5 million clinics run on paper tokens and memory. Patients wait 2–3 hours with zero visibility. Queue Cure fixes that — no app install, no server, no database setup required.

---

## Screens

| Screen | File | Purpose |
|--------|------|---------|
| Landing Page | `index.html` | Introduction & navigation |
| Receptionist Dashboard | `receptionist.html` | Add patients, call next, set consult time |
| Patient Waiting Room | `patient.html` | Live queue status, estimated wait, token display |

---

## Features

- **Live sync** — both screens update the instant "Call Next" is clicked (localStorage + storage events)
- **Token management** — auto-incrementing padded tokens (001, 002…)
- **Smart wait estimates** — calculated from avg. consultation time × tokens ahead
- **Animated UI** — particle network background, ring progress, micro-interactions, toast notifications
- **Zero backend** — runs entirely in the browser with no server
- **Cross-tab real-time** — open both screens in different tabs and watch them sync instantly
- **Responsive** — works on mobile and desktop

---

## How to run

1. Download and unzip `queue-cure.zip`
2. Open `index.html` in any modern browser
3. Open `receptionist.html` in Tab 1
4. Open `patient.html` in Tab 2 (same browser, different tab)
5. Add patients on the receptionist screen and watch Tab 2 update live

> No npm install, no build step, no internet required after load (fonts cached).

---

## Tech Stack

- **HTML5 + CSS3** — custom design system, CSS variables, animations
- **Vanilla JavaScript** — no frameworks, clean module pattern
- **localStorage API** — cross-tab state sync via `storage` events
- **Canvas API** — animated particle background
- **Google Fonts** — Space Grotesk + Space Mono

---

## File Structure

```
queue-cure/
├── index.html          # Landing page
├── receptionist.html   # Screen 1: Receptionist view
├── patient.html        # Screen 2: Patient waiting room
├── styles.css          # Complete design system
├── queue-core.js       # Shared state engine + utilities
├── receptionist.js     # Receptionist view logic
├── patient.js          # Patient view logic
└── README.md           # This file
```

---

*Queue Cure '26 — Built for Wooble Hackathon*
