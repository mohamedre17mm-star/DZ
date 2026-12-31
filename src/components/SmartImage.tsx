import { useState } from 'react';
import { Home, Mountain, Waves } from 'lucide-react';
import { isSafeImageUrl } from '../lib/validation';

interface SmartImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  tone?: 'sea' | 'sand' | 'pine' | 'thermal';
  loading?: 'lazy' | 'eager';
}

const TONE_GRADIENTS: Record<NonNullable<SmartImageProps['tone']>, string> = {
  sea: 'from-[#0E7C86]/15 via-[#D8F0F2] to-[#F0F9FA]',
  sand: 'from-[#E5D4B3]/60 via-[#FAF6EF] to-[#F1E8D7]',
  pine: 'from-[#1F6E5C]/15 via-[#E4F2EE] to-[#F7FAFC]',
  thermal: 'from-[#9E7332]/20 via-[#FAF6EF] to-[#D8F0F2]/60',
};

export function SmartImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  tone = 'sea',
  loading = 'lazy',
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);
  const safe = src && isSafeImageUrl(src) ? src : null;

  if (!safe || failed) {
    const Icon = tone === 'sand' ? Mountain : tone === 'thermal' ? Waves : Home;
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br ${TONE_GRADIENTS[tone]} text-[#083E46] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Icon className="w-8 h-8 opacity-65 mb-2" strokeWidth={1.6} />
        {fallbackTitle && (
          <span className="text-xs font-semibold opacity-80 line-clamp-2 max-w-[16rem]">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={safe}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
