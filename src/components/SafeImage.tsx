import { useEffect, useState } from 'react';
import { Leaf } from 'lucide-react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  aspectClass?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  aspectClass = '',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const cleanSrc = src?.trim() || '';
  const hasValidSrc =
    Boolean(cleanSrc) &&
    !failed &&
    (cleanSrc.startsWith('https://') ||
      cleanSrc.startsWith('/src/assets/images/') ||
      cleanSrc.startsWith('data:image/jpeg;base64,'));

  if (!hasValidSrc) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#DCFCE7] via-[#E8F3E6] to-[#F3ECE8] text-[#14532D] px-6 text-center ${aspectClass} ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="w-11 h-11 rounded-full bg-white/80 flex items-center justify-center border border-[#D8E4D5]">
          <Leaf className="w-5 h-5 text-[#14532D]" />
        </div>
        {fallbackTitle ? (
          <span className="font-display text-base font-medium text-[#14532D] max-w-[22ch] leading-snug">
            {fallbackTitle}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={cleanSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${aspectClass} ${className}`}
    />
  );
}
