import { useState, useRef, useEffect, useCallback } from 'react'
import { copyTextToClipboard } from './clipboard'

export type ThemeName = 'light' | 'dark'

interface Props {
  headerHeight: number
  onTheme: (t: ThemeName) => void
  audioPlaying: boolean
  onAudioToggle: () => void
  onGameToggle?: () => 'started' | 'stopped' | 'reduced-motion' | 'unavailable'
  onKeyClick: () => void
}

type LineType = 'cmd' | 'out' | 'err'
interface Line { id: number; type: LineType; text: string }

// Autocomplete candidates for the terminal command line.
const COMPLETIONS = [
  'ls', 'dir', 'help', 'clear', 'about', 'projects', 'contact', 'whoami', 'game', 'play', 'ping',
  'download', 'resume',
  'cat 01_personal_projects.txt', 'cat 02_education.txt',
  'cat 03_technical_experience.txt',
  'cat 04_leadership_and_extracurricular_activities.txt', 'cat resume.pdf',
  'cat 01_education.txt', 'cat 02_personal_projects.txt',
  'cat 02_technical_experience.txt', 'cat 02_research_and_experience.txt',
  'cat 03_leadership_and_extracurricular_activities.txt', 'cat 03_personal_projects.txt',
  'cat 04_personal_projects.txt',
  'theme dark', 'theme light',
  'audio on', 'audio off',
  'open auto-score', 'open desk-tamagotchi', 'open film-n-fish',
]

// Maps shorthand file names to the page sections they should scroll into view.
const SECTION_MAP = new Map<string, string>([
  ['01_personal_projects.txt', 'projects'], ['01', 'projects'],
  ['02_education.txt', 'education'], ['02', 'education'],
  ['01_education.txt', 'education'], ['edu', 'education'], ['education', 'education'],
  ['02_personal_projects.txt', 'projects'],
  ['03_technical_experience.txt', 'technical-experience'], ['03', 'technical-experience'],
  ['02_technical_experience.txt', 'technical-experience'],
  ['02_research_and_experience.txt', 'technical-experience'], ['02_experience.txt', 'technical-experience'],
  ['04_leadership_and_extracurricular_activities.txt', 'leadership'], ['04', 'leadership'],
  ['03_leadership_and_extracurricular_activities.txt', 'leadership'],
  ['04_personal_projects.txt', 'projects'], ['03_personal_projects.txt', 'projects'],
  ['03_projects.txt', 'projects'],
  ['exp', 'technical-experience'], ['experience', 'technical-experience'],
  ['leadership', 'leadership'], ['proj', 'projects'], ['projects', 'projects'],
  ['about', 'about'],
])

// External project links used by the open <project> shell command.
const PROJECT_URLS = new Map<string, string>([
  ['auto-score', 'https://github.com/kevinli808/automaticScoreboard'],
  ['desk-tamagotchi', 'https://github.com/kevinli808/Desk-Tamagotchi'],
  ['film-n-fish', 'https://github.com/kevinli808/Film-n-Fish'],
])

