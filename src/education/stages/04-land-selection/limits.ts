import { PLOT } from '@/construction'

export const PLOT_AREA = (PLOT.x1 - PLOT.x0) * (PLOT.z1 - PLOT.z0)
/** Teaching limits of the demo plot. A real plot gets them from its planning zone. */
export const SETBACK = 3
export const COVERAGE_LIMIT = 0.15
