import { story } from '../config'

/** Text of the scroll story. useStory shows one at a time. */
export function StorySteps() {
  return (
    <div className="pointer-events-none absolute inset-0">
      {story.steps.map((step) => (
        <section
          key={step.id}
          data-story-step
          className="absolute inset-0 mx-auto flex max-w-[1400px] flex-col items-center justify-end px-5 pb-14 text-center opacity-0 wide:justify-center wide:px-10 wide:pb-0 wide:text-left"
        >
          <div className={step.side === 'left' ? 'wide:mr-auto' : 'wide:ml-auto'}>
            <h2 className="text-[clamp(2.25rem,4.4vw,5rem)] leading-[0.98] font-semibold tracking-[-0.05em] whitespace-pre-line">
              {step.headline}
            </h2>
            <p className="mx-auto mt-5 max-w-[25ch] text-lg leading-snug text-balance text-muted wide:mx-0 wide:mt-7 wide:text-xl">
              {step.body}
            </p>
          </div>
        </section>
      ))}
    </div>
  )
}
