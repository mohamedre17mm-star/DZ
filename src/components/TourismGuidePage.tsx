import { useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays } from 'lucide-react';
import { COPY } from '../data/i18n';
import { TOURISM_SPOTS } from '../data/tourism';
import { getWilayaLabel } from '../data/wilayas';
import type { Language, TourismCategory } from '../types';
import { SmartImage } from './SmartImage';
import { ToolsShowcase } from './HomeExtras';

interface TourismGuidePageProps {
  lang: Language;
  onExploreWilaya: (wilayaCode: string) => void;
  onOpenPlanner?: () => void;
  onOpenMap?: () => void;
  onOpenToolkit?: (tab: 'splitter' | 'checklist' | 'sos') => void;
}

export function TourismGuidePage({
  lang,
  onExploreWilaya,
  onOpenPlanner,
  onOpenMap,
  onOpenToolkit,
}: TourismGuidePageProps) {
  const t = COPY[lang];
  const [category, setCategory] = useState<TourismCategory | 'all'>('all');

  const tabs: Array<{ key: TourismCategory | 'all'; label: string }> = [
    { key: 'all', label: t.guideAll },
    { key: 'beach', label: t.guideBeach },
    { key: 'family', label: t.guideFamily },
    { key: 'sahara', label: t.guideSahara },
    { key: 'thermal', label: t.guideThermal },
  ];

  const categoryLabels: Record<TourismCategory, string> = {
    beach: t.guideBeach,
    family: t.guideFamily,
    sahara: t.guideSahara,
    thermal: t.guideThermal,
  };

  const filtered =
    category === 'all'
      ? TOURISM_SPOTS
      : TOURISM_SPOTS.filter((spot) => spot.category === category);

  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <main className="max-w-7xl mx-auto px-4 md:px-6 py-8 md:py-12 pb-24 md:pb-12 space-y-8">
      <div className="max-w-2xl">
        <h1 className="text-2xl md:text-4xl font-bold font-display text-[#0F172A] text-balance leading-tight">
          {t.guideTitle}
        </h1>
        <p className="mt-3 text-sm md:text-base text-[#5B6779] leading-relaxed">{t.guideSub}</p>
      </div>

      {/* Traveler Tools Hub (moved from Home to keep Home focused) */}
      {onOpenPlanner && onOpenMap && onOpenToolkit && (
        <ToolsShowcase
          lang={lang}
          onOpenPlanner={onOpenPlanner}
          onOpenMap={onOpenMap}
          onOpenToolkit={onOpenToolkit}
        />
      )}

      {/* Interactive Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setCategory(tab.key)}
            className={`px-4 py-2 rounded-xl border text-xs md:text-sm font-semibold transition-colors whitespace-nowrap min-h-[40px] cursor-pointer ${
              category === tab.key
                ? 'bg-[#0A58CA] border-[#0A58CA] text-white'
                : 'bg-white border-[#E6EBF0] text-[#0F172A] hover:border-[#0A58CA]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Guide Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((spot) => {
          const name = lang === 'ar' ? spot.nameAr : spot.nameFr;
          const subtitle = lang === 'ar' ? spot.subtitleAr : spot.subtitleFr;
          const description = lang === 'ar' ? spot.descriptionAr : spot.descriptionFr;
          const bestSeason = lang === 'ar' ? spot.bestSeasonAr : spot.bestSeasonFr;
          const highlights = lang === 'ar' ? spot.highlightsAr : spot.highlightsFr;

          return (
            <article
              key={spot.id}
              className="flex flex-col bg-white border border-[#E6EBF0] rounded-2xl overflow-hidden hover:border-[#0A58CA] transition-colors"
            >
              <div className="relative aspect-[16/10] bg-[#EEF4FF] overflow-hidden">
                <SmartImage
                  src={spot.image}
                  alt={name}
                  fallbackTitle={name}
                  tone={spot.accentTone}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex-1 flex flex-col justify-between p-5 space-y-4">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#5B6779]">
                    <span className="font-semibold text-[#0A58CA]">
                      {getWilayaLabel(spot.wilayaCode, lang)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{categoryLabels[spot.category]}</span>
                  </div>

                  <h2 className="mt-1.5 text-lg font-bold font-display text-[#0F172A] leading-snug">
                    {name}
                  </h2>
                  <p className="mt-1 text-xs font-semibold text-[#0A58CA]">{subtitle}</p>
                  <p className="mt-2.5 text-sm text-[#5B6779] leading-relaxed">{description}</p>

                  <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5B6779]">
                    {highlights.map((item, idx) => (
                      <span key={item} className="inline-flex items-center gap-2">
                        <span>{item}</span>
                        {idx < highlights.length - 1 && <span aria-hidden="true">·</span>}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E6EBF0] space-y-3">
                  <div className="flex items-center gap-1.5 text-xs text-[#5B6779]">
                    <CalendarDays className="w-4 h-4 text-[#0A58CA]" />
                    <span>
                      {t.guideBestSeason}: <strong className="text-[#0F172A]">{bestSeason}</strong>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onExploreWilaya(spot.wilayaCode)}
                    className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#F7F9FB] border border-[#E2E8F0] hover:bg-[#0A58CA] hover:border-[#0A58CA] text-[#0F172A] hover:text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>{t.guideExploreBtn}</span>
                    <ArrowIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
