import React, { useState } from 'react';
import { PortfolioProject, ProfileData } from '../types/portfolio';

interface ExperienceSectionProps {
  data: ProfileData;
  projects: PortfolioProject[];
  onSelectProject: (project: PortfolioProject) => void;
}

// Permanently pinned showcase posters for the Experience slide
const PINNED_EXPERIENCE_POSTERS = [
  {
    id: 'proj-poster-top-model',
    title: 'Top Model Typography Poster',
    url: '/uploads/img-poster-top-model.jpg',
    filename: 'img-poster-top-model.jpg',
  },
  {
    id: 'proj-poster-sony-ps5',
    title: 'Sony PS5 DualSense Controller Poster',
    url: '/uploads/img-poster-sony-ps5.jpg',
    filename: 'img-poster-sony-ps5.jpg',
  },
  {
    id: 'proj-poster-time-to-travels',
    title: 'Time to Travels Poster',
    url: '/uploads/img-poster-time-to-travels.jpg',
    filename: 'img-poster-time-to-travels.jpg',
  },
  {
    id: 'proj-poster-cerelac-panda',
    title: 'Nestle Cerelac Product Poster',
    url: '/uploads/img-poster-cerelac-panda.jpg',
    filename: 'img-poster-cerelac-panda.jpg',
  },
] as const;

export const ExperienceSection: React.FC<ExperienceSectionProps> = ({
  data,
  projects,
  onSelectProject,
}) => {
  const [viewMode, setViewMode] = useState<'experience' | 'learning'>(data.timelineMode);
  const isLearning = viewMode === 'learning';
  const entries = isLearning ? data.learningJourney : data.experiences;
  const heading = isLearning ? 'My Learning Journey' : 'Experience';

  const handleOpenPinned = (poster: (typeof PINNED_EXPERIENCE_POSTERS)[number]) => {
    const matched = projects.find((p) => p.id === poster.id);
    if (matched) {
      onSelectProject(matched);
      return;
    }
    const now = new Date().toISOString();
    onSelectProject({
      id: poster.id,
      title: poster.title,
      categoryId: 'cat-poster-design',
      categoryName: 'Poster Design',
      description: '',
      projectDate: '',
      projectUrl: '',
      images: [
        {
          id: poster.id,
          url: poster.url,
          filename: poster.filename,
          originalName: poster.filename,
          mimeType: 'image/jpeg',
          size: 0,
          uploadedAt: now,
        },
      ],
      published: true,
      fitMode: 'contain',
      createdAt: now,
      updatedAt: now,
    });
  };

  return (
    <section
      id="experience"
      className="py-6 sm:py-10 px-4 sm:px-8 reveal-section"
      aria-labelledby="experience-heading"
    >
      <div className="max-w-[1200px] mx-auto relative overflow-hidden rounded-[28px] sm:rounded-[34px] portfolio-sheet border border-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-orange-500/14 blur-3xl"
        />

        <div className="relative z-10 p-7 sm:p-12 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6">
            <div className="flex items-center gap-4 mb-6">
              <h2
                id="experience-heading"
                className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white"
              >
                {heading}
              </h2>
              <span
                aria-hidden="true"
                className="hidden sm:inline-block w-12 h-[2px] bg-orange-400/50"
              />
            </div>

            <div className="mb-8 inline-flex items-center p-1 rounded-full bg-white/[0.06] border border-white/10">
              <button
                type="button"
                onClick={() => setViewMode('experience')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  !isLearning
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-black'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                Experience
              </button>
              <button
                type="button"
                onClick={() => setViewMode('learning')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  isLearning
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-black'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                My Learning Journey
              </button>
            </div>

            <div className="relative pl-8">
              <div
                aria-hidden="true"
                className="absolute left-[7px] top-2 bottom-4 w-[2.5px] rounded-full bg-orange-400/35"
              />
              <div className="space-y-9">
                {entries.map((entry) => (
                  <div key={entry.id} className="relative">
                    <span
                      aria-hidden="true"
                      className="absolute -left-8 top-1.5 w-4 h-4 rounded-full bg-orange-400 ring-4 ring-orange-500/20"
                    />
                    <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                      {entry.title}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-medium text-orange-300">
                      <span>{entry.organization}</span>
                      <span aria-hidden="true" className="text-white/25">|</span>
                      <span className="text-white/65 tabular-nums">{entry.duration}</span>
                    </div>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-white/75 max-w-[52ch]">
                      {entry.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[460px] py-4">
              <div className="grid grid-cols-2 gap-4 -rotate-3 hover:rotate-0 transition-transform duration-500">
                {PINNED_EXPERIENCE_POSTERS.map((poster, idx) => (
                  <button
                    key={poster.id}
                    type="button"
                    onClick={() => handleOpenPinned(poster)}
                    aria-label={`Inspect ${poster.title}`}
                    className={`w-full aspect-[4/5] rounded-2xl overflow-hidden bg-[#130E0D] border border-white/12 p-1.5 shadow-[0_20px_44px_-18px_rgba(0,0,0,0.88)] hover:scale-[1.03] hover:border-orange-300/40 transition-all duration-300 ${
                      idx % 2 === 1 ? 'translate-y-4' : ''
                    }`}
                  >
                    <img
                      src={poster.url}
                      alt={poster.title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full rounded-xl object-contain bg-[#0A0808]"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
