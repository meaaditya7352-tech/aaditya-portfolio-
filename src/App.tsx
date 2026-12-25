import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ArrowUp, CheckCircle2, Lock } from 'lucide-react';
import {
  AdminAuthStatus,
  HeroGalleryItem,
  PortfolioCategory,
  PortfolioProject,
  PortfolioReview,
  ProfileData,
} from './types/portfolio';
import { DEFAULT_PROFILE_DATA, isPlaceholderValue } from './data/defaultPortfolio';
import {
  fetchAdminAuthStatus,
  fetchAdminOverview,
  fetchPublicPortfolio,
} from './utils/api';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { AboutSection } from './components/AboutSection';
import { SkillsSection } from './components/SkillsSection';
import { ProjectsSection } from './components/ProjectsSection';
import { ProjectModal } from './components/ProjectModal';
import { ExperienceSection } from './components/ExperienceSection';
import { ServicesSection } from './components/ServicesSection';
import { ReviewsSection } from './components/ReviewsSection';
import { ContactSection } from './components/ContactSection';
import { AdminLogin } from './components/admin/AdminLogin';
import { AdminDashboard } from './components/admin/AdminDashboard';

interface NoticeState {
  type: 'success' | 'error';
  message: string;
}

const SECTION_IDS = ['about', 'skills', 'projects', 'experience', 'services', 'reviews', 'contact'];

function isAdminPath(): boolean {
  return window.location.pathname.startsWith('/admin');
}

