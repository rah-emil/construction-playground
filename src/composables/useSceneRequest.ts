/** Shows a picture in the shared scene while the calling component is mounted. */
import { watch } from 'vue'
import type { SceneRequest } from '@/services/scenePlan'
import { useSceneStore } from '@/stores/scene'

export function useSceneRequest(request: () => SceneRequest): void {
  const scene = useSceneStore()
  watch(request, (next) => scene.show(next), { immediate: true })
}
