export type SkillSoftwareId = 'photoshop' | 'illustrator';

export interface SkillItem {
  id: SkillSoftwareId;
  name: string;
  shortLabel: string;
  level: string;
}

export interface TimelineEntry {
  id: string;
  title: string;
  organization: string;
  duration: string;
  description: string;
}

export interface ServiceItem {
  id: string;
  icon: 'brand' | 'social' | 'uiux' | 'print';
  title: string;
  description: string;
}

export interface SocialLinks {
  instagram: string;
  linkedin: string;
  dribbble: string;
}

export interface ProfileData {
  fullName: string;
  professionalTitle: string;
  shortTagline: string;
  portfolioYear: string;
  heroIntro: string;
  profilePhoto: string;
  aboutMe: string;
  handwrittenTagline: string;
  location: string;
  email: string;
  phone: string;
  socials: SocialLinks;
  skills: SkillItem[];
  timelineMode: 'experience' | 'learning';
  experiences: TimelineEntry[];
  learningJourney: TimelineEntry[];
  services: ServiceItem[];
}

export interface ProjectImage {
  id: string;
  url: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}

export interface PortfolioCategory {
  id: string;
  name: string;
  slug: string;
  filterGroup: string;
  createdAt: string;
}

export interface PortfolioProject {
  id: string;
  title: string;
  categoryId: string;
  categoryName: string;
  description: string;
  projectDate: string;
  projectUrl: string;
  images: ProjectImage[];
  published: boolean;
  fitMode: 'contain' | 'cover';
  createdAt: string;
  updatedAt: string;
}

export interface ReviewEvaluations {
  quality: number; // 1-5
  communication: number; // 1-5
  responseTime: number; // 1-5
  value: number; // 1-5
  accuracy: number; // 1-5
}

export interface PortfolioReview {
  id: string;
  authorName: string;
  authorRole: string;
  rating: number; // 1-5
  comment: string;
  evaluations: ReviewEvaluations;
  likes: number;
  createdAt: string;
}

export interface HeroGalleryItem {
  id: string;
  title: string;
  category: string;
  url: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  enabled: boolean;
  featured: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublicPortfolioPayload {
  profile: ProfileData;
  categories: PortfolioCategory[];
  projects: PortfolioProject[];
  reviews: PortfolioReview[];
  heroGallery: HeroGalleryItem[];
}

export interface AdminAuthStatus {
  needsSetup: boolean;
  envConfigured: boolean;
  authenticated: boolean;
  email: string | null;
  configuredEmailHint: string | null;
}
