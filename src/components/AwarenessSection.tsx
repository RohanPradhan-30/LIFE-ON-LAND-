import { useMemo, useState } from 'react';
import { X, ArrowUpRight } from 'lucide-react';
import type { AwarenessArticle, AwarenessCategory } from '../types/models.ts';
import { SafeImage } from './SafeImage.tsx';

interface AwarenessSectionProps {
  articles: AwarenessArticle[];
}

const CATEGORIES: ('All' | AwarenessCategory)[] = [
  'All',
  'Forests',
  'Biodiversity',
  'Planting',
  'Deforestation',
  'Wildlife',
  'Tips',
  'Sustainability',
];

export function AwarenessSection({ articles }: AwarenessSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | AwarenessCategory>('All');
  const [activeArticle, setActiveArticle] = useState<AwarenessArticle | null>(null);

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return articles;
    return articles.filter((a) => a.category === selectedCategory);
  }, [articles, selectedCategory]);

  return (
    <section className="max-w-[1200px] mx-auto px-6 py-12 space-y-10">
      <div className="max-w-2xl">
        <h1 className="font-display text-4xl font-semibold text-[#14532D] tracking-tight balance-text mb-3">
          Environmental awareness
        </h1>
        <p className="text-base text-[#46604E] leading-relaxed">
          Clear, practical guides on protecting forests, strengthening biodiversity,
          planting resilient native trees, and adopting sustainable daily habits.
        </p>
      </div>

      {/* Interactive Category Filter Controls */}
      <div
        className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#E8F2E6] rounded-xl w-fit max-w-full"
        role="tablist"
        aria-label="Filter awareness topics"
      >
        {CATEGORIES.map((category) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(category)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-[#14532D] shadow-sm'
                  : 'text-[#46604E] hover:text-[#14532D]'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Editorial Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#D8E4D5] rounded-2xl p-12 text-center">
          <p className="text-sm text-[#46604E]">
            No awareness guides match the selected topic yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {filtered.map((article) => {
            const hasPhoto = Boolean(article.imageUrl);
            const points = article.keyPoints
              .split('·')
              .map((s) => s.trim())
              .filter(Boolean);

            return (
              <article
                key={article.id}
                onClick={() => setActiveArticle(article)}
                className="group bg-white border border-[#D8E4D5] rounded-2xl overflow-hidden flex flex-col cursor-pointer transition-transform duration-200 hover:-translate-y-0.5"
              >
                {hasPhoto ? (
                  <SafeImage
                    src={article.imageUrl}
                    alt={article.title}
                    fallbackTitle={article.title}
                    aspectClass="aspect-[4/3] w-full object-cover"
                  />
                ) : (
                  <div className="bg-[#DCFCE7]/50 border-b border-[#D8E4D5] p-6 min-h-[180px] flex flex-col justify-between">
                    <span className="text-xs font-medium text-[#14532D]">
                      {article.category} Guide
                    </span>
                    <ul className="space-y-2 text-xs text-[#14532D]/85 leading-relaxed mt-4">
                      {points.slice(0, 3).map((pt) => (
                        <li key={pt} className="pb-1.5 border-b border-[#14532D]/10 last:border-b-0">
                          {pt}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="p-6 flex flex-col flex-1 justify-between">
                  <div>
                    <p className="text-xs font-medium text-[#795548] mb-2">
                      {article.category}
                    </p>
                    <h2 className="font-display text-xl font-semibold text-[#14532D] mb-2.5 group-hover:text-[#16A34A] transition-colors">
                      {article.title}
                    </h2>
                    <p className="text-sm text-[#46604E] leading-relaxed">
                      {article.summary}
                    </p>
                  </div>

                  <div className="pt-5 mt-auto flex items-center gap-1.5 text-sm font-medium text-[#14532D] group-hover:text-[#16A34A] transition-colors">
                    Read guide
                    <ArrowUpRight className="w-4 h-4" />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Reading Modal */}
      {activeArticle ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="awareness-modal-title"
          onClick={() => setActiveArticle(null)}
        >
          <div
            className="bg-white border border-[#D8E4D5] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative">
              {activeArticle.imageUrl ? (
                <SafeImage
                  src={activeArticle.imageUrl}
                  alt={activeArticle.title}
                  fallbackTitle={activeArticle.title}
                  aspectClass="aspect-[16/9] w-full object-cover"
                />
              ) : null}
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                aria-label="Close article"
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/90 text-[#14532D] border border-[#D8E4D5] flex items-center justify-center hover:bg-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-8 space-y-6">
              <div>
                <p className="text-xs font-medium text-[#795548] mb-2">
                  {activeArticle.category}
                </p>
                <h3
                  id="awareness-modal-title"
                  className="font-display text-3xl font-semibold text-[#14532D] tracking-tight"
                >
                  {activeArticle.title}
                </h3>
              </div>

              <div className="space-y-4 text-sm text-[#2B4333] leading-relaxed whitespace-pre-line">
                {activeArticle.description}
              </div>

              {activeArticle.keyPoints ? (
                <div className="pt-5 border-t border-[#D8E4D5]">
                  <p className="text-sm font-semibold text-[#14532D] mb-3">
                    Key takeaways
                  </p>
                  <ul className="space-y-2 text-sm text-[#46604E]">
                    {activeArticle.keyPoints
                      .split('·')
                      .map((pt) => pt.trim())
                      .filter(Boolean)
                      .map((pt) => (
                        <li
                          key={pt}
                          className="py-1.5 border-b border-[#E8F0E6] last:border-b-0"
                        >
                          {pt}
                        </li>
                      ))}
                  </ul>
                </div>
              ) : null}

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  className="px-5 py-2.5 rounded-lg bg-[#14532D] text-white text-sm font-medium hover:bg-[#16A34A] transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
