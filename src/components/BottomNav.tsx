import { Compass, Heart, Home, PlusCircle, Search } from 'lucide-react';
import { COPY } from '../data/i18n';
import type { Language, RouteView } from '../types';

interface BottomNavProps {
  lang: Language;
  route: RouteView;
  favoritesCount: number;
  onNavigate: (view: RouteView) => void;
  onFocusSearch: () => void;
}

export function BottomNav({
  lang,
  route,
  favoritesCount,
  onNavigate,
  onFocusSearch,
}: BottomNavProps) {
  const t = COPY[lang];

  const items: Array<{
    key: string;
    label: string;
    icon: typeof Home;
    active: boolean;
    onClick: () => void;
    badge?: number;
  }> = [
    { key: 'home', label: t.navHome, icon: Home, active: route === 'home', onClick: () => onNavigate('home') },
    { key: 'search', label: t.navSearch, icon: Search, active: false, onClick: onFocusSearch },
    { key: 'add', label: lang === 'ar' ? 'أضف' : 'Publier', icon: PlusCircle, active: route === 'add', onClick: () => onNavigate('add') },
    { key: 'favorites', label: t.navFavorites, icon: Heart, active: route === 'favorites', onClick: () => onNavigate('favorites'), badge: favoritesCount },
    { key: 'guide', label: lang === 'ar' ? 'السياحة' : 'Guide', icon: Compass, active: route === 'guide', onClick: () => onNavigate('guide') },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E6EBF0] pb-safe"
    >
      <div className="grid grid-cols-5 h-14 items-center">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={item.onClick}
              className={`relative flex flex-col items-center justify-center min-h-[44px] transition-colors cursor-pointer ${
                item.active ? 'text-[#0A58CA]' : 'text-[#64748B]'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" strokeWidth={item.active ? 2.2 : 1.75} />
                {item.badge && item.badge > 0 ? (
                  <span className="absolute -top-1 -end-2 min-w-[16px] h-4 px-1 rounded-full bg-[#0A58CA] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                ) : null}
              </div>
              <span className="text-[11px] font-medium mt-0.5 leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
