import { useRef } from 'react'
import { services, type ServiceIcon } from '../config'
import { useReveal } from '../lib/useReveal'

const icons: Record<ServiceIcon, string> = {
  box: 'M4 8.5 12 4l8 4.5v7L12 20l-8-4.5zM4 8.5l8 4.5 8-4.5M12 13v7',
  return: 'M8 5 4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11H8',
  coins: 'M12 4c4 0 7 1.3 7 3s-3 3-7 3-7-1.3-7-3 3-3 7-3zM5 7v5c0 1.7 3 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3 3 7 3s7-1.3 7-3v-5',
  shield: 'M12 3.5 19 6v5.5c0 4.3-2.8 7.4-7 9-4.2-1.6-7-4.7-7-9V6zM9 12l2.2 2.2L15.2 10',
}

export function Services() {
  const root = useRef<HTMLElement>(null)
  useReveal(root)
  return (
    <section ref={root} aria-label="Service" className="bg-bg pt-4 pb-24 md:pb-36">
      <ul className="mx-auto grid max-w-[1400px] grid-cols-1 gap-4 px-5 min-[480px]:grid-cols-2 md:px-10 lg:grid-cols-4">
        {services.map((service) => (
          <li key={service.title} data-rise className="rounded-[1.75rem] bg-[#111113] p-7 lg:min-h-52">
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="size-8 fill-none stroke-accent-hover stroke-[1.5]"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={icons[service.icon]} />
            </svg>
            <h3 className="mt-6 text-2xl leading-tight font-semibold tracking-[-0.04em]">{service.title}</h3>
            <p className="mt-2 leading-snug text-muted">{service.text}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
