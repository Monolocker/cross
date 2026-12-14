import { ArrowRight, ArrowUpRight, ChevronRight, Clock3, Layers } from 'lucide-react'
import { categories, cents, trend, venues, verdict, rows, units, type Market, type Scenario } from './model'
import { Field, Trace, SymbolMark, VenueLabel } from './visuals'

export type Direction = 'A' | 'B' | 'C'
interface Props {
  data: Market[]
  group: string
  query: string
  mode: Scenario
  variant: Direction
  filter: (value: string) => void
  open: (id: string) => void
}
const category = (m: Market) => (m.sports ? 'Sports' : m.id === '53915' ? 'Commodities' : 'Crypto')
const title = (m: Market) => (m.sports ? '2027 NFL champion' : category(m))
function Delta({ m }: { m: Market }) {
  const n = m.change24h
  return n === null || m.quality === 'unreliable' ? (
    <b className="dim">—</b>
  ) : (
    <b className={n < 0 ? 'negative' : 'positive'}>
      {n > 0 ? '+' : ''}
      {(n * 100).toFixed(2)} pts
    </b>
  )
}
function Trend({ m }: { m: Market }) {
  return (
    <span
      className={'trend ' + trend(m.history)}
      role="img"
      aria-label={m.history.length ? 'Seven day trend ' + trend(m.history) : 'No recorded trend'}
    >
      <Trace values={m.history.map((c) => c[1])} />
    </span>
  )
}
function Offer({ m, mode }: { m: Market; mode: Scenario }) {
  const q = rows(m, 0, mode)[0]
  return <b className={q ? '' : 'unavailable'}>{q ? cents(q.bestAsk) : mode === 'Loading' ? '…' : '—'}</b>
}

export function Notice({ mode }: { mode: Scenario }) {
  const text = {
    Recorded: '',
    Sparse: 'Two-market sample · Only Buffalo is linked.',
    Loading: 'Simulated delay · Waiting for venue quotes. Coverage and costs are pending.',
    'Read failed':
      'Simulated read failure · Venue quotes unavailable. Choose Recorded to restore the snapshot.',
    'Old books': 'Simulated stale feed · Refresh failed. All previous estimates are for reference only.',
    Unreliable: 'Unreliable books have no execution estimate.',
    'Delayed side': 'Simulated delay · Change sides to see the estimate clear for three seconds.',
    'Cap warning': 'Simulated limit example in the ticket · The recorded comparison stays at 500 contracts.',
  }[mode]
  return text ? (
    <div className="notice" role="status">
      {text}
    </div>
  ) : null
}

function CompareLead({ m, mode, open }: { m: Market; mode: Scenario; open: Props['open'] }) {
  const quotes = rows(m, 0, mode)
  const lead = verdict(quotes)
  return (
    <section className="lead">
      <div className="illustrated">
        <Field />
        <div className="arttext">
          <h1>{m.name}</h1>
          <span className="context">Football · 2027 NFL champion</span>
          <span className="meta">
            <b>${units(m.volume24h)}</b> volume · 24h
          </span>
          <button className="action" data-market={m.id} onClick={() => open(m.id)}>
            Compare venues <ArrowRight />
          </button>
        </div>
      </div>
      <div className="leadquotes">
        <div className="between">
          <strong>
            Buy <span className="positive">Yes</span> <span className="dim">/</span> <b>500</b> contracts
          </strong>
          <span className="stamp">
            <Clock3 /> {quotes.length ? 'Old books · Dec 4' : 'No quotes'}
          </span>
        </div>
        <div className="ladder label">
          <span>Venue</span>
          <span>Best ask</span>
          <span className="extra">Avg fill</span>
          <span className="extra">Cost now</span>
          <span>Break-even</span>
        </div>
        {quotes.map((q) => (
          <div className={'ladder ' + (lead?.venue === venues[q.venue] ? 'best' : '')} key={q.venue}>
            <span className="dated">
              <VenueLabel name={q.venue} />
              <b>{q.bookTime.slice(11, 19)} UTC</b>
            </span>
            <b>{cents(q.bestAsk)}</b>
            <b className="extra">{cents(q.averagePrice)}</b>
            <b className="extra">${(q.costPerContract * 500).toFixed(2)}</b>
            <b>{cents(q.breakEven)}</b>
          </div>
        ))}
        {!quotes.length && <p>{mode === 'Loading' ? 'Waiting for quotes…' : 'Quotes unavailable'}</p>}
        <div className="footnote">
          {lead ? (
            <>
              <strong className="accent">{lead.venue}</strong> has the lowest break-even ·{' '}
              <b>{lead.difference}</b> below {lead.runner} after fees and slippage.{' '}
              <span className="caution">Settlement rules differ.</span>
            </>
          ) : (
            'No ranking until quotes arrive.'
          )}
        </div>
      </div>
    </section>
  )
}

function Board({ list, mode }: { list: Market[]; mode: Scenario }) {
  return (
    <div className="board">
      <div className="gridline label">
        <span>HIP-4 · Yes ask</span>
        <span>
          HL<span className="extend"> / Hyperliquid</span>
        </span>
        <span>
          PM<span className="extend"> / Polymarket</span>
        </span>
        <span>
          KS<span className="extend"> / Kalshi</span>
        </span>
        <span>Book</span>
        <span>24h</span>
        <span>7d</span>
        <span>Vol 24h</span>
      </div>
      {list.map((m) => {
        const quotes = rows(m, 0, mode)
        return (
          <div key={m.id} className="gridline">
            <strong>{m.name}</strong>
            {[0, 1, 2].map((i) => (
              <b className={i ? 'dim' : 'accent'} key={i}>
                {quotes[i] ? cents(quotes[i].bestAsk) : mode === 'Loading' ? '…' : '—'}
              </b>
            ))}
            {mode === 'Loading' || mode === 'Read failed' ? (
              <span className="dim">—</span>
            ) : (
              <span className={'quality ' + m.quality}>{m.quality}</span>
            )}
            <Delta m={m} />
            <Trend m={m} />
            <b>${units(m.volume24h)}</b>
          </div>
        )
      })}
      <p className="footnote">
        Yes asks in cents · HL Hyperliquid / PM Polymarket / KS Kalshi · — unavailable · Comparable contracts
        can settle differently.
      </p>
      {list[0] && (
        <div className="panelchart">
          <h2>
            {list[0].name} <span className="dim">/ Hyperliquid Yes · 7d</span>
          </h2>
          <Trend m={list[0]} />
        </div>
      )}
    </div>
  )
}

