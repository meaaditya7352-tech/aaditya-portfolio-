import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { HeroGalleryItem, ProfileData } from '../types/portfolio';
import { isPlaceholderValue } from '../data/defaultPortfolio';
import { HeroCurvedGallery } from './HeroCurvedGallery';

interface HeroSectionProps {
  data: ProfileData;
  galleryItems: HeroGalleryItem[];
  onScrollTo: (sectionId: string) => void;
  onEditGallery: () => void;
}

interface StarDot {
  id: number;
  left: string;
  top: string;
  size: number;
  opacity: number;
  delay: string;
  duration: string;
  warm: boolean;
}

// Deterministic starfield / dust particle layout so SSR/renders stay consistent without jitter
function createParticles(count: number): StarDot[] {
  const dots: StarDot[] = [];
  for (let i = 0; i < count; i += 1) {
    const seedA = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    const seedB = Math.sin(i * 93.9898 + 14.133) * 24634.6345;
    const seedC = Math.sin(i * 45.1234 + 61.987) * 19384.2211;
    const rA = seedA - Math.floor(seedA);
    const rB = seedB - Math.floor(seedB);
    const rC = seedC - Math.floor(seedC);
    dots.push({
      id: i,
      left: `${(rA * 100).toFixed(2)}%`,
      top: `${(rB * 100).toFixed(2)}%`,
      size: rC > 0.72 ? 2.5 : rC > 0.35 ? 1.75 : 1.25,
      opacity: 0.16 + rC * 0.42,
      delay: `${(rA * 5).toFixed(2)}s`,
      duration: `${(4.2 + rB * 5.2).toFixed(2)}s`,
      warm: i % 3 === 0,
    });
  }
  return dots;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  data,
  galleryItems,
  onScrollTo,
  onEditGallery,
}) => {
  const [lightboxItem, setLightboxItem] = useState<HeroGalleryItem | null>(null);
  const particles = useMemo(() => createParticles(44), []);

  useEffect(() => {
    if (!lightboxItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxItem(null);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxItem]);

  const hasRealName = !isPlaceholderValue(data.fullName);
  const displayName = hasRealName ? data.fullName.trim() : 'Aditya Raj';
  const titleLabel = data.professionalTitle || 'Graphic Designer';
  const locationLabel = isPlaceholderValue(data.location) ? '' : data.location.trim();

  return (
    <section
      id="top"
      aria-label="Portfolio hero"
      className="relative w-full min-h-[100svh] bg-[#060506] text-white overflow-hidden flex flex-col justify-between pt-20 sm:pt-24 pb-10 sm:pb-12"
    >
      {/* Cinematic obsidian gradient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(62% 52% at 10% 8%, rgba(234, 88, 12, 0.34) 0%, rgba(154, 52, 18, 0.16) 36%, rgba(6, 5, 6, 0) 72%), radial-gradient(70% 42% at 50% 102%, rgba(217, 119, 6, 0.22) 0%, rgba(120, 53, 15, 0.08) 46%, rgba(6, 5, 6, 0) 78%), linear-gradient(180deg, #070506 0%, #0A0809 50%, #050506 100%)',
        }}
      />

      {/* Focused warm orange corner bloom */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 w-[460px] sm:w-[680px] h-[460px] sm:h-[680px] rounded-full blur-[120px] opacity-55"
        style={{
          background:
            'radial-gradient(circle, rgba(249,115,22,0.48) 0%, rgba(194,65,12,0.18) 45%, rgba(0,0,0,0) 72%)',
        }}
      />

      {/* Subtle amber bottom horizon glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 left-1/2 -translate-x-1/2 w-[90%] max-w-[1100px] h-[260px] rounded-full blur-[110px] opacity-40"
        style={{
          background:
            'radial-gradient(ellipse, rgba(245,158,11,0.42) 0%, rgba(180,83,9,0.14) 50%, rgba(0,0,0,0) 75%)',
        }}
      />

      {/* Very subtle floating dust particles & twinkling stars */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {particles.map((dot) => (
          <span
            key={dot.id}
            className="hero-star absolute rounded-full"
            style={{
              left: dot.left,
              top: dot.top,
              width: `${dot.size}px`,
              height: `${dot.size}px`,
              opacity: dot.opacity,
              backgroundColor: dot.warm ? '#FDBA74' : '#F8FAFC',
              boxShadow: dot.warm
                ? '0 0 8px rgba(251, 146, 60, 0.7)'
                : '0 0 5px rgba(255, 255, 255, 0.45)',
              animationDelay: dot.delay,
              animationDuration: dot.duration,
            }}
          />
        ))}
      </div>

      {/* Top Editorial Intro Block */}
      <div className="relative z-10 max-w-[1200px] w-full mx-auto px-5 sm:px-8 text-center pt-4 sm:pt-6 animate-hero-in">
        <p className="text-xs sm:text-sm font-medium tracking-[0.2em] text-orange-300/85 uppercase">
          {titleLabel}
          {locationLabel ? ` · ${locationLabel}` : ''}
        </p>

        <div className="mt-1 sm:mt-2 flex flex-col items-center">
          <div
            className="hero-portfolio-script italic font-extrabold tracking-[-0.02em] leading-[0.94] select-none px-3"
            style={{ fontSize: 'clamp(4rem, 11.2vw, 8.6rem)' }}
          >
            Portfolio
          </div>
          <h1
            className="mt-0.5 sm:mt-1 font-script font-bold tracking-[0.01em] leading-[1.08] text-white drop-shadow-[0_6px_22px_rgba(249,115,22,0.28)]"
            style={{ fontSize: 'clamp(2.25rem, 4.5vw, 3.6rem)' }}
          >
            {displayName}
          </h1>
        </div>

        <p className="mt-2.5 max-w-2xl mx-auto text-sm sm:text-base text-white/68 leading-relaxed">
          {data.shortTagline || 'Turning Ideas Into Visual Experiences'}
        </p>
      </div>

      {/* Centerpiece: Full-Bleed Horizontal 3D Curved Image Gallery Ribbon */}
      <div className="relative z-10 w-full my-6 sm:my-8 animate-hero-delay-1">
        <HeroCurvedGallery
          items={galleryItems}
          onSelectItem={(item) => setLightboxItem(item)}
          onOpenManager={onEditGallery}
        />
      </div>

      {/* Bottom Action Bar */}
      <div className="relative z-10 max-w-[1200px] w-full mx-auto px-5 sm:px-8 flex flex-col items-center gap-4 animate-hero-delay-2">
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => onScrollTo('projects')}
            className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-black text-sm font-bold hover:from-orange-400 hover:to-amber-400 shadow-[0_12px_34px_-10px_rgba(249,115,22,0.7)] transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
          >
            <span>Explore Works</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[11px] sm:text-xs text-white/40 tracking-wide">
          Drag or swipe to explore · Hover to pause · Click center artwork to zoom
        </p>
      </div>

      {/* Subtle transition glow line into the rest of the portfolio */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-amber-400/35 to-transparent"
      />

      {/* Full-Resolution Artwork Lightbox */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 bg-black/90 backdrop-blur-md"
          onClick={() => setLightboxItem(null)}
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
        >
          <button
            type="button"
            onClick={() => setLightboxItem(null)}
            aria-label="Close preview"
            className="absolute top-4 right-4 sm:top-6 sm:right-6 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div
            className="relative max-w-5xl w-full flex flex-col items-center gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxItem.url}
              alt={lightboxItem.title}
              referrerPolicy="no-referrer"
              className="max-h-[78vh] w-auto max-w-full rounded-2xl border border-white/15 shadow-[0_30px_90px_rgba(0,0,0,0.8)] object-contain"
            />
            <div className="text-center">
              <div className="font-display text-lg sm:text-xl font-bold text-white">
                {lightboxItem.title}
              </div>
              <div className="text-xs sm:text-sm text-orange-300 mt-0.5">
                {lightboxItem.category}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
