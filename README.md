# Kevin Li | Personal Portfolio

A terminal-inspired portfolio for software and hardware projects, experience, and leadership. **Live site:** [kevinli-kl.me](https://kevinli-kl.me/)

## Features

- **Portfolio homepage:** Hero, Personal Projects, Education, Technical Experience, and Leadership sections, with a fixed header and bottom terminal.
- **Project pages:** [Auto-Score](https://kevinli-kl.me/projects/auto-score) and [Film ’n Fish](https://kevinli-kl.me/projects/film-n-fish), linked from their homepage entries. On fine-pointer devices, clicking a content image opens an enlarged view; Escape, the close button, or the backdrop closes it. Touch devices do not open the lightbox.
- **Linked entries:** Desk Tamagotchi links to GitHub; Sustaingineering links to its Software & Electrical Team; UBC Senate links to its membership page, while the Science Subcommittee links to its curriculum page and the Ad Hoc Labour Disruption Preparedness Committee links to its policy PDF; EUS links to its website. These links are on entry titles or subtitles.
- **Interactive terminal:** Commands are `help`, `ls`/`dir`, `cat <file>`, `open <project>`, `about`, `projects`, `download` (`resume` alias), `theme <dark|light>`, `audio <on|off>`, `clear`, `contact`, `whoami`, `ping`, and `game`/`play` (homepage only). `ping` reports the median HTTP latency of four requests to the site's ping endpoint. Tab completes commands; Up/Down navigates command history; `/` or Ctrl/⌘K focuses the input. The output panel can be resized by dragging its handle.
- **Homepage platformer:** Start with the `> ./start-game` hint or the terminal's `game`/`play` command. A pixel cat runs and jumps across one-way platforms formed from page text, collects five coins, and races to the terminal with a speedrun timer and locally saved best time. Mobile touch controls are available. The game and start control are hidden when reduced motion is preferred.
- **Themes and audio:** Dark and light themes, lofi and rain ambient audio, and a separate key-click toggle.
- **Contact and resume:** Download the resume PDF or copy contact details from the page.
- **Responsive layout:** The portfolio and terminal adapt to mobile screens.

## Tech Stack

| Layer | Technology |
| --- | --- |
| UI | React 19, TypeScript |
| Build and development | Vite |
| Styling | Tailwind CSS v4 utilities, custom CSS, and CSS custom properties |
| Icons | Lucide React |
| Routing | Pathname checks in `src/App.tsx`; React Router is not a project dependency |
| Hosting | Vercel |

## Local Development

Install dependencies and start the Vite development server:

```sh
npm install
npm run dev
```

The available package scripts are:

```sh
npm run build    # tsc -b && vite build
npm run preview  # Preview the production build
npm run format   # Format with Oxfmt
```

There is no lint script defined in `package.json`.

## Project Structure

```text
personal-website/
├── public/
│   ├── auto-score-esp32-camera.jpg
│   ├── auto-score-pitch-cover.jpg
│   ├── auto-score-scoreboard-court.jpg
│   ├── auto-score-scoreboard-wiring.jpg
│   ├── custom-icon.svg
│   ├── lofi.mp3
│   ├── ping.txt
│   ├── rain.mp3
│   └── resume.pdf
├── src/
│   ├── App.tsx              # Homepage, pathname routing, theme, and audio
│   ├── AutoScorePage.css    # Project-page and image-lightbox styles
│   ├── AutoScorePage.tsx
│   ├── FilmNFishPage.tsx
│   ├── PortfolioGame.tsx    # Homepage platformer
│   ├── ProjectImage.tsx     # Desktop image lightbox
│   ├── Terminal.tsx         # Terminal UI, commands, and input handling
│   ├── assets/
│   │   ├── cat-sprite.png
│   │   ├── film-n-fish-gameplay.png
│   │   ├── film-n-fish-journal.png
│   │   ├── film-n-fish-settings.png
│   │   └── film-n-fish-shop.png
│   ├── clipboard.ts         # Clipboard helper
│   ├── index.css            # Global styles and theme variables
│   ├── main.tsx             # React entry point
│   └── vite-env.d.ts
├── .gitignore
├── index.html
├── LICENSE
├── package-lock.json
├── package.json
├── tsconfig.json
├── vercel.json              # SPA rewrites for project-page routes
├── vite.config.ts
└── README.md
```

`node_modules/` and `dist/` are generated directories ignored by Git.

## Deployment

The production site is hosted on Vercel at [kevinli-kl.me](https://kevinli-kl.me/). Pushes to `main` trigger deployments through the connected Vercel project. `vercel.json` rewrites `/projects/auto-score` and `/projects/film-n-fish` (with or without a trailing slash) to the app entry point, so both routes work when opened directly or refreshed.

---

## Contact

- GitHub: https://github.com/kevinli808
- LinkedIn: https://www.linkedin.com/in/kevinli-kl/
- Email: kevin.shangkun.li@gmail.com

If you’d like to collaborate or discuss a project, feel free to reach out.
