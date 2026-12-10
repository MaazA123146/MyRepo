const dashboard = document.querySelector('#main');
const byId = (id) => document.getElementById(id);
const sample = dashboard.dataset.sample === 'true';
let forecast;
let searchRequest;

async function getJson(url, options) {
    const response = await fetch(url, options);
    if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || 'The request could not be completed.');
    }
    return response.json();
}

function conditions(code) {
    if (code === 0) return ['Clear', '☀'];
    if (code === 1 || code === 2) return [code === 1 ? 'Mainly clear' : 'Partly cloudy', '⛅'];
    if (code === 3) return ['Overcast', '☁'];
    if ([45, 48].includes(code)) return ['Fog', '≋'];
    if ([71, 73, 75, 77, 85, 86].includes(code)) return ['Snow', '❄'];
    if ([95, 96, 99].includes(code)) return ['Thunderstorm', 'ϟ'];
    if ([51, 53, 55, 56, 57].includes(code)) return ['Drizzle', '☂'];
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return ['Rain', '☂'];
    return ['Conditions unavailable', ''];
}

const measure = (number, suffix) => Number.isFinite(number) ? Math.round(number) + suffix : 'Unavailable';

function temperature(number) {
    const unit = byId('unit').value;
    const converted = Number.isFinite(number) && unit === 'F' ? number * 9 / 5 + 32 : number;
    return measure(converted, '°' + unit);
}

function element(tag, text, className) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    return node;
}

function weatherLabel(code) {
    const [label, symbol] = conditions(code);
    const group = element('span', '', 'weather-label');
    const icon = element('span', symbol, 'forecast-icon');
    icon.setAttribute('aria-hidden', 'true');
    group.append(icon, element('span', label));
    return group;
}

const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

function renderForecast() {
    const { current, hourly, daily } = forecast;
    const [label, symbol] = conditions(current.weather_code);
    byId('current-temperature').textContent = temperature(current.temperature_2m);
    byId('current-condition').textContent = label;
    byId('weather-symbol').textContent = symbol;
    byId('feels-like').textContent = temperature(current.apparent_temperature);
    byId('wind').textContent = measure(current.wind_speed_10m, ' mph');
    byId('gusts').textContent = measure(current.wind_gusts_10m, ' mph');
    byId('humidity').textContent = measure(current.relative_humidity_2m, '%');

    byId('hourly-list').replaceChildren(...hourly.map((hour) => {
        const item = element('li', '', 'hour-row');
        const probability = hour.precipitation_probability;
        const chance = element('span', measure(probability, '%'), 'chance');
        chance.setAttribute('aria-label', Number.isFinite(probability) ? probability + '% chance of precipitation' : 'Precipitation chance unavailable');
        item.append(element('time', hour.time.slice(11, 16)), weatherLabel(hour.weather_code),
            element('strong', temperature(hour.temperature_2m)), chance);
        return item;
    }));

    byId('daily-list').replaceChildren(...daily.map((day, index) => {
        const item = element('li', '', 'day-row');
        const time = element('time', index === 0 ? 'Today' : weekday.format(new Date(day.time + 'T00:00:00Z')));
        time.dateTime = day.time;
        const range = element('span', '', 'range');
        range.append(element('span', temperature(day.temperature_2m_min), 'low'),
            element('strong', temperature(day.temperature_2m_max)));
        range.setAttribute('aria-label', 'Low ' + temperature(day.temperature_2m_min) + ', high ' + temperature(day.temperature_2m_max));
        item.append(time, weatherLabel(day.weather_code), range,
            element('span', measure(day.precipitation_probability_max, '%'), 'chance'));
        return item;
    }));

    for (const id of ['current-temperature', 'current-condition', 'current-details', 'unit-control', 'forecast-content']) {
        byId(id).hidden = false;
    }
}

async function loadForecast() {
    byId('retry-weather').hidden = true;
    byId('forecast-status').textContent = 'Loading forecast…';
    const { latitude, longitude } = dashboard.dataset;
    const query = new URLSearchParams({ lat: latitude, lon: longitude });

    try {
        forecast = await getJson(sample ? '/api/sample' : '/api/forecast?' + query);
        renderForecast();
        const localTime = forecast.current.time.replace('T', ' at ');
        byId('forecast-status').textContent = sample
            ? 'Example data · ' + localTime
            : 'Model time · ' + localTime + ' (' + forecast.timezone + ')';
    } catch (error) {
        byId('forecast-status').textContent = error.message;
        byId('retry-weather').hidden = false;
    }
}

byId('place-search').addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = byId('place-name');
    const status = byId('search-status');
    const results = byId('search-results');
    searchRequest?.abort();
    const request = new AbortController();
    searchRequest = request;
    results.hidden = true;
    results.replaceChildren();
    status.textContent = 'Searching…';

    try {
        const query = new URLSearchParams({ q: input.value.trim() });
        const places = await getJson('/api/places?' + query, { signal: request.signal });
        if (request.signal.aborted) return;
        for (const place of places) {
            const item = element('li', '', 'list-group-item');
            const link = element('a', place.region ? place.name + ', ' + place.region : place.name);
            link.href = '/forecast?' + new URLSearchParams({
                lat: place.latitude, lon: place.longitude, name: place.name, region: place.region,
            });
            item.append(link);
            results.append(item);
        }
        results.hidden = places.length === 0;
        status.textContent = places.length ? places.length + ' matching locations.' : 'No locations found. Try another spelling or a nearby town.';
    } catch (error) {
        if (!request.signal.aborted) status.textContent = error.message;
    }
});

byId('unit').addEventListener('change', renderForecast);
byId('retry-weather').addEventListener('click', loadForecast);
loadForecast();
