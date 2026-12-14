import test from 'node:test';
import assert from 'node:assert/strict';
import { latestFxRate } from '../worker/latest-fx-rate.js';

test('reuses a current quote and marks a cached quote as stale when the provider fails', async () => {
  let time = Date.parse('2026-12-08T12:00:00Z');
  let calls = 0;
  const now = () => time;
  const provider = async url => {
    calls++;
    assert.equal(url.searchParams.get('base'), 'USD');
    assert.equal(url.searchParams.get('quotes'), 'CAD');
    return Response.json([{ base: 'USD', quote: 'CAD', date: '2026-12-07', rate: 1.395 }]);
  };
  const [first, second] = await Promise.all([
    latestFxRate('USD', 'CAD', provider, now),
    latestFxRate('USD', 'CAD', provider, now)
  ]);
  assert.equal(first.rate_decimal, '1.395');
  assert.equal(first.rate_date, '2026-12-07');
  assert.equal(second.fetched_at, '2026-12-08T12:00:00.000Z');
  const unavailable = async () => { throw new Error('Provider offline'); };
  assert.equal((await latestFxRate('USD', 'CAD', unavailable, now)).stale, false);
  assert.equal(calls, 1);
  time += 7 * 60 * 60 * 1000;
  assert.deepEqual(await latestFxRate('USD', 'CAD', unavailable, now), { ...first, stale: true });
  time += 7 * 24 * 60 * 60 * 1000;
  await assert.rejects(latestFxRate('USD', 'CAD', unavailable, now), /Provider offline/);
});

test('rejects invalid quotes instead of suggesting them', async () => {
  const wrongPair = async () => Response.json([{ base: 'CAD', quote: 'USD', date: '2026-12-07', rate: 1.395 }]);
  await assert.rejects(latestFxRate('EUR', 'GBP', wrongPair), /No valid reference rate/);
});

test('explicit refresh fetches a new quote after the minimum interval', async () => {
  let time = Date.parse('2026-12-08T12:00:00Z');
  let calls = 0;
  const fetcher = async () => Response.json([{ base: 'GBP', quote: 'CAD', date: '2026-12-08', rate: ++calls }]);
  const now = () => time;
  assert.equal((await latestFxRate('GBP', 'CAD', fetcher, now)).rate_decimal, '1');
  assert.equal((await latestFxRate('GBP', 'CAD', fetcher, now, true)).rate_decimal, '1');
  time += 60000;
  assert.equal((await latestFxRate('GBP', 'CAD', fetcher, now, true)).rate_decimal, '2');
});

test('uses the newest usable rate when the provider returns mixed rows', async () => {
  const now = () => Date.parse('2026-12-08T12:00:00Z');
  const rows = [
    { date: '2026-12-09', rate: 2 },
    { date: '2026-12-06', rate: 1.1 },
    { date: '2026-12-07', rate: 1.2 },
    { date: '2026-12-08', rate: 1e-14 },
    { date: '2026-11-31', rate: 1.3 }
  ].map(row => ({ base: 'EUR', quote: 'CAD', ...row }));
  const result = await latestFxRate('EUR', 'CAD', async () => Response.json(rows), now);
  assert.equal(result.rate_date, '2026-12-07');
  assert.equal(result.rate_decimal, '1.2');
});
