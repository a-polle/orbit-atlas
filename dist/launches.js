import { date } from './missions.js'

// Add a launch date only after the agency confirms it. A missed estimate stays an estimate.
const pairLaunch = 'https://www.esa.int/media-advisories/news-media/n-50-2026-flex-and-sentinel-3c-launched'
export const launches = [
  {
    id:'metop_sg_b1', name:'Metop-SG B1', topic:'Ocean winds and ice', symbol:'wind',
    estimate:'Early January 2027', review:'2027-01-11',
    purpose:'Metop-SG B1 will measure sea ice, rain and the wind over the ocean. Forecasters need this to follow storms.',
    agency:'ESA', source:'https://www.esa.int/articles/about-us/directorates/earth-observation-programmes/meteorological-missions/metop-second-generation/watch-live-metop-sg-b1-launch-on-ariane-6'
  },
  {
    id:'jpss_4', name:'JPSS-4', topic:'Weather and fires', symbol:'flame',
    estimate:'September 2027', review:'2027-10-01',
    purpose:'JPSS-4 will carry the same VIIRS sensor as NOAA-20 and NOAA-21 and show clouds, snow and fires. Other instruments will measure temperature and humidity at different heights.',
    agency:'CEOS', source:'https://database.eohandbook.com/database/missionsummary.aspx?missionID=802'
  },
  {
    id:'co2m_a', name:'CO2M-A', topic:'Carbon dioxide', symbol:'factory',
    estimate:'November 2027', review:'2027-12-01',
    purpose:'CO2M-A will map carbon dioxide, so that the emissions of cities and industrial sites can be estimated.',
    agency:'CEOS', source:'https://database.eohandbook.com/database/missionsummary.aspx?missionID=1033'
  },
  {
    id:'flex', name:'FLEX', topic:'Photosynthesis', symbol:'sprout', launched:'2026-09-15',
    purpose:'FLEX measures the faint glow of plants in sunlight, which shows photosynthesis and stress.',
    agency:'ESA', source:pairLaunch
  },
  {
    id:'sentinel_3c', name:'Sentinel-3C', topic:'Ocean color and temperature', symbol:'waves', launched:'2026-09-15',
    purpose:'Sentinel-3C carries the same sensors as 3A and 3B, for ocean color, sea level and surface temperature.',
    agency:'ESA', source:pairLaunch
  },
  {
    id:'mtg_i2', name:'MTG-I2', topic:'Storms and lightning', symbol:'cloud-rain', launched:'2026-08-27',
    purpose:'MTG-I2 takes frequent pictures of Europe and records lightning, so that forecasters can follow storms.',
    agency:'ESA', source:'https://www.esa.int/articles/about-us/directorates/earth-observation-programmes/meteorological-missions/meteosat-third-generation/mtg-i2-weather-satellite-delivers-first-images'
  },
  {
    id:'metop_sg_a1', name:'Metop-SG A1', topic:'Weather and air quality', symbol:'thermometer', launched:'2025-08-13',
    purpose:'Metop-SG A1 measures temperature and humidity at many heights and carries Sentinel-5, which will map air pollution every day.',
    data:'Measurements from its microwave sounder have been operational since August 2026. A release of Sentinel-5 data is not confirmed yet.',
    agency:'EUMETSAT', source:'https://www.eumetsat.int/metop-second-generation-services'
  },
  {
    id:'mtg_s1', name:'MTG-S1', topic:'Weather and air quality over Europe', symbol:'thermometer', launched:'2025-07-01',
    purpose:'MTG-S1 watches how temperature and humidity change over Europe and Africa. It carries Sentinel-4, which will map air pollution over Europe every hour.',
    data:'The measurements of its infrared sounder have been open since 30 July 2026. A release of Sentinel-4 data is not confirmed yet.',
    agency:'EUMETSAT', source:'https://www.eumetsat.int/mtg-infrared-sounder-data-debut-european-forecasters'
  }
]

export const needsReview = (m, now = Date.now()) => !m.launched && now >= Date.parse(m.review)
const when = m => m.launched ? date(m.launched) : (needsReview(m) ? 'Date needs checking' : m.estimate)

export function launchRows(icon,list) {
  const planned = list.find(m => !m.launched), recent = list.find(m => m.launched)
  return list.map(m => `${m === planned ? '<h2 class="legacy">Planned launches</h2>' :
    m === recent ? '<h2 class="legacy">In orbit<span>Data not listed here yet</span></h2>' : ''}
    <div class="row launch" data-id="${m.id}">
      <button class="mission">
        <span class="missionIcon">${icon(m.symbol)}</span>
        <span class="rowtext"><b>${m.name}</b><span>${when(m)}</span></span>
        ${icon('chevron-right')}
      </button>
    </div>`).join('')
}

export function launchCard(m, {icon, link, controls, share = ''}) {
  const late = needsReview(m)
  return `<div class="hero symbolHero">
      <span class="missionIcon">${icon(m.symbol)}</span>
      ${controls}
    </div>
    <div class="body launchBody">
      <p class="phase">${m.launched ? 'In orbit' : late ? 'Date needs checking' : 'Planned launch'}</p>
      <div class="between"><h2>${m.name}</h2>${share}</div>
      <p class="window">${icon('calendar-clock')}${m.launched ? 'Launched ' : late ? 'Last estimate ' : ''}${m.launched ? date(m.launched) : m.estimate}</p>
      <h3>${m.topic}</h3>
      <p>${m.purpose}</p>
      <div class="sources">${link(m.source, m.agency + (m.data ? ' mission page' : m.launched ? ' launch report' : ' launch schedule'))}</div>
      <p class="checked">Checked 1 January 2027. ${m.launched ? m.data || 'A public data release is not confirmed yet.' :
        late ? 'The estimated launch window has passed. Check the latest announcement.' : 'The launch date may change.'}</p>
    </div>`
}
