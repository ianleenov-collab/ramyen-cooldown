// A knock you can feel. A phone vibrates; where nothing can vibrate (PC, iPhone browsers)
// the whole frame shakes a little instead. One button turns it off.
const CAN_BUZZ = !!navigator.vibrate && window.matchMedia('(pointer: coarse)').matches;
// Neither is left when the system asks for less motion on a PC. The button then has only sound to switch.
const CAN_FEEL = CAN_BUZZ || !reduceMotion;
const Buzz = {
  on: CAN_FEEL,
  // Nothing on the screen may shake: asked for by the system, or switched off here.
  still() { return reduceMotion || (!CAN_BUZZ && !this.on); },
  // pattern: milliseconds, or [on, off, on...] as in navigator.vibrate.
  hit(pattern) {
    if (!this.on) return;
    try {
      if (CAN_BUZZ) { navigator.vibrate(pattern); return; }
      if (reduceMotion) return;
      const longest = Math.max(...[].concat(pattern)), far = longest >= 40 ? 3 : longest >= 20 ? 2 : 1;
      const at = (x, y) => ({ translate: x * far + 'px ' + y * far + 'px', easing: 'steps(1, end)' });
      stage.animate([at(1, 0.5), at(-1, 0), at(0.6, -0.5), at(-0.4, 0.3), at(0, 0)], { duration: 90 + 40 * far });
    } catch (e) {}
  }
};
