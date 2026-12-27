import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import catSheet from './assets/cat-sprite.png'

const REDUCED = '(prefers-reduced-motion: reduce)'
const W = 30
const H = 24
const BODY = 10 // Half width of the torso, excluding the tail.
const FRAME_W = 60
const FRAME_H = 48
const GRAVITY = 1250
const JUMP = 620
const SPEED = 255
const GRACE = 0.10
const DOCK = 'dock'
const BEST_TIME_KEY = 'kl-platformer-best-ms'
const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi)
const approach = (n: number, target: number, step: number) =>
  n + clamp(target - n, -step, step)

const AREAS = ['about', 'projects', 'education', 'technical-experience', 'leadership'] as const

const KEYS = {
  arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right',
  arrowup: 'jump', w: 'jump', ' ': 'jump', arrowdown: 'drop', s: 'drop',
} as const
const keyToken = (e: KeyboardEvent) => e.code
  ? e.code.startsWith('Key') ? e.code.slice(3).toLowerCase() : e.code.toLowerCase()
  : e.key === ' ' ? 'space' : e.key.toLowerCase()
type Action = typeof KEYS[keyof typeof KEYS]
type Platform = { key: string; el: HTMLElement; left: number; right: number; y: number; bottom: number; kind: string }
type Pickup = { x: number; y: number; area: string }
const EMPTY = { coins: 0, won: false, finalMs: null as number | null, newBest: false }
const EDITABLE = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])'
const TOUCH = [
  ['left', '◀', 'Move left'], ['right', '▶', 'Move right'],
  ['jump', 'JUMP', 'Jump'], ['drop', '▼ DROP', 'Drop through platform'],
] as const

function readBestTime() {
  try {
    const value = localStorage.getItem(BEST_TIME_KEY)
    const ms = value === null ? NaN : Number(value)
    return Number.isFinite(ms) && ms >= 0 ? ms : null
  } catch {
    return null
  }
}

function formatTime(ms: number) {
  const tenths = Math.floor(ms / 100)
  return `${Math.floor(tenths / 600)}:${String(Math.floor(tenths / 10) % 60).padStart(2, '0')}.${tenths % 10}`
}

export function useGameReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia(REDUCED).matches)
  useEffect(() => {
    const media = window.matchMedia(REDUCED)
    const sync = () => setReduced(media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])
  return reduced
}

function textLines(el: HTMLElement, range: Range) {
  const rects: DOMRect[] = []
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    if (!walker.currentNode.textContent?.trim()) continue
    range.selectNodeContents(walker.currentNode)
    rects.push(...Array.from(range.getClientRects()).filter(rect => rect.width > 0 && rect.height > 0))
  }
  const lines: { left: number; right: number; top: number; bottom: number; mid: number }[] = []
  for (const r of rects.sort((a, b) => a.top - b.top)) {
    const mid = (r.top + r.bottom) / 2
    const line = lines.find(line => Math.abs(line.mid - mid) < r.height / 2)
    if (line) {
      line.left = Math.min(line.left, r.left); line.right = Math.max(line.right, r.right)
      line.top = Math.min(line.top, r.top); line.bottom = Math.max(line.bottom, r.bottom)
    } else lines.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom, mid })
  }
  return lines
}

function drawCoin(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const spin = 0.1 + 0.9 * Math.abs(Math.cos(t * Math.PI))
  const pixel = (dx: number, dy: number, w: number, h: number, color: string) => {
    const left = Math.round(x + dx * spin)
    ctx.fillStyle = color
    ctx.fillRect(left, y + dy, Math.max(1, Math.round(x + (dx + w) * spin) - left), h)
  }
  pixel(-5, -9, 10, 18, '#815109')
  pixel(-7, -7, 14, 14, '#815109')
  pixel(-9, -5, 18, 10, '#815109')
  pixel(-6, -6, 12, 12, '#f7bf37')
  pixel(-7, -4, 14, 8, '#f7bf37')
  if (spin > 0.38) {
    pixel(-4, -5, 6, 2, '#fff3a1')
    pixel(-5, -3, 2, 4, '#fff3a1')
    pixel(0, -3, 2, 7, '#b9770c')
  }
}

