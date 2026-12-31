import { Lock } from 'lucide-react';
import { COPY } from '../data/i18n';
import type { Language, RouteView } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface FooterProps {
  lang: Language;
  onNavigate: (view: RouteView) => void;
  onToggleLang: () => void;
  onOpenManage?: () => void;
}

export function Footer({ lang, onNavigate, onToggleLang, onOpenManage }: FooterProps) {
  const t = COPY[lang];
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-[#E6EBF0] bg-[#F7F9FB] pb-20 md:pb-8">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-base font-bold font-display text-[#0F172A]">
            <span className="w-6 h-6 rounded-md bg-[#0A58CA] text-white text-[10px] font-bold flex items-center justify-center">
              DZ
            </span>
            <span>{lang === 'ar' ? 'ديزاد بوكينغ' : 'DZ Booking'}</span>
          </div>
          <p className="text-xs text-[#5B6779] max-w-sm leading-relaxed">
            {t.footerTagline}
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#475569]">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="hover:text-[#0A58CA] transition-colors cursor-pointer"
          >
            {t.navHome}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('guide')}
            className="hover:text-[#0A58CA] transition-colors cursor-pointer"
          >
            {t.navGuide}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('vip')}
            className="hover:text-[#0A58CA] transition-colors cursor-pointer"
          >
            {lang === 'ar' ? 'باقات VIP' : 'Tarifs VIP'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('add')}
            className="hover:text-[#0A58CA] transition-colors cursor-pointer"
          >
            {t.navAdd}
          </button>
          <button
            type="button"
            onClick={onToggleLang}
            className="hover:text-[#0A58CA] transition-colors cursor-pointer"
          >
            {lang === 'ar' ? 'Français' : 'العربية'}
          </button>
        </nav>

        <div className="flex items-center gap-4">
          <PWAInstallButton lang={lang} variant="default" />
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 md:px-6 pt-4 border-t border-[#E6EBF0] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
        <span>© {year} DZ Booking. {t.footerRights}</span>
        <div className="flex items-center gap-2">
          <span>{lang === 'ar' ? '58 ولاية جزائرية' : '58 wilayas d’Algérie'}</span>
          {onOpenManage && (
            <button
              type="button"
              onClick={onOpenManage}
              aria-label="Manager"
              title="Manager"
              className="p-1.5 rounded-md text-[#94A3B8] hover:text-[#0A58CA] opacity-40 hover:opacity-100 transition-opacity cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
