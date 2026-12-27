import { useEffect } from 'react'
import { Terminal as TermIcon } from 'lucide-react'
import ProjectImage from './ProjectImage'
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
          <ProjectImage src={gameplayImage} width={1325} height={745} alt="Daylight view of Alpine Pond, with the low-poly forest, tent, fishing dock, and player at the water." fetchPriority="high" />
        </div>
        <figcaption><span className="figure-index">[01]</span> A quiet afternoon at Alpine Pond</figcaption>
      </figure>

      <section className="command" aria-labelledby="overview">
        <SectionPrompt id="overview" command="cat overview.txt" />
        <div className="command-body">
          <p className="lead">Film ’n Fish is a low-poly fishing game for the browser that I built. Players cast a line, wait for a bite, and play a short reel-in timing game; catches become polaroids in a field journal, and coins buy items at the pond shop.</p>
          <p>The pond cycles through day and night, and players can fish, explore the shoreline, review catches, or sleep at the tent to skip ahead.</p>
        </div>
      </section>

      <section className="command" aria-labelledby="gameplay-and-systems">
        <SectionPrompt id="gameplay-and-systems" command="cat gameplay_and_systems.txt" />
        <div className="command-body">
          <ul className="entries">
            <li><strong>Camera and navigation.</strong> Orbit, first-person, and third-person views support pond navigation, while a compass indicates heading.</li>
            <li><strong>Cast targeting and reeling.</strong> Raycasting targets the water and a trajectory preview supports cast aim and charge; after a bite, players complete a timing minigame to reel in fish, with six species of different rarity.</li>
            <li><strong>Journal and collection.</strong> Canvas-drawn polaroids show each catch's species and size; stickers customize photos, and the journal tracks the species collection.</li>
            <li><strong>Shop, settings, and persistence.</strong> Coins buy fishing items, settings cover graphics, audio, and gameplay, and localStorage saves progress; procedural Web Audio provides sound effects and ambience without audio files.</li>
          </ul>
        </div>
      </section>

      <section className="command" aria-labelledby="implementation">
        <SectionPrompt id="implementation" command="cat implementation.txt" />
        <div className="command-body">
          <p>React manages menus and game state, while Three.js renders the pond; I generate scene geometry in code rather than loading model or texture assets.</p>
          <p>Day/night lighting follows the time cycle, the compass reflects camera direction, and canvas drawing creates the dock-sign texture and catch photos saved with journal entries.</p>
          <div className="build-gallery">
            <figure className="media">
              <div className="photo-frame"><ProjectImage src={journalImage} width={1325} height={745} alt="Field Journal showing the species collection and album tabs beside the pond." loading="lazy" /></div>
              <figcaption><span className="figure-index">[02]</span> Field journal and species collection</figcaption>
            </figure>
            <figure className="media">
              <div className="photo-frame"><ProjectImage src={shopImage} width={1325} height={745} alt="Pond Shop listing fishing items and their coin prices." loading="lazy" /></div>
              <figcaption><span className="figure-index">[03]</span> Items available at the pond shop</figcaption>
            </figure>
            <figure className="media">
              <div className="photo-frame"><ProjectImage src={settingsImage} width={1325} height={745} alt="Options menu with graphics settings for resolution, quality, shadows, antialiasing, and view distance." loading="lazy" /></div>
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
              <p>The cast target and trajectory preview must agree for the line to land where players aim; raycasting targets the water, and the crosshair sets the target in first-person mode.</p>
            </li>
            <li>
              <h3>Reel timing</h3>
              <p>Reeling requires keeping a drifting meter inside a moving zone; the zone narrows for rarer fish and widens with the Bigger Net.</p>
            </li>
            <li>
              <h3>Persistent game state</h3>
              <p>Without persistence, reloads would lose the journal, settings, and coins; localStorage keeps that progress available.</p>
            </li>
            <li>
              <h3>Rendering options</h3>
              <p>View distance, shadows, and antialiasing affect rendering cost; graphics settings let players adjust those costs.</p>
            </li>
          </ul>
        </div>
      </section>

      <section className="command" aria-labelledby="future-work">
        <SectionPrompt id="future-work" command="cat future_work.txt" />
        <div className="command-body">
          <ul className="entries">
            <li>More fish species in the journal.</li>
            <li>Touch controls; the current experience is designed for keyboard and mouse.</li>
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
