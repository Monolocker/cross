// Tabs through each page in fixture mode and fails when a focused control
// shows no focus indicator (DESIGN.md, Keyboard: focus rings are always
// visible), or sits mostly out of view: off-screen, or clipped by an
// ancestor that hides overflow (the feed ticker once paused mid-slide with
// its focused item off the left edge). Catches the Tailwind v4 trap where `outline-none` (or
// `outline-hidden`) sets --tw-outline-style: none, so a later
// `focus-visible:outline-2` draws a 2px outline of style none.
//
//   npm run build && npx vite preview --port 4173 --strictPort &
//   npm run focus:check
//
// Options:
//   --base <url>   the app (default http://localhost:4173)
//   --tabs <n>     Tab presses per page (default 160)

import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { announceWallets, loadConfig, writeInstallFile } from './install.mjs'

const SESSION = 'cross-focus'
const CLI_CONFIG = join(dirname(fileURLToPath(import.meta.url)), 'cli.config.json')

function arg(name, fallback) {
  const index = process.argv.indexOf(`--${name}`)
  return index === -1 ? fallback : process.argv[index + 1]
}
const base = arg('base', 'http://localhost:4173').replace(/\/$/, '')
const tabs = Number(arg('tabs', '160'))

const { manifest, config } = await loadConfig()
const m = manifest.markets

// The captured 1488 links with the Kalshi one marked automatic, as in
// screenshots.mjs (withAutoLink), so its menu offers Review.
const elsewhereFile = join(config.fixtures, manifest.routes[`/markets/${m.multiOutcome}/elsewhere`].file)
const autoLinks = JSON.parse(await readFile(elsewhereFile, 'utf8')).map((entry) =>
  entry.link.venue === 'kalshi' ? { ...entry, link: { ...entry.link, source: 'auto', note: 'Matched automatically. Rules not reviewed.' } } : entry,
)
const ticketWallet = `if (!page.url().startsWith(${JSON.stringify(base)})) await page.goto(${JSON.stringify(base + '/')});
      await page.evaluate(() => {
        localStorage.setItem('cross.fixture.wallet', '1');
        localStorage.setItem('cross.wallet.rdns', 'test.cross.fixture');
        sessionStorage.setItem('cross.agent.testnet.0x00000000000000000000000000000000c0ffee01', JSON.stringify({
          privateKey: '0x00000000000000000000000000000000000000000000000000000000000000c6',
          address: '0x1745ceba112b0a41638e235ec59b35adf37b70ab',
          name: 'cross fixture',
          approvedAt: Date.parse('2026-12-04T09:00:00Z'),
          validUntil: Date.parse('2027-12-04T09:00:00Z'),
        }));
      });`
const clearTicketWallet = `await page.evaluate(() => { localStorage.removeItem('cross.fixture.wallet'); localStorage.removeItem('cross.wallet.rdns'); sessionStorage.removeItem('cross.agent.testnet.0x00000000000000000000000000000000c0ffee01'); });`

// Leaderboard is the longest secondary label, including on trader URLs.
const narrowHeader = `
  const desktop = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
  await page.setViewportSize({ width: 320, height: 640 });
  const searchButton = page.getByRole('button', { name: 'Search markets', exact: true });
  await searchButton.waitFor();
  if (!await searchButton.evaluate(el => el.getBoundingClientRect().right <= innerWidth &&
    document.documentElement.scrollWidth <= innerWidth)) keyboardBad.push('search extends past the 320px viewport');
  await page.setViewportSize(desktop);`

