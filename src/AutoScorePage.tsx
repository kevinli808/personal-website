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
          <p className="lead">I built Auto-Score as a semi-automatic scoreboard intended to provide a more affordable and accurate scorekeeping option for lower-level volleyball.</p>
          <p>I use a camera and computer vision to detect the referee's signals, then send point decisions to the scoreboard. The display shows the timer, home and guest scores, period, and sets won without requiring a dedicated scorekeeper.</p>
        </div>
      </section>

      <section className="command" aria-labelledby="problem">
        <h2 id="problem" className="section-prompt">
          <TermIcon size={13} className="shrink-0" aria-hidden />
          <span className="prompt-dollar" aria-hidden="true">$</span>
          <span className="prompt-command">cat problem.txt</span>
        </h2>
        <div className="command-body">
          <p>At lower levels, student scorekeepers may be undertrained or distracted. An incorrect score can confuse people following the match and pause play for 1–5 minutes, giving players time to regroup and strategize.</p>
          <p>Student scorekeepers may be paid $0–20 per game or earn volunteer hours, and a game lasts about 90 minutes. I built Auto-Score to reduce these errors and interruptions without requiring a dedicated scorekeeper.</p>
        </div>
      </section>

      <section className="command" aria-labelledby="system-design">
        <h2 id="system-design" className="section-prompt">
          <TermIcon size={13} className="shrink-0" aria-hidden />
          <span className="prompt-dollar" aria-hidden="true">$</span>
          <span className="prompt-command">cat system_design.txt</span>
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
            <li><strong>Capture.</strong> I use a C++ web server on the ESP32-CAM to stream the referee over Wi-Fi.</li>
            <li><strong>Tracking.</strong> I use a purple or bright orange glove to distinguish the referee's hand from skin tones. I calibrate its HSV values with a Python colour picker; Python/OpenCV isolates the glove, finds its centre, and checks preset zones to identify the scoring side while preserving the referee's usual gestures.</li>
            <li><strong>Display.</strong> I send point decisions over serial to an Arduino UNO. Its C++ firmware drives six displays for the timer, home and guest scores, period, and sets won, plus a buzzer, and reads three physical buttons.</li>
          </ul>
          <h3>Physical controls</h3>
          <ul className="entries">
            <li><strong>Timeout.</strong> Net posts hide the referee's “T” gesture, so I added a button for the one-minute countdown.</li>
            <li><strong>Undo.</strong> I added a button for correcting a scoring mistake.</li>
            <li><strong>First serve.</strong> From behind, the first-serve gesture can look like a point signal. I added a button to mark the first serve of each set; a 13-second lockout after each point prevents the same ambiguity during play.</li>
          </ul>
          <h3>Match logic</h3>
          <p>I programmed set wins at 25 or more with a two-point lead, a three-minute between-set countdown, a 60-second timeout countdown, and best-of-three or best-of-five match endings.</p>
        </div>
      </section>

      <section className="command" aria-labelledby="implementation">
        <h2 id="implementation" className="section-prompt">
          <TermIcon size={13} className="shrink-0" aria-hidden />
          <span className="prompt-dollar" aria-hidden="true">$</span>
          <span className="prompt-command">cat implementation.txt</span>
        </h2>
        <div className="command-body">
          <p>I built the prototype with an ESP32-CAM, an Arduino UNO R3, five TM1637 displays, one seven-segment display, an active buzzer, three buttons, a breadboard, and jumper wires, then housed the scoreboard in a handmade orange enclosure.</p>
          <ul className="entries">
            <li><strong>C++:</strong> I wrote the ESP32-CAM web server and Arduino UNO scoreboard firmware.</li>
            <li><strong>Python:</strong> I used Python for glove colour calibration and OpenCV detection.</li>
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

      <section className="command" aria-labelledby="future-work">
        <h2 id="future-work" className="section-prompt">
          <TermIcon size={13} className="shrink-0" aria-hidden />
          <span className="prompt-dollar" aria-hidden="true">$</span>
          <span className="prompt-command">cat future_work.txt</span>
        </h2>
        <div className="command-body">
          <ul className="entries">
            <li>I could adapt Auto-Score to other sports.</li>
            <li>I could test a permanent ceiling, wall, or floor mount.</li>
            <li>I could evaluate machine learning as an alternative to manual glove calibration.</li>
            <li>I could build a full-size scoreboard.</li>
          </ul>
          <blockquote>That was the longer-term context I had in mind: school gyms and local volleyball courts.</blockquote>
        </div>
      </section>

      <section className="command" aria-labelledby="project-links">
        <h2 id="project-links" className="section-prompt">
          <TermIcon size={13} className="shrink-0" aria-hidden />
          <span className="prompt-dollar" aria-hidden="true">$</span>
          <span className="prompt-command">cat project_links.txt</span>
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
