import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { COPY } from '../data/i18n';
import type { Language } from '../types';

interface PWAInstallButtonProps {
  lang: Language;
  variant?: 'default' | 'subtle';
}

export function PWAInstallButton({ lang, variant = 'default' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const t = COPY[lang];

  if (isInstalled) return null;

  const baseCls =
    variant === 'default'
      ? 'inline-flex items-center gap-2 rounded-full bg-[#0A58CA]/10 text-[#0A58CA] hover:bg-[#0A58CA]/15 px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer'
      : 'inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A58CA] hover:text-[#084298] transition-colors whitespace-nowrap shrink-0 cursor-pointer';

  if (isInstallable) {
    return (
      <button type="button" onClick={() => void install()} className={baseCls}>
        <Download className="w-4 h-4" />
        <span>{t.installApp}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button type="button" onClick={() => setShowIOSGuide(true)} className={baseCls}>
          <Download className="w-4 h-4" />
          <span>{t.installApp}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white border border-[#E4ECF1] p-6 shadow-xl animate-fade-up">
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-base font-bold text-[#0D2230]">{t.installIOSTitle}</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={t.close}
                  className="p-1.5 rounded-lg text-[#526575] hover:bg-[#F7FAFC] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-4 space-y-2.5 text-sm text-[#526575] leading-relaxed">
                <p>{t.installIOSStep1}</p>
                <p>{t.installIOSStep2}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-full bg-[#0A58CA] py-2.5 text-sm font-semibold text-white hover:bg-[#084298] transition-colors cursor-pointer"
              >
                {t.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
