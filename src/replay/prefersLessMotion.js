// True when somebody turned off animations in their system settings.
export function prefersLessMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
