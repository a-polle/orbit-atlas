// Add a launch date only after the agency confirms it. A missed estimate stays an estimate.
const pairLaunch = 'https://www.esa.int/media-advisories/news-media/n-50-2026-flex-and-sentinel-3c-launched'
export const launches = [
  {
    id:'metop_sg_b1', name:'Metop-SG B1', topic:'Ocean winds and ice', symbol:'wind',
    estimate:'Early January 2027', review:'2027-01-11',
    purpose:'Measure ocean winds, sea ice and precipitation. Forecasters use these measurements to follow storms over the ocean.',
    agency:'ESA', source:'https://www.esa.int/articles/about-us/directorates/earth-observation-programmes/meteorological-missions/metop-second-generation/watch-live-metop-sg-b1-launch-on-ariane-6'
  },
  {
    id:'jpss_4', name:'JPSS-4', topic:'Weather and fires', symbol:'flame',
    estimate:'September 2027', review:'2027-10-01',
    purpose:'Observe clouds, snow and active fires with the VIIRS imager. Other instruments measure temperature and moisture through the atmosphere.',
    agency:'CEOS', source:'https://database.eohandbook.com/database/missionsummary.aspx?missionID=802'
  },
  {
    id:'co2m_a', name:'CO2M-A', topic:'Carbon dioxide', symbol:'factory',
    estimate:'November 2027', review:'2027-12-01',
    purpose:'Map carbon dioxide in the atmosphere. The measurements will help researchers estimate emissions from cities and industrial sites.',
    agency:'CEOS', source:'https://database.eohandbook.com/database/missionsummary.aspx?missionID=1033'
  },
  {
    id:'flex', name:'FLEX', topic:'Photosynthesis', symbol:'sprout', launched:'15 Sep 2026',
    purpose:'Measure the faint glow that plants emit as they absorb sunlight. It helps scientists track photosynthesis and plant stress.',
    agency:'ESA', source:pairLaunch
  },
  {
    id:'sentinel_3c', name:'Sentinel-3C', topic:'Ocean color and temperature', symbol:'waves', launched:'15 Sep 2026',
    purpose:'Track ocean color and sea level. Measure surface temperatures on land and at sea.',
    agency:'ESA', source:pairLaunch
  },
  {
    id:'mtg_i2', name:'MTG-I2', topic:'Storms and lightning', symbol:'cloud-rain', launched:'27 Aug 2026',
    purpose:'Watch storms develop over Europe. Frequent pictures of clouds and lightning help forecasters follow rapid changes.',
    agency:'ESA', source:'https://www.esa.int/articles/about-us/directorates/earth-observation-programmes/meteorological-missions/meteosat-third-generation/mtg-i2-weather-satellite-delivers-first-images'
  }
]

export const needsReview = (m, now = Date.now()) => !m.launched && now >= Date.parse(m.review)
const when = m => m.launched || (needsReview(m) ? 'Date needs checking' : m.estimate)

export function launchRows(icon,list) {
  const planned = list.find(m => !m.launched), recent = list.find(m => m.launched)
  return list.map(m => `${m === planned ? '<h2 class="legacy">Planned launches</h2>' :
    m === recent ? '<h2 class="legacy">In orbit<span>Checking data access</span></h2>' : ''}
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
      <p class="window">${icon('calendar-clock')}${m.launched ? 'Launched ' : late ? 'Last estimate ' : ''}${m.launched || m.estimate}</p>
      <h3>${m.topic}</h3>
      <p>${m.purpose}</p>
      <div class="sources">${link(m.source, m.agency + (m.launched ? ' launch report' : ' launch schedule'))}</div>
      <p class="checked">Checked 31 December 2026. ${m.launched ? 'We haven’t confirmed a public data release yet.' :
        late ? 'The estimated launch window has passed. Check the latest announcement.' : 'The launch date may change.'}</p>
    </div>`
}
