// Each orbit belongs to the named spacecraft. Products and access apply to the fleet.
// Launch dates and operational flags come from CelesTrak SATCAT, 30 December 2026.
const planetSamples = 'https://docs.planet.com/data/planet-sandbox-data/'
const planetTerms = 'Planet Sandbox requires a trial or subscription with monitoring credits. Its samples are licensed under CC BY-NC.'
const openTerms = 'The open collection is licensed under CC BY 4.0. Credit the provider, link the license and describe any changes.'
const optical = { tech:'Optical', sunlit:true }
const radar = { tech:'Radar', sunlit:false, sensor:'X-band SAR', instrument:'X-band synthetic aperture radar' }

export const fleets = [
  {
    ...optical, id:'worldview_legion', name:'WorldView Legion', craft:'Legion 1', norad:59625,
    symbol:'telescope',
    launch:'2024-05-02', altitude:515, provider:'Vantor', country:'United States', alias:'Maxar WorldView Legion optical urban infrastructure',
    sensor:'WorldView', instrument:'Panchromatic and multispectral imager',
    product:'WorldView 2D', pixel:'30 cm class', km:0.0003, measures:['land','forest','water'],
    data:'https://vantor.com/product/worldview/2d/',
    source:'https://vantor.com/blog/worldview-legion-the-new-telescope-packs-more-punch/',
    research:[['ESA, after a project proposal','https://earth.esa.int/eogateway/missions/worldview-legion']],
    note:'The images show single buildings, roads and shorelines. The sharpest black-and-white image has the 30 cm resolution. Vantor can say which satellite took a scene.'
  },
  {
    ...optical, id:'pleiades_neo', name:'Pléiades Neo', craft:'Pléiades Neo 3', norad:48268,
    symbol:'scan-eye',
    launch:'2021-04-29', altitude:624, provider:'Airbus', country:'France', alias:'Pleiades Neo OneAtlas deep blue red edge',
    sensor:'Pléiades Neo', instrument:'Panchromatic and six-band multispectral imager',
    product:'Pléiades Neo 30 cm', pixel:'30 cm', km:0.0003, measures:['land','crops','forest','water'],
    data:'https://space-solutions.airbus.com/imagery/how-to-order-imagery-and-data/how-to-order-pleiades-neo/', source:'https://space-solutions.airbus.com/imagery/our-optical-and-radar-satellite-imagery/pleiades-neo/',
    samples:'https://space-solutions.airbus.com/imagery/sample-imagery/?optical=pleiades-neo', terms:'Airbus sets the terms for each sample. Check the license on the download page.',
    research:[['ESA, after a project proposal','https://earth.esa.int/eogateway/missions/pleiades-neo']],
    note:'The black-and-white image has the 30 cm resolution. The six color bands, including red edge and deep blue, have larger pixels.'
  },
  {
    ...optical, id:'planetscope', name:'PlanetScope', craft:'Flock 4J-1', norad:101071,
    symbol:'earth',
    launch:'2026-10-01', altitude:510, provider:'Planet', country:'United States', alias:'SuperDove Flock PlanetScope monitoring PSScene',
    sensor:'SuperDove', instrument:'Eight-band multispectral camera',
    product:'PlanetScope Scene', pixel:'3 m grid', km:0.003, measures:['crops','forest','land','water','burn'],
    frequency:'Near daily', coverage:'Most land areas', cycle:'with the whole fleet', data:'https://www.planet.com/pricing/', source:'https://docs.planet.com/data/imagery/planetscope/',
    trialSamples:planetSamples, terms:planetTerms,
    research:[['Planet, for students and faculty','https://www.planet.com/industries/education-and-research/'],['ESA, after a project proposal','https://earth.esa.int/eogateway/missions/planetscope']],
    note:'Many small satellites together photograph most places nearly every day, on a 3 m grid. Clouds can hide the ground.'
  },
  {
    ...optical, id:'skysat', name:'SkySat', craft:'SkySat-C12', norad:43797,
    symbol:'target',
    launch:'2018-12-03', altitude:402, provider:'Planet', country:'United States', alias:'Planet tasking SkySat Collect',
    sensor:'SkySat', instrument:'Panchromatic and multispectral cameras',
    product:'SkySat Collect', pixel:'50 cm grid', km:0.0005, measures:['land','forest','water'],
    data:'https://www.planet.com/pricing/satellite-tasking/', source:'https://docs.planet.com/data/imagery/skysat/', trialSamples:planetSamples, terms:planetTerms,
    research:[['ESA, after a project proposal','https://earth.esa.int/eogateway/missions/skysat']],
    note:'SkySat takes detailed images of ordered sites and has an archive. The 50 cm grid applies to processed images. The source pixels vary with altitude and viewing angle.'
  },
  {
    ...radar, id:'iceye', name:'ICEYE', craft:'ICEYE-X38', norad:59100,
    symbol:'radar',
    launch:'2024-03-04', altitude:523, provider:'ICEYE', country:'Finland', alias:'Finnish SAR flood mapping',
    product:'Spot', pixel:'1 m', km:0.001, measures:['flood','water','land','seaIce'],
    data:'https://www.iceye.com/defense-and-intelligence/sar-data/tasking', source:'https://www.iceye.com/defense-and-intelligence/sar-data',
    samples:'https://sar.iceye.com/6.0.5/opendata/opendata/', terms:openTerms,
    research:[['ESA, after a project proposal','https://earth.esa.int/eogateway/missions/iceye']],
    note:'ICEYE radar sees floods through clouds and at night. The 1 m resolution is for Spot mode. Some modes show finer detail, others cover more ground with less detail.'
  },
  {
    ...radar, id:'capella', name:'Capella', craft:'Capella-16', norad:65318,
    symbol:'antenna',
    launch:'2025-08-26', altitude:580, provider:'Capella Space', country:'United States', alias:'Acadia 6 commercial radar',
    product:'Spotlight', pixel:'50 cm along the path', km:0.0005, measures:['land','flood','water'],
    data:'https://www.capellaspace.com/solution/sar-data', source:'https://www.capellaspace.com/solution/sensor-technology', samples:'https://registry.opendata.aws/capella_opendata/', terms:openTerms,
    research:[['NASA, for projects with US funding','https://science.nasa.gov/earth-science/csda/vendor-capella/']],
    note:'A Spotlight scene covers 5 by 5 km. The 50 cm resolution is along the flight path. Detail across the image depends on the viewing angle.'
  },
  {
    ...radar, id:'umbra', name:'Umbra', craft:'Umbra-10', norad:60547,
    symbol:'scan-line',
    launch:'2024-08-16', altitude:495, provider:'Umbra', country:'United States', alias:'Canopy radar spotlight',
    product:'Spotlight', pixel:'25 cm option', km:0.00025, measures:['land','water','flood'],
    data:'https://umbra.space/pricing/', source:'https://docs.canopy.umbra.space/docs/umbra-satellites', samples:'https://registry.opendata.aws/umbra-open-data/', terms:openTerms,
    research:[['NASA, for projects with US funding','https://science.nasa.gov/earth-science/csda/commercial-datasets']],
    note:'Umbra takes radar scenes of 5 by 5 km, day and night. The 25 cm resolution is one of several options.'
  },
  {
    ...radar, id:'terrasar_x', name:'TerraSAR-X', craft:'TerraSAR-X', norad:31698,
    symbol:'activity',
    launch:'2007-06-15', altitude:509, provider:'Airbus', country:'Germany', alias:'DLR German TSX StripMap InSAR',
    product:'StripMap', pixel:'3 to 6 m', km:0.006, measures:['deformation','flood','land','seaIce'],
    data:'https://space-solutions.airbus.com/imagery/our-optical-and-radar-satellite-imagery/radar-constellation/', source:'https://www.dlr.de/en/research-and-transfer/projects-and-missions/terrasar-x/synthetic-aperture-radar-sar',
    samples:'https://space-solutions.airbus.com/imagery/sample-imagery/sample-radar-london-ontario/', terms:'Airbus supplies a radar constellation sample. Check its license, and which satellite took it, before reuse.',
    research:[['DLR, after a project proposal','https://www.dlr.de/en/research-and-transfer/projects-and-missions/terrasar-x/data-access-and-products']],
    note:'Compare repeat radar images to measure ground movement. StripMap covers a 30 km strip. Airbus sells imagery and DLR handles separate requests for scientific use.'
  }
].map(m => ({
  commercial:true, coverage:'Selected sites', frequency:'On request',
  agencies:{[m.provider]:m.data}, ...m
}))

export function accessLabel(m) {
  if (!m.commercial) return 'Open data'
  if (m.trialSamples) return 'Paid, trial samples'
  return m.samples ? 'Paid, free samples' : 'Paid'
}
export const catalogRecord = m => 'https://celestrak.org/satcat/table-satcat.php?CATNR=' + m.norad
