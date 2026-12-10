# Weather Window

CE2000 Dynamic Web Technologies coursework. Weather Window shows current conditions, twelve upcoming hourly forecasts and a seven-day outlook. The default location is Aberdeen. Users can search for another place and switch between Celsius and Fahrenheit.

## Run on Codio

1. Place the contents of this project's SUBMISSION directory in the existing SUBMISSION directory in your GitHub Classroom repository.
2. Commit and push through your normal Classroom workflow, then pull that commit into the Codio project.
3. In Codio, open a terminal and run:

   ```sh
   cd SUBMISSION
   node --version
   npm install
   npm test
   npm start
   ```

   Use Node.js 18 or newer. Open the project's dynamic preview for port 8080 in Chrome or Edge. If port 8080 is occupied, start with `PORT=3000 npm start` and preview port 3000. See [Codio preview documentation](https://docs.codio.com/common/develop/ide/editing/preview.html).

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

- [Weather Forecast API](https://open-meteo.com/en/docs) provides weather codes, temperatures, wind, humidity and precipitation probability. Forecasts are model estimates. Wind speeds are displayed in mph, and timestamps use the selected location's time zone.
- [Geocoding API](https://open-meteo.com/en/docs/geocoding-api) resolves place names to coordinates using GeoNames data. Use the region shown in results to distinguish places with the same name.
- Each Open-Meteo request has a timeout. The server caches successful forecasts for five minutes and location results for one hour. If a request fails, the interface shows an error and allows a retry.
- Bootstrap loads from jsDelivr. The live routes require outbound access from Codio to Open-Meteo. No API key is required for this coursework use.
- The sample view is labelled and displays a fixed Aberdeen example. It works without the live provider and can be opened at `/?sample=1`.

## Check before submitting

- Open the root route and confirm that an Aberdeen forecast loads. Search for Glasgow, select a result and reload its URL. Confirm that the location stays selected.
- Try a search with no matching locations. Switch between °C and °F and confirm that current, hourly and daily temperatures update.
- Check keyboard navigation, focus outlines, the skip link and labels at desktop and mobile viewport widths.
- Open About, the sample forecast, an invalid location URL such as `/forecast?lat=999&lon=0` and a missing page. Confirm the relevant content or error appears.
- Verify the Codio preview against the commit in the Classroom repository and check the Moodle submission instructions.

The module materials used were Week 3 (Bootstrap), Week 7 (Express), Week 8 (EJS partials) and Week 9 (server API proxy and browser fetch). ChatGPT assisted with implementing and checking the prototype. I acknowledge that I am responsible for reviewing and verifying the accuracy and correctness of the submitted material.