const PAGES = [
  {
    name: 'shell-search-feed',
    query: '?category=sports',
    action: `const keyboardBad = [];
      const start = page.url();
      const input = page.getByRole('combobox', { name: 'Search markets' });
      await page.keyboard.press('/');
      if (!await input.evaluate(el => el === document.activeElement)) keyboardBad.push('/ missed the search field');
      await input.fill('zzz-no-such-outcome');
      await page.getByText(/No market matches/).waitFor();
      if (await input.getAttribute('aria-activedescendant')) keyboardBad.push('empty search references an option');
      await input.fill('Buffalo');
      const team = page.getByRole('option', { name: /Buffalo Bills.*#1488.*24h volume/i });
      await team.waitFor({ timeout: 3000 });
      await page.keyboard.press('Escape');
      if (await input.getAttribute('aria-expanded') !== 'false' || await input.getAttribute('aria-controls') || await input.getAttribute('aria-activedescendant')) keyboardBad.push('closed search references the missing list');
      if (await team.isVisible() || !await input.evaluate(el => el === document.activeElement)) keyboardBad.push('Esc did not return to the search field');
      await page.keyboard.press('ArrowDown');
      await team.waitFor({ timeout: 3000 });
      await page.keyboard.press('ArrowDown');
      if (!await input.evaluate(el => el.getAttribute('aria-expanded') === 'true' &&
          document.getElementById(el.getAttribute('aria-controls'))?.contains(document.getElementById(el.getAttribute('aria-activedescendant'))))) keyboardBad.push('search did not name an active result in the open list');
      if (await team.getAttribute('aria-selected') !== 'true') keyboardBad.push('ArrowDown missed the season winner');
      await page.keyboard.press('Enter');
      await page.waitForURL(/market=1488/, { timeout: 3000 });
      await page.waitForFunction(() => document.title.includes('Buffalo Bills'));
      const event = page.url();
      await page.goBack();
      if (page.url() !== start) keyboardBad.push('Back lost the sports filter');
      await page.goForward();
      if (page.url() !== event) keyboardBad.push('Forward lost the market');
      await page.goBack();
      const items = page.getByRole('list', { name: /Headlines and prices/ }).locator('a,button');
      const sources = page.locator('[data-feed-sources]');
      await sources.focus();
      await page.getByRole('tooltip').filter({ hasText: /fetched/ }).waitFor();
      await page.keyboard.press('Escape');
      await page.keyboard.press('ArrowRight');
      if (!await items.first().evaluate(el => el === document.activeElement)) keyboardBad.push('feed source did not reach first headline');
      for (const [key, index] of [['ArrowRight', 1], ['End', -1], ['Home', 0]]) {
        await page.keyboard.press(key);
        if (!await items.nth(index).evaluate(el => el === document.activeElement)) keyboardBad.push(key + ' missed the feed item');
      }
      await page.keyboard.press('Tab');
      const pause = page.getByRole('button', { name: 'Pause headlines' });
      const track = page.getByRole('region', { name: 'News and markets' }).locator('.animate-feed');
      const scrolling = () => track.evaluate(el => {
        const style = getComputedStyle(el);
        return style.animationName !== 'none' && style.animationPlayState === 'running';
      });
      if (!await pause.evaluate(el => el === document.activeElement)) {
        keyboardBad.push('Tab missed the feed pause button');
      } else {
        await page.keyboard.press('Space');
        if (!await page.getByRole('button', { name: 'Resume headlines' }).isVisible() || await scrolling()) keyboardBad.push('Space did not pause the feed');
        await page.keyboard.press('Tab');
        if (await scrolling()) keyboardBad.push('Leaving the pause button restarted the feed');
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('Enter');
        if (!await pause.isVisible() || !await scrolling()) keyboardBad.push('Enter did not resume the feed');
      }`,
  },
  {
    name: 'discover-comparison',
    query: '',
    action: `const keyboardBad = [];
      const lead = page.getByRole('region', { name: 'Featured comparison' });
      const open = lead.getByRole('link', { name: /Open market: Buffalo Bills/ });
      const next = lead.getByRole('button', { name: 'Next featured market' });
      await next.focus();
      for (const id of ['53189', '53179', '11492', '53191', '1488']) {
        const href = await lead.getByRole('link').getAttribute('href');
        if (new URL(href, page.url()).searchParams.get('market') !== id) keyboardBad.push('expected volume leader ' + id);
        await page.keyboard.press('ArrowRight');
        if (!await next.evaluate(el => el === document.activeElement)) keyboardBad.push('paging lost focus');
      }
      await page.keyboard.press('ArrowLeft');
      await open.waitFor({ timeout: 4000 });
      await lead.getByRole('table').waitFor({ timeout: 4000 });
      if (!(await lead.innerText()).includes('Old books')) keyboardBad.push('missing stale book label');
      if (/lowest eligible|Settlement rules differ|Comparable|Auto · unreviewed/.test(await lead.innerText())) keyboardBad.push('comparison copy still visible');
      await lead.getByText('Polymarket', { exact: true }).focus();
      await page.getByRole('tooltip').filter({ hasText: /Comparable:/ }).waitFor();
      await page.keyboard.press('Escape');
      const titles = page.locator('[data-market-link]');
      await titles.first().focus();
      await page.keyboard.press('ArrowDown');
      if (!await titles.nth(1).evaluate(el => el === document.activeElement)) keyboardBad.push('ArrowDown missed the second question');
      await page.keyboard.press('ArrowUp');
      if (!await titles.first().evaluate(el => el === document.activeElement)) keyboardBad.push('ArrowUp missed the first question');
      await open.focus();
      await page.keyboard.press('Enter');
      await page.waitForURL(/market=1488/, { timeout: 4000 });
      await page.goBack();
      await next.waitFor({ timeout: 4000 });`,
  },
  { name: 'discover', query: '' },
  { name: 'discover-live', query: '?sort=live' },
  { name: 'discover-category', query: '?category=sports' },
  ...[['crypto', '58044'], ['econ', '19988'], ['tradfi', '58075']].map(([category, id]) => ({
    name: 'discover-' + category,
    query: '?category=' + category,
    action: `const keyboardBad = [];
      const lead = page.getByRole('region', { name: 'Featured comparison' });
      const open = lead.getByRole('link', { name: /^Open market:/ });
      await open.waitFor({ timeout: 4000 });
      const href = await open.getAttribute('href');
      if (new URL(href, page.url()).searchParams.get('market') !== '${id}') keyboardBad.push('wrong category lead');
      const next = lead.getByRole('button', { name: 'Next featured market' });
      await next.press('Enter');
      if (await open.getAttribute('href') === href) keyboardBad.push('category pager did not advance');
      await next.press('ArrowLeft');
      if (await open.getAttribute('href') !== href) keyboardBad.push('comparison lost the selected outcome');
      await lead.getByRole('table').waitFor({ timeout: 5500 });
      if (await lead.getByText('Not linked').count() !== 2) keyboardBad.push('missing unlinked venue labels');`,
  })),
  {
    name: 'event-multi-outcome',
    query: `?market=${m.multiOutcome}`,
    action: `const keyboardBad = [];
      const chart = page.getByRole('img', { name: /^Price history,/ }).first();
      await chart.press('Home');
      await page.locator('main [aria-live="polite"]').filter({ hasText: /UTC.*¢/ }).first().waitFor();
      await chart.press('Escape');`,
  },
  {
    name: 'event-handoff',
    query: `?market=${m.multiOutcome}`,
    before: ticketWallet,
    action: `const keyboardBad = [];
      const activate = async name => {
        await page.getByRole('button', { name, exact: true }).focus();
        await page.keyboard.press('Space');
      };
      await page.getByRole('button', { name: 'Settlement rules differ' }).focus();
      const tooltip = page.getByRole('tooltip');
      await tooltip.waitFor({ timeout: 3500 });
      if (!/Polymarket.*Kalshi/s.test(await tooltip.textContent())) keyboardBad.push('missing settlement notes');
      await page.keyboard.press('Escape');
      await tooltip.waitFor({ state: 'hidden' });
      const ticket = page.locator('#trade-panel');
      const no = ticket.getByRole('button', { name: 'No', exact: true });
      await no.focus();
      await page.keyboard.press('Space');
      if (await no.getAttribute('aria-pressed') !== 'true') keyboardBad.push('ticket side did not change');
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Space');
      const contracts = ticket.getByLabel('Contracts');
      await contracts.fill('100');
      if (await contracts.inputValue() !== '100' || await ticket.getByRole('radio').count()) keyboardBad.push('ticket size controls');
      await contracts.fill('500');
      const edit = ticket.getByRole('button', {name: /Edit maximum slippage/});
      await edit.press('Enter');
      const maximum = page.getByLabel('Maximum slippage', {exact:true});
      await maximum.fill('3.25');
      await maximum.press('Enter');
      await page.getByRole('dialog', {name:'Edit maximum slippage'}).waitFor({state:'hidden'});
      if (!(await edit.innerText()).includes('3.25%')) keyboardBad.push('maximum slippage did not update');
      // Radix returns focus to the trigger one task after the popover
      // unmounts (FocusScope's setTimeout), so wait for it, not the hide.
      if (!await page.waitForFunction(el => el === document.activeElement, await edit.elementHandle(), { timeout: 1000 }).then(() => true, () => false)) keyboardBad.push('lost slippage trigger');
      await activate('Inspect Polymarket');
      await activate('Open Testnet ticket');
      const search = page.getByRole('combobox', { name: 'Search Testnet outcomes' });
      await search.waitFor();
      if (!await search.evaluate(el => el === document.activeElement)) keyboardBad.push('handoff missed the Testnet search');
      await page.keyboard.type('BTC-USD above 100000 on Oct 01');
      await page.getByRole('option', { name: /BTC-USD above 100000 on Oct 01/ }).first().waitFor();
      await page.keyboard.press('Enter');
      const price = page.getByLabel('Price (0 to 1)');
      if (await price.isVisible()) keyboardBad.push('the ticket inferred a side');
      await page.locator('#order-ticket [aria-label="Side"] button').first().focus();
      await page.keyboard.press('Space');
      await activate('Use 500 contracts from Event');
      if (await price.inputValue() !== '' || await page.getByLabel('Contracts').inputValue() !== '500') keyboardBad.push('size reuse changed the wrong field');
      await activate('Return to Event');
      const inspect = page.getByRole('button', { name: 'Inspect Polymarket' });
      await inspect.waitFor();
      if (!await page.locator('h1').evaluate(el => el === document.activeElement)) keyboardBad.push('return missed the Event heading');
      if (await inspect.getAttribute('aria-pressed') !== 'true') keyboardBad.push('return lost the inspected venue');`,
    after: clearTicketWallet,
  },
  { name: 'event-tight-price', query: `?market=${m.tightPrice}` },
  // M5: the linking sheet, by keyboard. "Find on Polymarket" (a Venues
  // row, M5 extension) opens it, focus
  // moves inside, a lookup and a pick work from the keys; the Tab loop
  // then runs inside the sheet (stops outside it are a trap leak). Esc
  // closes it and focus returns to the button that opened it.
  {
    name: 'event-linking-sheet',
    query: `?market=${m.tightSports}`,
    action: `const keyboardBad = [];
      const inSheet = () => page.evaluate(() => document.activeElement?.closest('[role=dialog]') !== null && document.activeElement !== null);
      await page.getByRole('button', { name: 'Find on Polymarket' }).focus();
      await page.keyboard.press('Enter');
      await page.getByRole('dialog').waitFor();
      await page.waitForTimeout(300);
      if (!(await inSheet())) keyboardBad.push('focus did not move into the sheet when it opened');
      const startsInSearch = await page.evaluate(() => document.activeElement?.getAttribute('type') === 'search');
      if (!startsInSearch) keyboardBad.push('the sheet did not open with focus in the lookup field');
      await page.keyboard.type('Atlanta Falcons Detroit Lions');
      await page.keyboard.press('Enter');
      const pick = page.getByRole('radio', { name: /Atlanta Falcons win/ });
      await pick.waitFor();
      await page.locator('[role="dialog"] [aria-live="polite"]').filter({ hasText: /results? on Polymarket/ }).waitFor();
      await pick.focus();
      await page.keyboard.press('Space');
      await page.waitForTimeout(200);
      if (!(await pick.isChecked())) keyboardBad.push('Space did not pick a lookup result');`,
    after: `if (!(await inSheet())) keyboardBad.push('Tab left the open sheet');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      if (await page.getByRole('dialog').count() > 0) keyboardBad.push('Esc did not close the sheet');
      const back = await page.evaluate(() => document.activeElement?.textContent?.trim());
      if (back !== 'Find on Polymarket') keyboardBad.push('focus went to "' + back + '" after Esc, not back to Find on Polymarket');`,
  },
  // M5: the remove confirmation, from a Venues row's menu (M5
  // extension). Cancel (Esc) puts focus back on the menu button that
  // asked; nothing is removed (fixture mode refuses writes anyway, and
  // this never presses the dialog's Remove link).
  {
    name: 'event-remove-dialog',
    query: `?market=${m.multiOutcome}`,
    action: `const keyboardBad = [];
      const asker = page.getByRole('button', { name: /^More for the .* link$/ }).first();
      const askerName = await asker.getAttribute('aria-label');
      await asker.focus();
      await page.keyboard.press('Enter');
      await page.getByRole('menu').waitFor();
      const item = page.getByRole('menuitem', { name: 'Remove link…' });
      await item.focus();
      await page.keyboard.press('Enter');
      await page.getByRole('alertdialog').waitFor();
      await page.waitForTimeout(200);
      const onCancel = await page.evaluate(() => document.activeElement?.textContent?.trim());
      if (onCancel !== 'Cancel') keyboardBad.push('the remove dialog opened with focus on "' + onCancel + '", not Cancel');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      const back = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
      if (back !== askerName) keyboardBad.push('after Cancel focus went to "' + back + '", not back to ' + askerName);`,
  },
  // Event audit 2026-12-10 (P1): Review on an automatic link opens the
  // linking sheet from a menu item that is gone when the sheet closes, so
  // focus must come back to the "More for the Kalshi link" trigger, not
  // fall to <body>. A simulated refusal tests Retry. Escape closes the sheet.
  {
    name: 'event-review-sheet',
    query: `?market=${m.multiOutcome}`,
    before: `await page.route(${JSON.stringify(`${config.apiBase}/markets/${m.multiOutcome}/elsewhere`)}, (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: ${JSON.stringify(JSON.stringify(autoLinks))} }));`,
    action: `const keyboardBad = [];
      for (const [venue, action] of [['Kalshi', 'Approve link'], ['Polymarket', 'Save review']]) {
        const name = 'More for the ' + venue + ' link';
        const asker = page.getByRole('button', { name });
        await asker.focus();
        await page.keyboard.press('Enter');
        await page.getByRole('menu').waitFor();
        await page.getByRole('menuitem', { name: 'Review link…' }).focus();
        await page.keyboard.press('Enter');
        const dialog = page.getByRole('dialog');
        await dialog.waitFor();
        await page.waitForTimeout(300);
        if (!await dialog.evaluate(el => el.contains(document.activeElement))) keyboardBad.push(venue + ' review opened without focus');
        if (await dialog.locator('textarea').count()) keyboardBad.push(venue + ' review requested a note');
        if (!await dialog.getByRole('button', { name: action, exact: true }).isEnabled()) keyboardBad.push(action + ' is disabled');
        if (venue === 'Polymarket') {
          // Simulate a refusal locally. The focused action should still work after an error.
          const url = ${JSON.stringify(config.apiBase + '/links/*')};
          await page.route(url, route => route.fulfill({
            status: 503, headers: { 'access-control-allow-origin': '*' }, body: 'Simulated refusal',
          }));
          const save = dialog.getByRole('button', { name: action, exact: true });
          await save.press('Enter');
          await dialog.getByText('Nothing saved').waitFor();
          if (!await save.evaluate(el => el === document.activeElement && !el.disabled && el.getAttribute('aria-disabled') !== 'true')) keyboardBad.push('refused review lost its retry action');
          await page.unroute(url);
        }
        await page.keyboard.press('Escape');
        await page.waitForTimeout(400);
        const back = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName);
        if (back !== name) keyboardBad.push('after Esc focus went to "' + back + '", not back to ' + name);
      }`,
    after: `await page.unroute(${JSON.stringify(`${config.apiBase}/markets/${m.multiOutcome}/elsewhere`)});`,
  },
  // M4: Portfolio with the read-only fixture wallet (install.mjs) and
  // the testnet ticket open on an outcome, so its controls are stops.
  {
    name: 'portfolio-ticket',
    query: '?view=portfolio',
    before: ticketWallet,
    // Keyboard only (M4 audit P0/P1): open the fold, search, pick with
    // the arrow keys and Enter, fill the order, Review, Back. Focus must
    // never fall to <body> on the way; the result joins this page's list.
    action: `const keyboardBad = [];
      const lost = async (step) => {
        if (await page.evaluate(() => document.activeElement === document.body || document.activeElement === null)) keyboardBad.push('focus fell to <body> after ' + step);
      };
      await page.getByText('Place a Testnet order').focus();
      await page.keyboard.press('Enter');
      await page.keyboard.press('Tab');
      await page.keyboard.type('BTC-USD above 100000 on Oct 01');
      await page.getByRole('option', { name: /BTC-USD above 100000 on Oct 01/ }).first().waitFor();
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowUp');
      await page.keyboard.press('Enter');
      await lost('picking an outcome');
      await page.getByLabel('Price (0 to 1)').waitFor();
      await page.getByLabel('Price (0 to 1)').focus();
      await page.keyboard.type('0.41');
      await page.getByLabel('Contracts').focus();
      await page.keyboard.type('100');
      // A keyboard script can outrun the first book fetch.
      await page.locator('#order-ticket').getByText(/Last fetched/).first().waitFor();
      await page.getByRole('button', { name: 'Review order' }).focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(200);
      await lost('Review order');
      await page.getByRole('button', { name: 'Back' }).focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(200);
      await lost('Back');
      // Reclosing the ticket keeps the draft but invalidates confirmation.
      // Check for an immediate fetch before the five-second polling interval.
      const fold = page.locator('#order-ticket > summary');
      const review = page.getByRole('button', { name: 'Review order' });
      await review.press('Enter');
      await page.getByRole('group', { name: 'Confirm order' }).waitFor();
      await fold.press('Enter');
      await page.locator('#order-ticket [aria-label="Confirm order"]').waitFor({ state: 'detached', timeout: 3000 });
      const info = 'https://api.hyperliquid-testnet.xyz/info';
      const refresh = page.waitForRequest(req => req.url() === info && req.method() === 'POST' &&
        req.postDataJSON().type === 'l2Book', { timeout: 3000 });
      await fold.press('Enter');
      await refresh;
      if (await page.getByLabel('Contracts').inputValue() !== '100' || await page.getByLabel('Price (0 to 1)').inputValue() !== '0.41')
        keyboardBad.push('reopening lost the ticket draft');
      await page.locator('#order-ticket button[aria-disabled=false]').filter({ hasText: 'Review order' }).waitFor({ timeout: 3000 });
      if (await page.getByRole('group', { name: 'Confirm order' }).count()) keyboardBad.push('reopening restored confirmation');
      await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });`,
    after: clearTicketWallet,
  },
  // M6: Portfolio with the fixture wallet's made-up activity and a
  // made-up trading key (sessionStorage, as the app keeps one; fixture
  // mode refuses every /exchange call). Keyboard only: arrow keys move
  // between tabs and the URL follows, a filter is picked and cleared,
  // a Cancel reports its result without losing focus, and the Sell
  // dialog opens on Cancel and gives focus back to its Sell on Esc.
  {
    name: 'portfolio',
    query: '?view=portfolio',
    before: `if (!page.url().startsWith(${JSON.stringify(base)})) await page.goto(${JSON.stringify(base + '/')});
      await page.evaluate(() => {
        localStorage.setItem('cross.fixture.wallet', '1');
        localStorage.setItem('cross.wallet.rdns', 'test.cross.fixture');
        sessionStorage.setItem('cross.agent.testnet.0x00000000000000000000000000000000c0ffee01', JSON.stringify({
          privateKey: '0x00000000000000000000000000000000000000000000000000000000000000c6',
          address: '0x1745ceba112b0a41638e235ec59b35adf37b70ab',
          name: 'cross fixture',
          approvedAt: Date.parse('2026-12-04T09:00:00Z'),
          validUntil: Date.parse('2027-12-04T09:00:00Z'),
        }));
      });`,
    action: `const keyboardBad = [];
      const wallet = page.locator('header button[title$="via Fixture wallet"]');
      await wallet.focus();
      await page.keyboard.press('Enter');
      const dashboard = page.getByRole('menuitem', { name: 'My dashboard' });
      await dashboard.waitFor({ timeout: 3000 });
      await page.keyboard.press('Escape');
      await dashboard.waitFor({ state: 'hidden', timeout: 3000 });
      await page.waitForTimeout(100);
      if (!await wallet.evaluate(el => el === document.activeElement)) keyboardBad.push('Esc missed the wallet trigger');
      const lost = async (step) => {
        if (await page.evaluate(() => document.activeElement === document.body || document.activeElement === null)) keyboardBad.push('focus fell to <body> after ' + step);
      };
      const active = () => page.evaluate(() => (document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent || '').trim());
      const scrolls = await page.getByRole('tablist', {name:'Portfolio'}).evaluate(el => {
        const parent = el.parentElement;
        return /auto|scroll/.test(getComputedStyle(parent).overflowY) && parent.scrollHeight > parent.clientHeight;
      });
      if (scrolls) keyboardBad.push('Portfolio tab strip has a vertical scrollbar');
      await page.getByRole('tab', { name: /^Positions/ }).focus();
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(300);
      if (!/^Open orders/.test(await active())) keyboardBad.push('ArrowRight from Positions focused "' + (await active()) + '"');
      if (!page.url().includes('tab=orders')) keyboardBad.push('the URL did not follow the Open orders tab: ' + page.url());
      await page.getByRole('button', { name: /^Cancel: / }).first().focus();
      await page.keyboard.press('Enter');
      await page.getByText(/^Not canceled/).first().waitFor();
      await lost('Cancel');
      await page.getByRole('tab', { name: /^Open orders/ }).focus();
      await page.keyboard.press('ArrowLeft');
      await page.waitForTimeout(300);
      if (page.url().includes('tab=')) keyboardBad.push('Positions kept a tab in the URL: ' + page.url());
      await page.getByRole('combobox', { name: /^Side/ }).waitFor();
      await page.waitForTimeout(300);
      await page.getByRole('combobox', { name: /^Side/ }).focus();
      await page.keyboard.press('Enter');
      await page.getByRole('listbox').waitFor();
      // Radix ignores keys in the instant the list opens.
      await page.waitForTimeout(300);
      await page.keyboard.press('ArrowDown');
      await page.waitForTimeout(100);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(200);
      await lost('picking a Side');
      await page.getByRole('button', { name: 'Clear filters' }).focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(200);
      await lost('Clear filters');
      const seller = page.getByRole('button', { name: /^Sell / }).first();
      const sellerName = await seller.getAttribute('aria-label');
      await seller.focus();
      await page.keyboard.press('Enter');
      await page.getByRole('dialog').waitFor();
      await page.waitForTimeout(300);
      if ((await active()) !== 'Cancel') keyboardBad.push('the Sell dialog opened with focus on "' + (await active()) + '", not Cancel');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      if ((await active()) !== sellerName) keyboardBad.push('after Esc focus went to "' + (await active()) + '", not back to ' + sellerName);
      await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });`,
    after: `await page.evaluate(() => { localStorage.removeItem('cross.fixture.wallet'); localStorage.removeItem('cross.wallet.rdns'); sessionStorage.clear(); });`,
  },
  // The window switch, trader lookup, a row's Details and the address chip, by keyboard.
  {
    name: 'leaderboard',
    query: '?view=leaderboard',
    action: `const keyboardBad = [];
      ${narrowHeader}
      const lost = async (step) => {
        if (await page.evaluate(() => document.activeElement === document.body || document.activeElement === null)) keyboardBad.push('focus fell to <body> after ' + step);
      };
      for (const name of ['How traders are ranked', 'How 24h movement works']) {
        await page.getByRole('button', { name }).focus();
        await page.getByRole('tooltip').waitFor();
        await page.keyboard.press('Escape');
        await page.getByRole('tooltip').waitFor({ state: 'hidden' });
        await lost(name);
      }
      await page.getByRole('radio', { name: '7d' }).focus();
      await page.waitForTimeout(100);
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(100);
      await page.keyboard.press('Space');
      await page.waitForTimeout(400);
      if ((await page.getByRole('radio', { name: '30d' }).getAttribute('aria-checked')) !== 'true') keyboardBad.push('ArrowRight + Space did not choose 30d');
      await lost('choosing 30d');
      const search = page.getByRole('searchbox', { name: 'Search trader address' });
      await search.fill('0x1234');
      await search.press('Enter');
      await page.getByText(/40 hexadecimal characters/).waitFor();
      if (!await search.evaluate(el => el === document.activeElement && el.getAttribute('aria-invalid') === 'true')) keyboardBad.push('invalid address lost focus or the validation state');
      await search.press('Escape');
      if (await search.inputValue() || await search.getAttribute('aria-invalid') === 'true') keyboardBad.push('Esc did not reset the trader lookup');
      await search.fill('  ${manifest.topTrader.toUpperCase()}  ');
      await search.press('Enter');
      await page.waitForURL(url => url.searchParams.get('trader') === '${manifest.topTrader.toLowerCase()}' && url.searchParams.get('window') === '30d');
      await page.getByRole('img', { name: /^Cumulative realized PnL/ }).waitFor();
      await page.goBack();
      await page.getByRole('radio', { name: '30d' }).focus();
      await page.waitForTimeout(100);
      await page.keyboard.press('ArrowLeft');
      await page.waitForTimeout(100);
      await page.keyboard.press('Space');
      await page.waitForTimeout(400);
      const details = page.getByRole('button', { name: /^Show details/ }).first();
      await details.focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(200);
      if ((await page.getByRole('button', { name: /^Hide details/ }).first().getAttribute('aria-expanded')) !== 'true') keyboardBad.push('Enter on Details did not expand the row');
      await lost('Details');
      await page.keyboard.press('Enter');
      await page.waitForTimeout(200);
      await page.getByRole('button', { name: /^Copy address/ }).first().focus();
      // The icons fade in over 100ms.
      await page.waitForTimeout(250);
      const copyOpacity = await page.evaluate(() => getComputedStyle(document.activeElement.closest('span.flex') ?? document.activeElement).opacity);
      if (copyOpacity === '0') keyboardBad.push('the address chip icons stay hidden while focused');
      await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });`,
  },
  {
    name: 'trader',
    query: `?trader=${manifest.topTrader}&window=7d`,
    action: `const keyboardBad = [];
      ${narrowHeader}
      const chart = page.getByRole('img', { name: /^Cumulative realized PnL/ });
      const latest = page.getByText(/^Latest ·/);
      await chart.press('Home');
      await latest.waitFor({ state: 'hidden' });
      await page.locator('main [aria-live="polite"]').filter({ hasText: /Net PnL.*UTC/ }).waitFor();
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('End');
      if (await latest.isVisible()) keyboardBad.push('chart lost the selected point');
      await page.keyboard.press('Escape');
      await latest.waitFor();
      await page.getByRole('tab', { name: /^All/ }).focus();
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(300);
      if (!page.url().includes('tab=open')) keyboardBad.push('the URL did not follow the Open tab: ' + page.url());
      await page.keyboard.press('ArrowLeft');
      await page.waitForTimeout(300);
      if (page.url().includes('tab=')) keyboardBad.push('All kept a tab in the URL: ' + page.url());
      const settlement = page.getByRole('combobox', { name: /^Settlement:/ });
      await settlement.press('Enter');
      await page.getByRole('option', { name: 'Won' }).press('Enter');
      const rows = page.locator('main tbody tr');
      if (await rows.count() !== 5 || await rows.filter({ hasText: 'Won' }).count() !== 5) keyboardBad.push('Won should show five realized wins');
      await settlement.press('Enter');
      await page.getByRole('option', { name: 'All' }).press('Enter');
      await page.getByRole('combobox', { name: /^Rows per page:/ }).press('Enter');
      await page.getByRole('option', { name: '10', exact: true }).press('Enter');
      const selected = page.getByRole('tab', { selected: true });
      await page.waitForTimeout(200);
      if (!await selected.evaluate(el => el === document.activeElement)) keyboardBad.push('changing page size lost focus');
      await page.getByRole('button', { name: 'Next page' }).press('Enter');
      if (await rows.count() !== 8 || !await page.getByRole('button', { name: 'Next page' }).isDisabled()) keyboardBad.push('last page should show eight rows and disable Next');
      await page.getByRole('button', { name: 'Previous page' }).press('Enter');
      if (await rows.count() !== 10 || !await page.getByRole('button', { name: 'Previous page' }).isDisabled()) keyboardBad.push('first page should show ten rows and disable Previous');
      await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });`,
  },
  {
    name: 'deployers',
    query: '?view=deployers',
    action: `const keyboardBad = [];
      const next = page.getByRole('button', { name: /Next event/ });
      for (const direction of ['ascending', 'descending']) {
        await next.press('Enter');
        const sort = await next.evaluate(button => button.closest('th').getAttribute('aria-sort'));
        if (sort !== direction) keyboardBad.push('Next event should sort ' + direction + ', got ' + sort);
      }
      await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });`,
  },
  {
    name: 'wallet-picker',
    query: '?view=settings',
    action: `const keyboardBad = [];
      const connect = page.locator('main').getByRole('button', { name: 'Connect wallet' });
      await connect.press('Enter');
      const picker = page.getByRole('dialog', { name: 'Connect wallet' });
      await picker.getByRole('link', { name: /Get Rabby/ }).waitFor();
      await picker.getByRole('link', { name: /Get MetaMask/ }).waitFor();
      // Announce late, like an extension loading after the page. These
      // providers reject every request and never sign anything.
      ${announceWallets}
      const choices = picker.getByRole('button', { name: /^Connect / });
      await choices.first().waitFor();
      if ((await choices.allTextContents()).join(',') !== 'Rabby,MetaMask') keyboardBad.push('unexpected wallet choices');
      await choices.first().press('Enter');
      await picker.getByRole('alert').waitFor();
      if (!await choices.first().evaluate(el => el === document.activeElement)) keyboardBad.push('rejection lost the selected wallet');
      await page.keyboard.press('Escape');
      await picker.waitFor({ state: 'hidden' });
      await page.waitForTimeout(150);
      if (!await connect.evaluate(el => el === document.activeElement)) keyboardBad.push('Esc lost the wallet picker trigger');`,
  },
  {
    name: 'settings',
    query: '?view=settings',
    before: `if (!page.url().startsWith(${JSON.stringify(base)})) await page.goto(${JSON.stringify(base + '/')});
      await page.evaluate(() => {
        localStorage.setItem('cross.fixture.wallet', '1');
        localStorage.setItem('cross.wallet.rdns', 'test.cross.fixture');
        sessionStorage.setItem('cross.agent.testnet.0x00000000000000000000000000000000c0ffee01', JSON.stringify({
          privateKey: '0x00000000000000000000000000000000000000000000000000000000000000c6',
          address: '0x1745ceba112b0a41638e235ec59b35adf37b70ab',
          name: 'cross fixture',
          approvedAt: Date.parse('2026-12-04T09:00:00Z'),
          validUntil: Date.parse('2027-12-04T09:00:00Z'),
        }));
      });`,
    after: `await page.evaluate(() => { localStorage.removeItem('cross.fixture.wallet'); localStorage.removeItem('cross.wallet.rdns'); sessionStorage.clear(); });`,
  },
]

