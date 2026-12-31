import { STAGES, loadStage } from '@/education'

let result: Promise<Map<string, string[]>> | undefined

/** Tool id -> ids of the stages whose steps use it. Stages that fail to load are skipped. */
export function toolStages(): Promise<Map<string, string[]>> {
  result ??= Promise.allSettled(STAGES.map((stage) => loadStage(stage.id))).then((stages) => {
    const map = new Map<string, string[]>()
    for (const stage of stages) {
      if (stage.status === 'rejected') continue
      const { manifest, module } = stage.value
      for (const tool of new Set(module.substages.flatMap((step) => step.tools))) {
        map.set(tool, [...(map.get(tool) ?? []), manifest.id])
      }
    }
    return map
  })
  return result
}