const INPUT_ROW_H = 44
const MIN_OUT_H   = 0
const MAX_OUT_H   = 500
const MOBILE_FOCUS_OUT_H = 144
const HELP_WIDTH = 45
interface HelpRow { text: string; small?: boolean; framed?: boolean; keepWhole?: boolean }
const HELP_TEXT = [
  { text: 'help                  Show help' },
  { text: 'ls / dir              List files' },
  { text: 'cat <file>            Open section/resume' },
  { text: 'Valid files:', small: true },
  { text: ' 01_personal_projects.txt', small: true, keepWhole: true },
  { text: ' 02_education.txt', small: true, keepWhole: true },
  { text: ' 03_technical_experience.txt', small: true, keepWhole: true },
  { text: ' 04_leadership_and_extracurricular_activities.txt', small: true, keepWhole: true },
  { text: ' resume.pdf', small: true, keepWhole: true },
  { text: 'Aliases: legacy filenames work', small: true },
  { text: 'open <project>        Open project repo' },
  { text: 'Valid projects:', small: true },
  { text: '  auto-score, desk-tamagotchi, film-n-fish', small: true, keepWhole: true },
  { text: 'about                 Scroll to hero' },
  { text: 'projects              Scroll to projects' },
  { text: 'download              Open resume.pdf' },
  { text: 'theme <t>             Dark | Light' },
  { text: 'audio <on|off>        Toggle audio' },
  { text: 'clear                 Clear terminal' },
  { text: 'contact               Copy email' },
  { text: 'whoami                Show user identity' },
  { text: 'ping                  Measure HTTP latency' },
]
const wrapHelpLine = (text: string): string[] => {
  const lines: string[] = []
  while (text.length > HELP_WIDTH) {
    const space = text.lastIndexOf(' ', HELP_WIDTH)
    const split = space >= HELP_WIDTH / 2 ? space : HELP_WIDTH
    lines.push(text.slice(0, split).trimEnd())
    text = text.slice(split).trimStart()
  }
  lines.push(text)
  return lines
}
const frameHelpLine = (text: string, small = false): HelpRow => ({
  text: `│ ${text.padEnd(HELP_WIDTH)} │`,
  small,
  framed: true,
})
const HELP_TOP_LINE = `┌${'─'.repeat(HELP_WIDTH + 2)}┐`
const HELP_BOTTOM_LINE = `└${'─'.repeat(HELP_WIDTH + 2)}┘`
const HELP_BOX: HelpRow[] = [
  { text: HELP_TOP_LINE, framed: true },
  ...HELP_TEXT.flatMap(({ text, small, keepWhole }) =>
    (keepWhole ? [text] : wrapHelpLine(text)).map(line => frameHelpLine(line, small))
  ),
  { text: HELP_BOTTOM_LINE, framed: true },
]
const GAME_HELP_LINE = frameHelpLine('game / play  Start or stop game')
const HELP_FRAMED_LINES = new Set([...HELP_BOX.map(row => row.text), GAME_HELP_LINE.text])
const HELP_SMALL_LINES = new Set(HELP_BOX.filter(row => row.small).map(row => row.text))

const PING_TIMEOUT_MS = 3000
let pingRequestId = 0

async function measurePingRequest(): Promise<number> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), PING_TIMEOUT_MS)
  const url = new URL(`${import.meta.env.BASE_URL}ping.txt`, window.location.href)
  url.searchParams.set('request', `${Date.now()}-${pingRequestId++}`)
  const start = performance.now()

  try {
    const response = await fetch(url, { cache: 'no-store', signal: controller.signal })
    const body = await response.text()
    if (!response.ok) throw new Error(`HTTP request failed with status ${response.status}.`)
    if (body.trim() !== 'pong') throw new Error('Unexpected response from the ping endpoint.')
    return performance.now() - start
  } catch (error) {
    if (controller.signal.aborted) throw new Error('Request timed out after 3 seconds.')
    if (error instanceof TypeError) throw new Error('Could not reach kevinli-kl.me.')
    throw error
  } finally {
    window.clearTimeout(timeout)
  }
}

