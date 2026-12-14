import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, Search, EyeOff, Eye, LayoutGrid } from 'lucide-react'
import { Discover, type Direction } from './discover'
import { Event } from './event'
import { Mark } from './visuals'
import { pages, categories, type Page, scenarios, type Scenario, type Snapshot } from './model'
import { Sketch } from './sketches'

const data: Snapshot = JSON.parse(document.getElementById('snapshot')!.textContent!)
const labels = {
  M8: 'Reference',
  A: 'Market terminal',
  B: 'Prediction market',
  C: 'Cross hybrid',
  Compare: 'Compare',
}
type View = keyof typeof labels
const options = Object.keys(labels) as View[]
const initial = new URLSearchParams(location.hash.slice(1))
const first = initial.get('view') as View
const firstPage = initial.get('page') as Page
const firstMarket = data.markets.find((m) => m.id === initial.get('id'))
const firstMode = scenarios.find((x) => initial.get('mode') === x) ?? 'Recorded'

function Thumbnail({ title, show, children }: { title: string; show: () => void; children: ReactNode }) {
  const area = useRef<HTMLDivElement>(null)
  const [scale, resize] = useState(0.45)
  useEffect(() => {
    const observer = new ResizeObserver(([e]) => resize(e.contentRect.width / 1440))
    observer.observe(area.current!)
    return () => observer.disconnect()
  }, [])
  return (
    <section className="thumb">
      <button className="between" onClick={show}>
        {title}
        <ArrowUpRight />
      </button>
      <div className="mini" ref={area} style={{ height: scale * 900 }}>
        <div inert style={{ width: 1440, transform: 'scale(' + scale + ')', transformOrigin: 'top left' }}>
          {children}
        </div>
      </div>
    </section>
  )
}

