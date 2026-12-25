import { ProfileData } from '../types/portfolio';

export const SKILL_LEVEL_OPTIONS = [
  '[Set Skill Level]',
  'Beginner',
  'Intermediate',
  'Advanced',
  'Expert',
];

export const PUBLIC_FILTER_GROUPS = [
  'All',
  'Thumbnails',
  'Posters',
  'Logos',
  'Branding',
  'Social Media',
  'Banners',
  'Print Design',
];

export const DEFAULT_PROFILE_DATA: ProfileData = {
  fullName: 'Aditya Raj',
  professionalTitle: 'Graphic Designer',
  shortTagline: 'Turning Ideas Into Visual Experiences',
  portfolioYear: '2026',
  heroIntro:
    "Hello! I'm Aditya Raj, a creative graphic designer passionate about creating meaningful visual experiences.",
  profilePhoto: '/uploads/img-profile-aditya-raj.png',
  aboutMe:
    "I'm Aditya Raj, a passionate graphic designer who loves transforming ideas into meaningful visual experiences. I specialize in creating eye-catching YouTube thumbnails, creative posters, brand identities, and social media designs.\n\nI believe great design is not just about appearance; it's about communicating ideas, creating emotions, and making a lasting impression.\n\nMy goal is to combine creativity, strategy, and attention to detail to create designs that stand out.",
  handwrittenTagline: "Let's create something amazing!",
  location: 'Patna, India',
  email: 'adityagraphicdesigner707@gmail.com',
  phone: '+91 7352115767',
  socials: {
    instagram: '',
    linkedin: '',
    dribbble: '',
  },
  skills: [
    {
      id: 'photoshop',
      name: 'Adobe Photoshop',
      shortLabel: 'Ps',
      level: 'Expert',
    },
    {
      id: 'illustrator',
      name: 'Adobe Illustrator',
      shortLabel: 'Ai',
      level: 'Expert',
    },
  ],
  timelineMode: 'experience',
  experiences: [
    {
      id: 'exp-1',
      title: 'Experience more than 3 years in Photoshop and Illustrator',
      organization: 'Graphic Design',
      duration: '3+ Years',
      description:
        'Hands-on experience crafting high-impact YouTube thumbnails, posters, brand visuals, and social media designs using Adobe Photoshop and Adobe Illustrator.',
    },
  ],
  learningJourney: [
    {
      id: 'learn-1',
      title: '[Core Foundation or Course]',
      organization: '[Self-Study / Institution Name]',
      duration: '[Start Date – End Date]',
      description:
        '[Share what you studied—such as typography, color theory, composition, or visual design fundamentals.]',
    },
    {
      id: 'learn-2',
      title: '[Design Tools & Practice Projects]',
      organization: '[Personal Practice / Workshop]',
      duration: '[Start Date – End Date]',
      description:
        '[Document personal exercises, software milestones, or creative challenges you completed while building your craft.]',
    },
  ],
  services: [
    {
      id: 'srv-2',
      icon: 'social',
      title: 'Social Media Design',
      description:
        'Scroll-stopping posts, cohesive carousels, templates, and campaign graphics tailored for your audience.',
    },
  ],
};

export function isPlaceholderValue(value: string): boolean {
  const trimmed = value.trim();
  return !trimmed || (trimmed.startsWith('[') && trimmed.endsWith(']'));
}

export function normalizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/uploads/')) return trimmed;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function formatDisplayHandle(url: string, fallback: string): string {
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(normalizeUrl(trimmed));
    const path = parsed.pathname.replace(/^\/+|\/+$/g, '');
    if (parsed.hostname.includes('instagram.com') && path) {
      return `@${path.split('/')[0]}`;
    }
    if (parsed.hostname.includes('linkedin.com') && path) {
      const parts = path.split('/');
      return parts[parts.length - 1] || parsed.hostname.replace('www.', '');
    }
    if (parsed.hostname.includes('dribbble.com') && path) {
      return `dribbble.com/${path.split('/')[0]}`;
    }
    return `${parsed.hostname.replace('www.', '')}${path ? `/${path}` : ''}`;
  } catch {
    return trimmed;
  }
}

export function formatProjectDate(isoDate: string): string {
  if (!isoDate) return '';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });
}
