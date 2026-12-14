const freshFor = 6 * 60 * 60 * 1000;
const fallbackFor = 7 * 24 * 60 * 60 * 1000;
const rates = new Map();
const pending = new Map();

export async function latestFxRate(base, quote, fetcher = fetch, now = Date.now, refresh = false) {
  const key = base + '/' + quote;
  const cached = rates.get(key);
  if (cached && now() - Date.parse(cached.fetched_at) < (refresh ? 60000 : freshFor)) return cached;
  if (pending.has(key)) return pending.get(key);

  const url = new URL('https://api.frankfurter.dev/v2/rates');
  url.search = new URLSearchParams({ base, quotes: quote });
  const load = (async () => {
    try {
      const response = await fetcher(url, { signal: AbortSignal.timeout(5000), redirect: 'manual' });
      if (!response.ok) throw new Error('Reference provider unavailable');
      const rows = await response.json();
      const today = new Date(now()).toISOString().slice(0, 10);
      let selected;
      let decimal;
      for (const row of Array.isArray(rows) ? rows : []) {
        if (row?.base !== base || row.quote !== quote ||
            typeof row.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.date) ||
            !Number.isFinite(Date.parse(row.date)) || new Date(row.date).toISOString().slice(0, 10) !== row.date ||
            row.date > today || !Number.isFinite(row.rate) || row.rate <= 0 || row.rate >= 1e12) continue;
        const candidate = row.rate.toFixed(12).replace(/\.?0+$/, '');
        if (Number(candidate) <= 0 || (selected && selected.date >= row.date)) continue;
        selected = row;
        decimal = candidate;
      }
      if (!selected) throw new Error('No valid reference rate');
      const result = {
        source_currency: base, target_currency: quote, rate_date: selected.date, rate_decimal: decimal,
        source_name: 'Frankfurter', source_reference: url.href, fetched_at: new Date(now()).toISOString(),
        stale: false
      };
      rates.delete(key);
      rates.set(key, result);
      if (rates.size > 200) rates.delete(rates.keys().next().value);
      return result;
    } catch (error) {
      if (cached && now() - Date.parse(cached.fetched_at) < fallbackFor) return { ...cached, stale: true };
      throw error;
    }
  })();
  pending.set(key, load);
  try {
    return await load;
  } finally {
    pending.delete(key);
  }
}
