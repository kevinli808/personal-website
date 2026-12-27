import { useEffect } from 'react'
import { Terminal as TermIcon } from 'lucide-react'
import gameplayImage from './assets/film-n-fish-gameplay.png'
import journalImage from './assets/film-n-fish-journal.png'
import shopImage from './assets/film-n-fish-shop.png'
import settingsImage from './assets/film-n-fish-settings.png'
import './AutoScorePage.css'

const GAME_URL = 'https://filmnfish.app'
const REPOSITORY_URL = 'https://github.com/kevinli808/Film-n-Fish'

function SectionPrompt({ id, command }: { id: string; command: string }) {
  return (
    <h2 id={id} className="section-prompt">
      <TermIcon size={13} className="shrink-0" aria-hidden />
      <span className="prompt-dollar" aria-hidden="true">$</span>
      <span className="prompt-command">{command}</span>
    </h2>
  )
}

export default function FilmNFishPage() {
  useEffect(() => {
    const previousTitle = document.title
    document.title = "Film ’n Fish | Kevin Li"
    return () => { document.title = previousTitle }
  }, [])

  return (
    <article className="auto-score-page">
      <a className="back-link" href={`${import.meta.env.BASE_URL}#projects`}>← back to projects</a>

      <section className="title-block" aria-labelledby="project-title">
        <p className="readme-command">
          <TermIcon size={13} className="shrink-0" aria-hidden />
          <span className="prompt-dollar" aria-hidden="true">$</span>
          <strong>cat film-n-fish/README.md</strong>
        </p>
        <div className="ascii-rule" aria-hidden="true"><span>+</span><span>+</span></div>
        <div className="title-copy">
          <h1 id="project-title">Film ’n Fish</h1>
          <div className="readme-summary">
            <p className="project-meta">
              <span className="project-subtitle">3D fishing game</span>
              <span className="project-date">Ongoing</span>
            </p>
          </div>
          <dl className="readme-info">
            <dt>stack:</dt>
            <dd>React · TypeScript · Three.js · Vite · Tailwind</dd>
            <dt>status:</dt>
            <dd>live at <a href={GAME_URL} target="_blank" rel="noreferrer">filmnfish.app <span className="link-arrow" aria-hidden="true">↗</span></a></dd>
            <dt>links:</dt>
            <dd className="readme-links">
              <a href={GAME_URL} target="_blank" rel="noreferrer">play the game <span className="link-arrow" aria-hidden="true">↗</span></a>
              <a href={REPOSITORY_URL} target="_blank" rel="noreferrer">github <span className="link-arrow" aria-hidden="true">↗</span></a>
            </dd>
          </dl>
        </div>
      </section>

      <figure className="project-photo media">
        <div className="photo-frame">
          <img src={gameplayImage} width="1325" height="745" alt="Daylight view of Alpine Pond, with the low-poly forest, tent, fishing dock, and player at the water." fetchPriority="high" />
        </div>
        <figcaption><span className="figure-index">[01]</span> A quiet afternoon at Alpine Pond</figcaption>
      </figure>

      <section className="command" aria-labelledby="overview">
        <SectionPrompt id="overview" command="cat overview.txt" />
        <div className="command-body">
          <p className="lead">Film ’n Fish is a low-poly fishing game I built for the browser. I cast a line, wait for a bite, and then play a short reel-in timing game. Catches become polaroids in a field journal, and coins can be spent in the pond shop.</p>
          <p>The pond changes through the day and night. I can fish, explore the shoreline, collect catches in the journal, or take a break at the tent and skip ahead to another time of day.</p>
        </div>
      </section>

      <section className="command" aria-labelledby="gameplay-and-systems">
        <SectionPrompt id="gameplay-and-systems" command="cat gameplay_and_systems.txt" />
        <div className="command-body">
          <ul className="entries">
            <li><strong>Camera and navigation.</strong> I move around the pond using orbit, first-person, or third-person camera views; a compass shows my heading.</li>
            <li><strong>Cast targeting and reeling.</strong> I use raycasting to target the water and a trajectory preview to aim and charge a cast. After a bite, I play a timing minigame to reel in the fish; the six species have different rarity levels.</li>
            <li><strong>Journal and collection.</strong> I turn each catch into a canvas-drawn polaroid showing its species and size. I can add stickers to photos and browse the species collection.</li>
            <li><strong>Shop, settings, and time.</strong> I spend coins on fishing items, adjust graphics, audio, and gameplay settings, and sleep at the tent to skip time.</li>
            <li><strong>Persistence and audio.</strong> I save progress in localStorage and use procedural Web Audio for sound effects and ambience; there are no audio files.</li>
          </ul>
        </div>
      </section>

      <section className="command" aria-labelledby="implementation">
        <SectionPrompt id="implementation" command="cat implementation.txt" />
        <div className="command-body">
          <p>I use React for the menus and game state and Three.js to render the pond. I generate the scene geometry in code rather than loading model or texture assets. I tie the lighting to the time of day, and the compass reflects the camera direction.</p>
          <p>I draw the dock-sign texture and each catch photo on a canvas, then save each photo with the journal entry.</p>
          <div className="build-gallery">
            <figure className="media">
              <div className="photo-frame"><img src={journalImage} width="1325" height="745" alt="Field Journal showing the species collection and album tabs beside the pond." loading="lazy" /></div>
              <figcaption><span className="figure-index">[02]</span> Field journal and species collection</figcaption>
            </figure>
            <figure className="media">
              <div className="photo-frame"><img src={shopImage} width="1325" height="745" alt="Pond Shop listing fishing items and their coin prices." loading="lazy" /></div>
              <figcaption><span className="figure-index">[03]</span> Items available at the pond shop</figcaption>
            </figure>
            <figure className="media">
              <div className="photo-frame"><img src={settingsImage} width="1325" height="745" alt="Options menu with graphics settings for resolution, quality, shadows, antialiasing, and view distance." loading="lazy" /></div>
              <figcaption><span className="figure-index">[04]</span> Graphics settings and rendering controls</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="command" aria-labelledby="challenges">
        <SectionPrompt id="challenges" command="cat challenges.txt" />
        <div className="command-body">
          <ul className="entries challenges">
            <li>
              <h3>Cast targeting</h3>
              <p>The cast target and trajectory preview need to agree for the line to land where I aimed. I use raycasting to target the water; in first-person mode, the crosshair is the target.</p>
            </li>
            <li>
              <h3>Reel timing</h3>
              <p>Keeping a drifting meter inside a moving zone is the reeling challenge. I vary the difficulty by narrowing the zone for rarer fish; the Bigger Net widens it.</p>
            </li>
            <li>
              <h3>Persistent game state</h3>
              <p>I save the journal, settings, and coins in localStorage so catches and related progress remain available after a reload.</p>
            </li>
            <li>
              <h3>Rendering options</h3>
              <p>View distance, shadows, and antialiasing affect rendering cost. I expose them as graphics settings so players can adjust those costs.</p>
            </li>
          </ul>
        </div>
      </section>

      <section className="command" aria-labelledby="future-work">
        <SectionPrompt id="future-work" command="cat future_work.txt" />
        <div className="command-body">
          <ul className="entries">
            <li>I could add more fish species to the journal.</li>
            <li>I could design touch controls; the current experience is built around a keyboard and mouse.</li>
          </ul>
        </div>
      </section>

      <section className="command" aria-labelledby="project-links">
        <SectionPrompt id="project-links" command="cat project_links.txt" />
        <div className="command-body">
          <ul className="resource-links">
            <li><a href={GAME_URL} target="_blank" rel="noreferrer"><span>Play Film ’n Fish</span><span className="link-arrow" aria-hidden="true">↗</span></a></li>
            <li><a href={REPOSITORY_URL} target="_blank" rel="noreferrer"><span>GitHub repository</span><span className="link-arrow" aria-hidden="true">↗</span></a></li>
          </ul>
        </div>
      </section>

      <a className="back-link end-link" href={`${import.meta.env.BASE_URL}#projects`}>← back to projects</a>
    </article>
  )
}
