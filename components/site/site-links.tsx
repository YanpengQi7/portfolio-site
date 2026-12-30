import Link from 'next/link'
import SocialLinks from './social-links'
import styles from './site.module.css'

const PAGES = [
  { href: '/projects', label: 'Projects' },
  { href: '/blog', label: 'Writing' },
  { href: '/cv', label: 'CV' },
  { href: '/chat', label: 'Ask my AI' },
]

export default function SiteLinks({ current }: { current?: string }) {
  return (
    <nav aria-label="Site" className={styles.links}>
      <p>
        {PAGES.map(({ href, label }) => (
          <Link key={href} href={href} aria-current={href === current ? 'page' : undefined}>
            {label}
          </Link>
        ))}
      </p>
      <SocialLinks />
    </nav>
  )
}
