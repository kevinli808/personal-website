import { useState, useRef, useCallback, useEffect } from 'react'
import {
  Play, Pause, Download, Copy, Check,
  GitBranch, MapPin, Keyboard, GraduationCap,
  Terminal as TermIcon, Folder, Briefcase, Sun, Moon,
} from 'lucide-react'
import { Terminal, type ThemeName } from './Terminal'
import PortfolioGame, { useGameReducedMotion } from './PortfolioGame'
import AutoScorePage from './AutoScorePage'
import FilmNFishPage from './FilmNFishPage'
import { copyTextToClipboard } from './clipboard'

// Theme hook: reads the persisted site palette from the document root and toggles it cleanly.

const THEME_CYCLE: ThemeName[] = ['light', 'dark']
const THEME_ICONS: Record<ThemeName, React.ElementType> = { light: Sun, dark: Moon }

function useTheme() {
  const [theme, setThemeState] = useState<ThemeName>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  )

  const applyTheme = useCallback((t: ThemeName) => {
    document.documentElement.classList.toggle('dark', t === 'dark')
    try { localStorage.setItem('kl-theme', t) } catch (_) {}
    setThemeState(t)
  }, [])

  const cycle = useCallback(() => {
    setThemeState(cur => {
      const next = THEME_CYCLE[(THEME_CYCLE.indexOf(cur) + 1) % THEME_CYCLE.length]
      document.documentElement.classList.toggle('dark', next === 'dark')
      try { localStorage.setItem('kl-theme', next) } catch (_) {}
      return next
    })
  }, [])

  return { theme, applyTheme, cycle }
}

// Audio engine: manages the ambient soundtrack, station switching, and the tiny click effects.

function useAudio() {
  const lofiRef = useRef<HTMLAudioElement | null>(null)
  const rainRef = useRef<HTMLAudioElement | null>(null)
  const ctxRef  = useRef<AudioContext | null>(null)   // key-click only

  const [playing, setPlaying]   = useState(false)
  const [playbackError, setPlaybackError] = useState(false)
  const [station, setStation]   = useState<'lofi' | 'rain'>('lofi')
  const [keyclick, setKeyclick] = useState(true)
  const stationRef = useRef<'lofi' | 'rain'>('lofi')
  stationRef.current = station

  const getAudio = useCallback((s: 'lofi' | 'rain') => {
    const ref = s === 'lofi' ? lofiRef : rainRef
    if (ref.current) return ref.current

    const audio = new Audio(`${import.meta.env.BASE_URL}${s}.mp3`)
    audio.loop = true
    audio.volume = s === 'lofi' ? 0.32 : 0.45
    audio.preload = 'metadata'
    if (s === 'lofi') {
      audio.addEventListener('loadedmetadata', () => {
        if (audio.duration && Number.isFinite(audio.duration))
          audio.currentTime = Math.random() * audio.duration
      }, { once: true })
    }
    ref.current = audio
    return audio
  }, [])

  useEffect(() => {
    return () => {
      for (const audio of [lofiRef.current, rainRef.current]) {
        audio?.pause()
        if (audio) audio.src = ''
      }
      lofiRef.current = null; rainRef.current = null
    }
  }, [])

  const togglePlay = useCallback(async () => {
    if (playing) {
      const current = stationRef.current === 'lofi' ? lofiRef.current : rainRef.current
      current?.pause()
      setPlaying(false)
      setPlaybackError(false)
      return
    }

    try {
      await getAudio(stationRef.current).play()
      setPlaying(true)
      setPlaybackError(false)
    } catch {
      setPlaying(false)
      setPlaybackError(true)
    }
  }, [getAudio, playing])

  const selectStation = useCallback(async (s: 'lofi' | 'rain') => {
    const wasPlaying = playing
    const prev = stationRef.current === 'lofi' ? lofiRef.current : rainRef.current
    if (wasPlaying) prev?.pause()
    stationRef.current = s; setStation(s)
    setPlaybackError(false)
    try {
      const next = getAudio(s)
      if (wasPlaying) {
        await next.play()
        setPlaying(true)
      }
    } catch {
      setPlaying(false)
      setPlaybackError(true)
    }
  }, [getAudio, playing])

  // Pre-rendered key-click buffers (built once via OfflineAudioContext for quality)
  const keyBufsRef = useRef<AudioBuffer[] | null>(null)
  const keyBufsBuilding = useRef(false)

  const buildKeyBufs = useCallback(async (ac: AudioContext) => {
    if (keyBufsBuilding.current || keyBufsRef.current) return
    keyBufsBuilding.current = true
    // 5 distinct switch personalities: click freq + body freq + duration
    const configs = [
      { cf: 2400, bf: 340, dur: 0.055 },  // crisp clicky
      { cf: 1850, bf: 270, dur: 0.068 },  // soft thocky
      { cf: 2900, bf: 430, dur: 0.046 },  // sharp bright
      { cf: 2100, bf: 305, dur: 0.062 },  // mid tactile
      { cf: 1650, bf: 250, dur: 0.072 },  // deep muted
    ]
    try {
      keyBufsRef.current = await Promise.all(configs.map(async ({ cf, bf, dur }) => {
        const sr = ac.sampleRate
        const len = Math.floor(sr * dur)
        const oac = new OfflineAudioContext(1, len, sr)

        // --- Click layer: bandpass-filtered white noise, fast decay ---
        const nb1 = oac.createBuffer(1, len, sr)
        const d1 = nb1.getChannelData(0)
        for (let i = 0; i < len; i++) d1[i] = Math.random() * 2 - 1
        const s1 = oac.createBufferSource(); s1.buffer = nb1
        const bp = oac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = cf; bp.Q.value = 2.2
        const g1 = oac.createGain()
        g1.gain.setValueAtTime(0.6, 0)
        g1.gain.exponentialRampToValueAtTime(0.001, dur * 0.40)
        s1.connect(bp); bp.connect(g1); g1.connect(oac.destination); s1.start(0)

        // --- Body layer: lowpass-filtered white noise, medium decay ---
        const nb2 = oac.createBuffer(1, len, sr)
        const d2 = nb2.getChannelData(0)
        for (let i = 0; i < len; i++) d2[i] = Math.random() * 2 - 1
        const s2 = oac.createBufferSource(); s2.buffer = nb2
        const lp = oac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = bf
        const g2 = oac.createGain()
        g2.gain.setValueAtTime(0.38, 0)
        g2.gain.exponentialRampToValueAtTime(0.001, dur * 0.88)
        s2.connect(lp); lp.connect(g2); g2.connect(oac.destination); s2.start(0)

        return oac.startRendering()
      }))
    } catch (_) {}
    keyBufsBuilding.current = false
  }, [])

  const click = useCallback(() => {
    if (!keyclick) return
    try {
      if (!ctxRef.current) ctxRef.current = new AudioContext()
      const ac = ctxRef.current
      // Kick off buffer building on first click (async, ~50ms)
      if (!keyBufsRef.current) { buildKeyBufs(ac); return }
      const bufs = keyBufsRef.current
      const src = ac.createBufferSource()
      src.buffer = bufs[Math.floor(Math.random() * bufs.length)]
      // Random playback rate = pitch variation without rebuilding buffers
      src.playbackRate.value = 0.90 + Math.random() * 0.20
      src.connect(ac.destination)
      src.start()
    } catch (_) {}
  }, [keyclick, buildKeyBufs])

  return { playing, playbackError, station, keyclick, setKeyclick, togglePlay, selectStation, click }
}

