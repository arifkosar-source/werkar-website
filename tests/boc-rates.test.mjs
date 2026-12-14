import test from 'node:test';
import assert from 'node:assert/strict';
import {lookupCadRate} from '../worker/boc-rates.js';

test('bounds the historical rate request and keeps the exact requested date', async () => {
  const requestedDate = '2026-12-07';
  const rate = await lookupCadRate('USD', requestedDate, async (url, options) => {
    assert.ok(options.signal instanceof AbortSignal);
    assert.equal(options.signal.aborted, false);
    assert.equal(new URL(url).searchParams.get('start_date'), requestedDate);
    assert.equal(new URL(url).searchParams.get('end_date'), requestedDate);
    return Response.json({observations: [
      {d: '2026-12-08', FXUSDCAD: {v: '1.41'}},
      {d: requestedDate, FXUSDCAD: {v: '1.40'}}
    ]});
  });
  assert.equal(rate.rate_date, requestedDate);
  assert.equal(rate.rate_decimal, '1.40');
});
