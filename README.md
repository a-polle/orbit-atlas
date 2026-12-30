# Orbit Atlas

Explore Earth observation satellites by measurement, compare instruments and find data for atmosphere, fire, land, water, weather and ice projects.

## Run locally

Run `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist` from the project directory. Open http://127.0.0.1:8080/ in a current browser. No build step or account is needed. The globe, product catalog and starting orbit records are bundled. The browser checks for updated orbital data and opens external sources when you follow their links.

Hover or focus a mission to preview it. Click, tap or press Enter to pin it. Select another mission to change the pin. Use the arrow keys or drag to rotate the globe. Select the crosshair to follow a satellite. Click the coordinates for the orbit source and timestamp. A chevron on the sensor card switches products. Bookmarks and comparisons stay in the browser for that origin.

Passes shows when each listed satellite sees a place during the next three days. Search for a city, enter coordinates or pick a point on the globe. Export the list as CSV or calendar file. Get data shows the format, delivery time and download links of a product. Find files asks the public archives for the newest files over the place.

Use the quick filters for broad project areas. The full filters combine measurements, resolution, sensor type, lighting, width, coverage and dates. By default any selected measurement matches. Choose Match all to require a single product to support every selected measurement.

## Where things are

- `dist/index.html` and `dist/style.css` define the responsive layout.
- `dist/app.js` manages filtering, previews, comparisons and browser storage.
- `dist/earth-gl.js` draws the Earth on the graphics chip with WebGL 2. Without it `dist/globe.js` draws the same picture on the processor. Keep the color formulas in both files the same.
- `dist/globe.js` turns the globe and places the markers. Markers use SGP4 orbital estimates. Geostationary height is compressed for display. Lighting and clouds are illustrative.
- `dist/orbits.js` computes positions with Satellite.js. `dist/orbit-data.js` checks updates against the catalog numbers and international designators in `dist/elements.json`.
- `dist/catalog.js` and `dist/filters.js` contain search and filtering. Each satellite has one row even when multiple products qualify.
- `dist/missions.js` contains the catalog, product identifiers and source links. Each record has a WMO OSCAR identifier. Review the instrument links before changing a value.
- `dist/passes.js` calculates passes from the ground track, the view strips and the sun height. `dist/planner.js` shows them.
- `dist/access.js` lists what each product gives, how to download it and how to search its archive. `dist/dataview.js` shows it. Delivery times are rounded medians of the newest files on 30 December 2026, except where a provider states one.
- `dist/places.json` holds 3,975 cities from Natural Earth.
- `test/acquisitions.json` holds real acquisition times from public archives. The pass tests compare predictions with them.
- `dist/art/` holds the Earth maps and provider illustrations. See [image credits](CREDITS.md).
- `dist/fonts/` and `dist/lib/` include the Inter and Lucide licenses.

## Reading the catalog

The 30 December 2026 snapshot covers 17 missions and 20 product profiles. The catalog gives nominal altitudes. The card estimates current altitude when elements are available. Launch and end dates use [WMO OSCAR](https://space.oscar.wmo.int/satellites). Expected end years are lower estimates. For an archived mission the age runs from launch to the instrument end date. Months count completed calendar months in UTC.

Observations describe the selected product. A ground-track repeat can leave large gaps. Fire pixels, methane retrievals and carbon dioxide footprints have different sampling geometries. Filters use the longer footprint dimension and the slower end of a frequency range. See each mission's data panel for details and sources.

## Orbit estimates

Positions are predictions from [CelesTrak general perturbations records](https://celestrak.org/NORAD/documentation/gp-data-formats.php) and the browser clock. Open the coordinates to see the epoch in UTC. After 72 hours a warning replaces the fresh estimate label. Predictions more than 14 days from the epoch are hidden. There is no live marker for the Suomi NPP archive. The rings show orbital paths at the current Earth orientation, with up to five other paths alongside the selection.

Swath and lighting apply to the named product. Strip edges are approximate distances in kilometers from the ground track, positive to the right of flight. The Sentinel-1 IW strip uses the incidence range at 693 km. The Sentinel-3 OLCI strip uses its off-nadir view. SWOT has a central gap. Pointing, acquisition plans and processing can all affect whether an image is available.

## Passes

A pass counts when the place lies inside the view strip of the sensor. Sensors that need daylight or darkness skip the other passes. The search covers three days, and up to 13 days when a narrow sensor has no usable pass before that. It stops where the orbit data ends. In tests with acquisitions from 13 to 29 December 2026 the predicted times agreed within 20 seconds, or 60 seconds for Sentinel-2C. A pass does not guarantee an image.

The browser stores the place until you clear it beside its name. Passes run locally. Find files sends coordinates rounded to 0.01 degrees to NASA CMR, Copernicus Data Space, Earth Search or Planetary Computer. External maps centered on the place use the same rounding. Products covering the point can still contain clouds or missing pixels.

Sentinel-5P methane and nitrogen dioxide downloads use the links returned by NASA CMR for `S5P_L2__CH4____HiR_NRT` and `S5P_L2__NO2____HiR_NRT`. These require a free Earthdata account. The public mirror can omit some scenes.

## Checks and deployment

Run `node --test test/*.mjs` with Node 22.12 or newer. On desktop, check hover, focus, pinning and comparison. On a touch screen, tap a marker, open the data panel and return to the catalog. Confirm that the archive filter shows Suomi NPP and the hourly fire filter shows GOES-19.

Serve only `dist/` on the private host. The source checkout remains on hw. The static preview on mm11 uses Tailscale Serve on HTTPS port 9445 with the document root `~/.local/share/orbit-atlas/dist`. Keep this route separate from public Funnel services.

## Updating orbital elements

The host keeps one shared copy of `dist/elements.json`. The user timer in `ops/` runs `node ops/refresh.mjs` at 00:40 and 12:40 UTC with up to five minutes of jitter while the user service manager runs. The refresh skips checks within ten hours and writes a new file only after validation. Keep the live copy if it is newer than the deployment. Serve the assets and JSON with standard MIME types.

For a static mirror or a suspended host timer, the app can refresh directly from CelesTrak after the file is 24 hours old. Each browser origin limits attempts to one per 12 hours and keeps the latest valid elements. It sends public group names and catalog numbers. A failed request leaves cached records in place.
