import { type Page, type Snapshot, units, money } from './model'
import { Trace } from './visuals'
import { KeyRound, ShieldCheck, Wallet } from 'lucide-react'

const short = (s: string) => s.slice(0, 6) + '…' + s.slice(-5)
function Ledger({ heads, values }: { heads: string[]; values: string[][] }) {
  return (
    <div className="scroll" tabIndex={0} role="region" aria-label="Snapshot table">
      <table>
        <thead>
          <tr>
            {heads.map((t) => (
              <th key={t}>{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {values.map((row, i) => (
            <tr key={i}>
              {row.map((v, j) => (
                <td key={j} className={v.startsWith('+') ? 'positive' : v.startsWith('−') ? 'negative' : ''}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Sketch({ page, data }: { page: Page; data: Snapshot }) {
  const { trader: t, rankings, deployers } = data
  return (
    <div className="sketch">
      <div className="sectiontitle">
        <h1>{page}</h1>
        <span className="stamp">
          Read-only sketch ·{' '}
          {page === 'Portfolio' || page === 'Settings' ? 'Simulated account' : 'Dec 4, 2026'}
        </span>
      </div>
      {page === 'Portfolio' ? (
        <>
          <div className="balance">
            <div>
              Positions at mark
              <h1>
                <b>$359.14</b>
              </h1>
            </div>
            <div>
              Unrealized PnL · before fees
              <h1 className="positive">
                <b>+$11.14</b>
              </h1>
            </div>
          </div>
          <h2>Positions</h2>
          <Ledger
            heads={['Outcome', 'Side', 'Available', 'On hold', 'Entry', 'Mark', 'Value', 'PnL']}
            values={[
              [
                'France · 2026 World Cup champion',
                'No',
                '200',
                '100',
                '80.00¢',
                '75.21¢',
                '$225.64',
                '−$14.36',
              ],
              ['BTC-USD above 100000 · Oct 1', 'Yes', '200', '0', '41.00¢', '55.21¢', '$110.42', '+$28.42'],
              ['BTC above 100000 · Dec 31', 'No', '0', '50', '52.00¢', '46.16¢', '$23.08', '−$2.92'],
            ]}
          />
          <h2>Open orders</h2>
          <Ledger
            heads={['Outcome', 'Order', 'Contracts', 'Limit']}
            values={[
              ['BTC-USD above 100000 · Oct 1', 'Buy Yes', '100', '38¢'],
              ['France · 2026 World Cup champion', 'Sell No', '100', '78¢'],
              ['BTC above 100000 · Dec 31', 'Sell No', '50', '56¢'],
            ]}
          />
        </>
      ) : page === 'Leaderboard' ? (
        <>
          <div className="between">
            <strong>Net realized PnL · 7 days</strong>
            <small>First 12 of 1,784 ranked</small>
          </div>
          <Ledger
            heads={['Rank', 'Trader', 'Net PnL ↓', 'Volume', 'Fees', 'Markets', 'W / L']}
            values={rankings.map((r, i) => [
              String(i + 1),
              short(r.address),
              '+' + money(r.netPnl),
              money(r.volume),
              money(r.fees),
              units(r.markets),
              r.wins + ' / ' + r.losses,
            ])}
          />
          <small>
            47 traders excluded for incomplete history. Figures include settlement and trading fees.
          </small>
        </>
      ) : page === 'Trader' ? (
        <>
          <h2>{short(t.address)} · 7 days</h2>
          <div className="workspace">
            <section className="pnl">
              <span>Cumulative net PnL</span>
              <h1 className="positive">
                <b>+{money(t.stats.netPnl)}</b>
              </h1>
              <Trace values={t.pnlSeries.map((p) => p.pnl)} step />
              <div className="between">
                <small>Nov 27</small>
                <small>Dec 4</small>
              </div>
            </section>
            <aside className="ticket">
              <h2>Activity</h2>
              {Object.entries({
                Volume: money(t.stats.volume),
                Fees: money(t.stats.fees),
                Markets: t.stats.markets,
                Wins: t.stats.wins,
                Losses: t.stats.losses,
              }).map(([k, v]) => (
                <div key={k} className="pair">
                  {k}
                  <b>{v}</b>
                </div>
              ))}
            </aside>
          </div>
          <h2>Recently settled</h2>
          <Ledger
            heads={['Market', 'Volume', 'Fees', 'Net PnL']}
            values={t.resolved.map((r) => [
              r.title || 'Untitled',
              money(r.volume),
              money(r.fees),
              (r.netPnl >= 0 ? '+' : '−') + money(Math.abs(r.netPnl)),
            ])}
          />
        </>
      ) : page === 'Deployers' ? (
        <>
          <div className="between">
            <strong>Open HIP-4 markets by deployer</strong>
            <small>24h volume · highest first</small>
          </div>
          {deployers
            .slice()
            .sort((a, b) => b.volume24h - a.volume24h)
            .map((d) => (
              <section className="deployer" key={d.venue}>
                <div>
                  <h2>{d.venue || 'Hyperliquid'}</h2>
                  <small>{d.marketCount} markets</small>
                </div>
                <div>
                  <div className="meter">
                    {Object.entries(d.bookQuality).map(([k, v]) => (
                      <i key={k} className={k} style={{ flex: v }} />
                    ))}
                  </div>
                  <small>
                    {Object.entries(d.bookQuality)
                      .map(([k, v]) => (v ? v + ' ' + k : ''))
                      .filter(Boolean)
                      .join(' · ') || 'No books'}
                  </small>
                </div>
                <div>
                  <small>Busiest market</small>
                  {d.topMarketQuestion || '—'}
                </div>
                <b>{money(d.volume24h)}</b>
              </section>
            ))}
        </>
      ) : (
        <div className="settings">
          <section>
            <Wallet />
            <div>
              <h2>Wallet</h2>
              <p>Fixture wallet · 0x0000…ee01</p>
              <small>Only your public address is shared.</small>
            </div>
            <span className="positive">Connected</span>
          </section>
          <section>
            <KeyRound />
            <div>
              <h2>Trading key</h2>
              <p>
                Expires Dec 4, 2026 · <b>22:20 UTC · 4:20 PM CST</b>
              </p>
              <small>
                Stored in this tab. The key can place and cancel orders. It cannot transfer funds.
              </small>
            </div>
            <span className="stamp">40 min left</span>
          </section>
          <section>
            <ShieldCheck />
            <div>
              <h2>Order limits</h2>
              <p>
                Buys up to <b>900 USDC</b> · <b>±5¢</b> price band
              </p>
              <small>Trading disabled in this preview.</small>
            </div>
            <span className="network">Testnet</span>
          </section>
        </div>
      )}
    </div>
  )
}
