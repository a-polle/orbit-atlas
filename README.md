# Orbit Atlas

Find satellites that measure what you need, see when they could pass over a location and open the data archive for each instrument.

For example, to map a flood on a cloudy day, choose **Floods** in **Filters** and set **Sensor type** to **Radar**. Select Sentinel-1C, open **Passes** to check the next opportunity, then use **Get data** to look for images already in the archive.

Maintained by Alexander Polle (University of Bremen and Hokkaido University).

## Run locally

From the project directory, run

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [localhost on port 8080](http://127.0.0.1:8080/). The site needs no build step. The globe, catalog, city list and initial orbit records ship with it. Some providers require a free account to download data.

## Using the atlas

- In **Explore**, hover over a satellite or move to it with Tab. Click, tap or press Enter to pin the preview. Select it again to unpin it.
- Select an agency name under the satellite to open its official mission page. **Get data** includes the instrument references and illustration credit under **Sensor details and sources**.
- Drag the **globe** or use the arrow keys to rotate Earth. The crosshair follows the selected satellite. Select the coordinates to see where the orbit data came from and how old it is.
- In **Filters**, pick any combination of measurements. **Country or region** lists the satellites that agencies from there run or help to run. **Match all** keeps only products that cover every selection. If a satellite has several matching products, use the arrow beside the sensor to switch between them.
- Select **Compare** on two satellite cards to see coverage, resolution and observation frequency side by side. Bookmarks and comparisons stay in your browser.
- Type a country name in **Explore** and select **Go to** to turn the globe and mark a point on land. Pass predictions apply to that pin. For a specific location, choose a city or enter coordinates.
- Open **Passes** and search for a city or country, enter coordinates or pick a point on the globe. Export the predicted passes as a CSV file or add them to a calendar.
- Use **Get data** to check file formats, typical delivery times and download options. **Find files** searches for recent observations near your location.

## Reading the results

The catalog covers 31 active and 11 retired satellites with 51 data products as of 31 December 2026. Satellites that carry the same sensor, such as Sentinel-2A, 2B and 2C, share one row. Buttons in the details switch between them, and **Passes** combines them. Launch dates and mission lifetimes come from [WMO OSCAR](https://space.oscar.wmo.int/satellites). For active missions, the year shown is the earliest expected end date. Sentinel-2A is the exception, with the end date [announced by Copernicus](https://dataspace.copernicus.eu/news/2026-10-9-sentinel-2a-extension-campaign-continue-until-end-2027). For archived missions, the duration runs from launch to the last day with data in the archive. Retired satellites are listed under **Legacy missions**. Eight of them still circle Earth, so the globe shows where they are.

A satellite can repeat its orbit without observing every location along the way. For example, Sentinel-1C only collects radar images in scheduled areas. Resolution and frequency filters use the larger pixel dimension and the longer interval when a range is given. Delivery times come from provider estimates or the median delay for recent files sampled on 30 December 2026.

### Positions and passes

The globe uses the browser clock and [CelesTrak orbit records](https://celestrak.org/NORAD/documentation/gp-data-formats.php) to estimate positions once a second with the SGP4 orbit model. The card shows estimated altitude when available and nominal altitude otherwise. An age warning appears after 72 hours. Predictions stop 14 days from the orbit record’s reference time.

The globe draws up to five other orbits alongside the selected one. Geostationary satellites appear closer to Earth to fit the screen. Day and night follow the real position of the Sun. The clouds are illustrative. **Past 24 h** estimates the ground track for the past day from the current orbit record. The gold line fades with age. Labels show recent hours in UTC.

We compared 31,015 positions of Sentinel-1C and 1D from 27–30 December 2026 with 25 [Copernicus orbit files](https://registry.opendata.aws/s1-orbits/) (`AUX_RESORB`). The median distance between the estimates and the reported positions was 0.48 km. The largest was 1.48 km. These figures apply only to those satellites and dates. Drag and maneuvers can change a spacecraft’s path between updates.

`test/precise.mjs` repeats the comparison for 14 positions, including the largest difference for each satellite. `test/precise.json` includes the CelesTrak records from 30 December, the source filenames and the Earth-fixed coordinates in kilometers.

A pass is a chance to observe a location. The planner checks the sensor’s field of view and whether the selected product needs daylight or darkness. It looks ahead three days. If it finds no suitable pass, it checks up to 13 days ahead, subject to the age of the orbit data. Clouds, instrument pointing and acquisition schedules can still leave gaps.

The ground track is the path directly below the satellite. Sensor coverage can extend farther to one side. Sentinel-1 radar looks to the right, NISAR to the left, Sentinel-3’s ocean color camera tilts away from the Sun, and SWOT leaves a gap between its two strips. The catalog stores approximate strip edges in kilometers from the track, with positive values to the right of travel. The NISAR and EMIT edges come from image outlines of 18–28 December 2026. Biomass looks to the left as well. Its near edge comes from image outlines of 20 November to 29 December 2026 and its far edge from the 35° limit of its viewing angle. It records one strip about 60 km wide at a time within that range. GRACE-FO delivers monthly maps, so **Passes** leaves it out. Sentinel-6B and EarthCARE measure only below their track, so the planner lists them when the track comes within 10 km.

### Location and downloads

Passes are calculated in the browser. Clear the saved location with the × beside its name. **Find files** sends coordinates rounded to 0.01° to NASA CMR, Copernicus Data Space, Earth Search, Planetary Computer or ESA’s EarthCARE archive. Links that open an external map at your location use the same rounding.

For Sentinel-5P, the methane and nitrogen dioxide links come from the NASA catalog entries `S5P_L2__CH4____HiR_NRT` and `S5P_L2__NO2____HiR_NRT`. Sign in to Earthdata to download the files.

## Where things are

| Area | Files |
| --- | --- |
| Layout, navigation and comparisons | `dist/index.html`, `dist/style.css`, `dist/app.js` |
| Globe, markers and controls | `dist/globe.js` and `dist/earth-gl.js` |
| Sensor coverage, viewing cones and ground tracks | `dist/coverage.js` |
| Orbit records, validation and position estimates | `dist/elements.json`, `dist/orbit-data.js`, `dist/orbits.js` |
| Instruments, measurements, filters and sources | `dist/missions.js`, `dist/catalog.js`, `dist/filters.js` |
| Other sensors on each satellite, shown in the sensor details | `dist/aboard.js` |
| Pass calculations, timeline and city search | `dist/passes.js`, `dist/planner.js`, `dist/places.json` |
| File formats, archive queries and downloads | `dist/access.js` and `dist/dataview.js` |
| Maps, spacecraft artwork, fonts and libraries | `dist/art/`, `dist/fonts/` and `dist/lib/`. See [credits and licenses](CREDITS.md). |

## Checking changes

Run `node --test test/*.mjs` with Node 22.12 or newer. The pass tests compare predictions with recorded observations from 13–29 December 2026 in `test/acquisitions.json`. The time tolerance is 20 seconds, or 60 seconds for Sentinel-2C.

When editing the catalog, keep units, dates and measurements with their sources. Distinguish projected mission lifetimes from confirmed end dates. Check that **Archive only** finds all eleven retired satellites. Envisat should have a position and Suomi NPP should have none. **Active fires** with a one-hour observation cycle should find GOES-19 and Meteosat-12.

After interface changes, check hover, keyboard focus, pinning and comparisons. On a touch screen, tap a marker, open **Get data** and return to the catalog. Compare the WebGL 2 and 2D views if you change how Earth is drawn.

## Private hosting

Serve only `dist/`. On mm11, Tailscale Serve points HTTPS port 9445 at `~/.local/share/orbit-atlas/dist`. Keep this route private and separate from Funnel. The source checkout stays on hw.

The user timer in `ops/` runs `node ops/refresh.mjs` at 00:40 and 12:40 UTC, with up to five minutes of jitter. It runs while the user service manager is active, skips checks less than ten hours apart and validates new records before updating `dist/elements.json`. Preserve the host’s copy during deployment if it is newer.

## Public site

`ops/cloudflare.sh release` uploads the files committed on `main` to https://orbit-atlas-eo.pages.dev. `stage` prepares and checks a copy without uploading it. The timer `ops/orbit-atlas-public.timer` runs on hw, uploads fresh orbit records twice a day with the files of the last release and catches up after the laptop wakes. The security headers are in `dist/_headers`. Add the address of any new archive to `connect-src` there.

If the shared file is more than 24 hours old, the browser can request fresh records directly from CelesTrak. It sends only public group names and catalog numbers. Each browser limits requests to one attempt per site every 12 hours and keeps the last valid records if a request fails.
