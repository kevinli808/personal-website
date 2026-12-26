import { useEffect, useState } from 'react'
import { Terminal as TermIcon } from 'lucide-react'
import './AutoScorePage.css'

const PITCH_URL = 'https://www.youtube.com/watch?v=GQ0vinM_pyI'
const PITCH_EMBED_URL = 'https://www.youtube-nocookie.com/embed/GQ0vinM_pyI?autoplay=1'

export default function AutoScorePage() {
  const [pitchPlaying, setPitchPlaying] = useState(false)

  useEffect(() => {
    const previousTitle = document.title
    document.title = 'Auto-Score: The Future of Scorekeeping | Kevin Li'
    return () => { document.title = previousTitle }
  }, [])

  return (
    <article className="auto-score-page">
      <a className="back-link" href={`${import.meta.env.BASE_URL}#projects`}>← back to projects</a>

      <section className="title-block" aria-labelledby="project-title">
        <p className="readme-command">
          <TermIcon size={13} className="shrink-0" aria-hidden />
          <span className="prompt-dollar" aria-hidden="true">$</span>
          <strong>cat auto-score/README.md</strong>
        </p>
        <div className="ascii-rule" aria-hidden="true"><span>+</span><span>+</span></div>
        <div className="title-copy">
          <h1 id="project-title">Auto-Score: The Future of Scorekeeping</h1>
          <div className="readme-summary">
            <p className="project-meta">
              <span className="project-subtitle">Computer vision scoreboard</span>
              <span className="project-date"><time dateTime="2021-09">Sep 2021</time> – <time dateTime="2023-06">Jun 2023</time></span>
            </p>
          </div>
          <dl className="readme-info">
            <dt>stack:</dt>
            <dd>C++ · Python · OpenCV · ESP32‑CAM · Arduino</dd>
            <dt>status:</dt>
            <dd>prototype, revised <time dateTime="2023-06">Jun 2023</time></dd>
            <dt>links:</dt>
            <dd className="readme-links">
              <a href="https://github.com/kevinli808/automaticScoreboard" target="_blank" rel="noreferrer">github <span className="link-arrow" aria-hidden="true">↗</span></a>
              <a href="#pitch">pitch video <span className="link-arrow" aria-hidden="true">↗</span></a>
              <a href="https://projectboard.world/ysc/project/auto-score-the-future-of-scorekeeping" target="_blank" rel="noreferrer">projectboard write-up <span className="link-arrow" aria-hidden="true">↗</span></a>
            </dd>
          </dl>
        </div>
      </section>

      <figure className="project-photo media">
        <div className="photo-frame">
          <img src={`${import.meta.env.BASE_URL}auto-score-scoreboard-court.jpg`} width="2036" height="1145" alt="Orange Auto-Score scoreboard beside a laptop and a wired breadboard on a school gym floor." fetchPriority="high" />
        </div>
        <figcaption><span className="figure-index">[01]</span> Auto-Score prototype on the gym floor</figcaption>
      </figure>
      <figure id="pitch" className="pitch media">
        <div className="pitch-frame">
          {pitchPlaying ? (
            <iframe
              src={PITCH_EMBED_URL}
              title="Auto-Score: The Future of Scorekeeping — 52-second pitch"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              loading="lazy"
            />
          ) : (
            <a
              className="pitch-play"
              href={PITCH_URL}
              aria-label="Play the 52-second Auto-Score pitch"
              onClick={event => {
                if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
                event.preventDefault()
                setPitchPlaying(true)
              }}
            >
              <img src={`${import.meta.env.BASE_URL}auto-score-pitch-cover.jpg`} width="625" height="500" alt="Auto-Score scoreboard prototype and laptop with the project title graphic." loading="lazy" />
              <span className="play-mark" aria-hidden="true">▶</span>
              <span className="runtime" aria-hidden="true">[00:52]</span>
            </a>
          )}
        </div>
        <figcaption>
          <span className="figure-index">[02]</span> Auto-Score pitch · 52 seconds
          <a href={PITCH_URL} target="_blank" rel="noreferrer">Watch on YouTube <span className="link-arrow" aria-hidden="true">↗</span></a>
        </figcaption>
      </figure>

      <section className="command" aria-labelledby="overview">
        <h2 id="overview" className="section-prompt">
          <TermIcon size={13} className="shrink-0" aria-hidden />
          <span className="prompt-dollar" aria-hidden="true">$</span>
          <span className="prompt-command">cat overview.txt</span>
        </h2>
        <div className="command-body">
          <p className="lead">Auto-Score is a semi-automatic scoreboard that aims to provide an affordable and accurate alternative to scorekeeping for lower levels of volleyball.</p>
          <p>Scoreboards inform audiences and help referees until they display the wrong information. At lower levels, undertrained or distracted scorekeepers can interrupt play with scoring errors. Built with commonly found parts and programmed in C++ and Python, Auto-Score detects points, responds to in-game events, and displays everything a standard scoreboard does without a dedicated scorekeeper.</p>
        </div>
      </section>

      <section className="command" aria-labelledby="why">
        <h2 id="why" className="section-prompt">
          <TermIcon size={13} className="shrink-0" aria-hidden />
          <span className="prompt-dollar" aria-hidden="true">$</span>
          <span className="prompt-command">cat why.txt</span>
        </h2>
        <div className="command-body">
          <p>I got the idea during a volleyball game at my school. I was a scorekeeper myself, and I watched other students get bored and distracted mid-game. Student scorekeepers get paid $0–20 per game or earn volunteer hours, and a game lasts about 90 minutes.</p>
          <p>A scoring mistake can pause play for 1–5 minutes. That gives players an unfair chance to regroup and strategize, and it makes lower-level volleyball feel slow. I wanted to make sure students didn't lose interest in the sport because of scorekeeping errors.</p>
        </div>
      </section>

      <section className="command" aria-labelledby="how">
        <h2 id="how" className="section-prompt">
          <TermIcon size={13} className="shrink-0" aria-hidden />
          <span className="prompt-dollar" aria-hidden="true">$</span>
          <span className="prompt-command">cat how_it_works.txt</span>
        </h2>
        <div className="command-body">
          <div className="flow-panel">
            <p className="label">Signal path</p>
            <ol className="signal-flow" aria-label="Capture, track, decide, serial, Arduino, and displays">
              <li aria-label="Capture: ESP32-CAM livestream"><strong>Capture</strong><span>ESP32-CAM</span></li>
              <li aria-label="Track: Python and OpenCV glove tracking"><strong>Track</strong><span>Python/OpenCV</span></li>
              <li aria-label="Decide: point decision"><strong>Decide</strong><span>Point</span></li>
              <li aria-label="Serial"><strong>Serial</strong></li>
              <li aria-label="Arduino UNO"><strong>Arduino</strong><span>UNO</span></li>
              <li aria-label="Displays and buzzer"><strong>Displays</strong><span>+ buzzer</span></li>
            </ol>
          </div>
          <ul className="entries">
            <li><strong>Capture.</strong> A C++ web server on the ESP32-CAM livestreams the referee over Wi-Fi.</li>
            <li><strong>Track.</strong> The referee wears a purple or bright orange glove so skin tones don't trigger detection. A Python colour picker calibrates the glove's HSV values. The Python/OpenCV program isolates the glove, finds its centre, and checks preset zones to decide which side scored. The referee keeps their usual hand gestures.</li>
            <li><strong>Display.</strong> Point decisions travel over serial to an Arduino UNO. Its C++ firmware drives six displays for the timer, home and guest scores, period, and sets won, plus a buzzer. It also reads three physical buttons.</li>
          </ul>
          <h3>Physical controls</h3>
          <ul className="entries">
            <li><strong>Timeout.</strong> The net posts hide the referee's “T” gesture, so a button starts a one-minute countdown.</li>
            <li><strong>Undo.</strong> A button lets the referee correct a scoring mistake.</li>
            <li><strong>First serve.</strong> From behind, a point signal and a serve-clearance gesture look the same. The referee presses this button before the first serve of a set. A 13-second lockout after each point prevents the same ambiguity during play.</li>
          </ul>
          <h3>Match logic</h3>
          <p>The firmware handles set wins at 25+ with a two-point lead, a three-minute between-set countdown, a 60-second timeout countdown, and best-of-three or best-of-five match endings.</p>
        </div>
      </section>

      <section className="command" aria-labelledby="build">
        <h2 id="build" className="section-prompt">
          <TermIcon size={13} className="shrink-0" aria-hidden />
          <span className="prompt-dollar" aria-hidden="true">$</span>
          <span className="prompt-command">cat build.txt</span>
        </h2>
        <div className="command-body">
          <p>I used an ESP32-CAM, an Arduino UNO R3, five TM1637 displays and a single seven-segment display, an active buzzer, three buttons, a breadboard, and jumper wires. The scoreboard sits in a handmade orange housing.</p>
          <ul className="entries">
            <li><strong>C++:</strong> ESP32-CAM livestream and scoreboard control.</li>
            <li><strong>Python:</strong> Colour picker and the main OpenCV detection program.</li>
          </ul>
          <div className="build-gallery">
            <figure className="media">
              <div className="photo-frame"><img src={`${import.meta.env.BASE_URL}auto-score-esp32-camera.jpg`} width="1501" height="1078" alt="ESP32-CAM board connected by jumper wires to an FTDI module and USB cable." loading="lazy" /></div>
              <figcaption><span className="figure-index">[03]</span> ESP32-CAM with FTDI module</figcaption>
            </figure>
            <figure className="media">
              <div className="photo-frame"><img src={`${import.meta.env.BASE_URL}auto-score-scoreboard-wiring.jpg`} width="960" height="1518" alt="Annotated scoreboard wiring showing the displays, buttons, breadboard, buzzer, and Arduino." loading="lazy" /></div>
              <figcaption><span className="figure-index">[04]</span> Scoreboard wiring and displays</figcaption>
            </figure>
          </div>
          <a className="inline-link" href="https://github.com/kevinli808/automaticScoreboard/tree/main/Background%20and%20Build%20Process" target="_blank" rel="noreferrer">Read the build notes <span className="link-arrow" aria-hidden="true">↗</span></a>
        </div>
      </section>

      <section className="command" aria-labelledby="challenges">
        <h2 id="challenges" className="section-prompt">
          <TermIcon size={13} className="shrink-0" aria-hidden />
          <span className="prompt-dollar" aria-hidden="true">$</span>
          <span className="prompt-command">cat challenges.txt</span>
        </h2>
        <div className="command-body">
          <ul className="entries challenges">
            <li><h3>Phantom points</h3><p>My Python loop sent thousands of score bytes for one signal, creating thousands of phantom points. Adding <code>sleep()</code> froze the livestream on the signalling frame and retriggered detection indefinitely. I switched to a last-action flag that a threading timer clears after 13 seconds.</p></li>
            <li><h3>Blocked countdown</h3><p>Arduino's <code>delay()</code> froze the TM1637 countdown display. I replaced it with a loop that decrements the display every second during the 180-second set break and the 60-second timeout.</p></li>
            <li><h3>First-serve ambiguity</h3><p>The program read the first serve as a point because its timing is unpredictable. I added a physical first-serve button so the referee could signal it directly.</p></li>
          </ul>
          <a className="inline-link" href="https://github.com/kevinli808/automaticScoreboard/tree/main/Background%20and%20Build%20Process" target="_blank" rel="noreferrer">Read the engineering write-ups <span className="link-arrow" aria-hidden="true">↗</span></a>
        </div>
      </section>

      <section className="command" aria-labelledby="next">
        <h2 id="next" className="section-prompt">
          <TermIcon size={13} className="shrink-0" aria-hidden />
          <span className="prompt-dollar" aria-hidden="true">$</span>
          <span className="prompt-command">cat whats_next.txt</span>
        </h2>
        <div className="command-body">
          <ul className="entries">
            <li>Adapt Auto-Score to other sports.</li>
            <li>Make a permanent installation mounted to the ceiling, wall, or floor.</li>
            <li>Use machine learning to remove manual glove calibration.</li>
            <li>Build a full-size scoreboard.</li>
          </ul>
          <blockquote>“perhaps one day, Auto-Score will find its way into the ceilings of high school gyms and the walls of local volleyball courts.”</blockquote>
        </div>
      </section>

      <section className="command" aria-labelledby="links">
        <h2 id="links" className="section-prompt">
          <TermIcon size={13} className="shrink-0" aria-hidden />
          <span className="prompt-dollar" aria-hidden="true">$</span>
          <span className="prompt-command">cat links.txt</span>
        </h2>
        <div className="command-body">
          <ul className="resource-links">
            <li><a href="https://github.com/kevinli808/automaticScoreboard" target="_blank" rel="noreferrer"><span>GitHub repository</span><span className="link-arrow" aria-hidden="true">↗</span></a></li>
            <li><a href="https://github.com/kevinli808/automaticScoreboard/tree/main/Background%20and%20Build%20Process" target="_blank" rel="noreferrer"><span>Background and build write-ups</span><span className="link-arrow" aria-hidden="true">↗</span></a></li>
            <li><a href={PITCH_URL} target="_blank" rel="noreferrer"><span>YouTube pitch · 52s</span><span className="link-arrow" aria-hidden="true">↗</span></a></li>
            <li><a href="https://projectboard.world/ysc/project/auto-score-the-future-of-scorekeeping" target="_blank" rel="noreferrer"><span>ProjectBoard / Youth Science Canada</span><span className="link-arrow" aria-hidden="true">↗</span></a></li>
          </ul>
        </div>
      </section>
      <a className="back-link end-link" href={`${import.meta.env.BASE_URL}#projects`}>← back to projects</a>
    </article>
  )
}
