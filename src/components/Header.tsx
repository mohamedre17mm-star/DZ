import { ShieldCheck } from 'lucide-react';
import { COPY } from '../data/i18n';
import type { Language, RouteView } from '../types';

interface HeaderProps {
  lang: Language;
  route: RouteView;
  favoritesCount: number;
  isAdmin?: boolean;
  pendingCount?: number;
  onNavigate: (view: RouteView) => void;
  onOpenPlanner?: () => void;
  onOpenMap?: () => void;
  onToggleLang: () => void;
}

export function Header({
  lang,
  route,
  favoritesCount,
  isAdmin = false,
  pendingCount = 0,
  onNavigate,
  onToggleLang,
}: HeaderProps) {
  const t = COPY[lang];

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-[#E6EBF0]">
      <div className="max-w-7xl mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Clean single-line wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 text-lg md:text-xl font-bold font-display text-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="w-7 h-7 rounded-lg bg-[#0A58CA] text-white text-xs font-bold flex items-center justify-center shrink-0">
            DZ
          </span>
          <span>{lang === 'ar' ? 'ديزاد بوكينغ' : 'DZ Booking'}</span>
        </button>

        {/* Zone 2: Minimal single-line nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5B6779]">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              route === 'home'
                ? 'border-[#0A58CA] text-[#0F172A] font-semibold'
                : 'border-transparent hover:text-[#0F172A]'
            }`}
          >
            {t.navHome}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('guide')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              route === 'guide'
                ? 'border-[#0A58CA] text-[#0F172A] font-semibold'
                : 'border-transparent hover:text-[#0F172A]'
            }`}
          >
            {t.navGuide}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('vip')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              route === 'vip'
                ? 'border-[#0A58CA] text-[#0F172A] font-semibold'
                : 'border-transparent hover:text-[#0F172A]'
            }`}
          >
            {lang === 'ar' ? 'باقات VIP' : 'VIP'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('favorites')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              route === 'favorites'
                ? 'border-[#0A58CA] text-[#0F172A] font-semibold'
                : 'border-transparent hover:text-[#0F172A]'
            }`}
          >
            {t.navFavorites}
            {favoritesCount > 0 ? ` (${favoritesCount})` : ''}
          </button>
          <button
            type="button"
            onClick={onToggleLang}
            className="whitespace-nowrap shrink-0 py-1 text-xs font-semibold text-[#5B6779] hover:text-[#0A58CA] transition-colors cursor-pointer"
            aria-label="Switch language"
          >
            {lang === 'ar' ? 'FR' : 'عربي'}
          </button>
        </nav>

        {/* Zone 3: Primary action (+ Manager button strictly for verified admin) */}
        <div className="flex items-center gap-2 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('manage')}
              className="min-h-[40px] px-3 py-2 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#93C5FD]" />
              <span>{lang === 'ar' ? 'الإدارة' : 'Manager'}</span>
              {pendingCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#D97706] text-white text-[10px] font-bold tabular-nums leading-none">
                  {pendingCount}
                </span>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleLang}
            className="md:hidden min-h-[40px] px-2.5 text-xs font-semibold text-[#5B6779] hover:text-[#0A58CA] whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Switch language"
          >
            {lang === 'ar' ? 'FR' : 'عربي'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('add')}
            className="min-h-[40px] px-4 py-2 rounded-full bg-[#0A58CA] hover:bg-[#084298] text-white text-xs md:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.navAdd}
          </button>
        </div>
      </div>
    </header>
  );
}