// ─── Primitives ───────────────────────────────────────────────────────────────

function Tag({ t }: { t: string }) {
  return (
    <span data-platform="chip" style={{ border: '1px solid var(--tag-border)', color: 'var(--tag-text)' }}
      className="inline-block px-1.5 py-0 text-[10px] font-bold tracking-wide mr-1 mb-1 transition-colors duration-200">
      [{t}]
    </span>
  )
}

function Prompt({ cmd }: { cmd: string }) {
  return (
    <h2 data-platform="checkpoint" className="flex min-w-0 items-center gap-2 mb-4 text-sm">
      <TermIcon size={13} style={{ color: 'var(--fg-dim)' }} className="shrink-0" aria-hidden />
      <span style={{ color: 'var(--fg-muted)' }}>$</span>
      <span className="min-w-0 break-all font-bold tracking-tight" style={{ color: 'var(--fg)' }}>{cmd}</span>
    </h2>
  )
}

function Rule({ className = 'my-10' }: { className?: string }) {
  return (
    <div data-platform="rule" aria-hidden="true" className={`flex items-center ${className}`}>
      <span style={{ color: 'var(--border)' }} className="text-xs select-none">+</span>
      <div className="flex-1" style={{ borderTop: '1px solid var(--border)' }} />
      <span style={{ color: 'var(--border)' }} className="text-xs select-none">+</span>
    </div>
  )
}

function FrameRule({ platform = 'rule' }: { platform?: 'spawn' | 'rule' }) {
  return (
    <div data-platform={platform} aria-hidden="true" className="flex items-center text-[11px] leading-none select-none">
      <span style={{ color: 'var(--border)' }}>+</span>
      <div className="flex-1" style={{ borderTop: '1px solid var(--border)' }} />
      <span style={{ color: 'var(--border)' }}>+</span>
    </div>
  )
}

