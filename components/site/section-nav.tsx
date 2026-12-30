'use client'

import { useEffect, useState } from 'react'
import styles from './site.module.css'

interface Section {
  id: string
  label: string
}

export default function SectionNav({ sections }: { sections: Section[] }) {
  const [active, setActive] = useState(sections[0].id)

  useEffect(() => {
    // A section is current while it crosses a line one third down the window.
    const observer = new IntersectionObserver(
      entries => {
        for (const { isIntersecting, target } of entries) if (isIntersecting) setActive(target.id)
      },
      { rootMargin: '-33% 0px -66% 0px' },
    )
    for (const { id } of sections) {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    }
    return () => observer.disconnect()
  }, [sections])

  return (
    <nav aria-label="On this page" className={styles.sectionNav}>
      {sections.map(({ id, label }) => (
        <a key={id} href={`#${id}`} aria-current={active === id ? 'true' : undefined}>
          {label}
        </a>
      ))}
    </nav>
  )
}
