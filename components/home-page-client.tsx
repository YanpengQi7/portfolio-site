'use client'

import LandingSplash from '@/components/home/landing-splash'
import TopNav from '@/components/home/top-nav'
import Hero from '@/components/home/hero'
import StatsBar from '@/components/home/stats-bar'
import TileGrid from '@/components/home/tile-grid'
import ProjectCards from '@/components/home/project-cards'
import AIChat from '@/components/home/ai-chat'
import Results from '@/components/home/results'
import Footer from '@/components/home/footer'
import type { BlogPost, Project } from '@/lib/content'

export default function HomePageClient({
  featured,
  recentPosts,
  postCount,
}: {
  featured: Project[]
  recentPosts: Pick<BlogPost, 'slug' | 'title'>[]
  postCount: number
}) {
  return (
    <>
      <LandingSplash />
      <TopNav />
      <main style={{ background: 'var(--bg-apple)', color: 'var(--ink)' }}>
        <Hero variant="keynote" />
        <StatsBar postCount={postCount} />
        <TileGrid recentPosts={recentPosts} />
        <ProjectCards featured={featured} />
        <Results />
        <AIChat />
      </main>
      <Footer />
    </>
  )
}