function HBtn({ active, onClick, children, title }: {
  active?: boolean; onClick: () => void; children: React.ReactNode; title?: string
}) {
  const s: React.CSSProperties = active
    ? { background: 'var(--fg)', color: 'var(--bg)', border: '1px solid var(--fg)' }
    : { background: 'transparent', color: 'var(--fg)', border: '1px solid var(--border)' }
  return (
    <button onClick={onClick} title={title} aria-pressed={active} style={s}
      className="header-control flex items-center gap-1 px-2 py-0.5 text-[11px] transition-colors duration-150 hover:opacity-75">
      {children}
    </button>
  )
}

function TextLink({ href, children }: { href?: string; children: React.ReactNode }) {
  if (!href) return <>{children}</>
  return (
    <a href={href} target="_blank" rel="noopener noreferrer"
      className="no-underline hover:underline focus-visible:underline focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2"
      style={{ color: 'inherit' }}>
      {children}
    </a>
  )
}

function ExpEntry({ org, role, period, bullets, href, subEntries }: {
  org: string; role: string; period: string; bullets: string[]
  href?: string
  subEntries?: { title: string; period: string; bullets: string[]; href?: string }[]
}) {
  return (
    <div data-platform="card" style={{ borderLeftColor: 'var(--border)' }}
      className="border-l-2 pl-4 pb-5 mb-1 pr-3 pt-1 transition-all duration-150"
      onMouseEnter={e => {
        e.currentTarget.style.borderLeftColor = 'var(--border-strong)'
        e.currentTarget.style.background = 'var(--hover-bg)'
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderLeftColor = 'var(--border)'
        e.currentTarget.style.background = ''
      }}
    >
      <div className="flex flex-wrap gap-x-3 justify-between items-start mb-0.5">
        <span data-platform="title" className="text-sm font-bold" style={{ color: 'var(--fg)' }}>
          <TextLink href={href}>{org}</TextLink>
        </span>
        <span data-platform="date" className="text-[11px] tabular-nums shrink-0 mt-0.5" style={{ color: 'var(--fg-muted)' }}>{period}</span>
      </div>
      <div data-platform="line" className="text-xs italic mb-2" style={{ color: 'var(--fg-muted)' }}>
        <TextLink href={href}>{role}</TextLink>
      </div>
      <ul className="space-y-0.5">
        {bullets.map((b, i) => (
          <li key={i} data-platform="bullet" className="flex gap-2 text-xs" style={{ color: 'var(--fg-muted)' }}>
            <span style={{ color: 'var(--fg-dim)' }} className="select-none shrink-0 mt-px">›</span>
            <span>{b}</span>
          </li>
        ))}
      </ul>
      {subEntries && (
        <div className="ml-3 mt-3 space-y-3 border-l pl-3" style={{ borderColor: 'var(--border)' }}>
          {subEntries.map(entry => (
            <div key={entry.title}>
              <div className="flex flex-wrap gap-x-3 justify-between items-start mb-1">
                <span data-platform="title" className="text-xs font-bold" style={{ color: 'var(--fg)' }}>
                  <TextLink href={entry.href}>{entry.title}</TextLink>
                </span>
                <span data-platform="date" className="text-[10px] tabular-nums shrink-0 mt-0.5" style={{ color: 'var(--fg-muted)' }}>{entry.period}</span>
              </div>
              <ul className="space-y-0.5">
                {entry.bullets.map((bullet, i) => (
                  <li key={i} data-platform="bullet" className="flex gap-2 text-[11px]" style={{ color: 'var(--fg-muted)' }}>
                    <span style={{ color: 'var(--fg-dim)' }} className="select-none shrink-0 mt-px">›</span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ProjEntry({ name, sub, tech, bullets, href }: {
  name: string; sub: string; tech: string[]; bullets: string[]
  href?: string
}) {
  return (
    <div data-platform="card" style={{ border: '1px solid var(--border)' }}
      className="p-4 mb-3 transition-all duration-150"
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = 'var(--border-strong)'
        e.currentTarget.style.background = 'var(--hover-bg)'
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = 'var(--border)'
        e.currentTarget.style.background = ''
      }}
    >
      <div className="flex flex-wrap gap-x-3 justify-between items-start mb-2">
        <span data-platform="title" className="font-bold text-sm" style={{ color: 'var(--fg)' }}>
          <TextLink href={href}>{name}</TextLink>
        </span>
        <span data-platform="line" className="text-[11px] italic mt-0.5" style={{ color: 'var(--fg-muted)' }}>
          <TextLink href={href}>{sub}</TextLink>
        </span>
      </div>
      <div className="flex flex-wrap mb-3">{tech.map(t => <Tag key={t} t={t} />)}</div>
      <ul className="space-y-0.5">
        {bullets.map((b, i) => (
          <li key={i} data-platform="bullet" className="flex gap-2 text-xs" style={{ color: 'var(--fg-muted)' }}>
            <span style={{ color: 'var(--fg-dim)' }} className="select-none shrink-0 mt-px">›</span>
            <span>{b}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const { theme, applyTheme, cycle: cycleTheme } = useTheme()
  const audio = useAudio()
  const basePath = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL.slice(0, -1) : import.meta.env.BASE_URL
  const autoScorePath = `${basePath}/projects/auto-score`
  const filmNFishPath = `${basePath}/projects/film-n-fish`
  const senateMembershipUrl = 'https://senate.ubc.ca/vancouver/senate-membership-2026-2029/'
  const curriculumMembershipUrl = 'https://senate.ubc.ca/vancouver/committees/curriculum/'
  const currentPath = window.location.pathname.replace(/\/+$/, '') || '/'
  const isAutoScorePage = currentPath === autoScorePath
  const isFilmNFishPage = currentPath === filmNFishPath
  const isHomePage = currentPath === (basePath || '/')
  const [copyStatus, setCopyStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [gamePlaying, setGamePlaying] = useState(false)
  const reduceGameMotion = useGameReducedMotion()
  const [statusHover, setStatusHover] = useState(false)
  const [headerH, setHeaderH] = useState(88)
  const headerRef = useRef<HTMLElement>(null)
  const gameButton = useRef<HTMLButtonElement>(null)

  const stopGame = useCallback(() => {
    setGamePlaying(false)
    const button = gameButton.current
    const rect = button?.getBoundingClientRect()
    if (rect && rect.top >= (headerRef.current?.getBoundingClientRect().bottom ?? 0) && rect.bottom <= window.innerHeight) {
      button?.focus({ preventScroll: true })
    }
  }, [])
  const toggleTerminalGame = useCallback(() => {
    if (!isHomePage) return 'unavailable'
    if (reduceGameMotion) return 'reduced-motion'
    setGamePlaying(!gamePlaying)
    return gamePlaying ? 'stopped' : 'started'
  }, [gamePlaying, isHomePage, reduceGameMotion])

  useEffect(() => {
    if (!isHomePage || reduceGameMotion) setGamePlaying(false)
  }, [isHomePage, reduceGameMotion])

  // Measure the sticky header height so the page content can reserve the correct top padding.
  useEffect(() => {
    if (!headerRef.current) return
    const updateHeaderHeight = () => {
      const height = headerRef.current?.offsetHeight ?? 88
      document.documentElement.style.setProperty('--fixed-header-height', `${height}px`)
      setHeaderH(height)
    }
    updateHeaderHeight()
    const ro = new ResizeObserver(updateHeaderHeight)
    ro.observe(headerRef.current)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (!isHomePage || !window.location.hash) return
    const targetId = window.location.hash.slice(1)
    let frame = 0
    const timeout = window.setTimeout(() => {
      frame = requestAnimationFrame(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'instant' })
      })
    }, 100)
    return () => {
      window.clearTimeout(timeout)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [isHomePage])

  // Shared action wrapper: plays the tactile key-click before the underlying action runs.
  const btn = (fn: () => void) => { audio.click(); fn() }

  // Please don't sell my infomation... 
  const CONTACT = 'Kevin Li | (236) 518-7903 | kevin.shangkun.li@gmail.com'
  const copy = async () => {
    try {
      await copyTextToClipboard(CONTACT)
      setCopyStatus('success')
    } catch {
      setCopyStatus('error')
    }
    window.setTimeout(() => setCopyStatus('idle'), 2200)
  }

  const ThemeIcon = THEME_ICONS[theme]

  return (
    // The overall shell is a fixed header with a scrollable content stack and a bottom terminal.
    <div style={{ background: 'var(--bg)', color: 'var(--fg)', fontFamily: "'JetBrains Mono', monospace" }}
      className="min-h-screen overflow-x-hidden transition-colors duration-200">

      {isHomePage && !reduceGameMotion && gamePlaying && <PortfolioGame onStop={stopGame} />}

      {/* ═══════════════════ FIXED HEADER ════════════════════════════════════ */}
      <header data-game-ceiling ref={headerRef} style={{ background: 'var(--bg)', borderBottom: '1px solid var(--border)', zIndex: 50 }}
        className="fixed top-0 inset-x-0 transition-colors duration-200">

        {/* Row 1: terminal-style identity block and the compact contact badges. */}
        <div style={{ borderBottom: '1px solid var(--border)' }}
          className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-0 mb-0 text-xs sm:gap-x-6 sm:px-5 sm:py-2.5">
          <div className="flex items-center gap-1.5">
            <span style={{ color: 'var(--fg-muted)' }}>kevin@ubc:~</span>
            <span style={{ color: 'var(--fg-muted)' }}>$</span>
            <span className="font-semibold ml-1" style={{ color: 'var(--fg)' }}>cat resume.md</span>
            <span style={{ background: 'var(--cursor-color)' }}
              className="inline-block w-[7px] h-[13px] ml-0.5 cursor-blink shrink-0" aria-hidden />
          </div>
          <div className="flex flex-wrap gap-2 text-[11px] shrink-0">
            {/* Desktop: status badge — fixed width from longer text, crossfades on hover */}
            <a
              href="mailto:kevin.shangkun.li@gmail.com"
              aria-label="Email Kevin Li"
              onMouseEnter={() => setStatusHover(true)}
              onMouseLeave={() => setStatusHover(false)}
              style={{
                position: 'relative',
                alignItems: 'center',
                border: `1px solid ${statusHover ? 'var(--border-strong)' : 'var(--badge-border)'}`,
                color: statusHover ? 'var(--fg)' : 'var(--badge-text)',
                textDecoration: 'none',
                transition: 'color 0.15s, border-color 0.15s',
                cursor: 'pointer',
              }}
              className="px-1.5 py-0.5 hidden sm:inline-flex"
            >
              {/* Always-visible anchor text — keeps the badge width stable */}
              <span style={{ visibility: statusHover ? 'hidden' : 'visible', whiteSpace: 'nowrap' }}>
                [STATUS: SEEKING SUMMER 2027 CO-OP]
              </span>
              {/* Hover label, absolutely centred over the badge */}
              <span style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: statusHover ? 1 : 0,
                transition: 'opacity 0.15s',
                whiteSpace: 'nowrap',
              }}>
                [click to email]
              </span>
            </a>
            <span style={{ border: '1px solid var(--badge-border)', color: 'var(--badge-text)' }} className="px-1.5 py-0.5 hidden sm:inline">
              [VANCOUVER, BC]
            </span>
            {/* Mobile: compact badge */}
            <a
              href="mailto:kevin.shangkun.li@gmail.com"
              aria-label="Email Kevin Li"
              style={{ border: '1px solid var(--badge-border)', color: 'var(--badge-text)', textDecoration: 'none' }}
              className="inline-flex min-h-11 items-center whitespace-nowrap px-1.5 py-0.5 sm:hidden"
            >
              [OPEN TO WORK]
            </a>
          </div>
        </div>

        {/* Row 2: audio strip and theme toggle controls for playback, station selection, and theme cycling. */}
        <div style={{ background: 'var(--bg-subtle)' }}
          className="flex flex-wrap items-center gap-2 px-3 py-1 text-[11px] transition-colors duration-200 sm:px-5 sm:py-2">
          <span style={{ color: 'var(--fg-dim)' }} className="mr-1 hidden sm:inline">AUDIO</span>

          <HBtn active={audio.playing} onClick={() => btn(audio.togglePlay)}
            title={audio.playbackError ? 'Audio playback failed; click to retry' : 'Toggle audio playback'}>
            {audio.playing ? <Pause size={9} /> : <Play size={9} />}
            <span>{audio.playing ? 'PAUSE' : 'PLAY'}</span>
          </HBtn>

          <span style={{ color: 'var(--border)' }} className="hidden sm:inline">|</span>
          <span style={{ color: 'var(--fg-muted)' }} className="hidden sm:inline">STATION:</span>

          <HBtn active={audio.station === 'lofi'} onClick={() => btn(() => audio.selectStation('lofi'))}>
            LOFI
          </HBtn>
          <HBtn active={audio.station === 'rain'} onClick={() => btn(() => audio.selectStation('rain'))}>
            RAIN
          </HBtn>

          <span style={{ color: 'var(--border)' }} className="hidden sm:inline">|</span>
          <HBtn active={audio.keyclick} onClick={() => { audio.click(); audio.setKeyclick(k => !k) }}
            title="Toggle key-click sound">
            <Keyboard size={9} />
            <span className="hidden sm:inline">KEY-CLICK {audio.keyclick ? 'ON' : 'OFF'}</span>
          </HBtn>

          <span style={{ color: 'var(--border)' }} className="hidden sm:inline">|</span>
          <HBtn active={theme === 'dark'} onClick={() => btn(cycleTheme)} title="Toggle theme">
            <ThemeIcon size={9} />
            <span className="hidden sm:inline">THEME: {theme.toUpperCase()}</span>
          </HBtn>
        </div>
      </header>

      {/* ═════════════════ PAGE CONTENT ══════════════════════════════════ */}
      <main data-game-level={isHomePage ? '' : undefined}
        className="max-w-2xl mx-auto px-5 pt-10"
        style={{ paddingTop: headerH + 24, paddingBottom: 100, position: 'relative', zIndex: 2 }}
      >
        {isAutoScorePage ? <AutoScorePage /> : isFilmNFishPage ? <FilmNFishPage /> : (
          <>

          {/* ── HERO ──────────────────────────────────────────────────────── */}
          <section id="about">
            <FrameRule platform="spawn" />
            <div style={{ borderLeft: '1px solid var(--border)', borderRight: '1px solid var(--border)' }}
              className="px-5 py-6">
              <h1 data-platform="title" className="text-4xl font-black tracking-tight leading-none mb-2" style={{ color: 'var(--fg)' }}>
                Kevin Li
              </h1>
              <p data-platform="line" className="text-sm mb-1 leading-snug" style={{ color: 'var(--fg-muted)' }}>
                Computer Engineering Student @ The University of British Columbia
              </p>
              <p data-platform="line" className="text-[11px] italic mb-5 leading-snug" style={{ color: 'var(--fg-dim)' }}>
                Available for 4, 8, or 12-month co-op beginning May 2027.
              </p>
              <div className="flex flex-col sm:flex-row flex-wrap gap-x-5 gap-y-1.5 text-xs mb-6"
                style={{ color: 'var(--fg-muted)' }}>
                <a data-platform="chip" href="https://github.com/kevinli808" target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1.5 underline underline-offset-2"
                  style={{ color: 'var(--fg-muted)' }}>
                  <GitBranch size={11} className="shrink-0" />github.com/kevinli808
                </a>
                <a data-platform="chip" href="https://www.linkedin.com/in/kevinli-kl/" target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1.5 underline underline-offset-2"
                  style={{ color: 'var(--fg-muted)' }}>
                  <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/>
                    <rect width="4" height="12" x="2" y="9"/>
                    <circle cx="4" cy="4" r="2"/>
                  </svg>
                  linkedin.com/in/kevinli-kl
                </a>
                <span data-platform="chip" className="hidden sm:flex items-center gap-1.5"><MapPin size={11} className="shrink-0" />Vancouver, BC</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button data-platform="button" onClick={() => btn(copy)} aria-live="polite"
                  style={{ border: '1px solid var(--fg)', color: 'var(--fg)' }}
                  className="contact-action flex items-center gap-2 px-3 py-1.5 text-xs transition-colors duration-150 hover:opacity-75">
                  {copyStatus === 'success' ? <Check size={11} /> : <Copy size={11} />}
                  {copyStatus === 'success' ? 'COPIED TO CLIPBOARD' : copyStatus === 'error' ? '[Copy Failed]' : '[Copy Contact]'}
                </button>
                <a data-platform="button" href={`${import.meta.env.BASE_URL}resume.pdf`} download="Kevin-Li_Resume.pdf"
                  onClick={() => audio.click()}
                  style={{ border: '1px solid var(--border)', color: 'var(--fg-muted)' }}
                  className="contact-action flex items-center gap-2 px-3 py-1.5 text-xs hover:opacity-75">
                  <Download size={11} />[Download PDF]
                </a>
              </div>
              <p data-platform="line" className="mt-3 text-[10px]" style={{ color: 'var(--fg-dim)' }}>
                Interactive terminal at the bottom · type "help" for commands
              </p>
              {isHomePage && !reduceGameMotion && (
                <aside data-platform="line" className="mt-0.5 -mb-6 flex min-h-11 items-start gap-x-1.5 text-[10px] text-[var(--fg-muted)]">
                  <span className="pt-0.5" aria-hidden="true">&gt;</span>
                  <button ref={gameButton} type="button" onClick={() => btn(gamePlaying ? stopGame : () => setGamePlaying(true))}
                    aria-label={gamePlaying ? 'Stop game' : 'Start game'}
                    className="inline-flex min-h-11 min-w-[12ch] shrink-0 cursor-pointer items-start border-0 bg-transparent pt-0.5 text-left hover:text-[var(--fg)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:underline">
                    {gamePlaying ? './stop-game' : './start-game'}
                  </button>
                  <span className="pt-0.5">{gamePlaying ? '(esc)' : '— 5 coins → terminal'}</span>
                </aside>
              )}
            </div>
            <FrameRule />
          </section>

          <Rule />

          {/* ── PROJECTS ──────────────────────────────────────────────────── */}
          <section id="projects">
            <Prompt cmd="cat 01_personal_projects.txt" />
            <div className="flex items-start gap-3">
              <Folder size={14} style={{ color: 'var(--fg-dim)' }} className="mt-1 shrink-0" />
              <div className="flex-1">
                <a href={filmNFishPath} className="block no-underline" style={{ color: 'inherit', textDecoration: 'none' }}>
                  <ProjEntry name="Film ’n Fish" sub="3D fishing game"
                    tech={['React', 'Vite', 'Three.js']}
                    bullets={[
                      'Develop a low-poly fishing game using React and Three.js, implementing orbit camera controls, first and third-person navigation, and a cardinal compass to navigate the 3D environment.',
                      'Add raycasting and projectile trajectory calculations to allow players to aim, charge, and accurately release fishing lines.',
                      'Design a Settings menu, a Field Journal—which dynamically tracks species discovery, photos, and catches—and an integrated Shop interface.'
                    ]} />
                </a>
                <a href={autoScorePath} className="block no-underline" style={{ color: 'inherit', textDecoration: 'none' }}>
                  <ProjEntry name="Auto-Score: The Future of Scorekeeping" sub="Computer vision scoreboard"
                    tech={['C++', 'Python', 'OpenCV', 'ESP32-CAM', 'Arduino']}
                    bullets={[
                      'Create a semi-automatic scoreboard, providing a cheaper and more accurate alternative for scorekeeping at lower levels of volleyball.',
                      'Connect an ESP32-CAM, Arduino, and other commonly found parts to build a scoreboard display and control panel, gaining experience with embedded systems and hardware integration.',
                      'Utilize OpenCV (Computer Vision) while programming in C++ and Python to recognize and respond to in-game volleyball events.',
                    ]} />
                </a>
                <ProjEntry name="5×5×5 LED Cube" sub="3D spatial display"
                  tech={['C++', 'Arduino', 'Accelerometer', 'Gyroscope', 'Magnetometer']}
                  bullets={[
                    '3D spatial display device programmed with full 3D positional awareness.',
                    'Developing an interactive 3D platform game engine taking advantage of physical orientation.',
                  ]} />
                <ProjEntry name="Desk Tamagotchi" sub="Interactive desktop toy state machine"
                  tech={['C++', 'Arduino', '8×8 Dot Matrix', 'Temp/Humidity Sensors']}
                  bullets={[
                    'Integrate an 8×8 LED dot matrix and temperature/humidity sensor with an Arduino to develop a Tamagotchi-style interactive toy, strengthening programming and prototyping skills.',
                    'Develop four interactable states to gain experience in hardware-software interfacing.',
                  ]}
                  href="https://github.com/kevinli808/Desk-Tamagotchi" />
              </div>
            </div>
          </section>

          <Rule />

          {/* ── EDUCATION ─────────────────────────────────────────────────── */}
          <section id="education">
            <Prompt cmd="cat 02_education.txt" />
            <div className="flex items-start gap-3 mb-1">
              <GraduationCap size={14} style={{ color: 'var(--fg-dim)' }} className="mt-0.5 shrink-0" />
              <div data-platform="card" className="flex-1 p-4 transition-all duration-150"
                style={{ border: '1px solid var(--border)' }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = 'var(--border-strong)'
                  e.currentTarget.style.background = 'var(--hover-bg)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'var(--border)'
                  e.currentTarget.style.background = ''
                }}>
                <div className="flex flex-wrap justify-between items-start gap-x-4 mb-1">
                  <span data-platform="title" className="font-bold text-sm" style={{ color: 'var(--fg)' }}>The University of British Columbia</span>
                  <span data-platform="line" className="text-[11px] shrink-0" style={{ color: 'var(--fg-muted)' }}>Vancouver, BC</span>
                </div>
                <div data-platform="line" className="text-xs italic mb-1" style={{ color: 'var(--fg-muted)' }}>
                  Bachelor of Applied Science (Engineering) in Computer Engineering
                </div>
                <div data-platform="date" className="text-[11px]" style={{ color: 'var(--fg-dim)' }}>Sept 2025 – Present</div>
              </div>
            </div>
          </section>

          <Rule />

          {/* ── TECHNICAL EXPERIENCE ──────────────────────────────────────── */}
          <section id="technical-experience">
            <Prompt cmd="cat 03_technical_experience.txt" />
            <div className="flex items-start gap-3">
              <Briefcase size={14} style={{ color: 'var(--fg-dim)' }} className="mt-1 shrink-0" />
              <div className="flex-1">
                <ExpEntry org="UBC ECE – Dependable Systems Lab" role="Research Intern" period="May 2026 – August 2026"
                  bullets={[
                    'Implement an end-to-end execution framework to automate connections between custom LLVM passes and static analysis scripts, gaining hands-on experience with compiler infrastructure.',
                    'Refactor shell execution scripts to dynamically pass runtime configuration parameters, eliminating manual build step configurations and establishing consistent output file structures for analysis.'
                    ]} />
                <ExpEntry org="UBC Sustaingineering" role="Software Developer (Software & Electrical Team)" period="Sept 2025 – Present"
                  bullets={[
                    'Work within a multidisciplinary team to incorporate a remote monitoring system (RMS) into the Sustainable Mobile Research Testbed (SMRT) Project to collect various data.',
                    'Build the front-end for the RMS website to allow visualization of sensor data, developing software design skills.',
                  ]}
                  href="https://www.sustaingineering.com/elec-team" />
              </div>
            </div>
          </section>

          <Rule />

          {/* ── LEADERSHIP & EXTRACURRICULAR ACTIVITIES ───────────────────── */}
          <section id="leadership">
            <Prompt cmd="cat 04_leadership_and_extracurricular_activities.txt" />
            <div className="flex items-start gap-3">
              <Briefcase size={14} style={{ color: 'var(--fg-dim)' }} className="mt-1 shrink-0" />
              <div className="flex-1">
                <ExpEntry org="UBC-V Senate" role="Applied Science Student Senator" period="Apr 2026 – Present"
                  bullets={[
                    'Represent 8,000+ undergraduate students on the UBC Senate, the highest academic body that creates and manages policy for the university.',
                    'Liaise with the Engineering Undergraduate Society (EUS), Nursing Undergraduate Society (NUS), and Planning Students\' Association (PSA) to bring student perspectives to faculty and university-level discussions.',
                  ]}
                  href={senateMembershipUrl}
                  subEntries={[
                    {
                      title: 'Curriculum Committee (SCC) - Chair of the Science Subcommittee',
                      period: 'May 2026 - Present',
                      bullets: [
                        'Review proposed program and course changes submitted by Faculty Curriculum Committees to provide feedback and ensure policy is followed',
                        'Chair the Science Subcommittee of the Senate Curriculum Committee, coordinating the review of curriculum proposals and presenting recommendations to the general committee',
                      ],
                      href: curriculumMembershipUrl,
                    },
                    {
                      title: 'Ad Hoc Labour Disruption Preparedness Committee',
                      period: 'Oct 2026',
                      bullets: [
                        'Committee formed in response to the Canadian Union of Public Employees (CUPE) local 2278--representing UBC Vancouver teaching assistants, tutors, markers, invigilators and academic assistants--voting in favour of taking strike action.',
                        'Elected as the Undergraduate Senator on the committee to ensure undergraduate concerns are heard.',
                      ],
                      href: 'https://scs-senate-2021.sites.olt.ubc.ca/files/2021/08/20191125-Senate-Labour-Disruption-Policy-and-Guidelines.pdf',
                    },
                  ]} />
                <ExpEntry org="UBC Engineering Undergraduate Society (EUS)" role="Vice-President First Year Council" period="Oct 2025 – Apr 2026"
                  bullets={[
                    'Represent 1,200+ First Year Engineering Undergraduates on the EWeek Committee, advocating for first-year interests in the planning and coordination of the EUS\'s largest annual event.',
                    'Communicate and collaborate with other undergraduate societies\' first year councils to coordinate joint events.'
                  ]}
                  href="https://ubcengineers.ca/" />
                <ExpEntry org="Dept. of National Defence – Vernon Cadet Training Centre" role="Professional Development Staff Cadet" period="Summer 2024"
                  bullets={[
                    'Work in a team of 5 Staff Cadets to create recommendations based on observations of how Staff interact, teach and behave around Course Cadets.', 
                    'Provided instructional support and guidance to Staff Cadets to help improve the quality of teaching.',
                    'Documented and implemented the general standards on base (Barrack/Bed, Mess Hall, Dress, etc).']} />
              </div>
            </div>
          </section>

          <Rule />

          {/* ── FOOTER ────────────────────────────────────────────────────── */}
          <footer className="text-center text-[11px] space-y-1 pb-2" style={{ color: 'var(--fg-dim)' }}>
            <div data-platform="rule" className="select-none" aria-hidden="true">{`+${'─'.repeat(30)}+`}</div>
            <div>
              <span data-platform="line" style={{ color: 'var(--fg-muted)' }}>kevin@ubc:~ $ </span>
              <span style={{ background: 'var(--cursor-color)' }}
                className="inline-block w-[7px] h-[12px] cursor-blink align-middle" aria-hidden />
            </div>
            <div data-platform="line" className="tracking-[0.3em] uppercase text-[10px]">EOF</div>
          </footer>
          </>
        )}
        </main>

      {/* ══ FIXED BOTTOM TERMINAL ═══════════════════════════════════════════ */}
      <Terminal
        headerHeight={headerH}
        onTheme={t => { audio.click(); applyTheme(t) }}
        audioPlaying={audio.playing}
        onAudioToggle={() => { audio.click(); audio.togglePlay() }}
        onGameToggle={isHomePage ? toggleTerminalGame : undefined}
        onKeyClick={audio.click}
      />
    </div>
  )
}
