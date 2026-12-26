/**
 * Written by the scroll timeline (useStory), read by the 3D scene every frame.
 * A plain object, so scrolling never re-renders React. Keep three.js out of this
 * file: it is part of the first download, the 3D scene is not.
 */
export const storyState = {
  /** 0 = hero, 1 = first step, 2 = second... Fractions are in between. */
  step: 0,
  /** Opacity of the brand word. */
  word: 1,
}

/** Step to draw. With reduced motion the model cuts between poses instead of travelling. */
export const currentStep = (reduced: boolean) =>
  reduced ? Math.round(storyState.step) : storyState.step
