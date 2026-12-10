const places = [
  { name: 'Aberdeen', region: 'Scotland, United Kingdom', latitude: 57.1497, longitude: -2.0943 },
];

const currentFields = ['temperature_2m', 'apparent_temperature', 'relative_humidity_2m',
  'weather_code', 'wind_speed_10m', 'wind_gusts_10m'];
const hourlyFields = ['temperature_2m', 'weather_code', 'precipitation_probability'];
const dailyFields = ['temperature_2m_max', 'temperature_2m_min', 'weather_code', 'precipitation_probability_max'];

// Each API series shares its time axis with the other series in the same group.
function rows(group, fields) {
  if (!Array.isArray(group?.time)) throw new Error('Missing forecast time axis');
  return group.time.map((time, index) => Object.fromEntries([
    ['time', time],
    ...fields.map((field) => [field, group[field]?.[index] ?? null]),
  ]));
}

function normalizeForecast(data) {
  if (!data.current?.time || !data.timezone) throw new Error('Incomplete forecast');
  const hour = data.current.time.slice(0, 13);
  const hourly = rows(data.hourly, hourlyFields).filter((row) => row.time.slice(0, 13) > hour).slice(0, 12);
  const daily = rows(data.daily, dailyFields).slice(0, 7);
  if (!hourly.length || !daily.length) throw new Error('Empty forecast');
  return {
    current: data.current, hourly, daily,
    timezone: data.timezone,
    retrievedAt: new Date().toISOString(),
    sample: false,
  };
}

async function fetchJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(6500) });
  if (!response.ok) throw new Error(`Open-Meteo returned ${response.status}`);
  return response.json();
}

function createWeatherService(request = fetchJson) {
  const cache = new Map();
  const pending = new Map();

  // Reuse fresh responses and requests already in progress for the same location.
  async function cached(key, maxAge, load) {
    const entry = cache.get(key);
    if (entry && Date.now() < entry.expires) return entry.value;
    if (pending.has(key)) return pending.get(key);

    const promise = load().then((value) => {
      cache.delete(key);
      cache.set(key, { value, expires: Date.now() + maxAge });
      if (cache.size > 128) cache.delete(cache.keys().next().value);
      return value;
    }).finally(() => pending.delete(key));
    pending.set(key, promise);
    return promise;
  }

  function search(query) {
    const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
    url.search = new URLSearchParams({ name: query, count: '8', language: 'en', format: 'json' });
    return cached(`search:${query.toLowerCase()}`, 60 * 60 * 1000, async () => {
      const data = await request(url);
      return (data.results ?? []).filter((result) =>
        typeof result.name === 'string' && Number.isFinite(result.latitude) && Number.isFinite(result.longitude)
      ).map((result) => ({
        name: result.name,
        region: [...new Set([result.admin1, result.country].filter(Boolean))].join(', '),
        latitude: result.latitude,
        longitude: result.longitude,
      }));
    });
  }

  function forecast(latitude, longitude) {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.search = new URLSearchParams({
      latitude, longitude,
      current: currentFields.join(','), hourly: hourlyFields.join(','), daily: dailyFields.join(','),
      timezone: 'auto', forecast_days: '7', wind_speed_unit: 'mph',
    });
    return cached(`forecast:${latitude}:${longitude}`, 5 * 60 * 1000, async () =>
      normalizeForecast(await request(url)));
  }

  return { search, forecast };
}

// This fixed data set is available only through the explicitly labelled sample view.
function demoForecast() {
  const temperatures = [8, 9, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6];
  const rain = [10, 15, 15, 20, 30, 65, 70, 45, 30, 20, 10, 5];
  const codes = [2, 2, 3, 3, 3, 61, 61, 80, 2, 2, 1, 0];
  return {
    sample: true,
    timezone: 'Europe/London',
    current: {
      time: '2026-11-16T10:00', weather_code: 2, temperature_2m: 8.1,
      apparent_temperature: 5.8, relative_humidity_2m: 78, wind_speed_10m: 12, wind_gusts_10m: 23,
    },
    hourly: temperatures.map((temperature, index) => ({
      time: `2026-11-16T${11 + index}:00`, temperature_2m: temperature,
      precipitation_probability: rain[index], weather_code: codes[index],
    })),
    daily: [10, 9, 8, 11, 10, 8, 7].map((temperature, index) => ({
      time: `2026-11-${16 + index}`, temperature_2m_max: temperature,
      temperature_2m_min: [5, 4, 3, 6, 5, 4, 2][index],
      weather_code: [61, 3, 2, 80, 61, 2, 1][index],
      precipitation_probability_max: [70, 35, 15, 75, 60, 20, 10][index],
    })),
  };
}

module.exports = { createWeatherService, demoForecast, places };
