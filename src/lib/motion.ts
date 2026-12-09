/**
 * Entrance animation (tw-animate-css): rise 24px and fade in once, 700ms, ease-out curve.
 * Stagger with a `delay-*` class. Reduced-motion users get the final state, no animation.
 * Transform and opacity only.
 */
export const enterAnimation =
  "animate-in fade-in slide-in-from-bottom-6 fill-mode-both duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:animate-none";
