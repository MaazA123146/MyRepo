const test = require('node:test');
const assert = require('node:assert/strict');
const { createWeatherService, demoForecast } = require('../weather');

test('the provider receives separate forecast and location queries', async () => {
    const requested = [];
    const example = demoForecast();
    const toSeries = (rows) => Object.fromEntries(Object.keys(rows[0]).map(
        (key) => [key, rows.map((row) => row[key])],
    ));
    const service = createWeatherService(async (url) => {
        requested.push(url);
        if (url.pathname === '/v1/search') return {
            results: [{ name: 'Glasgow', latitude: 55.86, longitude: -4.25, admin1: 'Scotland', country: 'United Kingdom' }],
        };
        return {
            current: example.current,
            hourly: toSeries([example.current, ...example.hourly]),
            daily: toSeries(example.daily),
            timezone: example.timezone,
        };
    });

    const locations = await service.search('Glasgow');
    const [{ latitude, longitude }] = locations;
    const [forecast, repeated] = await Promise.all([
        service.forecast(latitude, longitude), service.forecast(latitude, longitude),
    ]);
    assert.equal(locations[0].region, 'Scotland, United Kingdom');
    assert.equal(requested[0].searchParams.get('name'), 'Glasgow');
    assert.equal(requested[1].searchParams.get('latitude'), '55.86');
    assert.equal(requested[1].searchParams.get('timezone'), 'auto');
    assert.equal(requested.length, 2);
    assert.strictEqual(forecast, repeated);
    assert.equal(forecast.hourly.length, 12);
    assert.equal(forecast.hourly[0].time, '2026-11-16T11:00');
    assert.equal(forecast.daily.length, 7);
    assert.equal(forecast.sample, false);
});

test('failed requests can be retried', async () => {
    let attempts = 0;
    const service = createWeatherService(async () => {
        attempts++;
        if (attempts === 1) throw new Error('Unavailable');
        return {};
    });
    await assert.rejects(service.search('Glasgow'), /Unavailable/);
    assert.deepEqual(await service.search('Glasgow'), []);
});

test('sample contains explicitly labelled, fixed weather data', () => {
    const sample = demoForecast();
    assert.equal(sample.sample, true);
    assert.equal(sample.hourly.length, 12);
    assert.equal(sample.daily.length, 7);
});
