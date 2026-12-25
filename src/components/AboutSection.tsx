import React from 'react';
import { MapPin, User } from 'lucide-react';
import { ProfileData } from '../types/portfolio';
import { isPlaceholderValue } from '../data/defaultPortfolio';
import { CurvedUnderline, DrawnHeart, SparkleStar } from './Decorations';

interface AboutSectionProps {
  data: ProfileData;
}

function renderAboutWithHighlight(text: string, fullName: string): React.ReactNode {
  const name = isPlaceholderValue(fullName) ? '' : fullName.trim();
  if (!name) return text;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, idx) =>
    part.toLowerCase() === name.toLowerCase() ? (
      <span
        key={idx}
        className="font-display text-[1.22em] font-extrabold text-orange-400 tracking-tight"
      >
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export const AboutSection: React.FC<AboutSectionProps> = ({ data }) => {
  return (
    <section
      id="about"
      className="py-6 sm:py-10 px-4 sm:px-8 reveal-section"
      aria-labelledby="about-heading"
    >
      <div className="max-w-[1200px] mx-auto relative overflow-hidden rounded-[28px] sm:rounded-[34px] portfolio-sheet border border-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-orange-500/14 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-16 w-64 h-64 rounded-full bg-amber-500/10 blur-3xl"
        />

        <div className="relative z-10 p-7 sm:p-12 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 flex flex-col items-start">
            <div className="flex items-center gap-4 mb-6">
              <h2
                id="about-heading"
                className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white"
              >
                About Me
              </h2>
              <span
                aria-hidden="true"
                className="hidden sm:inline-block w-16 h-[2px] bg-orange-400/50"
              />
            </div>

            <p className="text-base sm:text-[17px] leading-[1.78] text-white/80 max-w-[60ch] whitespace-pre-line">
              {renderAboutWithHighlight(data.aboutMe, data.fullName)}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2 text-sm text-orange-300 font-medium">
              <MapPin className="w-4 h-4 shrink-0" />
              <span>{data.location}</span>
              {!isPlaceholderValue(data.fullName) && (
                <>
                  <span aria-hidden="true" className="text-white/30">·</span>
                  <span className="text-white/65">{data.professionalTitle}</span>
                </>
              )}
            </div>

            <div className="mt-8">
              <p className="font-script text-3xl sm:text-[2.15rem] font-semibold text-amber-300 leading-snug -rotate-1 origin-left">
                {data.handwrittenTagline || "Let's create something amazing!"}
              </p>
              <CurvedUnderline className="w-48 sm:w-56 h-5 mt-1" color="#FB923C" />
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[340px]">
              <DrawnHeart
                color="#FB923C"
                className="pointer-events-none absolute -left-8 sm:-left-11 top-6 w-10 h-10 sm:w-12 sm:h-12 -rotate-12"
              />
              <SparkleStar
                color="#FCD34D"
                className="pointer-events-none absolute -right-3 bottom-12 w-5 h-5"
              />

              <div
                aria-hidden="true"
                className="absolute -inset-2.5 rounded-t-[170px] rounded-b-[40px] border border-orange-300/30 bg-gradient-to-b from-orange-500/12 to-transparent"
              />

              <div className="relative aspect-[4/4.35] w-full overflow-hidden rounded-t-[164px] rounded-b-[36px] bg-[#14100E] shadow-[0_26px_58px_-20px_rgba(0,0,0,0.85),0_0_40px_-14px_rgba(249,115,22,0.3)] border border-white/15">
                {data.profilePhoto ? (
                  <img
                    src={data.profilePhoto}
                    alt={
                      isPlaceholderValue(data.fullName)
                        ? 'Profile portrait'
                        : `${data.fullName} portrait`
                    }
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center px-6 text-center">
                    <div className="w-20 h-20 rounded-full bg-white/10 flex items-center justify-center text-orange-300 mb-4">
                      <User className="w-9 h-9 stroke-[1.7]" />
                    </div>
                    <span className="font-display text-base font-bold text-white">
                      [Profile Photo]
                    </span>
                    <span className="mt-1.5 text-xs text-white/55 max-w-[200px] leading-relaxed">
                      Upload via Admin Dashboard
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
