import React, { useEffect, useState } from 'react';
import { IllustrationVariant, ImageDisplaySettings } from '../types/store';
import { getImageDisplayStyle } from '../utils/imageDisplay';

interface ProductVisualProps {
  imageUrl?: string;
  imageSettings?: ImageDisplaySettings;
  alt: string;
  variant?: IllustrationVariant;
  category: string;
  className?: string;
}

function GarmentStudioIllustration({
  variant = 'mens-trousers',
  category,
}: {
  variant?: IllustrationVariant;
  category: string;
}) {
  return (
    <div className="relative w-full h-full bg-gradient-to-br from-[#F7F5F0] via-[#F2EFE8] to-[#EAE4D9] flex flex-col items-center justify-center p-6 select-none overflow-hidden">
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(24,24,27,0.08) 1px, transparent 0)',
          backgroundSize: '18px 18px',
        }}
      />

      <div className="relative z-10 w-36 h-36 flex items-center justify-center">
        {variant === 'mens-trousers' && (
          <svg viewBox="0 0 160 160" className="w-full h-full drop-shadow-sm" fill="none">
            <path
              d="M46 24H114L118 44L109 138H85L80 68L75 138H51L42 44L46 24Z"
              fill="#27272A"
              stroke="#18181B"
              strokeWidth="2"
            />
            <path d="M46 34H114" stroke="#52525B" strokeWidth="1.5" />
            <path d="M62 24V34M98 24V34M80 24V34" stroke="#71717A" strokeWidth="1.5" />
            <path d="M64 38L62 132M96 38L98 132" stroke="#3F3F46" strokeWidth="1.2" strokeDasharray="3 3" />
            <circle cx="80" cy="29" r="2.2" fill="#D97706" />
          </svg>
        )}

        {variant === 'womens-dress' && (
          <svg viewBox="0 0 160 160" className="w-full h-full drop-shadow-sm" fill="none">
            <path
              d="M58 26C64 34 96 34 102 26L122 36L114 60L100 55L98 70L124 134H36L62 70L60 55L46 60L38 36L58 26Z"
              fill="#FFFBEB"
              stroke="#D4D4D8"
              strokeWidth="2"
            />
            <path d="M62 70H98" stroke="#F59E0B" strokeWidth="2" />
            <path d="M70 70L60 134M90 70L100 134" stroke="#E4E4E7" strokeWidth="1.2" />
            <circle cx="80" cy="40" r="1.8" fill="#D97706" />
            <circle cx="80" cy="50" r="1.8" fill="#D97706" />
            <circle cx="80" cy="60" r="1.8" fill="#D97706" />
          </svg>
        )}

        {variant === 'womens-linen-set' && (
          <svg viewBox="0 0 160 160" className="w-full h-full drop-shadow-sm" fill="none">
            <path
              d="M48 24H112L128 48L116 62L106 52V78H54V52L44 62L32 48L48 24Z"
              fill="#F5EFE6"
              stroke="#D6CFC2"
              strokeWidth="2"
            />
            <path d="M66 24L80 44L94 24" stroke="#B8AFA0" strokeWidth="1.5" />
            <path
              d="M54 84H106L116 138H84L80 104L76 138H44L54 84Z"
              fill="#EDE4D5"
              stroke="#CFC6B7"
              strokeWidth="2"
            />
            <circle cx="80" cy="56" r="2" fill="#D97706" />
            <circle cx="80" cy="68" r="2" fill="#D97706" />
          </svg>
        )}

        {variant === 'mens-polo' && (
          <svg viewBox="0 0 160 160" className="w-full h-full drop-shadow-sm" fill="none">
            <path
              d="M54 26L80 34L106 26L134 46L120 74L106 66V134H54V66L40 74L26 46L54 26Z"
              fill="#FFFFFF"
              stroke="#D4D4D8"
              strokeWidth="2"
            />
            <path d="M54 26L80 48L106 26" stroke="#27272A" strokeWidth="2" />
            <path d="M80 48V74" stroke="#27272A" strokeWidth="2" />
            <circle cx="80" cy="56" r="1.8" fill="#D97706" />
            <circle cx="80" cy="66" r="1.8" fill="#D97706" />
          </svg>
        )}

        {variant === 'womens-setup' && (
          <svg viewBox="0 0 160 160" className="w-full h-full drop-shadow-sm" fill="none">
            <path
              d="M58 24H102L108 78H52L58 24Z"
              fill="#FFFFFF"
              stroke="#D4D4D8"
              strokeWidth="2"
            />
            <path
              d="M50 82H110L124 134H36L50 82Z"
              fill="#F59E0B"
              fillOpacity="0.88"
              stroke="#D97706"
              strokeWidth="2"
            />
            <path
              d="M64 82L58 134M80 82V134M96 82L102 134"
              stroke="#FEF3C7"
              strokeWidth="1.2"
              strokeOpacity="0.6"
            />
          </svg>
        )}
      </div>

      <span className="relative z-10 mt-2 text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
        MANGO STUDIO · {category}
      </span>
    </div>
  );
}

export const ProductVisual: React.FC<ProductVisualProps> = ({
  imageUrl,
  imageSettings,
  alt,
  variant = 'mens-trousers',
  category,
  className = '',
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [imageUrl]);

  if (!imageUrl || hasError) {
    return (
      <div className={`w-full h-full ${className}`}>
        <GarmentStudioIllustration variant={variant} category={category} />
      </div>
    );
  }

  return (
    <div className={`w-full h-full overflow-hidden bg-white ${className}`}>
      <img
        src={imageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        style={getImageDisplayStyle(imageSettings)}
        className="w-full h-full"
      />
    </div>
  );
};
