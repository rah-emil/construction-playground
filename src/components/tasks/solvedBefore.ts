import type { ComputedRef, InjectionKey } from 'vue'

/** The task has been solved at least once: its tick stays, whatever the learner tries afterwards. */
export const SOLVED_BEFORE: InjectionKey<ComputedRef<boolean>> = Symbol('solved-before')
