import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Images } from 'lucide-react';
import { PortfolioCategory, PortfolioProject } from '../types/portfolio';
import { PUBLIC_FILTER_GROUPS, formatProjectDate } from '../data/defaultPortfolio';
import { SplashMarks } from './Decorations';

interface ProjectsSectionProps {
  categories: PortfolioCategory[];
  projects: PortfolioProject[];
  loading: boolean;
  onSelectProject: (project: PortfolioProject) => void;
}

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({
  categories,
  projects,
  loading,
  onSelectProject,
}) => {
  const [activeGroup, setActiveGroup] = useState<string>('All');

  const categoryMap = useMemo(() => {
    const map = new Map<string, PortfolioCategory>();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  const filterGroups = useMemo(() => {
    const groups = [...PUBLIC_FILTER_GROUPS];
    for (const cat of categories) {
      if (cat.filterGroup && !groups.includes(cat.filterGroup)) {
        groups.push(cat.filterGroup);
      }
    }
    return groups;
  }, [categories]);

  const filteredProjects = useMemo(() => {
    if (activeGroup === 'All') {
      // Interleave categories (Posters, Banners, Thumbnails, etc.) so All tab shows a mixed grid
      const buckets = new Map<string, PortfolioProject[]>();
      for (const project of projects) {
        const key = project.categoryId || project.categoryName || 'other';
        const list = buckets.get(key);
        if (list) {
          list.push(project);
        } else {
          buckets.set(key, [project]);
        }
      }
      const queues = Array.from(buckets.values());
      const mixed: PortfolioProject[] = [];
      let index = 0;
      while (true) {
        let added = false;
        for (const queue of queues) {
          if (index < queue.length) {
            mixed.push(queue[index]);
            added = true;
          }
        }
        if (!added) break;
        index++;
      }
      return mixed;
    }
    return projects.filter((project) => {
      const cat = categoryMap.get(project.categoryId);
      const group = cat?.filterGroup || 'Other';
      return (
        group.toLowerCase() === activeGroup.toLowerCase() ||
        project.categoryName.toLowerCase().includes(activeGroup.toLowerCase())
      );
    });
  }, [projects, activeGroup, categoryMap]);

  return (
    <section
      id="projects"
      className="py-6 sm:py-10 px-4 sm:px-8 reveal-section"
      aria-labelledby="projects-heading"
    >
      <div className="max-w-[1200px] mx-auto relative overflow-hidden rounded-[28px] sm:rounded-[34px] portfolio-sheet border border-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-amber-500/12 blur-3xl"
        />

        <div className="relative z-10 p-7 sm:p-12 lg:p-14">
          <div className="mb-7">
            <div className="flex items-center gap-3">
              <h2
                id="projects-heading"
                className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white"
              >
                My Projects
              </h2>
              <SplashMarks className="w-9 h-7 -mt-3" color="#FB923C" />
            </div>
            <p className="mt-2 text-sm sm:text-[15px] text-white/65 max-w-xl">
              Explore published works by category. Click any card to view its full multi-image gallery.
            </p>
          </div>

          {/* Dynamic category filter tabs */}
          <div
            role="tablist"
            aria-label="Filter projects by category"
            className="flex flex-wrap items-center gap-2 mb-8"
          >
            {filterGroups.map((group) => {
              const isSelected = activeGroup === group;
              return (
                <button
                  key={group}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveGroup(group)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
                    isSelected
                      ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-black shadow-[0_8px_20px_-10px_rgba(249,115,22,0.6)]'
                      : 'bg-white/[0.06] text-white/80 hover:bg-white/[0.12] hover:text-white border border-white/10'
                  }`}
                >
                  {group}
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="rounded-2xl bg-white/[0.05] p-3.5 animate-pulse space-y-3 border border-white/10"
                >
                  <div className="aspect-[4/3] w-full rounded-xl bg-white/10" />
                  <div className="h-3.5 w-24 rounded bg-white/10" />
                  <div className="h-5 w-44 rounded bg-white/10" />
                </div>
              ))}
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="rounded-[24px] bg-white/[0.04] border border-white/10 p-10 sm:p-14 text-center">
              <div className="w-14 h-14 rounded-2xl bg-orange-500/15 text-orange-300 flex items-center justify-center mx-auto mb-4">
                <Images className="w-7 h-7" />
              </div>
              <h3 className="font-display text-lg font-bold text-white">
                {projects.length === 0
                  ? 'No published projects yet'
                  : `No projects in ${activeGroup} yet`}
              </h3>
              <p className="mt-1.5 text-sm text-white/60 max-w-md mx-auto">
                {projects.length === 0
                  ? 'New portfolio showcases uploaded from the Admin Dashboard will appear here automatically.'
                  : 'Select "All" to view other published categories.'}
              </p>
              {activeGroup !== 'All' && (
                <button
                  type="button"
                  onClick={() => setActiveGroup('All')}
                  className="mt-5 px-5 py-2 rounded-full bg-orange-500 text-black text-xs font-bold hover:bg-orange-400"
                >
                  Show All Projects
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProjects.map((project) => {
                const cover = project.images[0]?.url;
                const dateLabel = formatProjectDate(project.projectDate);
                return (
                  <article
                    key={project.id}
                    onClick={() => onSelectProject(project)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectProject(project);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`View ${project.title} — ${project.categoryName}`}
                    className="group flex flex-col rounded-2xl bg-[#130E0D] border border-white/10 hover:border-orange-300/40 p-3.5 shadow-[0_16px_40px_-20px_rgba(0,0,0,0.85)] transition-all duration-300 hover:-translate-y-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#0A0808]">
                      {cover ? (
                        <img
                          src={cover}
                          alt={project.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className={`w-full h-full transition-transform duration-500 group-hover:scale-[1.03] ${
                            project.fitMode === 'cover'
                              ? 'object-cover'
                              : 'object-contain p-2'
                          }`}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white/35">
                          <Images className="w-10 h-10" />
                        </div>
                      )}

                      {project.images.length > 1 && (
                        <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-full bg-black/75 text-orange-200 border border-white/15 text-[11px] font-semibold tabular-nums backdrop-blur-sm">
                          {project.images.length} images
                        </span>
                      )}
                    </div>

                    <div className="pt-4 pb-1 px-1 flex flex-col flex-1 justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-orange-300 font-medium">
                          <span className="truncate">{project.categoryName}</span>
                          {dateLabel && (
                            <span className="text-white/45 tabular-nums shrink-0">
                              {dateLabel}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1.5 font-display text-[17px] font-bold text-white group-hover:text-orange-200 transition-colors leading-snug">
                          {project.title}
                        </h3>
                      </div>

                      <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-xs font-semibold text-white/70 group-hover:text-orange-300">
                        <span>Open Gallery</span>
                        <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
