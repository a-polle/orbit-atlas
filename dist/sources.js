// Addresses, terms and small helpers that missions.js, variants.js, access.js
// and legacy.js share.
// The day on which all facts were last compared with their sources.
export const checked = '2027-01-01'
export const firms = 'https://firms.modaps.eosdis.nasa.gov/'
export const laads = 'https://ladsweb.modaps.eosdis.nasa.gov/missions-and-measurements/products/'
export const copernicus = 'https://dataspace.copernicus.eu/data-collections/copernicus-sentinel-missions/'
export const wiki = 'https://sentiwiki.copernicus.eu/web/'
export const earthdata = 'https://search.earthdata.nasa.gov/search?q='
export const nasa = mission => 'https://science.nasa.gov/mission/' + mission + '/'
export const esaFacts = mission => 'https://www.esa.int/articles/about-us/directorates/earth-observation-programmes/copernicus/' + mission + '/facts-and-figures'
export const nier = 'https://nesc.nier.go.kr/en/html/'
// Instruments in the satellite database of the WMO.
export const oscar = 'https://space.oscar.wmo.int/instruments/view/'
export const at = product => ({ product, provider:'NASA Earthdata', data:earthdata+product })
export const guides = 'https://docserver.gesdisc.eosdis.nasa.gov/public/project/'
export const lpdaac = 'https://data.lpdaac.earthdatacloud.nasa.gov/lp-prod-public/documents/'
export const nsidc = 'https://nsidc.org/sites/default/files/documents/user-guide/'
export const searchEarthdata = name => [['Search Earthdata', earthdata + name]]
export const landsatFiles = [['Open EarthExplorer', 'https://earthexplorer.usgs.gov/'], ['About the copy at Microsoft', 'https://planetarycomputer.microsoft.com/dataset/landsat-c2-l2']]
// Band numbers of each sensor, under the names that the archives use.
export const landsatBands = { green: 3, red: 4, nir08: 5, swir16: 6, swir22: 7 }, olderBands = { green: 2, red: 3, nir08: 4, swir16: 5, swir22: 7 }

// Terms of use in a few words, with the page that has the full text.
export const terms = {
  nasa: ['Free for any use, NASA asks for a citation', 'https://www.earthdata.nasa.gov/engage/open-data-services-software-policies/data-use-guidance'],
  copernicus: ['Free for any use, name Copernicus as the source', 'https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice'],
  usgs: ['Free for any use, USGS asks to be named as the source', 'https://www.usgs.gov/faqs/are-there-any-restrictions-use-or-redistribution-landsat-data'],
  noaa: ['Free for any use', 'https://registry.opendata.aws/noaa-goes/'],
  jma: ['Free for any use, from JMA through NOAA', 'https://registry.opendata.aws/noaa-himawari/'],
  eumetsat: ['CC BY 4.0 for the images on the hour. Those in between are free for research and teaching, after one hour for any use, but must not be passed on.', 'https://www-cdn.eumetsat.int/files/2026-01/45173%20-%20Data_Policy.pdf'],
  metop: ['CC BY 4.0, name EUMETSAT as the source', 'https://www-cdn.eumetsat.int/files/2026-01/45173%20-%20Data_Policy.pdf'],
  lsasaf: ['CC BY 4.0', 'https://lsa-saf.eumetsat.int/en/data/'],
  canada: ['Free for any use, name the Canadian Space Agency as the source', 'https://open.canada.ca/en/open-government-licence-canada'],
  esa: ['Free, name ESA as the source', 'https://earth.esa.int/eogateway/documents/20142/1564626/Terms-and-Conditions-for-the-use-of-ESA-Data.pdf'],
  jaxa: ['Free for any peaceful use, name JAXA as the source, notify JAXA before commercial use', 'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_SIC.html'],
  palsar: ['Free, name JAXA as the owner', 'https://doi.org/10.5067/PAFUZQHBZF3A'],
  nies: ['Free for any peaceful use, name JAXA/NIES/MOE', 'https://www.nies.go.jp/soc/en/documents/datapolicy/'],
  nier: ['Free, name NIER as the source', 'https://nesc.nier.go.kr/en/html/cntnts/84/etc/policy.do'],
  carbonmapper: ['Non-commercial use only, name Carbon Mapper as the source', 'https://carbonmapper.org/terms']
}

// A NASA product. Its name is also the one to search for.
export const earthdataRecord = (product, { search, ...record }) => ({
  level: 2, format: 'NetCDF', opens: python, account: 'Free', terms: terms.nasa,
  files: searchEarthdata(product), search: { archive: 'nasa', id: product, ...search }, ...record
})

export const python = ['Python']
export const gis = ['Map software', ...python]
export const table = ['Spreadsheet', ...gis]

// Sister satellites share a row in the list. Each keeps its own orbit, dates
// and archive entry, so only the differences are listed.
export const sister = (base, changes) => ({ ...base, ...changes })

// The same files under another name.
export const alike = (record, { search, ...changes }) => ({ ...record, ...changes, ...(search && { search: { ...record.search, ...search } }) })
