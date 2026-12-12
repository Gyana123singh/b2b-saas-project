import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Clock, User } from 'lucide-react';
import { BLOG_POSTS, COMPANY_INFO } from '@/data/platform-data';
import { Badge } from '@/components/ui/Primitives';
import { ContactAndLocationSection } from '@/components/sections/ContactAndLocationSection';

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) return { title: 'Article Not Found' };
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      url: `${COMPANY_INFO.websiteUrl}/blog/${slug}`,
      type: 'article',
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) notFound();

  const related = BLOG_POSTS.filter((p) => p.slug !== post.slug).slice(0, 2);
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.excerpt,
        author: {
          '@type': 'Organization',
          name: post.author,
        },
        publisher: {
          '@type': 'Organization',
          name: COMPANY_INFO.name,
          logo: {
            '@type': 'ImageObject',
            url: `${COMPANY_INFO.websiteUrl}${COMPANY_INFO.logoPath}`,
          },
        },
        mainEntityOfPage: `${COMPANY_INFO.websiteUrl}/blog/${slug}`,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: COMPANY_INFO.websiteUrl },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${COMPANY_INFO.websiteUrl}/blog` },
          { '@type': 'ListItem', position: 3, name: post.title, item: `${COMPANY_INFO.websiteUrl}/blog/${slug}` },
        ],
      },
    ],
  };

  return (
    <div className="pt-28 bg-[#F8FAFF]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#2255EE] hover:underline mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Articles</span>
        </Link>

        <div className="space-y-5 mb-10">
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone="brand">{post.category}</Badge>
            <span className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-500">
              <Clock className="w-3.5 h-3.5" />
              {post.readTime}
            </span>
            <span className="text-xs font-mono text-slate-500">• {post.publishedAt}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-brand-navy leading-tight">
            {post.title}
          </h1>

          <p className="text-lg text-slate-600 leading-relaxed">{post.excerpt}</p>

          <div className="flex items-center gap-3 pt-2">
            <div className="h-10 w-10 rounded-full bg-gradient-brand text-white flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-brand-navy">{post.author}</p>
              <p className="text-xs text-slate-500">{post.authorRole}</p>
            </div>
          </div>
        </div>

        {/* Key Highlights Box */}
        <div className="rounded-2xl bg-brand-navy text-white p-6 sm:p-8 mb-10 border border-[#2255EE]/30 shadow-lg">
          <p className="text-xs font-mono uppercase tracking-wider text-sky-300 mb-3">
            Architecture Summary
          </p>
          <ul className="space-y-2.5">
            {post.highlights.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-slate-100">
                <CheckCircle2 className="w-4 h-4 text-[#0088FF] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Article Body */}
        <div className="space-y-8 bg-white rounded-3xl border border-slate-200 p-7 sm:p-10 shadow-sm">
          {post.sections.map((sec) => (
            <section key={sec.heading} className="space-y-3">
              <h2 className="text-2xl font-extrabold text-brand-navy">{sec.heading}</h2>
              <p className="text-base text-slate-600 leading-relaxed">{sec.body}</p>
            </section>
          ))}
        </div>

        {/* Related Articles */}
        <div className="mt-14">
          <h3 className="text-lg font-extrabold text-brand-navy mb-4">More from BarinaTech</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {related.map((item) => (
              <Link
                key={item.slug}
                href={`/blog/${item.slug}`}
                className="rounded-2xl bg-white border border-slate-200 p-5 hover:border-[#2255EE]/50 transition shadow-sm"
              >
                <span className="font-mono text-[11px] font-bold text-[#2255EE]">
                  {item.category}
                </span>
                <h4 className="text-base font-bold text-brand-navy mt-1.5">{item.title}</h4>
              </Link>
            ))}
          </div>
        </div>
      </article>

      <ContactAndLocationSection />
    </div>
  );
}
