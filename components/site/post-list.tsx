import Link from 'next/link'
import type { BlogPost } from '@/lib/content'
import { formatDate } from '@/lib/format-date'
import styles from './site.module.css'

export default function PostList({ posts }: { posts: BlogPost[] }) {
  return (
    <ul className={styles.list}>
      {posts.map(post => (
        <li key={post.slug}>
          <Link href={`/blog/${post.slug}`}>
            <span className={styles.itemTitle}>{post.title}</span>
            <span className={styles.itemText}>{post.subtitle}</span>
            <time dateTime={post.date}>{formatDate(post.date)}</time>
          </Link>
        </li>
      ))}
    </ul>
  )
}
