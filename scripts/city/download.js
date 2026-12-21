// Downloads map data from OpenStreetMap. Answers are saved on disk, so running
// the script again is fast.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const CACHE_FOLDER = 'node_modules/.cache/cities'
const SERVER = 'https://overpass-api.de/api/interpreter'

// The server is free and often busy. It asks us to wait longer after each try.
const WAIT_SECONDS = [15, 30, 60, 120, 240]

const ROAD_TYPES = [
  'motorway',
  'trunk',
  'primary',
  'secondary',
  'tertiary',
  'unclassified',
  'residential',
  'living_street',
]

// Places where many people go during the day, next to offices and shops.
const WORKPLACES = [
  'bank',
  'clinic',
  'college',
  'courthouse',
  'hospital',
  'kindergarten',
  'marketplace',
  'police',
  'public_building',
  'restaurant',
  'school',
  'townhall',
  'university',
]

// The queries below are written in the language of the Overpass server.

export function downloadRoads(name, box) {
  // Give me every road of these types inside the box, and then (`>`) all the
  // points they go through.
  return download(
    `${name}-roads`,
    `way["highway"~"^(${ROAD_TYPES.join('|')})(_link)?$"]
       ["area"!="yes"]["access"!~"^(private|no)$"]
       (${formatBox(box)});
     out body qt;
     >;
     out skel qt;`,
  )
}

export function downloadBuildings(name, box) {
  // `out tags bb` returns the properties and the bounding box of each building,
  // but not its exact shape. That is enough to estimate its size.
  return download(
    `${name}-buildings`,
    `way["building"](${formatBox(box)});
     out tags bb qt;`,
  )
}

export function downloadWorkplaces(name, box) {
  return download(
    `${name}-workplaces`,
    `(
       nwr["office"](${formatBox(box)});
       nwr["shop"](${formatBox(box)});
       nwr["amenity"~"^(${WORKPLACES.join('|')})$"](${formatBox(box)});
     );
     out tags center qt;`,
  )
}

function formatBox({ south, west, north, east }) {
  return `${south},${west},${north},${east}`
}

async function download(cacheName, query) {
  const cacheFile = `${CACHE_FOLDER}/${cacheName}.json`
  if (existsSync(cacheFile)) return JSON.parse(readFileSync(cacheFile, 'utf8'))

  const response = await fetchPatiently(`[out:json][timeout:180];${query}`)
  const text = await response.text()
  const data = JSON.parse(text)
  // When the server runs out of time it still answers 200, with a remark.
  if (data.remark) throw new Error(`OpenStreetMap says: ${data.remark}`)

  mkdirSync(CACHE_FOLDER, { recursive: true })
  writeFileSync(cacheFile, text)
  return data
}

async function fetchPatiently(query) {
  for (const seconds of [...WAIT_SECONDS, null]) {
    const response = await fetch(SERVER, {
      method: 'POST',
      headers: { 'User-Agent': 'city-graph-builder/1.0' },
      body: new URLSearchParams({ data: query }),
    })
    if (response.ok) return response

    const isBusy = response.status === 429 || response.status >= 500
    if (!isBusy || seconds === null) {
      throw new Error(`OpenStreetMap answered ${response.status}. Try later.`)
    }
    console.log(`  The server is busy. Trying again in ${seconds} seconds...`)
    await new Promise((resolve) => setTimeout(resolve, seconds * 1000))
  }
}