export default function App() {
  const [view, setView] = useState<View>(options.includes(first) ? first : 'C')
  const [page, setPage] = useState<Page | null>(view === 'C' && pages.includes(firstPage) ? firstPage : null)
  const [group, setGroup] = useState(categories[0]),
    [query, search] = useState('')
  const [mode, setMode] = useState<Scenario>(firstMode),
    [hidden, hide] = useState(false)
  const [selected, select] = useState(view === 'A' || view === 'B' ? '' : (firstMarket?.id ?? ''))
  const [side, setSide] = useState(0),
    [waiting, wait] = useState(false)
  const source = useRef(''),
    y = useRef(0),
    timer = useRef(0)
  const input = useRef<HTMLInputElement>(null),
    main = useRef<HTMLElement>(null)
  const market = data.markets.find((m) => m.id === selected)
  const canSearch = !page && !market && view !== 'Compare' && view !== 'M8'
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (e.key === '/' && canSearch && document.activeElement !== input.current) {
        e.preventDefault()
        input.current?.focus()
      }
      if (e.key === 'Escape' && input.current === document.activeElement) {
        search('')
        main.current?.focus()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [canSearch])
  useEffect(() => () => clearTimeout(timer.current), [])
  const move = () =>
    requestAnimationFrame(() => {
      if (!restoring.current) {
        window.scrollTo(0, 0)
        main.current?.focus({ preventScroll: true })
      }
    })
  function choose(i: number) {
    clearTimeout(timer.current)
    setSide(i)
    wait(true)
    timer.current = window.setTimeout(() => wait(false), mode === 'Delayed side' ? 3000 : 550)
  }
  function open(id: string) {
    if (!market) {
      source.current = document.activeElement?.classList.contains('action')
        ? '.action'
        : 'button.tape[data-market="' + id + '"]'
      y.current = window.scrollY
    }
    clearTimeout(timer.current)
    wait(false)
    setSide(0)
    setPage(null)
    select(id)
    move()
  }
  const restoring = useRef(false)
  function back() {
    restoring.current = true
    if (mode === 'Unreliable' || mode === 'Cap warning' || mode === 'Delayed side') setMode('Recorded')
    select('')
    setPage(null)
  }
  useLayoutEffect(() => {
    if (restoring.current && !market) {
      restoring.current = false
      const previous = source.current ? document.querySelector<HTMLElement>(source.current) : null
      window.scrollTo(0, y.current)
      if (previous) previous.focus({ preventScroll: true })
      else main.current?.focus({ preventScroll: true })
    }
  }, [market])
  function change(v: View) {
    setView(v)
    setPage(null)
    if (v === 'A' || v === 'B') {
      select('')
      if (mode === 'Delayed side' || mode === 'Cap warning' || mode === 'Unreliable') setMode('Recorded')
    }
    window.scrollTo(0, 0)
  }
  function simulate(value: Scenario) {
    clearTimeout(timer.current)
    wait(false)
    setMode(value)
    if (value === 'Unreliable') open('58157')
    else if ((value === 'Cap warning' || value === 'Delayed side') && selected !== '1488') open('1488')
    else if (value === 'Sparse') {
      if (market) select('')
      setGroup(categories[0])
      search('')
      window.scrollTo(0, 0)
    }
  }
  const sample = mode === 'Sparse' ? data.markets.slice(0, 2) : data.markets
  const filter = (g: string) => {
    setGroup(g || categories[0])
    if (!g) search('')
  }
  const isEvent = !!market && !page
  function screen(v: Direction) {
    const c = v === 'C'
    return (
      <div className={'design ' + v}>
        <header>
          <div className="wrap mast">
            <span className="brand" style={{ visibility: hidden ? 'hidden' : 'visible' }}>
              <Mark />
              CROSS
            </span>
            <nav aria-label="Workspaces">
              {(['Discover', ...pages] as const).map((s) => (
                <button
                  key={s}
                  disabled={!c && s !== 'Discover'}
                  aria-current={(page ?? 'Discover') === s ? 'page' : undefined}
                  onClick={() => {
                    if (s === 'Discover') {
                      if (market) back()
                      else {
                        setPage(null)
                        if (!page) filter('')
                        move()
                      }
                    } else {
                      setPage(s)
                      select('')
                      move()
                    }
                  }}
                >
                  {s}
                </button>
              ))}
            </nav>
            {!page && !market && (
              <label className="search">
                <Search />
                <input
                  ref={view === v ? input : null}
                  type="search"
                  aria-label="Find a market"
                  placeholder="Find a market"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                <kbd>/</kbd>
              </label>
            )}
            <span className="network">Testnet</span>
          </div>
        </header>
        <main className="wrap" tabIndex={-1} ref={view === v ? main : null}>
          {page ? (
            <Sketch page={page} data={data} />
          ) : market && c ? (
            <Event
              key={market.id}
              market={market}
              side={side}
              mode={mode}
              choose={choose}
              back={back}
              waiting={waiting}
            />
          ) : (
            <Discover
              data={sample}
              variant={v}
              group={group}
              query={query}
              mode={mode}
              filter={filter}
              open={open}
            />
          )}
        </main>
      </div>
    )
  }
  const ref = (
    <img
      className="reference"
      alt={'M8 desktop capture · ' + (isEvent ? 'Buffalo Bills, 500 Yes' : 'Discover')}
      src={data.references[isEvent ? 1 : 0]}
    />
  )
  const preview = view === 'Compare' || view === 'M8'
  return (
    <>
      <div className="review">
        <div className="wrap reviewrow">
          <span className="reviewname">
            M9 <span> / </span>{' '}
            {page
              ? 'Sketch'
              : view === 'C'
                ? 'Prototype'
                : view === 'M8'
                  ? 'Snapshot'
                  : view === 'Compare'
                    ? 'Review'
                    : 'Sketch'}
          </span>
          <div className="switch">
            {options.map((v) => (
              <button key={v} aria-pressed={view === v} onClick={() => change(v)}>
                {v === 'Compare' ? <LayoutGrid /> : v}
                {v !== 'M8' && <span>{labels[v]}</span>}
              </button>
            ))}
          </div>
          {preview ? (
            <button className="select" onClick={() => (isEvent ? select('') : open('1488'))}>
              {isEvent ? 'Show Discover' : 'Show Event'}
            </button>
          ) : (
            !page && (
              <select
                aria-label="Fixture scenario"
                value={mode}
                onChange={(e) => simulate(e.target.value as Scenario)}
              >
                {scenarios
                  .filter(
                    (s) =>
                      view === 'C' ||
                      !['Delayed side', 'Cap warning', 'Unreliable'].includes(s) ||
                      s === mode,
                  )
                  .map((s) => (
                    <option key={s}>{s}</option>
                  ))}
              </select>
            )
          )}
          <button
            className="icon"
            disabled={view === 'M8'}
            aria-label="Hide Cross branding"
            title="Toggle Cross branding"
            aria-pressed={hidden}
            onClick={() => hide(!hidden)}
          >
            {hidden ? <Eye /> : <EyeOff />}
          </button>
        </div>
      </div>
      {preview && (
        <div className="refnote">
          M8 is a fixed desktop capture {isEvent ? 'of Buffalo · 500 Yes' : ''}.{' '}
          {view === 'Compare' ? 'Choose a title to open at full size.' : ''}
        </div>
      )}
      {view === 'M8' ? (
        ref
      ) : view === 'Compare' ? (
        <div className="compare">
          {(isEvent ? (['M8', 'C'] as const) : (['M8', 'A', 'B', 'C'] as const)).map((v) => (
            <Thumbnail key={v} title={v + ' / ' + labels[v]} show={() => change(v)}>
              {v === 'M8' ? ref : screen(v)}
            </Thumbnail>
          ))}
        </div>
      ) : (
        screen(view)
      )}
    </>
  )
}