export function Terminal({ headerHeight, onTheme, audioPlaying, onAudioToggle, onGameToggle, onKeyClick }: Props) {
  const [input, setInput]           = useState('')
  const [isFocused, setIsFocused]   = useState(false)
  const [lines, setLines]           = useState<Line[]>([])
  const [cmdHistory, setCmdHistory] = useState<string[]>([])
  const [histIdx, setHistIdx]       = useState(-1)
  const [savedInput, setSavedInput] = useState('')
  const [outputH, setOutputH]       = useState(MIN_OUT_H)
  const [isMobile, setIsMobile]     = useState(false)
  const [keyboardInset, setKeyboardInset] = useState(0)

  const inputRef  = useRef<HTMLInputElement>(null)
  const outputRef = useRef<HTMLDivElement>(null)
  const uid       = useRef(0)

  const dragging      = useRef(false)
  const dragStartY    = useRef(0)
  const dragStartH    = useRef(0)

  const tc = {
    bg: 'var(--terminal-bg)',
    border: 'var(--border)',
    fg: 'var(--fg)',
    prompt: 'var(--fg-muted)',
    cursor: 'var(--cursor-color)',
    handle: 'var(--terminal-handle)',
    hint: 'var(--fg-dim)',
    cmd: 'var(--terminal-command)',
    out: 'var(--terminal-output)',
    err: 'var(--err)',
  }

  // Output helpers append terminal lines and keep the log scrolled to the newest entry.
  const push = useCallback((texts: string[], type: LineType = 'out') => {
    setLines(prev =>
      [...prev, ...texts.map(text => ({ id: uid.current++, type, text }))].slice(-80)
    )
    setOutputH(h => (h === MIN_OUT_H ? 140 : h))
    requestAnimationFrame(() => {
      if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight
    })
  }, [])

  const scrollTo = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId)
    if (!el) return
    const offset = el.getBoundingClientRect().top + window.scrollY - headerHeight - 20
    window.scrollTo({
      top: Math.max(0, offset),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    })
  }, [headerHeight])

  // Dragging the terminal body resizes the output panel while preserving the fixed shell layout.
  const onDragStart = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    dragging.current   = true
    dragStartY.current = e.clientY
    dragStartH.current = outputH
    document.body.style.cursor    = 'ns-resize'
    document.body.style.userSelect = 'none'
  }, [outputH])

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragging.current) return
      const delta = dragStartY.current - e.clientY
      setOutputH(Math.min(MAX_OUT_H, Math.max(MIN_OUT_H, dragStartH.current + delta)))
    }
    const onUp = () => {
      if (!dragging.current) return
      dragging.current = false
      document.body.style.cursor    = ''
      document.body.style.userSelect = ''
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup',   onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup',   onUp)
    }
  }, [])

  // Mobile devices need a coarse-pointer check so the terminal can react to touch while
  // keeping the desktop drag behavior intact.
  useEffect(() => {
    const media = window.matchMedia('(pointer: coarse)')
    const syncMobile = () => setIsMobile(media.matches)
    syncMobile()
    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', syncMobile)
      return () => media.removeEventListener('change', syncMobile)
    }
    media.addListener(syncMobile)
    return () => media.removeListener(syncMobile)
  }, [])

  // When the on-screen keyboard opens on mobile, the viewport shrinks and the fixed terminal
  // can be pushed behind the keyboard. Lift the shell up by the current keyboard inset so the
  // input stays reachable without changing desktop layout.
  useEffect(() => {
    if (!isMobile || typeof window === 'undefined') return
    const viewport = window.visualViewport
    if (!viewport) return

    const syncViewport = () => {
      const inset = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
      setKeyboardInset(inset)
    }

    syncViewport()
    viewport.addEventListener('resize', syncViewport)
    viewport.addEventListener('scroll', syncViewport)
    return () => {
      viewport.removeEventListener('resize', syncViewport)
      viewport.removeEventListener('scroll', syncViewport)
    }
  }, [isMobile])

  // Command router turns shell-style input into the portfolio navigation and UI actions.
  const exec = useCallback((raw: string) => {
    const cmd = raw.trim()
    if (!cmd) return
    setCmdHistory(h => [cmd, ...h.filter(c => c !== cmd)].slice(0, 100))
    setHistIdx(-1); setSavedInput('')
    push([`visitor@kevinli:~ $ ${cmd}`], 'cmd')

    const parts = cmd.split(/\s+/)
    const verb  = parts[0].toLowerCase()
    const arg   = parts.slice(1).join(' ').toLowerCase().trim()

    switch (verb) {
      case 'ls':
      case 'dir':
        push([
          '01_personal_projects.txt',
          '02_education.txt',
          '03_technical_experience.txt',
          '04_leadership_and_extracurricular_activities.txt',
          'resume.pdf',
        ])
        break

      case 'cat': {
        if (!arg) {
          push([
            'Usage: cat <file>. Valid files:',
            '01_personal_projects.txt, 02_education.txt,',
            '03_technical_experience.txt,',
            '04_leadership_and_extracurricular_activities.txt, resume.pdf',
            'Legacy aliases: 02_research_and_experience.txt, 03_personal_projects.txt',
          ], 'err')
          break
        }
        if (arg === 'resume.pdf') {
          push(['↓ Opening resume.pdf…'])
          window.open(`${import.meta.env.BASE_URL}resume.pdf`, '_blank', 'noopener,noreferrer')
          break
        }
        const sectionId = SECTION_MAP.get(arg)
        if (sectionId) { push([`→ Scrolling to ${sectionId}…`]); scrollTo(sectionId) }
        else push(['cat: file not found. Use "help" to see valid files.'], 'err')
        break
      }

      case 'open': {
        const slug = arg.replace(/\s+/g, '-')
        const url  = PROJECT_URLS.get(slug)
        if (url) { window.open(url, '_blank', 'noopener,noreferrer'); push([`Opening ${url}…`]) }
        else push(['open: project not found. Options: auto-score, desk-tamagotchi, film-n-fish'], 'err')
        break
      }

      case 'download':
      case 'resume':
        push(['↓ Opening resume.pdf…'])
        window.open(`${import.meta.env.BASE_URL}resume.pdf`, '_blank', 'noopener,noreferrer')
        break

      case 'theme': {
        const valid: ThemeName[] = ['dark', 'light']
        if (valid.includes(arg as ThemeName)) { onTheme(arg as ThemeName); push([`Theme → ${arg}`]) }
        else push([`theme: "${arg}" not recognised. Options: dark, light`], 'err')
        break
      }

      case 'audio':
        if (arg === 'on' || arg === 'off') {
          if ((arg === 'on') !== audioPlaying) onAudioToggle()
          push([`Audio ${arg}`])
        } else push(['Usage: audio <on|off>'], 'err')
        break

      case 'clear':
        setLines([]); setOutputH(MIN_OUT_H); return

      case 'help':
        push((onGameToggle
          ? [...HELP_BOX.slice(0, -1), GAME_HELP_LINE, HELP_BOX[HELP_BOX.length - 1]]
          : HELP_BOX).map(row => row.text))
        break

      case 'game':
      case 'play': {
        if (!onGameToggle) {
          push(['The game is only available on the homepage.'], 'err')
          break
        }
        const result = onGameToggle()
        const message = result === 'started' ? 'Game started. Collect 5 coins and reach the terminal.'
          : result === 'stopped' ? 'Game stopped.'
            : result === 'reduced-motion' ? 'Game disabled by reduced motion.'
              : 'Game is only available on the homepage.'
        push([message], result === 'unavailable' ? 'err' : 'out')
        break
      }

      case 'about':
        push(['→ Scrolling to about…'])
        scrollTo('about')
        break

      case 'projects':
        push(['→ Scrolling to projects…'])
        scrollTo('projects')
        break

      case 'contact': {
        const email = 'kevin.shangkun.li@gmail.com'
        void copyTextToClipboard(email)
          .then(() => push([`✓ Copied: ${email}`]))
          .catch(error => push([`contact: ${error instanceof Error ? error.message : 'Clipboard access failed.'}`], 'err'))
        break
      }

      case 'whoami':
        push(['visitor@kevinli-kl.me (Guest User)'])
        break

      case 'ping': {
        if (arg && arg !== 'kevinli-kl.me') {
          push(['Only kevinli-kl.me can be pinged from the browser (CORS blocks arbitrary hosts).'], 'err')
          break
        }
        push(['pinging kevinli-kl.me...'])
        void (async () => {
          try {
            await measurePingRequest()
            const timings: number[] = []
            for (let i = 0; i < 4; i++) timings.push(await measurePingRequest())
            timings.sort((a, b) => a - b)
            const median = (timings[1] + timings[2]) / 2
            push([`pong! latency: ${Math.round(median)}ms (median of 4)`])
          } catch (error) {
            if (error instanceof Error) push([`ping failed: ${error.message}`], 'err')
            else throw error
          }
        })()
        break
      }

      default:
        push([`Command not recognized: "${cmd}". Type "help" for available commands.`], 'err')
    }
  }, [push, scrollTo, onTheme, audioPlaying, onAudioToggle, onGameToggle])

  // Global shortcuts keep the terminal keyboard-first. Slash or Ctrl/Cmd+K focuses the input.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (document.activeElement as HTMLElement)?.tagName ?? ''
      if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(tag)) {
        e.preventDefault(); inputRef.current?.focus()
      }
      if (e.key === 'k' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault(); inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  // Keyboard handling covers autocomplete, history traversal, and command submission.
  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault()
      e.stopPropagation()
      const v = input.toLowerCase().trimStart()
      if (!v) return
      const completions = onGameToggle ? COMPLETIONS : COMPLETIONS.filter(c => c !== 'game' && c !== 'play')
      const match = completions.find(c => c.startsWith(v) && c !== v)
      if (match) {
        setInput(match)
        requestAnimationFrame(() => {
          const el = inputRef.current
          if (el) { el.selectionStart = el.selectionEnd = el.value.length }
        })
      }
      return
    }

    if (!e.ctrlKey && !e.metaKey && !e.altKey) onKeyClick()

    if (e.key === 'Enter') { const v = input; setInput(''); exec(v); return }

    if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (!cmdHistory.length) return
      if (histIdx === -1) setSavedInput(input)
      const next = histIdx === -1 ? 0 : Math.min(histIdx + 1, cmdHistory.length - 1)
      setHistIdx(next); setInput(cmdHistory[next]); return
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (histIdx <= 0) { setHistIdx(-1); setInput(savedInput); return }
      const next = histIdx - 1; setHistIdx(next); setInput(cmdHistory[next])
    }
  }

  const lineColor = (type: LineType) =>
    type === 'err' ? tc.err : type === 'cmd' ? tc.cmd : tc.out

  const showOutput = outputH > 0
  const showKeyboardFill = isMobile && keyboardInset > 0

  return (
    <div
      data-game-floor
      style={{
        position: 'fixed',
        bottom: isMobile ? keyboardInset : 0,
        left: 0, right: 0,
        zIndex: 60,
        display: 'flex',
        flexDirection: 'column',
        background: tc.bg,
        borderTop: `1px solid ${tc.border}`,
        fontFamily: "'JetBrains Mono', monospace",
      }}
    >
      {/* ── Drag handle ── */}
      <div
        onPointerDown={onDragStart}
        className="terminal-drag-handle"
        style={{
          flexShrink: 0,
          cursor: 'ns-resize',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          touchAction: 'none',
        }}
        title="Drag to resize"
      >
        <div style={{ width: 28, height: 2, background: tc.handle, borderRadius: 1 }} />
      </div>

      {/* ── Output panel ── */}
      {showOutput && (
        <div
          ref={outputRef}
          role="log"
          aria-live="polite"
          style={{
            flexShrink: 0,
            height: outputH,
            overflowY: 'auto',
            overflowX: 'hidden',
            padding: '2px 16px 4px',
          }}
        >
          {lines.map(l => {
            const framedHelp = HELP_FRAMED_LINES.has(l.text)
            const smallHelp = HELP_SMALL_LINES.has(l.text)
            const topHelp = l.text === HELP_TOP_LINE
            const bottomHelp = l.text === HELP_BOTTOM_LINE
            return (
              <div key={l.id} style={{
                color: lineColor(l.type),
                fontSize: '11px',
                lineHeight: '1.55',
                whiteSpace: framedHelp ? 'pre' : 'pre-wrap',
                overflowWrap: framedHelp ? 'normal' : 'anywhere',
                width: framedHelp ? `${HELP_WIDTH + 4}ch` : undefined,
                maxWidth: framedHelp ? '100%' : undefined,
                boxSizing: framedHelp ? 'border-box' : undefined,
                display: framedHelp ? 'flex' : undefined,
                alignItems: framedHelp ? 'center' : undefined,
              }}>
                {topHelp || bottomHelp ? (
                  <>
                    <span>{topHelp ? '┌' : '└'}</span>
                    <span aria-hidden style={{ flex: '1 1 auto', borderTop: '1px solid currentColor' }} />
                    <span>{topHelp ? '┐' : '┘'}</span>
                  </>
                ) : framedHelp ? (
                  <>
                    <span>│ </span>
                    <span style={{ fontSize: smallHelp ? '10px' : '11px', whiteSpace: 'pre' }}>
                      {l.text.slice(2, -2).trimEnd()}
                    </span>
                    <span aria-hidden style={{ flex: '1 1 auto' }} />
                    <span> │</span>
                  </>
                ) : l.text}
              </div>
            )
          })}
        </div>
      )}

      {/* ── Input row ── */}
      <div
        style={{
          minHeight: INPUT_ROW_H,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'flex-start',
          paddingTop: 12,
          paddingBottom: 12,
          gap: 8,
          padding: '0 16px',
          cursor: 'text',
        }}
        onClick={() => inputRef.current?.focus()}
      >
        <span style={{ color: tc.prompt, fontSize: '11px', userSelect: 'none', flexShrink: 0 }}>
          visitor@kevinli:~ $
        </span>

        {/* The visible terminal row mirrors the user's typed text with a custom block cursor,
            while the hidden native input captures the keyboard interaction. */}
        <div style={{ flex: 1, position: 'relative', minWidth: 0 }}>
          {/* Visible text + block cursor */}
          <div
            style={{
              color: tc.fg,
              fontSize: '11px',
              fontFamily: 'inherit',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-all',
              pointerEvents: 'none',
              minWidth: 0,
              lineHeight: '1.4',
            }}
          >
            {input || (!isFocused && !input ? <span style={{ color: tc.hint }}>{"Type 'help' or press ⌘K…"}</span> : '')}
            {isFocused && !input && (
              <span
                className="cursor-blink"
                style={{
                  display: 'inline-block',
                  width: 8,
                  height: 14,
                  background: tc.cursor,
                  verticalAlign: 'text-bottom',
                  marginLeft: 0,
                }}
              />
            )}
            {input && isFocused && (
              <span
                className="cursor-blink"
                style={{
                  display: 'inline-block',
                  width: 8,
                  height: 14,
                  background: tc.cursor,
                  verticalAlign: 'text-bottom',
                  marginLeft: 0,
                }}
              />
            )}
          </div>

          {/* Invisible input captures all keyboard events */}
          <input
            className="terminal-native-input"
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            onFocus={() => {
              setIsFocused(true)
              if (isMobile) setOutputH(prev => Math.max(prev, MOBILE_FOCUS_OUT_H))
            }}
            onBlur={() => setIsFocused(false)}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            aria-label="Terminal command input"
            style={{
              position: 'absolute',
              top: 0, left: 0, right: 0, bottom: 0,
              opacity: 0,
              width: '100%',
              minHeight: '100%',
              cursor: 'text',
              fontFamily: 'inherit',
              background: 'transparent',
              border: 'none',
              outline: 'none',
              padding: 0,
            }}
          />
        </div>

        <span style={{ color: tc.hint, fontSize: '10px', flexShrink: 0 }} className="hidden sm:inline">
          Press [/] or [⌘K] to focus · [Tab] autocomplete · [↑↓] history
        </span>
      </div>

      {showKeyboardFill && (
        <div
          style={{
            position: 'fixed',
            left: 0,
            right: 0,
            bottom: 0,
            height: keyboardInset,
            background: tc.bg,
            borderTop: `1px solid ${tc.border}`,
            pointerEvents: 'none',
            zIndex: 59,
          }}
        />
      )}
    </div>
  )
}
