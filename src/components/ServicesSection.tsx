import React from 'react';
import { LayoutGrid, Monitor, Palette, PenTool } from 'lucide-react';
import { ProfileData, ServiceItem } from '../types/portfolio';
import { SplashMarks } from './Decorations';

interface ServicesSectionProps {
  data: ProfileData;
}

const renderServiceIcon = (icon: ServiceItem['icon']) => {
  switch (icon) {
    case 'brand':
      return <PenTool className="w-7 h-7 stroke-[2]" />;
    case 'social':
      return <Monitor className="w-7 h-7 stroke-[2]" />;
    case 'uiux':
      return <LayoutGrid className="w-7 h-7 stroke-[2]" />;
    case 'print':
      return <Palette className="w-7 h-7 stroke-[2]" />;
  }
};

const SOCIAL_PLATFORMS = [
  {
    id: 'youtube',
    label: 'YouTube',
    subtitle: 'Thumbnails & Banners',
    color: '#FF0000',
    bg: 'rgba(255, 0, 0, 0.14)',
    border: 'rgba(255, 80, 80, 0.35)',
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7 fill-current" aria-hidden="true">
        <path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.51A3.02 3.02 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8ZM9.6 15.56V8.44L15.86 12 9.6 15.56Z" />
      </svg>
    ),
  },
  {
    id: 'instagram',
    label: 'Instagram',
    subtitle: 'Posts, Reels & Carousels',
    color: '#F472B6',
    bg: 'linear-gradient(135deg, rgba(245, 133, 41, 0.2), rgba(221, 42, 123, 0.22), rgba(129, 52, 175, 0.2))',
    border: 'rgba(244, 114, 182, 0.35)',
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
        <circle cx="12" cy="12" r="4.2" />
        <circle cx="17.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    id: 'twitter',
    label: 'Twitter / X',
    subtitle: 'Headers & Feed Visuals',
    color: '#E5E7EB',
    bg: 'rgba(255, 255, 255, 0.08)',
    border: 'rgba(255, 255, 255, 0.22)',
    icon: (
      <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current" aria-hidden="true">
        <path d="M18.9 2.25h3.3l-7.2 8.23 8.48 11.27h-6.64l-5.2-6.8-5.95 6.8H2.4l7.7-8.8L2 2.25h6.8l4.7 6.22 5.4-6.22Zm-1.16 17.5h1.83L7.8 4.13H5.84l11.9 15.62Z" />
      </svg>
    ),
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    subtitle: 'Covers & Brand Graphics',
    color: '#60A5FA',
    bg: 'rgba(10, 102, 194, 0.2)',
    border: 'rgba(96, 165, 250, 0.35)',
    icon: (
      <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current" aria-hidden="true">
        <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0Z" />
      </svg>
    ),
  },
];

export const ServicesSection: React.FC<ServicesSectionProps> = ({ data }) => {
  return (
    <section
      id="services"
      className="py-6 sm:py-10 px-4 sm:px-8 reveal-section"
      aria-labelledby="services-heading"
    >
      <div className="max-w-[1200px] mx-auto relative overflow-hidden rounded-[28px] sm:rounded-[34px] portfolio-sheet border border-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-orange-500/14 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-amber-500/10 blur-3xl"
        />

        <div className="relative z-10 p-7 sm:p-12 lg:p-14">
          <div className="flex items-center justify-between gap-4 mb-10">
            <div className="flex items-center gap-4">
              <h2
                id="services-heading"
                className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white"
              >
                My Services
              </h2>
              <span
                aria-hidden="true"
                className="hidden sm:inline-block w-16 h-[2px] bg-orange-400/50"
              />
            </div>

            <SplashMarks className="hidden sm:block w-9 h-7" color="#FB923C" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
            {/* Existing Service Copy (preserved cleanly!) */}
            <div
              className={`${
                data.services.length === 1
                  ? 'lg:col-span-5'
                  : 'lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4'
              }`}
            >
              {data.services.map((service) => (
                <div
                  key={service.id}
                  className="group flex flex-col items-start text-left px-7 py-8 rounded-[24px] bg-white/[0.04] hover:bg-white/[0.07] border border-white/10 hover:border-orange-300/40 shadow-[0_14px_34px_-18px_rgba(0,0,0,0.85)] transition-all duration-300"
                >
                  <div className="w-14 h-14 rounded-2xl bg-orange-500/15 group-hover:bg-gradient-to-br group-hover:from-orange-500 group-hover:to-amber-500 text-orange-300 group-hover:text-black flex items-center justify-center transition-colors duration-200 mb-5">
                    {renderServiceIcon(service.icon)}
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white leading-snug mb-3">
                    {service.title}
                  </h3>
                  <p className="text-[15px] leading-relaxed text-white/75">
                    {service.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Platform Icons Grid: YouTube, Instagram, Twitter / X, LinkedIn */}
            <div
              className={`${
                data.services.length === 1 ? 'lg:col-span-7' : 'lg:col-span-6'
              } grid grid-cols-2 gap-4 sm:gap-5`}
            >
              {SOCIAL_PLATFORMS.map((platform) => (
                <div
                  key={platform.id}
                  className="group flex flex-col items-center text-center px-5 py-7 rounded-[22px] bg-white/[0.035] hover:bg-white/[0.07] border border-white/10 hover:border-orange-300/35 shadow-[0_16px_36px_-22px_rgba(0,0,0,0.85)] transition-all duration-300 hover:-translate-y-1"
                >
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 transition-transform duration-200 group-hover:scale-105"
                    style={{
                      background: platform.bg,
                      border: `1px solid ${platform.border}`,
                      color: platform.color,
                    }}
                  >
                    {platform.icon}
                  </div>
                  <div className="font-display text-base font-bold text-white leading-snug">
                    {platform.label}
                  </div>
                  <div className="mt-1 text-xs text-white/55 leading-relaxed">
                    {platform.subtitle}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
