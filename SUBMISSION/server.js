const express = require('express');
const path = require('node:path');
const { createWeatherService, demoForecast, places } = require('./weather');

function coordinates(query) {
    const { lat, lon } = query;
    if (typeof lat !== 'string' || typeof lon !== 'string' || !lat.trim() || !lon.trim()) return null;
    const latitude = Number(lat);
    const longitude = Number(lon);
    if (!(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)) return null;
    return { latitude: Number(latitude.toFixed(4)), longitude: Number(longitude.toFixed(4)) };
}

function createApp(weather = createWeatherService()) {
    const app = express();
    app.disable('x-powered-by');
    app.set('view engine', 'ejs');
    app.set('views', path.join(__dirname, 'views'));
    app.use(express.static(path.join(__dirname, 'public')));

    function renderForecast(res, place, sample) {
        res.render('index', { title: place.name + ' forecast', page: 'forecast', place, sample });
    }

    app.get('/', (req, res) => renderForecast(res, places[0], req.query.sample === '1'));

    app.get('/forecast', (req, res) => {
        const location = coordinates(req.query);
        if (!location) return res.status(400).render('error', {
            title: 'Invalid location', page: '', message: 'Choose a location from the forecast page.',
        });
        const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
        renderForecast(res, {
            ...location,
            name: text(req.query.name, 90) || 'Selected location',
            region: text(req.query.region, 100),
        }, false);
    });

    app.get('/about', (req, res) => res.render('about', { title: 'About the forecast', page: 'about' }));
    app.get('/api/sample', (req, res) => res.json(demoForecast()));

    // The browser calls our own routes. Only the server contacts Open-Meteo.
    app.get('/api/places', async (req, res) => {
        const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
        if (query.length < 2 || query.length > 80) {
            return res.status(400).json({ error: 'Enter a place name with 2 to 80 characters.' });
        }
        try {
            res.json(await weather.search(query));
        } catch {
            res.status(502).json({ error: 'Place search is temporarily unavailable. Try again shortly.' });
        }
    });

    app.get('/api/forecast', async (req, res) => {
        const location = coordinates(req.query);
        if (!location) return res.status(400).json({ error: 'Supply a valid latitude and longitude.' });
        try {
            res.json(await weather.forecast(location.latitude, location.longitude));
        } catch {
            res.status(502).json({ error: 'Live weather is temporarily unavailable. Try again shortly or open the sample forecast.' });
        }
    });

    app.use('/api', (req, res) => res.status(404).json({ error: 'API route not found.' }));
    app.use((req, res) => res.status(404).render('error', {
        title: 'Page not found', page: '', message: 'Check the address or return to the forecast.',
    }));
    return app;
}

if (require.main === module) {
    const port = Number(process.env.PORT || 8080);
    createApp().listen(port, '0.0.0.0', () => console.log('Weather Window listening on port ' + port));
}

module.exports = { createApp };
