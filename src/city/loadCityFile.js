// Downloads a map file made by `npm run build-city`. The page and the workers
// both use this. The browser only downloads it once and remembers it.
export async function loadCityFile(id) {
  const response = await fetch(`${import.meta.env.BASE_URL}cities/${id}.json`)
  if (!response.ok) throw new Error(`status ${response.status}`)
  return { id, ...(await response.json()) }
}
