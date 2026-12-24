import { getAllBlogPosts, getAllProjects } from '@/lib/content'
import HomePageClient from '@/components/home-page-client'

export default async function HomePage() {
  const [projects, posts] = await Promise.all([getAllProjects(), getAllBlogPosts()])
  const featured = projects.filter(p => p.featured)
  const recentPosts = posts
    .filter(p => p.featured)
    .slice(0, 3)
    .map(({ slug, title }) => ({ slug, title }))

  return <HomePageClient featured={featured} recentPosts={recentPosts} postCount={posts.length} />
}
