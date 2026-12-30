import type { BlogPost, Project } from '@/lib/content'

function linksTo(post: Pick<BlogPost, 'contentHtml'>, repoUrl: string): boolean {
  // The next character must end the name, so "bowout" does not match "bowout-demo".
  return post.contentHtml.split(`href="${repoUrl}`).slice(1).some(rest => /^["/#?]/.test(rest))
}

/** The projects whose repository a post links to. */
export function projectsInPost<P extends Pick<Project, 'repoUrl'>>(post: Pick<BlogPost, 'contentHtml'>, projects: P[]): P[] {
  return projects.filter(({ repoUrl }) => repoUrl && linksTo(post, repoUrl))
}

export function postsAboutProject<B extends Pick<BlogPost, 'contentHtml'>>({ repoUrl }: Pick<Project, 'repoUrl'>, posts: B[]): B[] {
  return repoUrl ? posts.filter(post => linksTo(post, repoUrl)) : []
}

/** Other posts, those with the most tags in common first. Equal ones keep their order, which is newest first. */
export function nextPosts<B extends Pick<BlogPost, 'slug' | 'tags'>>(post: B, posts: B[], count = 3): B[] {
  const shared = ({ tags }: B) => tags.filter(tag => post.tags.includes(tag)).length
  return posts
    .filter(({ slug }) => slug !== post.slug)
    .sort((a, b) => shared(b) - shared(a))
    .slice(0, count)
}
