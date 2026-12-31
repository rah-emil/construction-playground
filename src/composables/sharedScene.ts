import { shallowRef } from 'vue'
import type { HouseScene } from '@/engine'

/** The persistent scene, set by SceneViewport. Shallow: Babylon objects must not become reactive. */
export const sharedScene = shallowRef<HouseScene | null>(null)
