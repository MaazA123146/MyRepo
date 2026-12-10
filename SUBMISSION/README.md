# Weather Window

CE2000 Dynamic Web Technologies coursework. Weather Window shows current conditions, twelve upcoming hourly forecasts and a seven-day outlook. The default location is Aberdeen. Users can search for another place and switch between Celsius and Fahrenheit.

## Run on Codio

3. In Codio, open a terminal and run:

   ```sh
   cd SUBMISSION
   npm install
   npm start
   ```

   Use Node.js 18 or newer. After running npm start open the codio dynamic preview on port 8080.

## Application structure

| Part | Implementation |
| --- | --- |
| Pages | Express GET routes for the default forecast, a shareable location forecast and the About page |
| Templates | EJS views pass the selected location into the page and reuse header and footer partials |
| Front end | Bootstrap 5.3.8 grid, cards and form controls, custom CSS, and external JavaScript |
| Data | Browser fetch calls same-origin JSON routes. The server fetches Open-Meteo data and normalises hourly and daily records |
| Interaction | Search results, current conditions and forecast rows use DOM elements created from JSON. The temperature selector redraws the existing data |

Bootstrap gives the site ready-made form controls and a responsive grid. Custom CSS controls the spacing, colour and forecast layout. EJS inserts route-specific data and shared navigation on the server, while client-side JavaScript updates the page after the response arrives.

## API and display details

-[Weather Forecast API](https://open-meteo.com/en/docs) provides weather codes, temperatures, wind, humidity and precipitation probability. Forecasts are model estimates. Wind speeds are displayed in mph, and timestamps use the selected location's time zone.
- [Geocoding API](https://open-meteo.com/en/docs/geocoding-api) resolves place names to coordinates using GeoNames data. Use the region shown in results to distinguish places with the same name.
- Each Open-Meteo request has a timeout. The server caches successful forecasts for five minutes and location results for one hour. If a request fails, the interface shows an error and allows a retry.
- Bootstrap loads from jsDelivr. The live routes require outbound access from Codio to Open-Meteo. No API key is required for this coursework use.
- The sample view is labelled and displays a fixed Aberdeen example. It works without the live provider and can be opened at `/?sample=1`.


