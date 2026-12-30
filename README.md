# Orbit Atlas

Explore Earth observation satellites by measurement, compare instruments and find data for greenhouse gas and active fire projects.

## Run locally

Run `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist` from the project directory. Open http://127.0.0.1:8080/ in a current browser. No build step or account is needed. The application loads all its own assets. Following a data link opens the provider's website.

Hover or focus a mission to preview it. Click, tap or press Enter to pin it. Select another mission to change the pin. Use the arrow keys or drag to rotate the globe. Bookmarks and comparisons stay in the browser for that origin.

## Where things are

- `dist/index.html` and `dist/style.css` define the responsive layout.
- `dist/app.js` manages filtering, previews, comparisons and browser storage.
- `dist/globe.js` projects the Earth textures onto a sphere. Positions and path angles are illustrative. Geostationary distance is compressed for the preview.
- `dist/missions.js` contains the catalog, product identifiers and source links. Each record has a WMO OSCAR identifier. Review the instrument links before changing a value.
- `dist/art/` holds the Earth maps and provider illustrations. See [image credits](CREDITS.md).
- `dist/fonts/` and `dist/lib/` include the Inter and Lucide licenses.

## Reading the catalog

The 30 December 2026 snapshot covers seven missions. Altitude is nominal. Launch and end dates use [WMO OSCAR](https://space.oscar.wmo.int/satellites). Expected end years are lower estimates. For an archived mission the age runs from launch to the instrument end date. Months count completed calendar months in UTC.

Observations describe the selected product. A ground-track repeat can leave large gaps. Fire pixels, methane retrievals and carbon dioxide footprints have different sampling geometries. Filters use the longer footprint dimension and the slower end of a frequency range. See each mission's data panel for details and sources.

## Checks and deployment

Run `node --test test/*.mjs` with Node 22.12 or newer. On desktop, check hover, focus, pinning and comparison. On a touch screen, tap a marker, open the data panel and return to the catalog. Confirm that the archive filter shows Suomi NPP and the hourly fire filter shows GOES-19.

Serve only `dist/` on the private host. The source checkout remains on hw. The static preview on mm11 uses Tailscale Serve on HTTPS port 9445 with the document root `~/.local/share/orbit-atlas/dist`. Keep this route separate from public Funnel services.
