/** Safari only; not in the DOM typings. `scale` counts from the start of the gesture. */
interface GestureEvent extends UIEvent {
  readonly scale: number
}

/** Largest change of one event. A notch of a real wheel with Ctrl held is ten times a step of a trackpad. */
const MAX_STEP = 25

/** How many times closer one wheel event of a trackpad pinch brings the model. Same scale as the page zoom has. */
export function pinchFactor(deltaY: number, deltaMode = 0): number {
  const pixels = deltaMode === 0 ? deltaY : deltaY * 40
  return Math.exp(-Math.max(-MAX_STEP, Math.min(MAX_STEP, pixels)) / 100)
}

/**
 * Trackpad pinch over `area` zooms the model instead of the whole page. Chrome, Edge and Firefox report it as a wheel
 * with `ctrlKey`, Safari as gesture events. The default action can only be cancelled from a listener that is not passive.
 */
export function listenPinch(area: HTMLElement, onZoom: (factor: number) => void, signal: AbortSignal): void {
  // Capture: the camera has its own wheel handler on the canvas and must not zoom a second time.
  const options = { signal, passive: false, capture: true }
  area.addEventListener(
    'wheel',
    (event) => {
      if (!event.ctrlKey) return
      event.preventDefault()
      event.stopPropagation()
      onZoom(pinchFactor(event.deltaY, event.deltaMode))
    },
    options,
  )
  let scale = 1
  const gesture = (event: Event): void => {
    event.preventDefault()
    // On a touch screen Safari sends these together with pointer events, and the camera already follows the fingers.
    if (navigator.maxTouchPoints > 0) return
    const next = (event as GestureEvent).scale
    if (event.type === 'gesturechange' && next > 0) onZoom(next / scale)
    scale = event.type === 'gesturechange' && next > 0 ? next : 1
  }
  for (const type of ['gesturestart', 'gesturechange', 'gestureend'])
    area.addEventListener(type, gesture, options)
}
