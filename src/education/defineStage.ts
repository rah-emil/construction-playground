import type { StageModule } from '@/domain/education'

/** Identity helper: gives full type checking and completion in a stage's index.ts. */
export function defineStage(stage: StageModule): StageModule {
  return stage
}