export default function PortfolioGame({ onStop }: { onStop: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const hudRef = useRef<HTMLDivElement>(null)
  const hintRef = useRef<HTMLDivElement>(null)
  const timeRef = useRef<HTMLSpanElement>(null)
  const touch = useRef<(action: Action, token: string, pressed: boolean) => void>(() => {})
  const [hud, setHud] = useState(EMPTY)
  const [hintVisible, setHintVisible] = useState(true)
  const [bestTime, setBestTime] = useState(readBestTime)

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    const level = document.querySelector<HTMLElement>('[data-game-level]')
    const header = document.querySelector<HTMLElement>('[data-game-ceiling]')
    const terminal = document.querySelector<HTMLElement>('[data-game-floor]')
    const status = hudRef.current
    if (!canvas || !level || !header || !terminal) return
    const ctx = canvas.getContext('2d')
    if (!ctx) { onStop(); return }
    const cat = new Image()
    cat.onerror = onStop
    cat.src = catSheet

    let frame = 0, last = 0, clock = 0, dirty = true, disposed = false
    let width = 0, height = 0, dpr = 1, ceiling = 0, floor = 0, scrollLimit = 0
    let fg = '', accent = ''
    let platforms: Platform[] = [], pickups: Pickup[] = []
    const collected = new Set<string>(), visited = new Set<HTMLElement>()
    const held = new Map<string, Action>()
    let score = EMPTY, x = 0, feet = 0, vx = 0, vy = 0, face = 1
    let support: string | null = null
    let grace = 0, buffer = 0, queued: 'jump' | 'drop' | null = null
    let cuttable = false, cutPending = false, runPhase = 0
    let dropPlane = -Infinity
    const ignored = new Map<string, number>()
    const platformIds = new WeakMap<HTMLElement, number>()
    const range = document.createRange()
    let platformId = 0
    let spawnHintActive = true, spawnX = 0
    let spawned = false, wonAt = -10
    let timing = false, elapsed = 0, segmentStart: number | null = null, shownTime = '0:00.0'
    let gameScroll = 0, cameraPaused = false, recovering = false
    const media = window.matchMedia(REDUCED)
    const invalidate = () => { dirty = true }
    const terminalFocused = () => terminal.contains(document.activeElement)
    const down = (action: Action) => {
      for (const value of held.values()) if (value === action) return true
      return false
    }
    const overlaps = (p: Platform, at: number) => at + BODY > p.left && at - BODY < p.right
    const canLand = (p: Platform) => p.y > dropPlane + 0.25 && !ignored.has(p.key)
    const dismissHint = () => {
      if (!spawnHintActive) return
      spawnHintActive = false
      setHintVisible(false)
    }
    const observeScroll = () => {
      const sy = window.scrollY
      if (sy !== gameScroll) {
        cameraPaused = true
        recovering = false
        gameScroll = sy
      }
      return sy
    }

    function measure() {
      dirty = false
      width = document.documentElement.clientWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (canvas!.width !== Math.round(width * dpr) || canvas!.height !== Math.round(height * dpr)) {
        canvas!.width = Math.round(width * dpr)
        canvas!.height = Math.round(height * dpr)
      }
      const sy = window.scrollY
      scrollLimit = Math.max(0, document.documentElement.scrollHeight - height)
      ceiling = Math.max(0, header!.getBoundingClientRect().bottom)
      const terminalTop = terminal!.getBoundingClientRect().top
      if (status) status.style.bottom = `${Math.max(0, height - terminalTop)}px`
      // During play the HUD extends the terminal dock, so the sprite never disappears behind it.
      floor = clamp(terminalTop - (status?.offsetHeight ?? 0), 0, height)
      const css = getComputedStyle(level!)
      fg = css.getPropertyValue('--fg').trim() || css.color
      accent = css.getPropertyValue('--cursor-color').trim() || fg
      const coinAnchors: Pick<Platform, 'el' | 'kind' | 'left' | 'right' | 'y'>[] = []
      platforms = [...level!.querySelectorAll<HTMLElement>('[data-platform]')].flatMap(el => {
        if (!el.getClientRects().length) return []
        const box = el.getBoundingClientRect(), kind = el.dataset.platform ?? ''
        const isDateBlock = kind === 'date' && getComputedStyle(el).display === 'block' && el.tagName === 'DIV'
        const isRule = kind === 'spawn' || kind === 'rule'
        const visibleLines = kind === 'card' ? [] : textLines(el, range)
        if (kind === 'chip' || kind === 'date') {
          // Keep the original coin anchors independent of the narrower text colliders.
          const anchors = isDateBlock ? visibleLines : [box]
          for (const r of anchors) {
            const left = clamp(Math.max(r.left, box.left), 0, width), right = clamp(Math.min(r.right, box.right), 0, width)
            if (right - left >= 2) coinAnchors.push({ el, kind, left, right, y: r.top + sy })
          }
        }
        let rects: Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>[] = visibleLines
        if (kind === 'card') {
          const borders = getComputedStyle(el)
          const top = parseFloat(borders.borderTopWidth), bottom = parseFloat(borders.borderBottomWidth)
          rects = []
          if (top > 0) rects.push({ left: box.left, right: box.right, top: box.top, bottom: box.top + top })
          if (bottom > 0) rects.push({ left: box.left, right: box.right, top: box.bottom - bottom, bottom: box.bottom })
        } else if (isRule && !visibleLines.length) rects = [box]
        if (!platformIds.has(el)) platformIds.set(el, ++platformId)
        return rects.flatMap((r, i) => {
          const left = clamp(Math.max(r.left, box.left), 0, width), right = clamp(Math.min(r.right, box.right), 0, width)
          return right - left >= 2
            ? [{ key: `${platformIds.get(el)}:${i}`, el, left, right, y: (isRule ? box.top : r.top) + sy, bottom: r.bottom + sy, kind }]
            : []
        })
      }).sort((a, b) => a.y - b.y)
      pickups = AREAS.flatMap(id => {
        const area = platforms.filter(p => p.el.closest('section')?.id === id)
        const start = area.find(p => p.kind === (id === 'about' ? 'spawn' : 'checkpoint'))
        const islands = coinAnchors.filter(p => p.el.closest('section')?.id === id)
        const nearStart = islands.filter(p => p.y - (start?.y ?? p.y) < 330)
        const p = [...(nearStart.length ? nearStart : islands)].sort((a, b) => b.right - a.right || a.y - b.y)[0] ?? start
        return p ? [{ area: id, x: clamp(p.right - Math.min(26, (p.right - p.left) / 2), 16, width - 16), y: p.y - 32 }] : []
      })
    }

    function report(changes: Partial<typeof EMPTY>) {
      score = { ...score, ...changes }
      setHud(score)
    }

    function updateTime(now: number) {
      const ms = elapsed + (segmentStart === null ? 0 : now - segmentStart)
      const text = formatTime(ms)
      if (text !== shownTime && timeRef.current) timeRef.current.textContent = text
      shownTime = text
      return ms
    }

    function finish(now: number) {
      elapsed = updateTime(now)
      segmentStart = null
      const prior = readBestTime()
      const newBest = prior === null || elapsed < prior
      if (newBest) {
        try { localStorage.setItem(BEST_TIME_KEY, String(elapsed)) } catch {}
      }
      setBestTime(newBest ? elapsed : prior)
      wonAt = clock
      report({ won: true, finalMs: elapsed, newBest })
    }

    function spawn() {
      const p = platforms.find(p => p.kind === 'spawn')
      if (!p) return
      x = clamp(p.left + Math.min(46, (p.right - p.left) / 2), W / 2, width - W / 2)
      spawnX = x
      feet = p.y; support = p.key; spawned = true
    }

    function positionHint(sy: number) {
      const hint = hintRef.current, p = platforms.find(p => p.kind === 'spawn')
      if (!hint || !p || !spawnHintActive) return
      const anchor = clamp(spawnX, p.left, p.right)
      const left = clamp(anchor - 20, 8, width - hint.offsetWidth - 8)
      hint.style.left = `${left}px`
      hint.style.bottom = `${height - (p.y - sy - H - 7)}px`
      hint.style.setProperty('--hint-tail', `${anchor - left}px`)
      hint.style.visibility = p.y - sy >= ceiling ? 'visible' : 'hidden'
    }

    function checkpoint(p: Platform) {
      if (p.kind !== 'checkpoint') return
      visited.add(p.el)
    }

    function press(action: Action, token: string, pressed: boolean) {
      if (pressed) {
        if (terminalFocused() || held.has(token) || document.hidden) return
        held.set(token, action)
        if (!timing && !score.won) {
          timing = true
          segmentStart = performance.now()
        }
        dismissHint()
        observeScroll()
        if (cameraPaused) recovering = true
        cameraPaused = false
        if (action === 'drop' && support && support !== DOCK) {
          queued = 'drop'
          buffer = GRACE
        } else if (action === 'jump' && !down('drop') && queued !== 'drop') {
          queued = 'jump'
          buffer = GRACE
          cutPending = false
        }
      } else {
        held.delete(token)
        if (action === 'jump' && !down('jump')) cutPending = true
      }
    }
    const clearInput = () => { held.clear(); buffer = 0; queued = null; cutPending = true }
    const onFocus = (e: FocusEvent) => {
      if (e.target instanceof Element && e.target.closest(EDITABLE)) clearInput()
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.altKey || e.metaKey || e.ctrlKey || terminalFocused()
        || (e.target instanceof Element && e.target.closest(EDITABLE))) return
      if (e.key === 'Escape') {
        e.preventDefault(); clearInput(); cancelAnimationFrame(frame); onStop(); return
      }
      if (e.defaultPrevented) return
      const action = KEYS[e.key.toLowerCase() as keyof typeof KEYS]
      if (!action || e.key === ' ' && e.target instanceof Element && e.target.closest('button, a[href]')) return
      e.preventDefault()
      if (!e.repeat) press(action, keyToken(e), true)
    }
    const onKeyUp = (e: KeyboardEvent) => {
      const token = keyToken(e)
      const action = held.get(token)
      if (action) press(action, token, false)
    }

    function step(dt: number, sy: number) {
      const bottom = sy + floor, top = sy + ceiling + H
      const p = platforms.find(p => p.key === support)
      if (p && (!overlaps(p, x) || p.y < top - 1 || p.y > bottom + 1)) support = null
      if (support && p) feet = p.y
      if (!p && support !== DOCK) support = null
      if (support === DOCK) feet = bottom
      if (support) grace = GRACE
      else grace -= dt
      for (const [key, underside] of ignored) {
        const liveUnderside = platforms.find(line => line.key === key)?.bottom ?? underside
        if (feet > liveUnderside + 0.5) ignored.delete(key)
      }
      if (feet > dropPlane + 0.5) dropPlane = -Infinity
      if (buffer <= 0) queued = null
      if (queued === 'drop' && support) {
        // Consume one press. Overlapping DOM boxes at the same top
        // cannot re-catch the cat, but every distinct lower row is still solid.
        queued = null; buffer = 0; grace = 0; cuttable = false; cutPending = false
        if (p && support === p.key) {
          ignored.set(p.key, p.bottom)
          dropPlane = p.y
          support = null; vy = 65
        }
      } else if (queued === 'jump' && grace > 0) {
        queued = null; buffer = 0; grace = 0
        support = null; vy = -JUMP; cuttable = true
      }
      buffer -= dt

      const move = Number(down('right')) - Number(down('left'))
      vx = approach(vx, move * SPEED, (move ? 1750 : 2250) * dt)
      if (support) runPhase += Math.abs(vx) * dt / 20
      if (move) face = move
      const oldX = x
      x = clamp(x + vx * dt, W / 2, width - W / 2)
      if (p && support && !overlaps(p, x)) support = null
      if (cutPending && cuttable && vy < -240) { vy = -240; cuttable = false }
      if (support) return

      const prev = feet
      vy = Math.min(vy + GRAVITY * dt, 670)
      feet += vy * dt
      if (feet < top) { feet = top; if (vy < 0) vy = 0 }
      if (vy >= 0) {
        // Only a descending foot can cross a platform top. Interpolate the crossing X.
        const hit = platforms.find(q => q.y >= Math.max(prev - 0.1, top - 1) &&
          q.y <= Math.min(feet, bottom) && canLand(q) &&
          overlaps(q, oldX + (x - oldX) * clamp((q.y - prev) / (feet - prev || 1), 0, 1)))
        if (hit) {
          feet = hit.y; vy = 0; cuttable = false; support = hit.key
          checkpoint(hit)
        }
      }
      if (feet >= bottom) { feet = bottom; vy = 0; cuttable = false; support = DOCK }
    }

    function draw() {
      if (disposed) return
      try {
        if (dirty) measure()
        const now = performance.now()
        if (segmentStart !== null) updateTime(now)
        const dt = last ? Math.min((now - last) / 1000, 0.042) : 0
        last = now; clock += dt
        let sy = observeScroll()
        ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx!.imageSmoothingEnabled = false
        ctx!.clearRect(0, 0, width, height)
        if (floor - ceiling >= H + 8 && !media.matches) {
          if (!spawned) spawn()
          if (spawned && !terminalFocused() && !cameraPaused) {
            const visible = feet >= sy + ceiling + H - 2 && feet <= sy + floor + 2
            if (recovering && (visible || feet < sy + ceiling + H && sy <= 0 ||
                feet > sy + floor && sy >= scrollLimit - 1)) recovering = false
            if (!recovering) {
              // Bounded substeps keep small chips reliable even when a frame is late.
              for (let remaining = dt; remaining > 0;) {
                const slice = Math.min(remaining, 1 / 120)
                step(slice, sy); remaining -= slice
              }
            }
            if (dt) {
              const space = floor - ceiling
              const upper = ceiling + space * 0.28
              const lower = ceiling + space * 0.67
              const at = feet - sy
              const error = at < upper ? at - upper : at > lower ? at - lower : 0
              const next = clamp(sy + error * (1 - Math.exp(-12 * dt)), 0, scrollLimit)
              if (Math.abs(next - sy) >= 0.12) {
                window.scrollTo({ top: next, behavior: 'instant' })
                const shift = window.scrollY - sy
                if (support === DOCK && !recovering) {
                  // The moving dock can carry the player down, but not through text.
                  const hit = platforms.find(p => p.y > feet && p.y <= feet + shift &&
                    canLand(p) && overlaps(p, x))
                  if (hit) { feet = hit.y; support = hit.key; checkpoint(hit) }
                  else feet += shift
                }
                sy = gameScroll = window.scrollY
              }
              if (support === DOCK && sy >= scrollLimit - 2 && score.coins === AREAS.length && !score.won) {
                finish(now)
              }
            }
          }
          if (spawned) positionHint(sy)
          for (const p of pickups) {
            if (collected.has(p.area) || p.y < sy + ceiling + 12 || p.y > sy + floor - 10) continue
            const px = Math.round(p.x)
            const py = Math.round(p.y - sy + Math.sin(clock * 3 + p.x) * 2)
            if (spawned && !cameraPaused && !terminalFocused() && Math.abs(x - px) < BODY + 8 &&
              feet - sy >= py - 8 && feet - sy - H <= py + 8) {
              collected.add(p.area)
              report({ coins: collected.size })
              continue
            }
            drawCoin(ctx!, px, py, clock + px / 337)
          }
          ctx!.fillStyle = accent
          for (const p of platforms) {
            if (visited.has(p.el) && p.y > sy + ceiling + 6 && p.y < sy + floor)
              ctx!.fillRect(p.left - 7, p.y - sy - 5, 4, 4)
          }
          if (cat.complete && cat.naturalWidth && spawned &&
              feet >= sy + ceiling + H - 2 && feet <= sy + floor + 2) {
            const cell = !support ? (vy < 0 ? 6 : 7)
              : Math.abs(vx) > 12 ? 2 + Math.floor(runPhase) % 4
              : clock % 4.3 > 4.14 ? 1 : 0
            ctx!.save()
            ctx!.translate(Math.round(x), Math.round(feet - sy))
            ctx!.scale(face, 1)
            ctx!.drawImage(cat, cell * FRAME_W, 0, FRAME_W, FRAME_H, -W / 2, -H, W, H)
            ctx!.restore()
          }
          const age = clock - wonAt
          if (age < 1.05) {
            ctx!.font = 'bold 13px monospace'; ctx!.textAlign = 'center'; ctx!.fillStyle = accent
            for (let i = 0; i < 16; i++) {
              const px = x + (i - 7.5) * age * 17
              const py = floor - 23 - age * (80 + i % 4 * 27) + age * age * 105
              if (px >= 8 && px <= width - 8 && py < floor && py > ceiling)
                ctx!.fillText('*+.#'[i % 4], px, py)
            }
          }
        }
        frame = requestAnimationFrame(draw)
      } catch {
        canvas!.style.visibility = 'hidden'
        onStop()
      }
    }

    window.scrollTo({ top: 0, behavior: 'instant' })
    gameScroll = window.scrollY
    status?.focus({ preventScroll: true })
    touch.current = press
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', clearInput)
    document.addEventListener('focusin', onFocus)
    const layout = new ResizeObserver(invalidate)
    for (const el of [level, header, terminal, status]) if (el) layout.observe(el)
    const palette = new MutationObserver(invalidate)
    palette.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] })
    window.addEventListener('resize', invalidate)
    window.visualViewport?.addEventListener('resize', invalidate)
    window.visualViewport?.addEventListener('scroll', invalidate)
    document.fonts?.addEventListener('loadingdone', invalidate)
    void document.fonts?.ready.then(invalidate)
    const visibility = () => {
      cancelAnimationFrame(frame); last = 0; clearInput()
      const now = performance.now()
      if (document.hidden && segmentStart !== null) {
        elapsed = updateTime(now)
        segmentStart = null
      } else if (!document.hidden && timing && !score.won && segmentStart === null) {
        segmentStart = now
      }
      if (!document.hidden && !media.matches) frame = requestAnimationFrame(draw)
    }
    canvas.style.visibility = ''
    const hintTimer = window.setTimeout(dismissHint, 5000)
    document.addEventListener('visibilitychange', visibility)
    visibility()
    return () => {
      disposed = true
      cat.onerror = null
      window.clearTimeout(hintTimer)
      cancelAnimationFrame(frame)
      layout.disconnect(); palette.disconnect()
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', clearInput)
      document.removeEventListener('focusin', onFocus)
      window.removeEventListener('resize', invalidate)
      window.visualViewport?.removeEventListener('resize', invalidate)
      window.visualViewport?.removeEventListener('scroll', invalidate)
      document.fonts?.removeEventListener('loadingdone', invalidate)
      touch.current = () => {}
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
  }, [onStop])

  return (
    <>
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[52] h-full w-full [image-rendering:pixelated] motion-reduce:hidden" />
      <div ref={hintRef} role="note" aria-label="Platformer controls at spawn" aria-hidden={!hintVisible}
        className={`pointer-events-none fixed z-[54] w-max max-w-[calc(100%_-_16px)] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 font-mono text-sm text-[var(--fg)] transition-opacity duration-300 starting:opacity-0 motion-reduce:hidden ${hintVisible ? 'opacity-100' : 'opacity-0'}`}
        style={{ visibility: 'hidden' }}>
        <span aria-hidden="true" className="absolute -bottom-[5px] left-[var(--hint-tail)] size-2 -translate-x-1/2 rotate-45 border-r border-b border-[var(--border-strong)] bg-[var(--bg)]" />
        <span className="[@media(pointer:coarse)]:hidden">←→ move · ↑ jump · ↓ drop through text · esc exit</span>
        <span className="hidden [@media(pointer:coarse)]:inline">◀ ▶ move · JUMP · ▼ drop</span>
      </div>
        <div ref={hudRef} role="region" aria-label="Platformer controls" tabIndex={-1}
          className="fixed inset-x-0 z-[55] flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[var(--border)] bg-[var(--bg-subtle)] px-3 py-1 font-mono text-sm text-[var(--fg)] focus-visible:outline-2 focus-visible:-outline-offset-2">
          <div className="flex flex-wrap gap-1 [@media(pointer:fine)]:hidden">
            {TOUCH.map(([action, text, label]) => (
              <button key={action} type="button" aria-label={label}
                className="min-h-11 min-w-11 touch-none select-none border border-[var(--border)] px-2 active:bg-[var(--fg)] active:text-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2"
                onPointerDown={e => {
                  if (e.button !== 0) return
                  e.currentTarget.setPointerCapture(e.pointerId)
                  touch.current(action, `touch:${e.pointerId}`, true)
                }}
                onLostPointerCapture={e => touch.current(action, `touch:${e.pointerId}`, false)}
                onClick={e => {
                  if (e.detail !== 0) return
                  const token = `touch:key:${action}`
                  touch.current(action, token, true)
                  touch.current(action, token, false)
                }}>
                {text}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <output aria-live="polite" aria-atomic="true"
              aria-label={`${hud.coins} of ${AREAS.length} coins collected${hud.finalMs === null ? '' : `. GG — ${formatTime(hud.finalMs)}${hud.newBest ? ', new best!' : ''}`}`}>
              <span aria-hidden="true" className="text-[#b9770c] dark:text-[#f7bf37]">●</span> {hud.coins}/{AREAS.length}
              {hud.finalMs !== null && <span className="tabular-nums">{` · GG — ${formatTime(hud.finalMs)}${hud.newBest ? ' · new best!' : ''}`}</span>}
            </output>
            <button type="button" aria-label="Exit platformer (Esc)" onClick={onStop}
              className="inline-flex min-h-11 min-w-11 items-center justify-center border border-[var(--border)] px-2 [@media(pointer:fine)]:hidden focus-visible:outline-2 focus-visible:outline-offset-2">
              ESC
            </button>
          </div>
          <div className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
            <span>time <span ref={timeRef}>0:00.0</span></span>
            {bestTime !== null && <span>· best {formatTime(bestTime)}</span>}
            <span className="hidden [@media(pointer:fine)]:inline">· ↓ drop through text · esc exit</span>
          </div>
        </div>
    </>
  )
}
