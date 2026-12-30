'use client'

import { useEffect, useState } from 'react'
import styles from '@/app/home.module.css'

const SECTIONS = [
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'open-source', label: 'Open source' },
  { id: 'projects', label: 'Projects' },
  { id: 'writing', label: 'Writing' },
]

export default function SectionNav() {
  const [active, setActive] = useState<string | null>(null)

  useEffect(() => {
    // A section is current while it crosses a line one third down the window.
    const observer = new IntersectionObserver(
      entries => {
        for (const { isIntersecting, target } of entries) {
          setActive(current => (isIntersecting ? target.id : current === target.id ? null : current))
        }
      },
      { rootMargin: '-33% 0px -66% 0px' },
    )
    for (const { id } of SECTIONS) {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    }
    return () => observer.disconnect()
  }, [])

  return (
    <nav aria-label="On this page" className={styles.sectionNav}>
      {SECTIONS.map(({ id, label }) => (
        <a key={id} href={`#${id}`} aria-current={active === id ? 'true' : undefined}>
          {label}
        </a>
      ))}
    </nav>
  )
}
