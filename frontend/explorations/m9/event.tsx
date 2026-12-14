import { useId, useState } from 'react'
import { ArrowLeft, LockKeyhole, TriangleAlert } from 'lucide-react'
import {
  cents,
  depthPrice,
  quoteName,
  line,
  money,
  verdict,
  slip,
  rows,
  time,
  units,
  venues,
  type Market,
  type Scenario,
  type Venue,
} from './model'
import { VenueLabel, SymbolMark } from './visuals'
import { Notice } from './discover'

function History({ market }: { market: Market }) {
  const [offset, setOffset] = useState(market.history.length - 1)
  const id = useId(),
    values = market.history.map((c) => c[1])
  if (!values.length) return <p>No recorded price history.</p>
  const [date, close] = market.history[offset]
  const low = Math.min(...values),
    high = Math.max(...values)
  const path = line(values, 600, 154)
  return (
    <section className="history">
      <div className="between">
        <strong>Yes history · 7d</strong>
        <b>{cents(close)}</b>
      </div>
      <div className="plot">
        <svg viewBox="0 0 600 154" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={id} x2="0" y2="1">
              <stop stopColor="var(--blue)" stopOpacity=".24" />
              <stop offset="1" stopColor="var(--blue)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[3, 77, 151].map((y) => (
            <path key={y} d={'M0 ' + y + 'h600'} stroke="var(--color-line-strong)" strokeDasharray="3 4" />
          ))}
          <path d={path + 'L600 154H0Z'} fill={'url(#' + id + ')'} />
          <path
            d={path}
            stroke="var(--blue)"
            fill="none"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
          />
          <path
            d={'M' + (600 * offset) / (values.length - 1) + ' 0v154'}
            stroke="currentColor"
            strokeDasharray="3 4"
          />
        </svg>
        <input
          type="range"
          min="0"
          max={values.length - 1}
          aria-label="Hyperliquid Yes history"
          aria-valuetext={date.slice(0, 10) + ' ' + time(date) + ' ' + cents(close)}
          value={offset}
          onChange={(e) => setOffset(+e.target.value)}
        />
        <div className="axis">
          {[high, (high + low) / 2, low].map((n, i) => (
            <b key={i}>{cents(n)}</b>
          ))}
        </div>
      </div>
      <small>
        Yes close ·{' '}
        <b>
          {date.slice(0, 10)} {time(date)}
        </b>
      </small>
    </section>
  )
}