function cli(...args) {
  return execFileSync('playwright-cli', [`-s=${SESSION}`, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
}

const installFile = await writeInstallFile()
try {
  cli('close')
} catch {
  // No session yet.
}
cli('open', `--config=${CLI_CONFIG}`)
cli('run-code', `--filename=${installFile}`)
cli('resize', '1440', '900')

let failures = 0
for (const target of PAGES) {
  const url = `${base}/${target.query}`
  // A focused element passes when it, or the box around it (a search
  // field draws its ring on its wrapper), shows an outline with a style
  // and width, or a box-shadow (table rows use an inset bar), and at
  // least half of it is inside the window and every clipping ancestor.
  const out = cli(
    'run-code',
    `async (page) => {
      ${target.before ?? ''}
      await page.goto(${JSON.stringify(url)});
      await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(400);
      ${target.action ?? ''}
      const seen = new Set();
      const bad = [];
      ${target.action ? '' : 'const keyboardBad = [];'}
      for (let i = 0; i < ${tabs}; i++) {
        await page.keyboard.press('Tab');
        const result = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el || el === document.body) return null;
          const shows = (node) => {
            const cs = getComputedStyle(node);
            const outline = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0;
            return outline || cs.boxShadow !== 'none';
          };
          let ring = shows(el);
          let node = el.parentElement;
          for (let depth = 0; !ring && node && depth < 2; depth++, node = node.parentElement) ring = shows(node);
          const box = el.getBoundingClientRect();
          let left = Math.max(box.left, 0), right = Math.min(box.right, innerWidth);
          let top = Math.max(box.top, 0), bottom = Math.min(box.bottom, innerHeight);
          for (let up = el.parentElement; up; up = up.parentElement) {
            const cs = getComputedStyle(up);
            if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
            const clip = up.getBoundingClientRect();
            left = Math.max(left, clip.left); right = Math.min(right, clip.right);
            top = Math.max(top, clip.top); bottom = Math.min(bottom, clip.bottom);
          }
          const area = box.width * box.height;
          const inView = area > 0 && Math.max(0, right - left) * Math.max(0, bottom - top) >= area / 2;
          const ok = ring && inView;
          const label = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || '').trim().slice(0, 50);
          const path = el.tagName.toLowerCase() + (el.getAttribute('role') ? '[role=' + el.getAttribute('role') + ']' : '');
          return { ok, why: ring ? 'out of view' : 'no indicator', key: path + '|' + label, path, label };
        });
        if (result === null || seen.has(result.key)) continue;
        seen.add(result.key);
        if (!result.ok) bad.push(result.path + ' "' + result.label + '" (' + result.why + ')');
      }
      ${target.after ?? ''}
      return JSON.stringify({ checked: seen.size, bad: [...keyboardBad, ...bad] });
    }`,
  )
  // run-code prints the returned string JSON-encoded on the line after
  // "### Result".
  const encoded = out.match(/### Result\n(".*")/)?.[1]
  const json = encoded === undefined ? undefined : JSON.parse(encoded)
  if (json === undefined) {
    console.log(`${target.name}: could not read the result\n${out}`)
    failures += 1
    continue
  }
  const { checked, bad } = JSON.parse(json)
  console.log(`${target.name}: ${checked} focus stops, ${bad.length} not visibly focused`)
  for (const line of bad) console.log(`  - ${line}`)
  failures += bad.length
}

cli('close')
if (failures > 0) {
  console.log(`\nFAIL: ${failures} focus stop(s) not visibly focused`)
  process.exit(1)
}
console.log('\nOK: every focus stop shows an indicator, in view')
