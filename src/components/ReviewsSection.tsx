import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { MessageSquarePlus, Star, ThumbsUp, User, X } from 'lucide-react';
import { PortfolioReview, ReviewEvaluations } from '../types/portfolio';
import { submitReview, toggleReviewLike } from '../utils/api';

interface ReviewsSectionProps {
  reviews: PortfolioReview[];
  loading: boolean;
  onReviewsChange: (next: PortfolioReview[]) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

const LIKED_STORAGE_KEY = 'aditya_portfolio_liked_reviews_v1';

const EVALUATION_ITEMS: Array<{
  key: keyof ReviewEvaluations;
  label: string;
  barGradient: string;
  accentText: string;
}> = [
  {
    key: 'quality',
    label: 'Design Quality & Creativity',
    barGradient: 'linear-gradient(90deg, #F59E0B 0%, #3B82F6 100%)',
    accentText: '#93C5FD',
  },
  {
    key: 'communication',
    label: 'Communication & Clarity',
    barGradient: 'linear-gradient(90deg, #F59E0B 0%, #10B981 100%)',
    accentText: '#6EE7B7',
  },
  {
    key: 'responseTime',
    label: 'Turnaround & Response Time',
    barGradient: 'linear-gradient(90deg, #F59E0B 0%, #A855F7 100%)',
    accentText: '#D8B4FE',
  },
  {
    key: 'value',
    label: 'Value for Money',
    barGradient: 'linear-gradient(90deg, #FBBF24 0%, #F97316 100%)',
    accentText: '#FDBA74',
  },
  {
    key: 'accuracy',
    label: 'Attention to Detail',
    barGradient: 'linear-gradient(90deg, #F97316 0%, #EF4444 100%)',
    accentText: '#FCA5A5',
  },
];

function getEvaluationVerdict(percent: number): { label: string; color: string } {
  if (percent >= 85) return { label: 'Great', color: '#93C5FD' };
  if (percent >= 70) return { label: 'Good', color: '#6EE7B7' };
  if (percent >= 50) return { label: 'So-so', color: '#D8B4FE' };
  if (percent >= 30) return { label: 'Fair', color: '#FDBA74' };
  return { label: 'Needs Work', color: '#FCA5A5' };
}

function getRatingLabel(rating: number): string {
  switch (rating) {
    case 5:
      return 'Excellent';
    case 4:
      return 'Very Good';
    case 3:
      return 'Good';
    case 2:
      return 'Fair';
    case 1:
      return 'Poor';
    default:
      return 'Select rating';
  }
}

function formatReviewDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date
    .toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
    .toUpperCase();
}

function loadLikedIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(LIKED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((v) => typeof v === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function saveLikedIds(ids: Set<string>): void {
  try {
    window.localStorage.setItem(LIKED_STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // Ignore storage quota errors
  }
}

interface FractionalStarRowProps {
  rating: number;
  size?: number;
  idPrefix: string;
}

const FractionalStarRow: React.FC<FractionalStarRowProps> = ({
  rating,
  size = 28,
  idPrefix,
}) => {
  return (
    <div
      className="inline-flex items-center gap-1"
      aria-label={`Rated ${rating.toFixed(2)} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((index) => {
        const fillPercent = Math.max(0, Math.min(100, (rating - (index - 1)) * 100));
        const gradId = `${idPrefix}-star-${index}`;
        return (
          <svg
            key={index}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="shrink-0"
          >
            <defs>
              <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset={`${fillPercent}%`} stopColor="#FBBF24" />
                <stop offset={`${fillPercent}%`} stopColor="#2A2422" />
              </linearGradient>
            </defs>
            <path
              d="M12 2.4l2.92 5.91 6.53.95-4.73 4.6 1.12 6.5L12 17.3l-5.84 3.06 1.12-6.5-4.73-4.6 6.53-.95L12 2.4z"
              fill={`url(#${gradId})`}
              stroke={fillPercent > 0 ? '#F59E0B' : '#4A403C'}
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </svg>
        );
      })}
    </div>
  );
};

export const ReviewsSection: React.FC<ReviewsSectionProps> = ({
  reviews,
  loading,
  onReviewsChange,
  onNotify,
}) => {
  const [sortBy, setSortBy] = useState<'likes' | 'newest'>('likes');
  const [likedIds, setLikedIds] = useState<Set<string>>(() => loadLikedIds());
  const [likingId, setLikingId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [summaryHoverRating, setSummaryHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [customEvalOpen, setCustomEvalOpen] = useState(false);
  const [evaluations, setEvaluations] = useState<ReviewEvaluations>({
    quality: 5,
    communication: 5,
    responseTime: 5,
    value: 5,
    accuracy: 5,
  });
  const [evalTouched, setEvalTouched] = useState<Record<keyof ReviewEvaluations, boolean>>({
    quality: false,
    communication: false,
    responseTime: false,
    value: false,
    accuracy: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalOpen]);

  const stats = useMemo(() => {
    const count = reviews.length;
    if (count === 0) {
      return {
        count: 0,
        average: 0,
        elements: { quality: 0, communication: 0, responseTime: 0, value: 0, accuracy: 0 },
      };
    }

    const sumRating = reviews.reduce((acc, r) => acc + r.rating, 0);
    const sumEval = (key: keyof ReviewEvaluations) =>
      Math.round(
        (reviews.reduce((acc, r) => acc + (r.evaluations?.[key] ?? r.rating), 0) / (count * 5)) *
          100
      );

    return {
      count,
      average: sumRating / count,
      elements: {
        quality: sumEval('quality'),
        communication: sumEval('communication'),
        responseTime: sumEval('responseTime'),
        value: sumEval('value'),
        accuracy: sumEval('accuracy'),
      },
    };
  }, [reviews]);

  const sortedReviews = useMemo(() => {
    const list = [...reviews];
    if (sortBy === 'newest') {
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else {
      list.sort(
        (a, b) => b.likes - a.likes || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    return list;
  }, [reviews, sortBy]);

  const handleSelectOverallRating = (value: number) => {
    setRating(value);
    setEvaluations((prev) => ({
      quality: evalTouched.quality ? prev.quality : value,
      communication: evalTouched.communication ? prev.communication : value,
      responseTime: evalTouched.responseTime ? prev.responseTime : value,
      value: evalTouched.value ? prev.value : value,
      accuracy: evalTouched.accuracy ? prev.accuracy : value,
    }));
  };

  const handleToggleLike = async (review: PortfolioReview) => {
    if (likingId === review.id) return;
    const isLiked = likedIds.has(review.id);
    const action = isLiked ? 'unlike' : 'like';
    setLikingId(review.id);

    try {
      const { review: updated } = await toggleReviewLike(review.id, action);
      const nextIds = new Set(likedIds);
      if (isLiked) nextIds.delete(review.id);
      else nextIds.add(review.id);
      setLikedIds(nextIds);
      saveLikedIds(nextIds);
      onReviewsChange(reviews.map((r) => (r.id === updated.id ? updated : r)));
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not update like.');
    } finally {
      setLikingId(null);
    }
  };

  const resetForm = (initialRating = 5) => {
    setAuthorName('');
    setAuthorRole('');
    setRating(initialRating);
    setHoverRating(0);
    setComment('');
    setCustomEvalOpen(false);
    setEvaluations({
      quality: initialRating,
      communication: initialRating,
      responseTime: initialRating,
      value: initialRating,
      accuracy: initialRating,
    });
    setEvalTouched({
      quality: false,
      communication: false,
      responseTime: false,
      value: false,
      accuracy: false,
    });
    setFormError('');
  };

  const openReviewModal = (initialRating = 5) => {
    resetForm(initialRating);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanName = authorName.trim();
    const cleanComment = comment.trim();

    if (cleanName.length < 2) {
      setFormError('Please enter your name (at least 2 characters).');
      return;
    }
    if (cleanComment.length < 5) {
      setFormError('Please write a short review (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const { review } = await submitReview({
        authorName: cleanName,
        authorRole: authorRole.trim(),
        rating,
        comment: cleanComment,
        evaluations,
      });
      onReviewsChange([review, ...reviews]);
      setModalOpen(false);
      resetForm();
      onNotify('success', 'Thank you! Your review has been published.');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not submit your review.');
    } finally {
      setSubmitting(false);
    }
  };

  const displayedRating = hoverRating || rating;

  return (
    <section
      id="reviews"
      className="py-6 sm:py-10 px-4 sm:px-8 reveal-section"
      aria-labelledby="reviews-heading"
    >
      <div className="max-w-[1200px] mx-auto rounded-[28px] sm:rounded-[34px] portfolio-card border border-white/10 overflow-hidden">
        <div className="px-6 sm:px-10 py-6 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
          <h2
            id="reviews-heading"
            className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white"
          >
            Review &amp; Comments
          </h2>

          <button
            type="button"
            onClick={() => openReviewModal(5)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-black text-xs sm:text-sm font-bold hover:from-orange-400 hover:to-amber-400 shadow-[0_10px_22px_-12px_rgba(249,115,22,0.7)] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>Write a Review</span>
          </button>
        </div>

        <div className="p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* LEFT COLUMN */}
          <div className="lg:col-span-6 space-y-8">
            <div className="flex flex-col items-center text-center pt-1 pb-2">
              <div className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight text-white tabular-nums leading-none">
                {stats.count > 0 ? stats.average.toFixed(2) : '0.00'}
              </div>
              <div
                className="mt-4 inline-flex items-center gap-1"
                onMouseLeave={() => setSummaryHoverRating(0)}
                role="group"
                aria-label="Click a star to rate"
              >
                {[1, 2, 3, 4, 5].map((value) => {
                  const previewing = summaryHoverRating > 0;
                  const active = previewing && value <= summaryHoverRating;
                  const fillPercent = previewing
                    ? active
                      ? 100
                      : 0
                    : Math.max(0, Math.min(100, (stats.average - (value - 1)) * 100));
                  const gradId = `summary-star-${value}`;
                  return (
                    <button
                      key={value}
                      type="button"
                      onMouseEnter={() => setSummaryHoverRating(value)}
                      onClick={() => openReviewModal(value)}
                      aria-label={`Rate ${value} out of 5 stars`}
                      className="p-0.5 rounded-md transition-transform duration-150 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 cursor-pointer"
                    >
                      <svg
                        width={30}
                        height={30}
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        className="shrink-0"
                      >
                        <defs>
                          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset={`${fillPercent}%`} stopColor="#FBBF24" />
                            <stop offset={`${fillPercent}%`} stopColor="#2A2422" />
                          </linearGradient>
                        </defs>
                        <path
                          d="M12 2.4l2.92 5.91 6.53.95-4.73 4.6 1.12 6.5L12 17.3l-5.84 3.06 1.12-6.5-4.73-4.6 6.53-.95L12 2.4z"
                          fill={`url(#${gradId})`}
                          stroke={fillPercent > 0 ? '#F59E0B' : '#4A403C'}
                          strokeWidth="1.2"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2.5 text-sm font-medium text-white/55 tabular-nums">
                {summaryHoverRating > 0
                  ? `Rate ${summaryHoverRating} Star${summaryHoverRating > 1 ? 's' : ''} — ${getRatingLabel(summaryHoverRating)}`
                  : stats.count === 0
                    ? '(No reviews yet · Click a star to rate)'
                    : `(${stats.count.toLocaleString()} ${stats.count === 1 ? 'Review' : 'Reviews'})`}
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-lg sm:text-xl font-bold text-white">
                  {sortBy === 'likes' ? 'Most liked comments' : 'Recent comments'}
                </h3>

                {reviews.length > 1 && (
                  <div className="inline-flex items-center p-0.5 rounded-lg bg-white/[0.06] border border-white/10">
                    <button
                      type="button"
                      onClick={() => setSortBy('likes')}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        sortBy === 'likes'
                          ? 'bg-orange-500 text-black'
                          : 'text-white/65 hover:text-white'
                      }`}
                    >
                      Most liked
                    </button>
                    <button
                      type="button"
                      onClick={() => setSortBy('newest')}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        sortBy === 'newest'
                          ? 'bg-orange-500 text-black'
                          : 'text-white/65 hover:text-white'
                      }`}
                    >
                      Newest
                    </button>
                  </div>
                )}
              </div>

              {loading ? (
                <div className="space-y-3">
                  {[1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-32 rounded-xl bg-white/[0.05] border border-white/10 animate-pulse"
                    />
                  ))}
                </div>
              ) : sortedReviews.length === 0 ? (
                <div className="rounded-xl border border-dashed border-orange-300/30 bg-white/[0.03] px-6 py-9 text-center">
                  <p className="font-display text-base font-bold text-white">
                    No reviews yet
                  </p>
                  <p className="mt-1.5 text-sm text-white/60 max-w-sm mx-auto">
                    Liked my designs? Share your feedback and help others know what it&apos;s like to
                    work together.
                  </p>
                  <button
                    type="button"
                    onClick={() => openReviewModal(5)}
                    className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/[0.08] border border-white/15 text-white text-sm font-semibold hover:bg-white/[0.14] transition-colors"
                  >
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                    <span>Be the first to review</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3.5 max-h-[540px] overflow-y-auto pr-1 custom-scroll">
                  {sortedReviews.map((review) => {
                    const isLiked = likedIds.has(review.id);
                    return (
                      <article
                        key={review.id}
                        className="rounded-xl bg-white/[0.04] border border-white/10 p-4 sm:p-5 transition-colors hover:border-orange-300/35"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              aria-hidden="true"
                              className="w-10 h-10 rounded-full bg-orange-500/15 text-orange-300 flex items-center justify-center shrink-0"
                            >
                              <User className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-display text-sm sm:text-base font-bold text-white truncate">
                                {review.authorName}
                              </div>
                              <div className="text-[11px] font-medium text-white/45 tracking-wide truncate">
                                {formatReviewDate(review.createdAt)}
                                {review.authorRole ? ` · ${review.authorRole}` : ''}
                              </div>
                            </div>
                          </div>

                          <div className="shrink-0 pt-0.5">
                            <FractionalStarRow
                              rating={review.rating}
                              size={16}
                              idPrefix={`rev-${review.id}`}
                            />
                          </div>
                        </div>

                        <p className="mt-3.5 text-sm leading-relaxed text-white/78 whitespace-pre-line">
                          {review.comment}
                        </p>

                        <div className="mt-4 flex items-center justify-end">
                          <button
                            type="button"
                            onClick={() => handleToggleLike(review)}
                            disabled={likingId === review.id}
                            aria-pressed={isLiked}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors tabular-nums ${
                              isLiked
                                ? 'text-orange-300 bg-orange-500/18'
                                : 'text-white/60 hover:text-white hover:bg-white/[0.08]'
                            }`}
                          >
                            <ThumbsUp
                              className={`w-3.5 h-3.5 ${
                                isLiked ? 'fill-orange-400 text-orange-400' : ''
                              }`}
                            />
                            <span>{review.likes} Liked</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Element of Evaluation */}
          <div className="lg:col-span-6 space-y-4">
            <h3 className="font-display text-lg sm:text-xl font-bold text-white">
              Element of Evaluation
            </h3>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6 space-y-6">
              {EVALUATION_ITEMS.map((item) => {
                const percent = stats.elements[item.key];
                const hasData = stats.count > 0;
                const verdict = hasData ? getEvaluationVerdict(percent) : null;

                return (
                  <div key={item.key} className="space-y-2.5">
                    <div className="text-sm font-bold text-white">{item.label}</div>

                    <div className="rounded-lg bg-white/[0.05] p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                        <span
                          className="tabular-nums"
                          style={{ color: hasData ? item.accentText : 'rgba(255,255,255,0.45)' }}
                        >
                          {hasData ? `${percent}%` : '—'}
                        </span>
                        <span className="text-white/55">
                          {hasData && verdict ? (
                            <>
                              Average :{' '}
                              <span style={{ color: verdict.color }} className="font-bold">
                                {verdict.label}
                              </span>
                            </>
                          ) : (
                            'No ratings yet'
                          )}
                        </span>
                      </div>

                      <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500 ease-out"
                          style={{
                            width: hasData ? `${Math.max(percent, 4)}%` : '0%',
                            background: item.barGradient,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* WRITE A REVIEW MODAL (portaled to body so section transforms never clip or trap it) */}
      {modalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
            onClick={() => setModalOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="write-review-title"
          >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[24px] bg-[#120E0D] border border-white/12 shadow-[0_30px_80px_-16px_rgba(0,0,0,0.9)] custom-scroll"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-[#120E0D]/95 backdrop-blur-xs px-6 py-5 border-b border-white/10 flex items-center justify-between gap-4">
              <div>
                <h3
                  id="write-review-title"
                  className="font-display text-xl font-extrabold text-white"
                >
                  Write a Review
                </h3>
                <p className="text-xs text-white/55 mt-0.5">
                  Share your honest experience with my design work.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close review form"
                className="w-9 h-9 rounded-full flex items-center justify-center text-white/70 hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-white/90 mb-2">
                  Overall Rating *
                </label>
                <div className="flex items-center gap-3">
                  <div
                    className="inline-flex items-center gap-1"
                    onMouseLeave={() => setHoverRating(0)}
                  >
                    {[1, 2, 3, 4, 5].map((value) => {
                      const active = value <= displayedRating;
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => handleSelectOverallRating(value)}
                          onMouseEnter={() => setHoverRating(value)}
                          aria-label={`Rate ${value} out of 5 stars`}
                          className="p-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 transition-transform hover:scale-110"
                        >
                          <Star
                            className={`w-7 h-7 transition-colors ${
                              active
                                ? 'fill-amber-400 text-amber-400'
                                : 'fill-white/10 text-white/25'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-xs font-bold text-orange-300">
                    {getRatingLabel(displayedRating)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="review-author-name"
                    className="block text-xs font-semibold text-white/90 mb-1.5"
                  >
                    Your Name *
                  </label>
                  <input
                    id="review-author-name"
                    type="text"
                    required
                    maxLength={60}
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="e.g. Rahul Verma"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-orange-400"
                  />
                </div>

                <div>
                  <label
                    htmlFor="review-author-role"
                    className="block text-xs font-semibold text-white/90 mb-1.5"
                  >
                    Project / Role (Optional)
                  </label>
                  <input
                    id="review-author-role"
                    type="text"
                    maxLength={60}
                    value={authorRole}
                    onChange={(e) => setAuthorRole(e.target.value)}
                    placeholder="e.g. YouTube Thumbnail Client"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-orange-400"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="review-comment"
                    className="text-xs font-semibold text-white/90"
                  >
                    Your Review *
                  </label>
                  <span className="text-[11px] text-white/45 tabular-nums">
                    {comment.length}/1000
                  </span>
                </div>
                <textarea
                  id="review-comment"
                  required
                  rows={4}
                  maxLength={1000}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Write what you liked about the designs, posters, thumbnails, or communication..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none"
                />
              </div>

              <div className="rounded-xl bg-white/[0.04] border border-white/10 p-4">
                <button
                  type="button"
                  onClick={() => setCustomEvalOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between text-left text-xs font-bold text-white"
                >
                  <span>Rate Specific Elements (Optional)</span>
                  <span className="text-orange-300">
                    {customEvalOpen ? 'Hide' : 'Customize'}
                  </span>
                </button>

                {customEvalOpen && (
                  <div className="mt-4 pt-3 border-t border-white/10 space-y-3">
                    {EVALUATION_ITEMS.map((item) => (
                      <div key={item.key} className="flex items-center justify-between gap-3">
                        <span className="text-xs font-medium text-white/80">
                          {item.label}
                        </span>
                        <div className="inline-flex items-center gap-0.5 shrink-0">
                          {[1, 2, 3, 4, 5].map((value) => {
                            const active = value <= evaluations[item.key];
                            return (
                              <button
                                key={value}
                                type="button"
                                onClick={() => {
                                  setEvalTouched((prev) => ({ ...prev, [item.key]: true }));
                                  setEvaluations((prev) => ({ ...prev, [item.key]: value }));
                                }}
                                aria-label={`${item.label}: ${value} out of 5`}
                                className="p-0.5"
                              >
                                <Star
                                  className={`w-4 h-4 ${
                                    active
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'fill-white/10 text-white/25'
                                  }`}
                                />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-500/15 border border-red-400/35 px-3.5 py-2.5 text-xs font-semibold text-red-200"
                >
                  {formError}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-white/15 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-black text-sm font-bold hover:from-orange-400 hover:to-amber-400 disabled:opacity-60 transition-colors"
                >
                  {submitting ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>,
          document.body
        )}
    </section>
  );
};
