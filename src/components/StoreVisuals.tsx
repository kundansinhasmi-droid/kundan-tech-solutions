import { useState } from 'react';
import { Shirt, ShoppingBag, Sparkles, Store as StoreIcon } from 'lucide-react';

interface SmartImageProps {
  src?: string;
  alt: string;
  category?: string;
  className?: string;
  variant?: 'product' | 'banner' | 'logo';
}

function getCategoryPalette(category = ''): {
  bg: string;
  accent: string;
  stroke: string;
  label: string;
} {
  const lower = category.toLowerCase();
  if (lower.includes('women') || lower.includes('saree') || lower.includes('kurti')) {
    return {
      bg: 'bg-slate-100',
      accent: 'text-blue-900',
      stroke: '#1e3a8a',
      label: 'Handloom & Ethnic',
    };
  }
  if (lower.includes('men') || lower.includes('kurta') || lower.includes('shirt')) {
    return {
      bg: 'bg-slate-100',
      accent: 'text-slate-800',
      stroke: '#0f172a',
      label: 'Tailored Menswear',
    };
  }
  if (lower.includes('kid') || lower.includes('boy') || lower.includes('girl')) {
    return {
      bg: 'bg-blue-50/70',
      accent: 'text-blue-800',
      stroke: '#1d4ed8',
      label: 'Kids Festive',
    };
  }
  return {
    bg: 'bg-slate-100',
    accent: 'text-slate-700',
    stroke: '#334155',
    label: 'Retail Collection',
  };
}

export function SmartImage({
  src,
  alt,
  category = '',
  className = '',
  variant = 'product',
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }

  const palette = getCategoryPalette(category || alt);

  if (variant === 'logo') {
    return (
      <div
        className={`flex items-center justify-center bg-slate-900 text-white font-display font-bold ${className}`}
        aria-label={alt}
      >
        <StoreIcon className="w-5 h-5" />
      </div>
    );
  }

  if (variant === 'banner') {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 flex items-center justify-center ${className}`}
        aria-label={alt}
      >
        <svg
          className="absolute inset-0 w-full h-full opacity-15"
          viewBox="0 0 800 320"
          fill="none"
          aria-hidden="true"
        >
          <pattern id="grid-pattern" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" stroke="white" strokeWidth="0.75" />
          </pattern>
          <rect width="800" height="320" fill="url(#grid-pattern)" />
          <circle cx="650" cy="140" r="140" stroke="white" strokeWidth="1" />
          <circle cx="650" cy="140" r="90" stroke="white" strokeWidth="1" />
        </svg>
        <div className="relative z-10 flex flex-col items-center text-center px-6 py-8">
          <ShoppingBag className="w-8 h-8 text-blue-300 mb-2" />
          <span className="text-xs font-medium tracking-wider uppercase text-blue-200">
            {palette.label}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden ${palette.bg} flex flex-col items-center justify-center p-6 text-center ${className}`}
      aria-label={alt}
    >
      <svg
        className="w-20 h-20 mb-2 opacity-80"
        viewBox="0 0 80 80"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="10"
          y="10"
          width="60"
          height="60"
          rx="12"
          stroke={palette.stroke}
          strokeWidth="1.5"
          strokeOpacity="0.2"
        />
        <path
          d="M27 25L34 21C35.5 23.5 37.5 24.5 40 24.5C42.5 24.5 44.5 23.5 46 21L53 25L58 34L51 37V58H29V37L22 34L27 25Z"
          stroke={palette.stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
      <span className={`text-xs font-medium ${palette.accent} line-clamp-1 max-w-[85%]`}>
        {category || 'Apparel'}
      </span>
    </div>
  );
}

export function HeroStorefrontIllustration() {
  return (
    <div className="relative w-full h-full min-h-[360px] lg:min-h-[460px] rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden p-6 lg:p-8 flex flex-col justify-between text-white">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <p className="text-xs text-slate-400">Live Storefront Preview</p>
          <p className="text-base font-semibold tracking-tight text-white mt-0.5">
            Mithila Vastra Kendra · Sitamarhi
          </p>
        </div>
        <span className="text-xs font-mono text-blue-300">/store/mithila-vastra</span>
      </div>

      <div className="grid grid-cols-2 gap-4 my-6">
        <div className="bg-slate-800/70 border border-slate-700/80 rounded-xl p-4">
          <div className="aspect-[4/3] rounded-lg bg-slate-900/80 border border-slate-700/60 flex items-center justify-center mb-3">
            <Shirt className="w-9 h-9 text-blue-300" />
          </div>
          <p className="text-xs text-slate-400">Women&apos;s Clothing</p>
          <p className="text-sm font-medium text-white truncate mt-0.5">
            Bhagalpuri Tussar Silk Saree
          </p>
          <div className="flex items-baseline gap-2 mt-1.5 tabular-nums">
            <span className="text-sm font-semibold text-white">₹3,699</span>
            <span className="text-xs text-slate-400 line-through">₹4,499</span>
          </div>
        </div>

        <div className="bg-slate-800/70 border border-slate-700/80 rounded-xl p-4">
          <div className="aspect-[4/3] rounded-lg bg-slate-900/80 border border-slate-700/60 flex items-center justify-center mb-3">
            <Sparkles className="w-9 h-9 text-blue-300" />
          </div>
          <p className="text-xs text-slate-400">Men&apos;s Clothing</p>
          <p className="text-sm font-medium text-white truncate mt-0.5">
            Maithili Linen Kurta Set
          </p>
          <div className="flex items-baseline gap-2 mt-1.5 tabular-nums">
            <span className="text-sm font-semibold text-white">₹1,499</span>
            <span className="text-xs text-slate-400 line-through">₹1,899</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 border-t border-slate-800 pt-4 text-left">
        <div>
          <p className="text-xs text-slate-400">Payment</p>
          <p className="text-sm font-medium text-white mt-0.5">COD &amp; Store Pickup</p>
        </div>
        <div>
          <p className="text-xs text-slate-400">Setup Time</p>
          <p className="text-sm font-medium text-white tabular-nums mt-0.5">Under 10 mins</p>
        </div>
        <div>
          <p className="text-xs text-slate-400">Coding Needed</p>
          <p className="text-sm font-medium text-white mt-0.5">Zero</p>
        </div>
      </div>
    </div>
  );
}
