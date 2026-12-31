import { PLOT } from '@/construction'

export const PLOT_AREA = (PLOT.x1 - PLOT.x0) * (PLOT.z1 - PLOT.z0)
/** Teaching limits of the demo plot. A real plot gets them from its planning zone. */
export const SETBACK = 3
export const COVERAGE_LIMIT = 0.15
/** Order 4/2026, 2.2.15: covered verandas up to this share of the rest of the storey stay out of the density. */
export const FREE_VERANDA = 0.25
/** ETEK guide 2025: public green when 800-1500 m² are divided, share of the area left after the road. */
export const GREEN_SHARE = 0.05
