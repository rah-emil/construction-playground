import { HouseScene, loadStabilityDemo, type SceneContent } from '../src/engine'
import { contents, looks, overlays } from './sample'

const view = (id: string): [HTMLCanvasElement, HTMLElement] => {
  const root = document.getElementById(id)!
  return [root.querySelector('canvas')!, root.querySelector('.labels')!]
}

const content = (name: keyof typeof contents, withOverlays = false): SceneContent => ({
  elements: contents[name],
  overlays: withOverlays ? overlays : [],
  looks,
})

const started = performance.now()
const scene = await HouseScene.create(...view('a'))
scene.setContent(content('house'), { animate: false })
scene.setCamera('iso', { animate: false })

const api = {
  HouseScene,
  loadStabilityDemo,
  scene,
  content,
  view,
  looks,
  startMs: performance.now() - started,
  selected: [] as (string | null)[],
  measured: [] as unknown[],
}
scene.onSelect((id) => api.selected.push(id))
scene.onMeasure((m) => api.measured.push(m))
// Loaded on demand, so the page works without the construction module.
const house = location.search.includes('house') ? await import('./house') : null
Object.assign(window, { api: { ...api, ...house } })