interface Props {
  market: Market
  side: number
  mode: Scenario
  waiting: boolean
  choose: (i: number) => void
  back: () => void
}
export function Event({ market: m, side, mode, waiting, choose, back }: Props) {
  const [inspected, inspect] = useState<Venue['venue']>('hyperliquid')
  const quotes = rows(m, side, mode, waiting)
  const q = quotes.find((r) => r.venue === inspected) ?? quotes[0]
  const hl = quotes[0],
    book = m.sides[side],
    label = side ? 'No' : 'Yes'
  const unavailable =
    waiting || mode === 'Loading'
      ? 'Waiting for ' + label + ' quotes…'
      : mode === 'Read failed'
        ? 'Venue estimates unavailable.'
        : m.quality === 'unreliable'
          ? 'Unreliable book · No usable estimate.'
          : 'No recorded estimate for this side.'
  const lowest = verdict(quotes)
  return (
    <>
      <button className="back" onClick={back}>
        <ArrowLeft /> Discover
      </button>
      <Notice mode={mode} />
      <div className="eventhead">
        <SymbolMark m={m} />
        <div>
          <h1>{m.name}</h1>
          <small>{m.sports ? 'Football · 2027 NFL champion' : 'HIP-4 · Price target'}</small>
        </div>
        <div className="seg" role="group" aria-label="Contract side">
          {['Yes', 'No'].map((s, i) => (
            <button
              key={i}
              disabled={!m.sides[i]}
              onClick={() => {
                if (i !== side) choose(i)
              }}
              aria-pressed={i === side}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className="workspace">
        <button className="jump textlink" onClick={() => document.getElementById('ticket')?.focus()}>
          Jump to read-only ticket
        </button>
        <div className="left">
          <div className="between">
            <h2>
              Buy <span className={side ? 'negative' : 'positive'}>{label}</span> · <b>500</b> contracts
            </h2>
            <span className="stamp">Dec 4, 2026 · Archived</span>
          </div>
          <div role="status" className="verdict">
            {!hl ? (
              unavailable
            ) : lowest ? (
              <>
                <strong>{lowest.venue}</strong> breaks even at <b>{lowest.cost}</b> · {lowest.difference}{' '}
                below {lowest.runner}.
              </>
            ) : (
              'Hyperliquid only · No other venue linked.'
            )}
          </div>
          {hl && (
            <>
              {quotes.length > 1 && (
                <div className="costrow label">
                  <span>Venue</span>
                  <span>Best ask</span>
                  <span>Avg fill</span>
                  <span>Cost now</span>
                  <span>Break-even</span>
                  <span />
                </div>
              )}
              {quotes.length > 1 &&
                quotes.map((r) => (
                  <button
                    key={r.venue}
                    className="costrow"
                    aria-label={(r === q ? 'Inspecting ' : 'Inspect ') + quoteName(r)}
                    aria-controls="inspection"
                    onClick={() => inspect(r.venue)}
                    aria-pressed={q.venue === r.venue}
                  >
                    <span className="dated">
                      <VenueLabel name={r.venue} />
                      <b>{r.bookTime.slice(11, 19)} UTC</b>
                    </span>
                    <b>{cents(r.bestAsk)}</b>
                    <b>{cents(r.averagePrice)}</b>
                    <b>{money(r.costPerContract * 500)}</b>
                    <b className={lowest?.venue === venues[r.venue] ? 'accent' : ''}>{cents(r.breakEven)}</b>
                    <span className="inspect">{r === q ? 'Inspecting' : 'Inspect'}</span>
                  </button>
                ))}
              <div
                className="inspection"
                id="inspection"
                role="region"
                aria-label="Venue details"
                aria-live="polite"
              >
                <div className="between">
                  <strong>
                    {venues[q.venue]} · Estimated fill <b>{q.filled}/500</b>
                  </strong>
                  <small>
                    Estimate at <b>{time(q.bookTime)}</b>
                  </small>
                </div>
                <div className={'fees ' + (quotes.length > 1 ? 'compact' : '')}>
                  {quotes.length === 1 && (
                    <span>
                      Best ask <b>{cents(q.bestAsk)}</b>
                    </span>
                  )}
                  <span>
                    Avg fill <b>{cents(q.averagePrice)}</b>
                  </span>
                  <span>
                    Cost now <b>{money(q.costPerContract * 500)}</b>
                  </span>
                  {quotes.length === 1 && (
                    <span>
                      Break-even <b>{cents(q.breakEven)}</b>
                    </span>
                  )}
                </div>
                <div className="fees">
                  <span>
                    Slippage / contract <b>{slip(q.slippage)}</b>
                  </span>
                  <span>
                    Fee now <b>{money(q.feeNow)}</b>
                  </span>
                  <span>
                    Fee if it wins <b>{money(q.feeIfWins)}</b>
                  </span>
                </div>
                <details>
                  <summary>Base taker fees · Your tier may differ</summary>
                  <p>
                    {q.feeBasis}. Cost now includes the opening fee. Break-even also accounts for fees on a
                    winning payout.
                  </p>
                </details>
              </div>
            </>
          )}
          {m.links.length > 0 && (
            <div className="rules">
              <TriangleAlert />
              <div>
                <strong>Comparable contracts · Settlement rules differ</strong>
                <p>
                  Hyperliquid uses a Feb 21 deadline. Polymarket allows until Mar 31. Kalshi follows the
                  declared winner.
                </p>
                <details>
                  <summary>Read settlement differences</summary>
                  {m.links.map((l) => (
                    <p key={l.venue}>{l.note}</p>
                  ))}
                </details>
              </div>
            </div>
          )}
          <div className="under">
            {side ? (
              <section>
                <strong>Price history</strong>
                <small>Only Yes prices were recorded for this market.</small>
                <details>
                  <summary>Show Yes history instead</summary>
                  <History market={m} />
                </details>
              </section>
            ) : (
              <History market={m} />
            )}
            <section>
              <div className="between">
                <strong>HL depth · {label}</strong>
                {hl && <span className={'quality ' + m.quality}>{m.quality}</span>}
              </div>
              {book && hl ? (
                <>
                  <small className="depthtime">
                    Separate depth capture · <b>{time(book.fetchedAt)}</b>
                  </small>
                  {book.asks[0] && cents(book.asks[0].price) !== cents(hl.bestAsk) && (
                    <small className="caution">
                      Depth ask {cents(book.asks[0].price)} differs from the {cents(hl.bestAsk)} estimate ask.
                    </small>
                  )}
                  <div className="depth label">
                    <span>Bid size</span>
                    <span>Bid</span>
                    <span>Ask</span>
                    <span>Ask size</span>
                  </div>
                  {book.bids.map((bid, i) => {
                    const ask = book.asks[i]
                    return (
                      <div key={i} className="depth">
                        <b>{units(bid.size)}</b>
                        <b className="positive">{depthPrice(bid.price)}</b>
                        <b className="negative">{ask ? depthPrice(ask.price) : '—'}</b>
                        <b>{ask ? units(ask.size) : '—'}</b>
                      </div>
                    )
                  })}
                </>
              ) : (
                <p>{unavailable}</p>
              )}
            </section>
          </div>
        </div>
        <aside className="ticket">
          <div className="between">
            <VenueLabel name="hyperliquid" />
            <span className="network">Testnet</span>
          </div>
          <h2 id="ticket" tabIndex={-1}>
            Hyperliquid ticket only
          </h2>
          <strong>{m.name}</strong>
          <div className="pair">
            <span>Buy {label}</span>
            <b>500 contracts</b>
          </div>
          {hl ? (
            <>
              <div className="pair">
                <span>Average fill</span>
                <b>{cents(hl.averagePrice)}</b>
              </div>
              <div className="pair">
                <span>Fee if it wins</span>
                <b>{money(hl.feeIfWins)}</b>
              </div>
              <div className="pair">
                <span>Break-even</span>
                <b>{cents(hl.breakEven)}</b>
              </div>
              <div className="pair total">
                Cost now <b>{money(hl.costPerContract * 500)}</b>
              </div>
              <small>
                HL estimate · <b>{time(hl.bookTime)}</b>
              </small>
            </>
          ) : (
            <p>{unavailable}</p>
          )}
          <div className="safety">
            <strong>Testnet safeguards</strong>
            <div className="pair">
              <span>Buy cap</span>
              <b>900 USDC</b>
            </div>
            <div className="pair">
              <span>Price band</span>
              <b>±5¢</b>
            </div>
            <div className="pair">
              <span>Trading key</span>
              <span>
                None · <b>24h</b> expiry
              </span>
            </div>
          </div>
          {mode === 'Cap warning' && (
            <div className="notice">Simulation only · A 950 USDC buy would exceed the cap by 50 USDC.</div>
          )}
          <div className="locked">
            <LockKeyhole /> Preview only · Orders off
          </div>
          <small>Recorded prices only. No testnet match verified. No wallet or trading key connected.</small>
        </aside>
      </div>
    </>
  )
}
