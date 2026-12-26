import { nextSection } from '../config'

/** Stand-in so the story has something to release into. Replaced in Phase 4. */
export function NextSection() {
  return (
    <section className="relative flex h-svh items-center bg-bg px-5 md:px-10">
      <div className="mx-auto flex h-[70svh] w-full max-w-[1320px] items-center justify-center rounded-[2rem] bg-[#0e0f11]">
        <p className="text-lg text-muted">{nextSection.label}</p>
      </div>
    </section>
  )
}
