import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { HeroGalleryItem } from '../types/portfolio';

interface HeroCurvedGalleryProps {
  items: HeroGalleryItem[];
  compact?: boolean;
  onSelectItem?: (item: HeroGalleryItem) => void;
  onOpenManager?: () => void;
}

interface SlotEntry {
  key: string;
  item: HeroGalleryItem;
  originalIndex: number;
}

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

export const HeroCurvedGallery: React.FC<HeroCurvedGalleryProps> = ({
  items,
  compact = false,
  onSelectItem,
  onOpenManager,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const shadeRefs = useRef<Array<HTMLDivElement | null>>([]);

  // Expand small galleries conceptually so the curved ribbon always fills edge-to-edge smoothly
  const slots = useMemo<SlotEntry[]>(() => {
    if (items.length === 0) return [];
    const targetMin = compact ? 7 : 12;
    const copies = Math.max(1, Math.ceil(targetMin / items.length));
    const list: SlotEntry[] = [];
    for (let c = 0; c < copies; c += 1) {
      items.forEach((item, originalIndex) => {
        list.push({
          key: `${item.id}-c${c}`,
          item,
          originalIndex,
        });
      });
    }
    return list;
  }, [items, compact]);

  const featuredIndex = useMemo(() => {
    const idx = items.findIndex((i) => i.featured);
    return idx >= 0 ? idx : 0;
  }, [items]);

  const phaseRef = useRef<number>(featuredIndex);
  const targetPhaseRef = useRef<number | null>(null);
  const velocityRef = useRef<number>(0);
  const hoveredRef = useRef<boolean>(false);
  const draggingRef = useRef<boolean>(false);
  const dragMovedRef = useRef<boolean>(false);
  const dragStartXRef = useRef<number>(0);
  const lastDragXRef = useRef<number>(0);
  const lastDragTimeRef = useRef<number>(0);
  const stageWidthRef = useRef<number>(1280);
  const reducedMotionRef = useRef<boolean>(false);

  const [activeOriginalIndex, setActiveOriginalIndex] = useState<number>(featuredIndex);
  const activeOriginalRef = useRef<number>(featuredIndex);
  const [naturalRatios, setNaturalRatios] = useState<Record<string, number>>({});
  const [isDraggingUI, setIsDraggingUI] = useState(false);

  // Sync featured item on initial load or when items change significantly
  useEffect(() => {
    if (slots.length === 0) return;
    phaseRef.current = featuredIndex;
    targetPhaseRef.current = null;
    activeOriginalRef.current = featuredIndex;
    setActiveOriginalIndex(featuredIndex);
  }, [featuredIndex, slots.length]);

  useEffect(() => {
    reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  // Track stage width for responsive 3D arc geometry
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateSize = () => {
      stageWidthRef.current = el.clientWidth || window.innerWidth || 1280;
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Main 60fps requestAnimationFrame 3D transform engine (zero React re-renders per frame)
  useEffect(() => {
    const total = slots.length;
    if (total === 0) return;

    let rafId = 0;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Update continuous phase
      if (draggingRef.current) {
        // Controlled directly by pointer handlers
      } else if (targetPhaseRef.current !== null) {
        const diff = targetPhaseRef.current - phaseRef.current;
        if (Math.abs(diff) < 0.002) {
          phaseRef.current = mod(targetPhaseRef.current, total);
          targetPhaseRef.current = null;
        } else {
          const ease = 1 - Math.exp(-8.5 * dt);
          phaseRef.current += diff * ease;
        }
      } else if (Math.abs(velocityRef.current) > 0.001) {
        phaseRef.current += velocityRef.current * dt;
        const damping = Math.exp(-4.8 * dt);
        velocityRef.current *= damping;
      } else if (!hoveredRef.current && !reducedMotionRef.current) {
        // Gentle cinematic auto-drift
        phaseRef.current += (compact ? 0.14 : 0.12) * dt;
      }

      const phase = mod(phaseRef.current, total);
      const w = stageWidthRef.current;
      const isMobile = w < 640;

      // Responsive convex 3D cylinder geometry so cards curve gracefully away at both edges
      const radius = compact
        ? Math.max(320, Math.min(540, w * 0.65))
        : isMobile
          ? Math.max(360, w * 0.92)
          : Math.max(620, Math.min(1180, w * 0.82));

      const stepAngleDeg = compact
        ? isMobile
          ? 27
          : 22
        : isMobile
          ? 29
          : w < 1024
            ? 20
            : 16.5;

      const maxVisible = compact ? 3.2 : isMobile ? 2.6 : 4.2;

      let closestIdx = 0;
      let closestAbs = Infinity;

      for (let i = 0; i < total; i += 1) {
        const card = cardRefs.current[i];
        if (!card) continue;

        let rel = mod(i - phase, total);
        if (rel > total / 2) rel -= total;
        const absRel = Math.abs(rel);

        if (absRel < closestAbs) {
          closestAbs = absRel;
          closestIdx = i;
        }

        if (absRel > maxVisible + 0.5) {
          card.style.visibility = 'hidden';
          card.style.opacity = '0';
          card.style.pointerEvents = 'none';
          continue;
        }

        const thetaDeg = rel * stepAngleDeg;
        const thetaRad = (thetaDeg * Math.PI) / 180;

        // Convex 3D arc: center faces viewer directly (rotateY=0, z=0); wings rotate & curve away
        const x = Math.sin(thetaRad) * radius;
        const z = (Math.cos(thetaRad) - 1) * (radius * 0.72);
        const y = Math.pow(absRel, 1.45) * (compact ? 3 : 6);
        const rotateY = thetaDeg * 0.94;
        const scale = Math.max(0.72, 1 - absRel * (compact ? 0.055 : 0.048));

        let opacity = 1;
        if (absRel > maxVisible - 1.1) {
          opacity = Math.max(0, 1 - (absRel - (maxVisible - 1.1)) / 1.4);
        }

        card.style.visibility = 'visible';
        card.style.pointerEvents = absRel < maxVisible - 0.6 ? 'auto' : 'none';
        card.style.opacity = opacity.toFixed(3);
        card.style.zIndex = String(Math.round(100 - absRel * 10));
        card.style.transform = `translate3d(-50%, -50%, 0) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${rotateY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;

        // Dynamic depth dimming overlay so center image glows crisp while outer edges recede
        const shade = shadeRefs.current[i];
        if (shade) {
          const dim = Math.min(0.62, absRel * 0.145);
          shade.style.opacity = dim.toFixed(3);
        }
      }

      const nextOrig = slots[closestIdx]?.originalIndex ?? 0;
      if (nextOrig !== activeOriginalRef.current) {
        activeOriginalRef.current = nextOrig;
        setActiveOriginalIndex(nextOrig);
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [slots, compact]);

  const stepBy = useCallback(
    (delta: number) => {
      if (slots.length === 0) return;
      velocityRef.current = 0;
      const base = targetPhaseRef.current !== null ? targetPhaseRef.current : phaseRef.current;
      targetPhaseRef.current = Math.round(base) + delta;
    },
    [slots.length]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (slots.length === 0) return;
    // Ignore button arrow clicks
    if ((e.target as HTMLElement).closest('[data-gallery-nav="true"]')) return;
    draggingRef.current = true;
    dragMovedRef.current = false;
    setIsDraggingUI(true);
    targetPhaseRef.current = null;
    velocityRef.current = 0;
    dragStartXRef.current = e.clientX;
    lastDragXRef.current = e.clientX;
    lastDragTimeRef.current = performance.now();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastDragXRef.current;
    if (Math.abs(e.clientX - dragStartXRef.current) > 8) {
      dragMovedRef.current = true;
    }
    const now = performance.now();
    const dt = Math.max(0.008, (now - lastDragTimeRef.current) / 1000);
    const sensitivity = Math.max(180, stageWidthRef.current * 0.22);
    const dPhase = -dx / sensitivity;

    phaseRef.current += dPhase;
    velocityRef.current = Math.max(-4.5, Math.min(4.5, dPhase / dt));
    lastDragXRef.current = e.clientX;
    lastDragTimeRef.current = now;
  };

  const endDrag = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setIsDraggingUI(false);
    // Keep small click flag alive for the current tick so onClick skips drag releases
    window.setTimeout(() => {
      dragMovedRef.current = false;
    }, 60);
  };

  const handleCardClick = (slotIdx: number, entry: SlotEntry) => {
    if (dragMovedRef.current) return;
    const total = slots.length;
    const current = mod(phaseRef.current, total);
    let rel = mod(slotIdx - current, total);
    if (rel > total / 2) rel -= total;

    if (Math.abs(rel) < 0.35) {
      onSelectItem?.(entry.item);
    } else {
      velocityRef.current = 0;
      targetPhaseRef.current = phaseRef.current + rel;
    }
  };

  if (items.length === 0) {
    return (
      <div className="w-full py-12 px-6 text-center rounded-2xl border border-white/10 bg-white/[0.03] max-w-xl mx-auto">
        <p className="font-display text-lg font-bold text-white">No Hero Gallery images active</p>
        <p className="mt-1.5 text-sm text-white/60">
          Upload or enable showcase images from Hero Gallery Management in your Admin Dashboard.
        </p>
        {onOpenManager && (
          <button
            type="button"
            onClick={onOpenManager}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-orange-500 text-white text-sm font-semibold hover:bg-orange-400 transition-colors"
          >
            Open Hero Gallery Manager
          </button>
        )}
      </div>
    );
  }

  const activeItem = items[activeOriginalIndex] ?? items[0];

  return (
    <div
      className="relative w-full select-none"
      onMouseEnter={() => {
        hoveredRef.current = true;
      }}
      onMouseLeave={() => {
        hoveredRef.current = false;
        endDrag();
      }}
    >
      {/* 3D Perspective Stage */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className={`relative w-full overflow-hidden touch-pan-y ${
          isDraggingUI ? 'cursor-grabbing' : 'cursor-grab'
        } ${
          compact
            ? 'h-[230px] sm:h-[270px]'
            : 'h-[310px] sm:h-[370px] lg:h-[420px]'
        }`}
        style={{
          perspective: compact ? '950px' : '1550px',
          perspectiveOrigin: '50% 48%',
        }}
        role="region"
        aria-roledescription="carousel"
        aria-label="3D curved portfolio showcase gallery"
      >
        {/* Inner 3D Transform Space */}
        <div
          className="absolute inset-0"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {slots.map((entry, idx) => {
            const ratio = naturalRatios[entry.item.id] ?? 1;
            const isPortrait = ratio < 0.9;
            return (
              <button
                key={entry.key}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                type="button"
                onClick={() => handleCardClick(idx, entry)}
                aria-label={`View ${entry.item.title}`}
                className={`group absolute left-1/2 top-1/2 rounded-[18px] sm:rounded-[22px] overflow-hidden border border-white/18 bg-[#121012] shadow-[0_28px_60px_-18px_rgba(0,0,0,0.92),0_0_0_1px_rgba(251,146,60,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 transition-shadow duration-200 hover:border-orange-300/45 ${
                  compact
                    ? 'w-[155px] sm:w-[190px] h-[185px] sm:h-[220px]'
                    : 'w-[205px] sm:w-[255px] lg:w-[292px] h-[250px] sm:h-[305px] lg:h-[350px]'
                }`}
                style={{
                  transformStyle: 'preserve-3d',
                  backfaceVisibility: 'hidden',
                  willChange: 'transform, opacity',
                }}
              >
                {/* Soft ambient blurred backdrop preserves original artwork colors without black bars */}
                <img
                  src={entry.item.url}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-125 blur-2xl opacity-45"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-black/20"
                />

                {/* Sharp foreground artwork preserving original aspect ratio */}
                <div className="relative z-10 w-full h-full flex items-center justify-center p-2.5 sm:p-3">
                  <img
                    src={entry.item.url}
                    alt={entry.item.title}
                    decoding="async"
                    draggable={false}
                    referrerPolicy="no-referrer"
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                        const nextRatio = img.naturalWidth / img.naturalHeight;
                        setNaturalRatios((prev) =>
                          prev[entry.item.id] ? prev : { ...prev, [entry.item.id]: nextRatio }
                        );
                      }
                    }}
                    className={`pointer-events-none rounded-xl shadow-[0_12px_28px_-10px_rgba(0,0,0,0.8)] transition-transform duration-300 group-hover:scale-[1.025] ${
                      isPortrait
                        ? 'h-full w-auto max-w-full object-contain'
                        : 'w-full h-auto max-h-full object-contain'
                    }`}
                  />
                </div>

                {/* Subtle glass rim highlight */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[18px] sm:rounded-[22px] ring-1 ring-inset ring-white/12 group-hover:ring-orange-300/35 transition-colors"
                />

                {/* Dynamic depth-dimming veil driven by 3D angle */}
                <div
                  ref={(el) => {
                    shadeRefs.current[idx] = el;
                  }}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-black"
                  style={{ opacity: 0 }}
                />

                {entry.item.featured && !compact && (
                  <span
                    title="Featured showcase"
                    className="sr-only"
                  >
                    Featured
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Edge cinematic obsidian fade masks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-[10%] sm:w-[16%] bg-gradient-to-r from-[#060506] via-[#060506]/70 to-transparent z-30"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-[10%] sm:w-[16%] bg-gradient-to-l from-[#060506] via-[#060506]/70 to-transparent z-30"
        />

        {/* Subtle Previous / Next navigation arrows */}
        {items.length > 1 && (
          <>
            <button
              type="button"
              data-gallery-nav="true"
              onClick={() => stepBy(-1)}
              aria-label="Previous showcase image"
              className={`absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-40 rounded-full bg-black/55 hover:bg-orange-500/90 text-white/90 hover:text-white border border-white/15 backdrop-blur-md flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
                compact ? 'w-8 h-8' : 'w-10 h-10 sm:w-11 sm:h-11'
              }`}
            >
              <ChevronLeft className={compact ? 'w-4 h-4' : 'w-5 h-5'} />
            </button>
            <button
              type="button"
              data-gallery-nav="true"
              onClick={() => stepBy(1)}
              aria-label="Next showcase image"
              className={`absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-40 rounded-full bg-black/55 hover:bg-orange-500/90 text-white/90 hover:text-white border border-white/15 backdrop-blur-md flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
                compact ? 'w-8 h-8' : 'w-10 h-10 sm:w-11 sm:h-11'
              }`}
            >
              <ChevronRight className={compact ? 'w-4 h-4' : 'w-5 h-5'} />
            </button>
          </>
        )}
      </div>

      {/* Active centered artwork caption & clean dash indicators */}
      {activeItem && (
        <div className={`px-4 text-center ${compact ? 'mt-2' : 'mt-4'}`}>
          <div className="inline-flex items-center justify-center gap-2 text-xs sm:text-sm text-white/90 max-w-full">
            {activeItem.featured && (
              <Star
                aria-hidden="true"
                className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0"
              />
            )}
            <span className="font-display font-semibold truncate max-w-[240px] sm:max-w-md">
              {activeItem.title}
            </span>
            <span aria-hidden="true" className="text-white/35">
              ·
            </span>
            <span className="text-orange-300/90 whitespace-nowrap shrink-0">
              {activeItem.category}
            </span>
          </div>

          {!compact && items.length > 1 && (
            <div className="mt-3 flex items-center justify-center gap-1.5">
              {items.slice(0, 12).map((it, idx) => {
                const active = idx === activeOriginalIndex;
                return (
                  <button
                    key={it.id}
                    type="button"
                    aria-label={`Show ${it.title}`}
                    onClick={() => {
                      const total = slots.length;
                      const current = mod(phaseRef.current, total);
                      let bestRel = Infinity;
                      for (let s = 0; s < total; s += 1) {
                        if (slots[s].originalIndex !== idx) continue;
                        let rel = mod(s - current, total);
                        if (rel > total / 2) rel -= total;
                        if (Math.abs(rel) < Math.abs(bestRel)) bestRel = rel;
                      }
                      if (Number.isFinite(bestRel)) {
                        velocityRef.current = 0;
                        targetPhaseRef.current = phaseRef.current + bestRel;
                      }
                    }}
                    className={`h-1 rounded-full transition-all duration-300 ${
                      active
                        ? 'w-6 bg-orange-400'
                        : 'w-1.5 bg-white/25 hover:bg-white/50'
                    }`}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
