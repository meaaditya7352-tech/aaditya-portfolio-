import React from 'react';
import { ProfileData } from '../types/portfolio';
import { isPlaceholderValue } from '../data/defaultPortfolio';
import { CurvedUnderline, SparkleStar } from './Decorations';
import { SoftwareIcon } from './BrandIcons';

interface SkillsSectionProps {
  data: ProfileData;
}

export const SkillsSection: React.FC<SkillsSectionProps> = ({ data }) => {
  return (
    <section
      id="skills"
      className="py-6 sm:py-10 px-4 sm:px-8 reveal-section"
      aria-labelledby="skills-heading"
    >
      <div className="max-w-[1200px] mx-auto relative overflow-hidden rounded-[28px] sm:rounded-[34px] portfolio-sheet border border-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-orange-500/14 blur-3xl"
        />

        <div className="relative z-10 p-7 sm:p-12 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-0 items-center">
          <div className="lg:col-span-8 lg:pr-12">
            <div className="flex items-center gap-4 mb-9">
              <h2
                id="skills-heading"
                className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white"
              >
                My Skills
              </h2>
              <span
                aria-hidden="true"
                className="hidden sm:inline-block w-14 h-[2px] bg-orange-400/50"
              />
            </div>

            <div
              className={`grid gap-5 sm:gap-7 ${
                data.skills.length <= 2
                  ? 'grid-cols-1 sm:grid-cols-2 max-w-xl'
                  : 'grid-cols-2 sm:grid-cols-3'
              }`}
            >
              {data.skills.map((skill) => {
                const isUnset = isPlaceholderValue(skill.level);
                return (
                  <div
                    key={skill.id}
                    className="group flex flex-col items-center text-center p-6 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-orange-300/35 shadow-[0_14px_34px_-20px_rgba(0,0,0,0.85)] transition-all duration-200 hover:-translate-y-1"
                  >
                    <div className="transition-transform duration-200 group-hover:scale-105 mb-3.5">
                      <SoftwareIcon id={skill.id} className="w-16 h-16 sm:w-[72px] sm:h-[72px]" />
                    </div>
                    <h3 className="font-display text-sm sm:text-[15px] font-bold text-white leading-snug">
                      {skill.name}
                    </h3>
                    <span
                      className={`mt-1 text-xs font-medium ${
                        isUnset ? 'text-orange-300/65 italic' : 'text-orange-300'
                      }`}
                    >
                      {skill.level}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4 lg:border-l lg:border-white/12 lg:pl-12 flex flex-col justify-center items-start relative">
            <SparkleStar
              color="#FDBA74"
              className="w-6 h-6 sm:w-7 sm:h-7 mb-2 self-end mr-4 animate-sparkle"
            />
            <div className="font-display font-extrabold text-white text-4xl sm:text-[2.85rem] leading-[1.06] tracking-tight">
              <div>Design</div>
              <div className="text-orange-400">Create</div>
              <div>Inspire</div>
            </div>
            <CurvedUnderline className="w-40 h-5 mt-4" color="#FB923C" />
          </div>
        </div>
      </div>
    </section>
  );
};