function Groups({ list, mode }: { list: Market[]; mode: Scenario }) {
  return (
    <div className="groups">
      {categories.slice(1, 4).map((group) => {
        const members = list.filter((m) => category(m) === group)
        const prices = members.length ? rows(members[0], 0, mode) : []
        return members.length ? (
          <section key={group}>
            <div className="poster">
              <Field kind={group === 'Sports' ? 'sports' : group} />
              <h2>{group === 'Sports' ? '2027 NFL champion' : group}</h2>
              <span className="context">{group === 'Sports' ? 'Football' : 'Price targets'}</span>
            </div>
            <div className="between label">
              <span>Outcome</span>
              <span>Yes ask · HL</span>
            </div>
            {members.map((m) => (
              <div key={m.id} className="entry">
                <SymbolMark m={m} />
                <strong>
                  {m.name}
                  {m.quality === 'unreliable' && <small>Unreliable book</small>}
                </strong>
                <Offer m={m} mode={mode} />
              </div>
            ))}
            {group === 'Sports' && members[0].id === '1488' ? (
              <p className="footnote">
                Buffalo Bills ·{' '}
                {prices.length === 3 ? (
                  <>
                    Polymarket <b>{cents(prices[1].bestAsk)}</b> / Kalshi <b>{cents(prices[2].bestAsk)}</b>
                    <small className="caution">Settlement rules differ.</small>
                  </>
                ) : (
                  'Venue comparison unavailable.'
                )}
              </p>
            ) : (
              <div className="panelchart">
                <strong>{members[0].name.split(' ')[0]} · Yes / 7d</strong>
                <Trend m={members[0]} />
              </div>
            )}
          </section>
        ) : null
      })}
    </div>
  )
}

export function Discover({ data, group, query, mode, variant, filter, open }: Props) {
  const list = data.filter(
    (m) =>
      (group === categories[0] || group === category(m) || (group === 'Linked' && m.id === '1488')) &&
      m.question.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const lead = list.find((m) => m.id === '1488')
  return (
    <>
      <Notice mode={mode} />
      <div className="toolbar">
        <div className="filters">
          {categories.map((s, i) => (
            <button key={s} onClick={() => filter(s)} aria-pressed={s === group}>
              {i === 4 && <Layers />}
              {s}
            </button>
          ))}
        </div>
        <span className="dim">
          HIP-4 ·{' '}
          {mode === 'Loading'
            ? 'Waiting for venues'
            : mode === 'Read failed'
              ? 'Venue error'
              : 'Recorded Dec 4, 2026'}
        </span>
      </div>
      {!list.length ? (
        <div className="empty">
          <h2>No matching markets</h2>
          <button className="textlink" onClick={() => filter('')}>
            Clear search and filters
          </button>
        </div>
      ) : variant === 'A' ? (
        <Board list={list} mode={mode} />
      ) : variant === 'B' ? (
        <Groups list={list} mode={mode} />
      ) : (
        <>
          {lead && <CompareLead m={lead} mode={mode} open={open} />}
          <div className="sectiontitle">
            <h2>
              {group === 'All markets' ? 'Market watch' : group} <b className="dim">{list.length}</b>
            </h2>
            <span className="dim">HIP-4 · Yes asks</span>
          </div>
          <div className="tape label">
            <span>Outcome</span>
            <span>7d trend</span>
            <span>24h</span>
            <span>Best ask</span>
            <span>Book</span>
            <span>Volume · 24h</span>
            <span>Venues</span>
            <span />
          </div>
          {list.map((m) => (
            <button
              className="tape"
              key={m.id}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault()
                  const target =
                    e.key === 'ArrowDown'
                      ? e.currentTarget.nextElementSibling
                      : e.currentTarget.previousElementSibling
                  if (target instanceof HTMLButtonElement) target.focus()
                }
              }}
              data-market={m.id}
              onClick={() => open(m.id)}
            >
              <span className="identifier">
                <SymbolMark m={m} />
                <span>
                  <strong>{m.name}</strong>
                  <small>{title(m)}</small>
                </span>
              </span>
              <Trend m={m} />
              <Delta m={m} />
              <Offer m={m} mode={mode} />
              {mode === 'Loading' || mode === 'Read failed' ? (
                <span className="dim">—</span>
              ) : (
                <span className={'quality ' + m.quality}>{m.quality}</span>
              )}
              <b>${units(m.volume24h)}</b>
              <span className="venues">
                {mode === 'Loading'
                  ? '…'
                  : mode === 'Read failed'
                    ? '—'
                    : m.id === '1488'
                      ? 'HL · PM · KS'
                      : 'HL'}
              </span>
              {m.id === '1488' ? <ArrowUpRight /> : <ChevronRight />}
            </button>
          ))}
          <p className="footnote">
            Snapshot · Old quotes · HL Hyperliquid / PM Polymarket / KS Kalshi · Select a row for book times
            and costs.
          </p>
        </>
      )}
    </>
  )
}
