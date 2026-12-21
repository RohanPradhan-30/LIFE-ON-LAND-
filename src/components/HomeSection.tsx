import { ArrowRight, Sprout, BookOpen, BarChart3 } from 'lucide-react';
import { HERO_FOREST_IMAGE } from '../data/awarenessDefaults.ts';
import type { AppView, AwarenessArticle, PlantationRecord } from '../types/models.ts';
import { ANNUAL_TREE_TARGET } from '../lib/validation.ts';
import { SafeImage } from './SafeImage.tsx';

interface HomeSectionProps {
  onNavigate: (view: AppView) => void;
  totalUsers: number;
  approvedPlantations: PlantationRecord[];
  awarenessArticles: AwarenessArticle[];
  isSignedIn: boolean;
}

export function HomeSection({
  onNavigate,
  totalUsers,
  approvedPlantations,
  awarenessArticles,
  isSignedIn,
}: HomeSectionProps) {
  const totalTrees = approvedPlantations.reduce((sum, p) => sum + p.treeCount, 0);
  const totalDrives = approvedPlantations.length;
  const uniqueLocations = new Set(
    approvedPlantations.map((p) => p.location.trim().toLowerCase())
  ).size;
  const targetPct = Math.min(100, Math.round((totalTrees / ANNUAL_TREE_TARGET) * 100));

  const featuredAwareness = awarenessArticles.slice(0, 3);

  const handleNav = (view: AppView) => {
    onNavigate(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#0E3B20]">
        <div className="relative max-w-[1200px] mx-auto px-6 py-20 md:py-28 lg:py-32 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <img
            src={HERO_FOREST_IMAGE}
            alt="Sunlit emerald forest canopy in morning mist"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0B2A17]/90 via-[#0E3B20]/75 to-[#0E3B20]/35"
          />

          <div className="relative z-10 lg:col-span-7 flex flex-col justify-center">
            <p className="text-sm font-medium text-[#DCFCE7] mb-4 tracking-wide">
              Community Reforestation &amp; Stewardship
            </p>
            <h1 className="font-display text-[clamp(2.35rem,4.4vw,3.9rem)] font-semibold leading-[1.08] tracking-tight text-white balance-text mb-5">
              Protecting living land, one verified tree at a time.
            </h1>
            <p className="text-base md:text-lg text-[#E6F4E8] leading-relaxed max-w-[56ch] mb-8">
              Life on Land helps communities record tree plantations, share practical
              conservation knowledge, and monitor real reforestation progress across
              shared green spaces.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => handleNav(isSignedIn ? 'plantations' : 'auth')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#16A34A] text-white text-sm font-semibold hover:bg-[#15803D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isSignedIn ? 'Log Plantation' : 'Join & Log Trees'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleNav('progress')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white/10 text-white border border-white/30 text-sm font-medium hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer backdrop-blur-sm"
              >
                View Live Progress
              </button>
            </div>
          </div>

          <div className="hidden lg:block lg:col-span-5" />
        </div>
      </section>

      {/* Live Database Summary Strip */}
      <section className="max-w-[1200px] mx-auto px-6 -mt-8 relative z-20">
        <div className="bg-white border border-[#D8E4D5] rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 lg:divide-x lg:divide-[#E4EDE1]">
            <div className="lg:pr-6">
              <p className="text-xs font-medium text-[#46604E] mb-1.5">
                Verified Trees Planted
              </p>
              <p className="font-mono text-3xl font-semibold text-[#14532D] tabular-nums">
                {totalTrees.toLocaleString()}
              </p>
              <p className="text-xs text-[#46604E] mt-1">
                {targetPct}% of {ANNUAL_TREE_TARGET.toLocaleString()} annual goal
              </p>
            </div>

            <div className="lg:px-6">
              <p className="text-xs font-medium text-[#46604E] mb-1.5">
                Plantation Activities
              </p>
              <p className="font-mono text-3xl font-semibold text-[#14532D] tabular-nums">
                {totalDrives.toLocaleString()}
              </p>
              <p className="text-xs text-[#46604E] mt-1">Approved community drives</p>
            </div>

            <div className="lg:px-6">
              <p className="text-xs font-medium text-[#46604E] mb-1.5">
                Registered Members
              </p>
              <p className="font-mono text-3xl font-semibold text-[#14532D] tabular-nums">
                {totalUsers.toLocaleString()}
              </p>
              <p className="text-xs text-[#46604E] mt-1">Active contributors</p>
            </div>

            <div className="lg:pl-6">
              <p className="text-xs font-medium text-[#46604E] mb-1.5">
                Green Locations
              </p>
              <p className="font-mono text-3xl font-semibold text-[#14532D] tabular-nums">
                {uniqueLocations.toLocaleString()}
              </p>
              <p className="text-xs text-[#46604E] mt-1">Distinct plantation sites</p>
            </div>
          </div>
        </div>
      </section>

      {/* Three Core Functional Modules */}
      <section className="max-w-[1200px] mx-auto px-6">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#14532D] tracking-tight balance-text mb-3">
            Three connected pillars for lasting land protection
          </h2>
          <p className="text-base text-[#46604E] leading-relaxed">
            Every plantation log feeds directly into our monitoring charts, while
            environmental guides keep volunteers informed on native care.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <article className="lg:col-span-7 bg-white border border-[#D8E4D5] rounded-2xl p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 text-sm font-medium text-[#795548] mb-4">
                <Sprout className="w-5 h-5 text-[#16A34A]" />
                <span>01. Tree Plantation Tracking</span>
              </div>
              <h3 className="font-display text-2xl font-semibold text-[#14532D] mb-3">
                Document every drive with site, species, and photo evidence
              </h3>
              <p className="text-sm text-[#46604E] leading-relaxed max-w-[58ch] mb-6">
                Members can submit new plantation entries, review personal planting
                history, update details before verification, and monitor administrator
                approval notes in one organized workspace.
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => handleNav('plantations')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#14532D] hover:text-[#16A34A] transition-colors cursor-pointer"
              >
                Open plantation tracker
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </article>

          <div className="lg:col-span-5 grid grid-cols-1 gap-6">
            <article className="bg-[#DCFCE7]/55 border border-[#C6E8CE] rounded-2xl p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 text-sm font-medium text-[#14532D] mb-3">
                  <BookOpen className="w-4 h-4 text-[#16A34A]" />
                  <span>02. Environmental Awareness</span>
                </div>
                <h3 className="font-display text-xl font-semibold text-[#14532D] mb-2">
                  Field-ready conservation guides
                </h3>
                <p className="text-sm text-[#46604E] leading-relaxed mb-4">
                  Explore practical articles covering forest stewardship, biodiversity,
                  deforestation risks, wildlife corridors, and sustainable living.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleNav('awareness')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#14532D] hover:text-[#16A34A] transition-colors cursor-pointer self-start"
              >
                Read awareness library
                <ArrowRight className="w-4 h-4" />
              </button>
            </article>

            <article className="bg-white border border-[#D8E4D5] rounded-2xl p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 text-sm font-medium text-[#795548] mb-3">
                  <BarChart3 className="w-4 h-4 text-[#16A34A]" />
                  <span>03. Progress Monitoring</span>
                </div>
                <h3 className="font-display text-xl font-semibold text-[#14532D] mb-2">
                  Live database charts &amp; contributions
                </h3>
                <p className="text-sm text-[#46604E] leading-relaxed mb-4">
                  Track monthly planting trends, top contributors, recent verified
                  activities, and overall progress against community goals.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleNav('progress')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#14532D] hover:text-[#16A34A] transition-colors cursor-pointer self-start"
              >
                Inspect progress charts
                <ArrowRight className="w-4 h-4" />
              </button>
            </article>
          </div>
        </div>
      </section>

      {/* Featured Awareness Preview */}
      <section className="max-w-[1200px] mx-auto px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-3xl font-semibold text-[#14532D] tracking-tight mb-2">
              Conservation essentials
            </h2>
            <p className="text-sm text-[#46604E]">
              Core knowledge for students, volunteers, and community organizers.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleNav('awareness')}
            className="text-sm font-semibold text-[#14532D] hover:text-[#16A34A] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Browse all guides
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {featuredAwareness.map((article) => (
            <article
              key={article.id}
              onClick={() => handleNav('awareness')}
              className="group bg-white border border-[#D8E4D5] rounded-2xl overflow-hidden flex flex-col cursor-pointer transition-transform duration-200 hover:-translate-y-0.5"
            >
              <SafeImage
                src={article.imageUrl}
                alt={article.title}
                fallbackTitle={article.title}
                aspectClass="aspect-[4/3] w-full object-cover"
              />
              <div className="p-6 flex flex-col flex-1">
                <p className="text-xs font-medium text-[#795548] mb-2">
                  {article.category}
                </p>
                <h3 className="font-display text-xl font-semibold text-[#14532D] mb-2 group-hover:text-[#16A34A] transition-colors">
                  {article.title}
                </h3>
                <p className="text-sm text-[#46604E] leading-relaxed line-clamp-3">
                  {article.summary}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
