import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import { PortfolioProject } from '../types/portfolio';
import { formatProjectDate, normalizeUrl } from '../data/defaultPortfolio';

interface ProjectModalProps {
  project: PortfolioProject | null;
  onClose: () => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({ project, onClose }) => {
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  useEffect(() => {
    setActiveImageIdx(0);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (project.images.length > 1) {
        if (e.key === 'ArrowLeft') {
          setActiveImageIdx((i) => (i - 1 + project.images.length) % project.images.length);
        }
        if (e.key === 'ArrowRight') {
          setActiveImageIdx((i) => (i + 1) % project.images.length);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [project, onClose]);

  if (!project) return null;

  const images = project.images;
  const current = images[activeImageIdx] || images[0];
  const hasUrl = Boolean(project.projectUrl.trim());
  const dateLabel = formatProjectDate(project.projectDate);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-project-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[92vh] overflow-y-auto custom-scroll rounded-[28px] bg-[#110C0B] border border-white/12 shadow-[0_32px_90px_-16px_rgba(0,0,0,0.92)] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 sm:px-8 py-4 bg-[#110C0B]/95 backdrop-blur-sm border-b border-white/10">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-orange-300 font-medium min-w-0">
            <span className="truncate">{project.categoryName}</span>
            {dateLabel && (
              <>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span className="text-white/55 tabular-nums shrink-0">{dateLabel}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {images.length > 1 && (
              <span className="text-xs font-semibold text-white/60 tabular-nums mr-1">
                {activeImageIdx + 1} / {images.length}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close project gallery"
              className="w-9 h-9 inline-flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-orange-500 hover:text-black transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main image viewer */}
        <div className="relative bg-[#070606] flex items-center justify-center p-4 sm:p-8 min-h-[280px] sm:min-h-[420px]">
          {current ? (
            <img
              src={current.url}
              alt={current.originalName || project.title}
              referrerPolicy="no-referrer"
              className="max-h-[60vh] w-auto max-w-full rounded-xl shadow-[0_18px_46px_-14px_rgba(0,0,0,0.9)] object-contain"
            />
          ) : (
            <p className="text-sm text-white/50">No images uploaded for this project.</p>
          )}

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveImageIdx((i) => (i - 1 + images.length) % images.length)
                }
                aria-label="Previous image"
                className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/70 text-white border border-white/15 hover:bg-orange-500 hover:text-black flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveImageIdx((i) => (i + 1) % images.length)}
                aria-label="Next image"
                className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/70 text-white border border-white/15 hover:bg-orange-500 hover:text-black flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
        </div>

        {/* Thumbnail strip */}
        {images.length > 1 && (
          <div className="px-6 sm:px-8 pt-4 flex items-center gap-2.5 overflow-x-auto custom-scroll">
            {images.map((img, idx) => {
              const selected = idx === activeImageIdx;
              return (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`View image ${idx + 1}`}
                  className={`relative w-20 h-14 rounded-lg overflow-hidden shrink-0 border-2 transition-all ${
                    selected
                      ? 'border-orange-400 ring-2 ring-orange-400/40'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img.url}
                    alt={img.originalName || `Preview ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* Project details */}
        <div className="p-6 sm:p-8 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <h3
              id="modal-project-title"
              className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight"
            >
              {project.title}
            </h3>

            {hasUrl && (
              <a
                href={normalizeUrl(project.projectUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-black text-xs font-bold hover:from-orange-400 hover:to-amber-400 transition-colors whitespace-nowrap self-start shrink-0"
              >
                <span>Open Project Link</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          {project.description && (
            <p className="text-[15px] sm:text-base leading-relaxed text-white/75 max-w-[72ch] whitespace-pre-line">
              {project.description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