export default function App() {
  const [route, setRoute] = useState<'public' | 'admin'>(() =>
    isAdminPath() ? 'admin' : 'public'
  );

  // Public portfolio state loaded from persistent backend API
  const [profile, setProfile] = useState<ProfileData>(DEFAULT_PROFILE_DATA);
  const [categories, setCategories] = useState<PortfolioCategory[]>([]);
  const [publicProjects, setPublicProjects] = useState<PortfolioProject[]>([]);
  const [publicReviews, setPublicReviews] = useState<PortfolioReview[]>([]);
  const [publicHeroGallery, setPublicHeroGallery] = useState<HeroGalleryItem[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(true);

  // Admin state loaded only when authenticated
  const [adminInitialTab, setAdminInitialTab] = useState<'hero' | 'projects' | 'categories' | 'profile' | 'reviews'>('projects');
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(false);
  const [adminProjects, setAdminProjects] = useState<PortfolioProject[]>([]);
  const [adminCategories, setAdminCategories] = useState<PortfolioCategory[]>([]);
  const [adminReviews, setAdminReviews] = useState<PortfolioReview[]>([]);
  const [adminHeroGallery, setAdminHeroGallery] = useState<HeroGalleryItem[]>([]);
  const [adminProfile, setAdminProfile] = useState<ProfileData>(DEFAULT_PROFILE_DATA);

  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);
  const [activeSection, setActiveSection] = useState<string>('');
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [notice, setNotice] = useState<NoticeState | null>(null);

  const showNotice = useCallback((type: NoticeState['type'], message: string) => {
    setNotice({ type, message });
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3400);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const navigate = useCallback(
    (
      target: 'public' | 'admin',
      tab: 'hero' | 'projects' | 'categories' | 'profile' | 'reviews' = 'projects'
    ) => {
      if (target === 'admin') {
        setAdminInitialTab(tab);
      }
      const nextPath = target === 'admin' ? '/admin' : '/';
      if (window.location.pathname !== nextPath) {
        window.history.pushState({}, '', nextPath);
      }
      setRoute(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  useEffect(() => {
    const onPopState = () => setRoute(isAdminPath() ? 'admin' : 'public');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const loadPublicData = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const payload = await fetchPublicPortfolio();
      setProfile(payload.profile);
      setCategories(payload.categories);
      setPublicProjects(payload.projects);
      setPublicReviews(payload.reviews || []);
      setPublicHeroGallery(payload.heroGallery || []);
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Could not load portfolio data.'
      );
    } finally {
      setLoadingPublic(false);
    }
  }, [showNotice]);

  useEffect(() => {
    if (route === 'public') {
      loadPublicData();
    }
  }, [route, loadPublicData]);

  const loadAdminSession = useCallback(async () => {
    setLoadingAuth(true);
    try {
      const status = await fetchAdminAuthStatus();
      setAuthStatus(status);
      if (status.authenticated) {
        const overview = await fetchAdminOverview();
        setAdminProfile(overview.profile);
        setAdminCategories(overview.categories);
        setAdminProjects(overview.projects);
        setAdminReviews(overview.reviews || []);
        setAdminHeroGallery(overview.heroGallery || []);
      }
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Could not verify admin session.'
      );
    } finally {
      setLoadingAuth(false);
    }
  }, [showNotice]);

  useEffect(() => {
    if (route === 'admin') {
      loadAdminSession();
    }
  }, [route, loadAdminSession]);

  // Sync browser title
  useEffect(() => {
    if (route === 'admin') {
      document.title = 'Admin Dashboard — Graphic Designer Portfolio';
      return;
    }
    if (!isPlaceholderValue(profile.fullName)) {
      document.title = `${profile.fullName.trim()} — ${profile.professionalTitle || 'Graphic Designer'}`;
    } else {
      document.title = 'Graphic Designer Portfolio';
    }
  }, [route, profile.fullName, profile.professionalTitle]);

  // Scroll-reveal observer on public page
  useEffect(() => {
    if (route !== 'public') return;
    const elements = Array.from(document.querySelectorAll<HTMLElement>('.reveal-section'));
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      elements.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const revealInView = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight;
      for (const el of elements) {
        if (el.classList.contains('is-visible')) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= vh - 16 && rect.bottom >= 0) {
          el.classList.add('is-visible');
        }
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0, rootMargin: '0px 0px -16px 0px' }
    );

    elements.forEach((el) => observer.observe(el));
    revealInView();
    window.addEventListener('scroll', revealInView, { passive: true });
    window.addEventListener('resize', revealInView, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', revealInView);
      window.removeEventListener('resize', revealInView);
    };
  }, [route, loadingPublic]);

  // Active section + back-to-top listener
  useEffect(() => {
    if (route !== 'public') return;
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 480);
      let current = '';
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= 200) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [route]);

  const handleScrollTo = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const toast = notice && (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold shadow-[0_16px_38px_-12px_rgba(8,43,85,0.4)] ${
        notice.type === 'error' ? 'bg-red-700 text-white' : 'bg-[#082B55] text-white'
      }`}
    >
      {notice.type === 'error' ? (
        <AlertCircle className="w-4 h-4 shrink-0" />
      ) : (
        <CheckCircle2 className="w-4 h-4 shrink-0" />
      )}
      <span>{notice.message}</span>
    </div>
  );

  // SEPARATE ADMIN ROUTE (/admin)
  if (route === 'admin') {
    if (loadingAuth || !authStatus) {
      return (
        <div className="min-h-screen bg-[#F5F9FF] flex items-center justify-center">
          <div className="text-sm font-semibold text-[#082B55]">Loading admin portal...</div>
        </div>
      );
    }

    if (!authStatus.authenticated) {
      return (
        <>
          <AdminLogin
            authStatus={authStatus}
            onAuthenticated={async (email) => {
              setAuthStatus({ ...authStatus, needsSetup: false, authenticated: true, email });
              const overview = await fetchAdminOverview();
              setAdminProfile(overview.profile);
              setAdminCategories(overview.categories);
              setAdminProjects(overview.projects);
              setAdminReviews(overview.reviews || []);
              setAdminHeroGallery(overview.heroGallery || []);
              showNotice('success', 'Signed in to Admin Dashboard.');
            }}
            onBackToSite={() => navigate('public')}
          />
          {toast}
        </>
      );
    }

    return (
      <>
        <AdminDashboard
          adminEmail={authStatus.email || 'admin'}
          initialTab={adminInitialTab}
          profile={adminProfile}
          categories={adminCategories}
          projects={adminProjects}
          reviews={adminReviews}
          heroGallery={adminHeroGallery}
          onDataChange={(next) => {
            if (next.profile) setAdminProfile(next.profile);
            if (next.categories) setAdminCategories(next.categories);
            if (next.projects) setAdminProjects(next.projects);
            if (next.reviews) setAdminReviews(next.reviews);
            if (next.heroGallery) setAdminHeroGallery(next.heroGallery);
          }}
          onNotify={showNotice}
          onBackToSite={() => navigate('public')}
          onSignedOut={() => {
            setAdminProjects([]);
            setAdminReviews([]);
            setAdminHeroGallery([]);
            setAuthStatus((prev) =>
              prev ? { ...prev, authenticated: false, email: null } : null
            );
            showNotice('success', 'Signed out safely.');
          }}
        />
        {toast}
      </>
    );
  }

  // PUBLIC PORTFOLIO ROUTE (/)
  const footerOwner = isPlaceholderValue(profile.fullName)
    ? '[Your Full Name]'
    : profile.fullName.trim();

  return (
    <div className="min-h-screen bg-[#060506] text-[#F4EFEA] flex flex-col">
      <Navbar
        fullName={profile.fullName}
        activeSection={activeSection}
      />

      <main className="flex-1">
        <HeroSection
          data={profile}
          galleryItems={publicHeroGallery}
          onScrollTo={handleScrollTo}
          onEditGallery={() => navigate('admin', 'hero')}
        />
        <AboutSection data={profile} />
        <SkillsSection data={profile} />
        <ProjectsSection
          categories={categories}
          projects={publicProjects}
          loading={loadingPublic}
          onSelectProject={(project) => setSelectedProject(project)}
        />
        <ExperienceSection
          data={profile}
          projects={publicProjects}
          onSelectProject={(project) => setSelectedProject(project)}
        />
        <ServicesSection data={profile} />
        <ReviewsSection
          reviews={publicReviews}
          loading={loadingPublic}
          onReviewsChange={setPublicReviews}
          onNotify={showNotice}
        />
        <ContactSection data={profile} />
      </main>

      <footer className="border-t border-white/10 bg-[#080607]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm text-white/55">
          <div>
            &copy; {profile.portfolioYear || '2026'} {footerOwner}. All rights reserved.
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="inline-flex items-center gap-1.5 hover:text-orange-300 font-medium transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="hover:text-orange-300 font-medium transition-colors"
            >
              Back to Top
            </button>
          </div>
        </div>
      </footer>

      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />

      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Back to top"
        className={`fixed bottom-5 right-5 z-30 w-11 h-11 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-black shadow-[0_12px_28px_-10px_rgba(249,115,22,0.75)] hover:from-orange-400 hover:to-amber-400 flex items-center justify-center transition-all duration-200 ${
          showBackToTop
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <ArrowUp className="w-4 h-4" />
      </button>

      {toast}
    </div>
  );
}
