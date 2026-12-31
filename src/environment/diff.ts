import type {
  EnvironmentParameter,
  EnvironmentRule,
  EnvironmentState,
  ResolvedEnvironment,
} from '@/domain/environment'
import {
  ENVIRONMENT_PARAMETERS,
  formatParameter,
  parameterLabel,
  parameterValue,
  resolveEnvironment,
} from './resolve'
import { RULES } from './rules'

const SEVERITY_ORDER: Record<EnvironmentRule['severity'], number> = { critical: 0, attention: 1, info: 2 }

/** Active rules, the most serious first. The order inside one severity is the order of RULES. */
export function evaluateRules(env: ResolvedEnvironment): EnvironmentRule[] {
  return RULES.filter((rule) => rule.when(env)).sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity],
  )
}

export interface EnvironmentDiff {
  changed: { parameter: EnvironmentParameter; label: string; from: string; to: string }[]
  /** Rules active in `b` that depend on a changed parameter: new ones and those worth a second look. */
  rules: EnvironmentRule[]
  /** Rules active in `a` and no longer active in `b`. */
  cleared: EnvironmentRule[]
}

export function diffEnvironments(a: EnvironmentState, b: EnvironmentState): EnvironmentDiff {
  const before = resolveEnvironment(a)
  const after = resolveEnvironment(b)
  const changed = ENVIRONMENT_PARAMETERS.filter(
    (parameter) => parameterValue(before, parameter) !== parameterValue(after, parameter),
  )
  const changedSet = new Set(changed)
  const activeAfter = evaluateRules(after)
  const activeIds = new Set(activeAfter.map((rule) => rule.id))
  return {
    changed: changed.map((parameter) => ({
      parameter,
      label: parameterLabel(parameter),
      from: formatParameter(before, parameter),
      to: formatParameter(after, parameter),
    })),
    rules: activeAfter.filter((rule) => rule.parameters.some((parameter) => changedSet.has(parameter))),
    cleared: evaluateRules(before).filter((rule) => !activeIds.has(rule.id)),
  }
}
