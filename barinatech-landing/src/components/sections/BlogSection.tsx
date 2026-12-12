'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Clock, Sparkles } from 'lucide-react';
import { BLOG_POSTS, BlogPost } from '@/data/platform-data';
import { SectionHeader } from '@/components/ui/Primitives';
import { Reveal, SpotlightCard, StaggerGrid, StaggerItem } from '@/components/ui/MotionPrimitives';

const CATEGORIES = ['All', 'SaaS Architecture', 'Web & Mobile', 'EdTech & Campus', 'Design & UX'] as const;

export function BlogSection({ previewOnly = false }: { previewOnly?: boolean }) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const filteredPosts =
    selectedCategory === 'All'
      ? BLOG_POSTS
      : BLOG_POSTS.filter((p) => p.category === selectedCategory);

  const postsToRender: BlogPost[] = previewOnly ? BLOG_POSTS.slice(0, 3) : filteredPosts;
  const featured = BLOG_POSTS[0];

  return (
    <section
      id="blog"
      className="relative py-24 lg:py-32 bg-[#F8FAFF] border-t border-slate-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="BarinaTech Engineering Blog"
          title="Architecture Notes,"
          highlight="Product Insights & Guides."
          description="Deep-dives from our engineering team on multi-tenant security, cross-platform Expo mobile apps, institutional ERPs, and modern SaaS UX."
          tone="brand"
          theme="light"
        />

        {/* Featured Hero Post (on full /blog page) */}
        {!previewOnly && (
          <Reveal className="mb-12">
            <Link href={`/blog/${featured.slug}`} className="block group">
              <div className="rounded-3xl bg-brand-navy text-white p-8 sm:p-10 border border-[#2255EE]/30 shadow-xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-8 space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold px-3 py-1 rounded-full bg-gradient-brand text-white">
                      <Sparkles className="w-3 h-3" />
                      Featured Deep Dive
                    </span>
                    <span className="font-mono text-xs text-sky-300">{featured.category}</span>
                    <span className="text-xs text-slate-400">• {featured.readTime}</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white group-hover:text-sky-200 transition-colors leading-tight">
                    {featured.title}
                  </h3>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                    {featured.excerpt}
                  </p>
                </div>
                <div className="lg:col-span-4 rounded-2xl bg-[#0B1B3B] border border-white/10 p-5 space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-sky-300">
                    Key Engineering Takeaways
                  </p>
                  {featured.highlights.map((h) => (
                    <p key={h} className="text-xs text-slate-200 leading-relaxed">
                      • {h}
                    </p>
                  ))}
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 pt-2">
                    <span>Read full article</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </div>
            </Link>
          </Reveal>
        )}

        {/* Category Filter Pills (on full /blog page) */}
        {!previewOnly && (
          <Reveal className="flex flex-wrap items-center justify-center gap-2 mb-10">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition ${
                    active
                      ? 'bg-gradient-brand text-white border-transparent shadow'
                      : 'bg-white text-brand-navy border-slate-200 hover:border-[#2255EE]/40'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </Reveal>
        )}

        {/* Article Grid */}
        <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {postsToRender.map((post) => (
            <StaggerItem key={post.slug}>
              <Link href={`/blog/${post.slug}`} className="block h-full group">
                <SpotlightCard className="p-6 h-full flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-[#2255EE] border border-blue-200">
                        {post.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="w-3.5 h-3.5" />
                        {post.readTime}
                      </span>
                    </div>

                    <h3 className="text-lg font-extrabold text-brand-navy group-hover:text-[#2255EE] transition-colors leading-snug mb-3">
                      {post.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed mb-6">
                      {post.excerpt}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-200/80 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-brand-navy">{post.author}</p>
                      <p className="text-slate-500">{post.publishedAt}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#2255EE]">
                      <span>Read</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </SpotlightCard>
              </Link>
            </StaggerItem>
          ))}
        </StaggerGrid>

        {/* Preview CTA or Newsletter Opt-In */}
        {previewOnly ? (
          <Reveal className="mt-10 text-center">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-brand-navy hover:border-[#2255EE] hover:text-[#2255EE] transition shadow-sm"
            >
              <BookOpen className="w-4 h-4 text-[#0088FF]" />
              <span>View All Engineering Articles</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </Reveal>
        ) : (
          <Reveal className="mt-14">
            <div className="rounded-3xl bg-brand-navy text-white p-8 sm:p-10 flex flex-col lg:flex-row items-center justify-between gap-6 border border-[#2255EE]/30">
              <div className="max-w-xl">
                <p className="text-xs font-mono uppercase tracking-wider text-sky-300 mb-1">
                  BarinaTech Engineering Dispatch
                </p>
                <h3 className="text-2xl font-bold text-white">
                  Get SaaS architecture notes &amp; release updates.
                </h3>
              </div>
              {subscribed ? (
                <p className="text-sm font-semibold text-emerald-300">
                  Subscribed! Thank you for following BarinaTech Engineering.
                </p>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (email.trim()) setSubscribed(true);
                  }}
                  className="flex flex-col sm:flex-row w-full lg:w-auto gap-3"
                >
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="rounded-xl border border-white/15 bg-[#040C1E] px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0088FF] min-w-[260px]"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-gradient-brand px-6 py-3 text-sm font-semibold text-white hover:brightness-110 transition whitespace-nowrap"
                  >
                    Subscribe
                  </button>
                </form>
              )}
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
