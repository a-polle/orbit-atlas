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

- Start with **Open data** for freely accessible products. Check each provider’s terms before reuse. For example, Planet operates Tanager and [Carbon Mapper](https://carbonmapper.org/articles/product-guide) makes its plume data available for non-commercial use.
- Choose **Commercial** to compare eight imagery fleets. Use **Data access** for paid orders and sample links. The **Samples** filter shows five fleets with free examples. PlanetScope and SkySat offer trial samples through [Planet Sandbox](https://docs.planet.com/data/planet-sandbox-data/), which requires a trial or subscription with monitoring credits.
- **Upcoming** lists launch estimates and recent launches. Each card has a share link, an agency source and the date of the last check. An expired estimate needs review. Only a confirmed launch report can move a mission into **In orbit**.
- Search in any tab. If another tab has matches, select the result count above the list to open that tab with the same search.

- In **Explore**, hover over a satellite or move to it with Tab. Click, tap or press Enter to pin the preview. Select it again to unpin it.
- In **Open data**, select an agency name to open its official mission page. **Get data** includes the instrument references and illustration credit under **Sensor details and sources**.
- Drag the **globe** or use the arrow keys to rotate Earth. Scroll or pinch to zoom. The crosshair follows the selected satellite. Select the coordinates to see where the orbit data came from and how old it is.
- In **Filters**, pick any combination of measurements. **Agency country or region** lists the satellites that agencies from there run or help to run. **Match all** keeps only products that cover every selection. If a satellite has several matching products, use the arrow beside the sensor to switch between them.
- Select **Compare** on two satellite cards to see coverage, resolution and observation frequency side by side. Bookmarks and comparisons stay in your browser.
- Type a country name in **Explore** and select **Go to** to turn the globe and mark a point on land. Pass predictions apply to that pin. For a specific location, choose a city or enter coordinates.
- Open **Passes** and search for a city, region or country, enter coordinates or pick a point on the globe. Times start in your time zone. The browser remembers a switch to UTC. Export the predicted passes as a CSV file or add them to a calendar. **Watch** plays the four minutes before and after a pass on the globe, 30 times faster than in reality. A click on a mark in the chart does the same.
- **Copy link** in **Passes** opens the same place, filters and satellite for someone else. Passes are counted from the day the link is opened. The link button on a satellite card shares the satellite and product. The view stands after the `#` in the address, so the web server does not receive the place. A place from a link does not replace the one saved in the browser.
- Use **Get data** to check file formats, typical delivery times and download options. **Find files** searches for recent observations near your location.

## Reading the results

**Open data** covers 34 active and 11 retired missions with 69 data products as of 31 December 2026. Satellites that carry the same sensor, such as Sentinel-2A, 2B and 2C, share one row. Buttons in the details switch between them, and **Passes** combines them. Launch dates and mission lifetimes come from [WMO OSCAR](https://space.oscar.wmo.int/satellites). For active missions, the year shown is the earliest expected end date. Sentinel-2A is the exception, with the end date [announced by Copernicus](https://dataspace.copernicus.eu/news/2026-10-9-sentinel-2a-extension-campaign-continue-until-end-2027). For archived missions, **Observations ended** is the last day with data in the archive. Retired satellites are listed under **Legacy missions**. Eight of them still circle Earth, so the globe shows where they are.

A satellite can repeat its orbit without observing every location along the way. For example, Sentinel-1C only collects radar images in scheduled areas. Resolution and frequency filters use the larger pixel dimension and the longer interval when a range is given. Delivery times come from provider estimates or the median delay for recent files sampled on 30 December 2026.

### Positions and passes

For a commercial fleet, the globe and launch date refer to one spacecraft listed by [CelesTrak](https://celestrak.org/pub/satcat.csv). **Passes** finds times when its ground track comes within 500 km of the pin. This is a search radius. The sensor’s actual aim and the orders for that day determine whether the site gets an image. The past track remains available without a coverage band. The **Image detail** filter uses the product described on the card. A processed pixel size can differ from the smallest detail the sensor resolves.

The globe uses the browser clock and [CelesTrak orbit records](https://celestrak.org/NORAD/documentation/gp-data-formats.php) to estimate positions once a second with the SGP4 orbit model. The card shows estimated altitude when available and nominal altitude otherwise. An age warning appears after 72 hours. Predictions stop 14 days from the orbit record’s reference time.

The globe draws up to five other orbits alongside the selected one. It also shows the present swath of every other satellite in the list that is not geostationary, in the color of its marker, from 3 minutes ago to 3 minutes ahead. Sensors that need daylight have none at night, and night lights have none by day. A swath shows what a sensor could see, and some record only selected areas. The orbit button hides both. The swaths also disappear with **Swath** off or **Past 24 h** on. Geostationary satellites appear closer to Earth to fit the screen. Day and night follow the real position of the Sun. The clouds are illustrative. Swath edges and passes use distances on the WGS 84 ellipsoid, not on a sphere. **Past 24 h** estimates the ground track for the past day from the current orbit record. With the swath on, a transparent gold band shows the possible coverage along that path. Sensors that need daylight have no band at night, and night light images have none by day. Swaths too narrow to see are drawn 6 pixels wide. The line and the band fade with age. Labels show recent hours in UTC.

We compared 31,015 positions of Sentinel-1C and 1D from 27–30 December 2026 with 25 [Copernicus orbit files](https://registry.opendata.aws/s1-orbits/) (`AUX_RESORB`). The median distance between the estimates and the reported positions was 0.48 km. The largest was 1.48 km. These figures apply only to those satellites and dates. Drag and maneuvers can change a spacecraft’s path between updates.

`test/precise.mjs` repeats the comparison for 14 positions, including the largest difference for each satellite. `test/precise.json` includes the CelesTrak records from 30 December, the source filenames and the Earth-fixed coordinates in kilometers.

A pass is a chance to observe a location. The planner checks the sensor’s field of view and whether the selected product needs daylight or darkness. It looks ahead three days, or 7 or 13 if you choose so. If it finds no suitable pass in three or seven days, it checks up to 13 days ahead, subject to the age of the orbit data. Clouds, instrument pointing and acquisition schedules can still leave gaps.

The ground track is the path directly below the satellite. Sensor coverage can extend farther to one side. Sentinel-1 radar looks to the right, NISAR to the left, Sentinel-3’s ocean color camera tilts away from the Sun, and SWOT leaves a gap between its two strips. The catalog stores approximate strip edges in kilometers from the track, with positive values to the right of travel. The NISAR and EMIT edges come from image outlines of 18–28 December 2026. Biomass looks to the left as well. Its near edge comes from image outlines of 20 November to 29 December 2026 and its far edge from the 35° limit of its viewing angle. It records one strip about 60 km wide at a time within that range. GRACE-FO delivers monthly maps, so **Passes** leaves it out. Sentinel-6B and EarthCARE measure only below their track, so the planner lists them when the track comes within 10 km.

The [SLSTR thermal radiometer](https://sentiwiki.copernicus.eu/web/s3-slstr-instrument) on each Sentinel-3 satellite has a 1,470 km single view. The estimated strip extends 485 km left and 985 km right. Its center comes from the outlines of 15 land temperature and 15 fire products from Sentinel-3A on 30 December 2026 in [Copernicus Data Space](https://dataspace.copernicus.eu/data-collections/copernicus-sentinel-missions/sentinel-3). The daily interval is the mean at the equator for a single satellite.

**Reach** shows how far a sensor could aim to either side. The globe and planner use the estimated altitude, Earth’s curvature and the pointing angle. The limits are [35° for GOSAT-2](https://www.gosat-2.nies.go.jp/about/spacecraft_and_instruments/), [30° for Tanager](https://docs.planet.com/guides/tanager-linestring-tasking/) and [about 6° for GEDI](https://gedi.umd.edu/mission/technology/). Actual measurements depend on the target plan. The width filter uses the size of one observation. [Tanager](https://carbonmapper.org/articles/product-guide) images cover 18.6 km directly below the satellite. GEDI samples 25 m spots along eight tracks spanning 4.2 km.

The [GEMS outline](https://nesc.nier.go.kr/en/html/cntnts/72/satellite/payload.do) shows the outer limits of the East Asian observation region. The [scan schedule](https://nesc.nier.go.kr/en/html/satellite/operation.do) varies by season and time of day. A pass marked **Possible** just misses the estimated edge. The margin is 2 km plus 0.5 km per day since the orbit reference time. It is a guide to near misses, with no guarantee of coverage.

### Places and downloads

Passes are calculated in the browser. Clear the saved place with the × beside its name. **Find files** sends coordinates rounded to 0.01° to NASA CMR, Copernicus Data Space, Earth Search, Planetary Computer or ESA’s MAAP archive for EarthCARE and Biomass. Links that open an external map at your location use the same rounding.

For [Sentinel-1](https://sentiwiki.copernicus.eu/web/s1-products), choose **Floods** for ground range images (IW GRDH) or **Ground motion** for files that retain the phase of the radar signal (IW SLC). The latter let you compare two passes along the same track.

For Sentinel-5P, the methane, nitrogen dioxide and aerosol links come from the NASA catalog entries `S5P_L2__CH4____HiR_NRT`, `S5P_L2__NO2____HiR_NRT` and `S5P_L2__AER_AI_HiR_NRT`. Sign in to Earthdata to download the files.

**Aerosols** means smoke, dust, haze and volcanic ash. The [VIIRS](https://ladsweb.modaps.eosdis.nasa.gov/missions-and-measurements/products/AERDB_L2_VIIRS_NOAA21) products of NOAA-20 and NOAA-21 and the [PACE](https://oceandata.sci.gsfc.nasa.gov/files/atbd/atbd-obdaac-aerosol-UAA.pdf) product give the aerosol optical depth, at 6 km and 8.4 km directly below the satellite. Sentinel-5P gives an index that shows absorbing particles but not their amount. All three need daylight. The delivery times are medians for files of 26–29 December 2026. On NOAA-20, **Find files** asks for version 2.1, because NASA also delivers version 2.0 of the same product.

## Where things are

| Area | Files |
| --- | --- |
| Layout, navigation and comparisons | `dist/index.html`, `dist/style.css`, `dist/app.js` |
| Globe, markers and controls | `dist/globe.js` and `dist/earth-gl.js` |
| Sensor coverage, viewing cones and ground tracks | `dist/coverage.js` |
| Orbit records, validation and position estimates | `dist/elements.json`, `dist/orbit-data.js`, `dist/orbits.js` |
| Instruments, measurements, filters and sources | `dist/missions.js`, `dist/catalog.js`, `dist/filters.js` |
| Commercial imagery and launch schedules | `dist/fleets.js`, `dist/launches.js` |
| Other sensors on each satellite, shown in the sensor details | `dist/aboard.js` |
| Pass calculations, timeline and city search | `dist/passes.js`, `dist/geodesic.js`, `dist/planner.js`, `dist/places.json` |
| Playing a pass on the globe | `dist/replay.js` |
| File formats, archive queries and downloads | `dist/access.js` and `dist/dataview.js` |
| Shared links | `dist/links.js` |
| Maps, spacecraft artwork, fonts and libraries | `dist/art/`, `dist/fonts/` and `dist/lib/`. See [credits and licenses](CREDITS.md). |

## Checking changes

Run `node --test test/*.mjs` with Node 22.12 or newer. The pass tests compare predictions with recorded observations from 13–29 December 2026 in `test/acquisitions.json`. The time tolerance is 20 seconds, or 60 seconds for Sentinel-2C.

When editing the catalog, keep units, dates and measurements with their sources. Distinguish projected mission lifetimes from confirmed end dates. Check that **Archive only** finds all eleven retired satellites. Envisat should have a position and Suomi NPP should have none. **Active fires** with a one-hour observation cycle should find GOES-19 and Meteosat-12.

After interface changes, check hover, keyboard focus, pinning and comparisons. On a touch screen, tap a marker, open **Get data** and return to the catalog. Compare the WebGL 2 and 2D views if you change how Earth is drawn.

## Hosting your own copy

Serve only `dist/`. The user timer `ops/orbit-atlas.timer` runs `node ops/refresh.mjs` at 00:40 and 12:40 UTC, with up to five minutes of jitter. It runs while the user service manager is active, skips checks less than ten hours apart and validates new records before updating `dist/elements.json`. Preserve the host’s copy during deployment if it is newer.

## Public site

`ops/cloudflare.sh release` uploads the files committed on `main` to https://orbit-atlas-eo.pages.dev. `stage` prepares and checks a copy without uploading it. The timer `ops/orbit-atlas-public.timer` uploads fresh orbit records twice a day with the files of the last release. If the computer was asleep, it catches up afterwards. The security headers are in `dist/_headers`. Add the address of any new archive to `connect-src` there.

If the shared file is more than 24 hours old, the browser can request fresh records directly from CelesTrak. It sends only public group names and catalog numbers. Each browser limits requests to one attempt per site every 12 hours and keeps the last valid records if a request fails.

## License

The code is available under the [MIT License](LICENSE). Pictures, maps, fonts, libraries and data from other sources keep their own terms. The [credits](CREDITS.md) name their sources.
