import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Persistent server-side storage paths.
// On Render, set DATA_DIR=/var/data and attach a persistent disk at /var/data.
const BUNDLED_DATA_DIR = path.resolve(__dirname, 'data');
const DATA_DIR = path.resolve(process.env.DATA_DIR || BUNDLED_DATA_DIR);
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_FILE = path.resolve(DATA_DIR, 'portfolio-store.json');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Seed a newly attached persistent disk with the portfolio data and uploaded images
// shipped in this deployment. Existing disk data is never overwritten.
if (DATA_DIR !== BUNDLED_DATA_DIR) {
  const bundledDb = path.join(BUNDLED_DATA_DIR, 'portfolio-store.json');
  if (!fs.existsSync(DB_FILE) && fs.existsSync(bundledDb)) {
    fs.copyFileSync(bundledDb, DB_FILE);
  }
  const bundledUploads = path.join(BUNDLED_DATA_DIR, 'uploads');
  if (fs.existsSync(bundledUploads)) {
    for (const entry of fs.readdirSync(bundledUploads, { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const source = path.join(bundledUploads, entry.name);
      const target = path.join(UPLOADS_DIR, entry.name);
      if (!fs.existsSync(target)) fs.copyFileSync(source, target);
    }
  }
}

// Session secret: env var or in-memory fallback (never written to disk)
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

interface StoredAdmin {
  email: string;
  passwordHash: string;
  salt: string;
  updatedAt: string;
}

interface StoredCategory {
  id: string;
  name: string;
  slug: string;
  filterGroup: string;
  createdAt: string;
}

interface StoredImage {
  id: string;
  url: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}

interface StoredProject {
  id: string;
  title: string;
  categoryId: string;
  categoryName: string;
  description: string;
  projectDate: string;
  projectUrl: string;
  images: StoredImage[];
  published: boolean;
  fitMode: 'contain' | 'cover';
  createdAt: string;
  updatedAt: string;
}

interface StoredProfile {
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
  socials: {
    instagram: string;
    linkedin: string;
    dribbble: string;
  };
  skills: Array<{
    id: 'photoshop' | 'illustrator';
    name: string;
    shortLabel: string;
    level: string;
  }>;
  timelineMode: 'experience' | 'learning';
  experiences: Array<{
    id: string;
    title: string;
    organization: string;
    duration: string;
    description: string;
  }>;
  learningJourney: Array<{
    id: string;
    title: string;
    organization: string;
    duration: string;
    description: string;
  }>;
  services: Array<{
    id: string;
    icon: 'brand' | 'social' | 'uiux' | 'print';
    title: string;
    description: string;
  }>;
}

interface StoredReviewEvaluations {
  quality: number;
  communication: number;
  responseTime: number;
  value: number;
  accuracy: number;
}

interface StoredReview {
  id: string;
  authorName: string;
  authorRole: string;
  rating: number;
  comment: string;
  evaluations: StoredReviewEvaluations;
  likes: number;
  createdAt: string;
}

interface StoredHeroGalleryItem {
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

interface PortfolioStore {
  version: number;
  tokenVersion: number;
  admin: StoredAdmin | null;
  categories: StoredCategory[];
  projects: StoredProject[];
  reviews: StoredReview[];
  heroGallery: StoredHeroGalleryItem[];
  profile: StoredProfile;
}

const DEFAULT_CATEGORIES: Array<{ name: string; filterGroup: string }> = [
  { name: 'YouTube Thumbnail Design', filterGroup: 'Thumbnails' },
  { name: 'Poster Design', filterGroup: 'Posters' },
  { name: 'Logo Design', filterGroup: 'Logos' },
  { name: 'Branding Design', filterGroup: 'Branding' },
  { name: 'Social Media Design', filterGroup: 'Social Media' },
  { name: 'Instagram Carousel', filterGroup: 'Social Media' },
  { name: 'Banner Design', filterGroup: 'Banners' },
  { name: 'Visiting Card Design', filterGroup: 'Print Design' },
  { name: 'Advertisement Design', filterGroup: 'Social Media' },
  { name: 'Other Designs', filterGroup: 'Other' },
];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'category';
}

function createInitialStore(): PortfolioStore {
  const now = new Date().toISOString();
  return {
    version: 1,
    tokenVersion: 1,
    admin: null,
    categories: DEFAULT_CATEGORIES.map((cat) => ({
      id: `cat-${slugify(cat.name)}`,
      name: cat.name,
      slug: slugify(cat.name),
      filterGroup: cat.filterGroup,
      createdAt: now,
    })),
    projects: [],
    reviews: [],
    heroGallery: [],
    profile: {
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
    },
  };
}

let storeWriteChain = Promise.resolve();

function loadStore(): PortfolioStore {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const initial = createInitialStore();
      saveStoreSync(initial);
      return initial;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<PortfolioStore>;
    const fallback = createInitialStore();
    const parsedProjects = Array.isArray(parsed.projects) ? parsed.projects : [];
    const now = new Date().toISOString();
    let heroGallery: StoredHeroGalleryItem[] = Array.isArray(parsed.heroGallery)
      ? parsed.heroGallery
      : [];

    // Seed initial hero gallery from the user's real existing published project images on first upgrade
    if (!Array.isArray(parsed.heroGallery) && parsedProjects.length > 0) {
      let orderIdx = 0;
      heroGallery = parsedProjects
        .filter((p) => p.published && Array.isArray(p.images) && p.images.length > 0)
        .map((p) => {
          const img = p.images[0];
          const item: StoredHeroGalleryItem = {
            id: `hero-${slugify(p.title).slice(0, 28)}-${orderIdx + 1}`,
            title: p.title,
            category: p.categoryName,
            url: img.url,
            filename: img.filename,
            originalName: img.originalName,
            mimeType: img.mimeType,
            size: img.size,
            enabled: true,
            featured: orderIdx === 0,
            order: orderIdx,
            createdAt: p.createdAt || now,
            updatedAt: now,
          };
          orderIdx += 1;
          return item;
        });
    }

    const hydrated: PortfolioStore = {
      version: parsed.version ?? 1,
      tokenVersion: typeof parsed.tokenVersion === 'number' ? parsed.tokenVersion : 1,
      admin: parsed.admin ?? null,
      categories:
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : fallback.categories,
      projects: parsedProjects,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      heroGallery,
      profile: {
        ...fallback.profile,
        ...(parsed.profile ?? {}),
        socials: {
          ...fallback.profile.socials,
          ...(parsed.profile?.socials ?? {}),
        },
      },
    };
    if (!Array.isArray(parsed.heroGallery)) {
      saveStoreSync(hydrated);
    }
    return hydrated;
  } catch (err) {
    console.error('Failed to read portfolio store, creating fresh store:', err);
    const initial = createInitialStore();
    saveStoreSync(initial);
    return initial;
  }
}

function saveStoreSync(data: PortfolioStore): void {
  const tmpFile = `${DB_FILE}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

let store: PortfolioStore = loadStore();

function persistStore(): Promise<void> {
  const snapshot = JSON.stringify(store, null, 2);
  storeWriteChain = storeWriteChain.then(async () => {
    const tmpFile = `${DB_FILE}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    await fs.promises.writeFile(tmpFile, snapshot, 'utf-8');
    await fs.promises.rename(tmpFile, DB_FILE);
  });
  return storeWriteChain;
}

// Security helpers
function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

function verifyPasswordTimingSafe(input: string, expectedHashHex: string, salt: string): boolean {
  const derived = crypto.scryptSync(input, salt, 64);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function verifyEnvPassword(input: string, envPass: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(envPass).digest();
  return crypto.timingSafeEqual(a, b);
}

function signToken(payload: { sub: string; exp: number; v: number }): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): { sub: string; exp: number; v: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as {
      sub?: string;
      exp?: number;
      v?: number;
    };
    if (!parsed.sub || typeof parsed.exp !== 'number' || typeof parsed.v !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    if (parsed.v !== store.tokenVersion) return null;
    return { sub: parsed.sub, exp: parsed.exp, v: parsed.v };
  } catch {
    return null;
  }
}

function getEnvAdminConfig(): { envPassword: string; envEmail: string } {
  return {
    envPassword: (process.env.ADMIN_PASSWORD || '').trim(),
    envEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  };
}

function sanitizeSafeUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/uploads/')) return trimmed;
  const candidate =
    trimmed.startsWith('http://') || trimmed.startsWith('https://')
      ? trimmed
      : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, maxLen);
}

// Strict magic-byte validation for JPG / PNG / WEBP
function detectImageType(buffer: Buffer): { ext: string; mime: string } | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  // WEBP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

function safeUnlinkUpload(filename: string): void {
  if (!filename || !/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(filename)) return;
  // Never delete a file that is still referenced by another project, hero gallery item, or profile photo
  const usedInProjects = store.projects.some((p) =>
    p.images.some((img) => img.filename === filename)
  );
  const usedInHero = store.heroGallery.some((item) => item.filename === filename);
  const usedAsProfile = store.profile.profilePhoto === `/uploads/${filename}`;
  if (usedInProjects || usedInHero || usedAsProfile) return;

  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) return;
  if (fs.existsSync(resolved)) {
    try {
      fs.unlinkSync(resolved);
    } catch {
      // Ignore cleanup errors
    }
  }
}

function getSortedHeroGallery(): StoredHeroGalleryItem[] {
  return [...store.heroGallery].sort((a, b) => a.order - b.order);
}

function normalizeHeroGalleryOrder(): void {
  const sorted = getSortedHeroGallery();
  sorted.forEach((item, idx) => {
    item.order = idx;
  });
  store.heroGallery = sorted;
}

async function saveValidatedImage(file: Express.Multer.File): Promise<StoredImage> {
  const detected = detectImageType(file.buffer);
  if (!detected) {
    throw new Error(`"${file.originalname}" is not a valid JPG, PNG, or WEBP image.`);
  }
  const id = `img-${crypto.randomUUID()}`;
  const filename = `${id}.${detected.ext}`;
  const targetPath = path.resolve(UPLOADS_DIR, filename);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid upload target path.');
  }
  await fs.promises.writeFile(targetPath, file.buffer);
  return {
    id,
    url: `/uploads/${filename}`,
    filename,
    originalName: path.basename(file.originalname).slice(0, 120),
    mimeType: detected.mime,
    size: file.size,
    uploadedAt: new Date().toISOString(),
  };
}

// Simple rate limiter for login attempts
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 12) return false;
  entry.count += 1;
  return true;
}

const reviewAttempts = new Map<string, { count: number; resetAt: number }>();
function checkReviewRateLimit(ip: string, maxAttempts: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = reviewAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    reviewAttempts.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxAttempts) return false;
  entry.count += 1;
  return true;
}

function clampRating(raw: unknown, fallback: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(1, Math.min(5, Math.round(num)));
}

// Configure Multer for memory-buffered multi-image validation (JPG, JPEG, PNG, WEBP)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB per image
    files: 20, // up to 20 images per upload request
  },
  fileFilter: (_req, file, cb) => {
    const allowedMimes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
    if (!allowedMimes.has(file.mimetype.toLowerCase())) {
      cb(new Error('Only JPG, JPEG, PNG, and WEBP image files are supported.'));
      return;
    }
    cb(null, true);
  },
});

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

// Serve uploaded images safely with path confinement & nosniff
app.get('/uploads/:filename', (req, res) => {
  const raw = String(req.params.filename || '');
  if (!/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(raw)) {
    res.status(404).end();
    return;
  }
  const resolved = path.resolve(UPLOADS_DIR, raw);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).end();
    return;
  }
  const ext = path.extname(raw).toLowerCase();
  const contentType =
    ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=86400, must-revalidate');
  res.setHeader('Content-Type', contentType);
  res.sendFile(resolved);
});

// Auth middleware for protected /api/admin/* endpoints
interface AuthedRequest extends Request {
  adminEmail?: string;
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  req.adminEmail = payload.sub;
  next();
}

// ---------- PUBLIC ENDPOINTS ----------

app.get('/api/portfolio/public', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  const publishedProjects = store.projects
    .filter((p) => p.published)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const reviews = [...store.reviews].sort(
    (a, b) => b.likes - a.likes || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const heroGallery = getSortedHeroGallery().filter((item) => item.enabled);

  res.json({
    profile: store.profile,
    categories: store.categories,
    projects: publishedProjects,
    reviews,
    heroGallery,
  });
});

// Public review submission (rate-limited, validated plain text only)
app.post('/api/reviews', async (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkReviewRateLimit(`post:${ip}`, 8, 10 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many reviews submitted recently. Please try again later.' });
    return;
  }

  if (store.reviews.length >= 500) {
    res.status(429).json({ error: 'Review storage limit reached.' });
    return;
  }

  const authorName = sanitizeText(req.body?.authorName, 60);
  const authorRole = sanitizeText(req.body?.authorRole, 60);
  const comment = sanitizeText(req.body?.comment, 1000);
  const rawRating = Number(req.body?.rating);

  if (!authorName || authorName.length < 2) {
    res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
    return;
  }
  if (!Number.isFinite(rawRating) || rawRating < 1 || rawRating > 5) {
    res.status(400).json({ error: 'Please select a star rating between 1 and 5.' });
    return;
  }
  if (!comment || comment.length < 5) {
    res.status(400).json({ error: 'Please write a short review (at least 5 characters).' });
    return;
  }

  const rating = clampRating(rawRating, 5);
  const rawEval = (req.body?.evaluations ?? {}) as Partial<StoredReviewEvaluations>;

  const review: StoredReview = {
    id: `rev-${crypto.randomUUID()}`,
    authorName,
    authorRole,
    rating,
    comment,
    evaluations: {
      quality: clampRating(rawEval.quality, rating),
      communication: clampRating(rawEval.communication, rating),
      responseTime: clampRating(rawEval.responseTime, rating),
      value: clampRating(rawEval.value, rating),
      accuracy: clampRating(rawEval.accuracy, rating),
    },
    likes: 0,
    createdAt: new Date().toISOString(),
  };

  store.reviews.unshift(review);
  await persistStore();
  res.status(201).json({ review });
});

// Public review like toggle (rate-limited, non-negative count)
app.post('/api/reviews/:id/like', async (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkReviewRateLimit(`like:${ip}`, 60, 5 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many requests. Please slow down.' });
    return;
  }

  const id = String(req.params.id || '');
  const review = store.reviews.find((r) => r.id === id);
  if (!review) {
    res.status(404).json({ error: 'Review not found.' });
    return;
  }

  const action = req.body?.action === 'unlike' ? 'unlike' : 'like';
  review.likes = action === 'unlike' ? Math.max(0, review.likes - 1) : review.likes + 1;
  await persistStore();
  res.json({ review });
});

// ---------- AUTH ENDPOINTS ----------

app.get('/api/admin/auth-status', (req, res) => {
  const { envPassword, envEmail } = getEnvAdminConfig();
  const envConfigured = Boolean(envPassword);
  const needsSetup = !envConfigured && !store.admin;

  let authenticated = false;
  let email: string | null = null;
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const payload = verifyToken(authHeader.slice(7).trim());
    if (payload) {
      authenticated = true;
      email = payload.sub;
    }
  }

  res.json({
    needsSetup,
    envConfigured,
    authenticated,
    email,
    configuredEmailHint: envEmail || store.admin?.email || null,
  });
});

// One-time first-run admin setup (locks permanently once claimed or when ADMIN_PASSWORD env is set)
app.post('/api/admin/setup', async (req, res) => {
  const { envPassword } = getEnvAdminConfig();
  if (envPassword || store.admin) {
    res.status(409).json({
      error: 'Admin credentials are already configured. Please use the login form.',
    });
    return;
  }

  const email = sanitizeText(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid admin email address.' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }

  const { hash, salt } = hashPassword(password);
  store.admin = {
    email,
    passwordHash: hash,
    salt,
    updatedAt: new Date().toISOString(),
  };
  await persistStore();

  const token = signToken({
    sub: email,
    exp: Date.now() + SESSION_TTL_MS,
    v: store.tokenVersion,
  });
  res.status(201).json({ token, email });
});

app.post('/api/admin/login', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkLoginRateLimit(ip)) {
    res.status(429).json({ error: 'Too many login attempts. Please wait a few minutes.' });
    return;
  }

  const email = sanitizeText(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!password) {
    res.status(400).json({ error: 'Please enter your admin password.' });
    return;
  }

  const { envPassword, envEmail } = getEnvAdminConfig();

  // Environment password always overrides any claimed fallback hash
  if (envPassword) {
    if (envEmail && email && email !== envEmail) {
      res.status(401).json({ error: 'Invalid admin credentials.' });
      return;
    }
    if (!verifyEnvPassword(password, envPassword)) {
      res.status(401).json({ error: 'Invalid admin credentials.' });
      return;
    }
    const adminSubject = envEmail || email || 'admin';
    const token = signToken({
      sub: adminSubject,
      exp: Date.now() + SESSION_TTL_MS,
      v: store.tokenVersion,
    });
    res.json({ token, email: adminSubject });
    return;
  }

  if (!store.admin) {
    res.status(400).json({ error: 'Admin account has not been set up yet.' });
    return;
  }

  if (email && email !== store.admin.email) {
    res.status(401).json({ error: 'Invalid admin credentials.' });
    return;
  }

  if (!verifyPasswordTimingSafe(password, store.admin.passwordHash, store.admin.salt)) {
    res.status(401).json({ error: 'Invalid admin credentials.' });
    return;
  }

  const token = signToken({
    sub: store.admin.email,
    exp: Date.now() + SESSION_TTL_MS,
    v: store.tokenVersion,
  });
  res.json({ token, email: store.admin.email });
});

app.post('/api/admin/logout', requireAdmin, async (_req, res) => {
  store.tokenVersion += 1;
  await persistStore();
  res.json({ ok: true });
});

// ---------- PROTECTED ADMIN DATA ENDPOINTS ----------

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const sorted = [...store.projects].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  res.json({
    profile: store.profile,
    categories: store.categories,
    projects: sorted,
    reviews: [...store.reviews].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
    heroGallery: getSortedHeroGallery(),
  });
});

// ---------- HERO GALLERY MANAGEMENT (ADMIN PROTECTED) ----------

app.post(
  '/api/admin/hero-gallery',
  requireAdmin,
  upload.array('images', 20),
  async (req, res) => {
    const files = (req.files as Express.Multer.File[]) || [];
    if (files.length === 0) {
      res.status(400).json({ error: 'Please select at least one image to upload.' });
      return;
    }

    let metaList: Array<{ title?: string; category?: string }> = [];
    if (typeof req.body?.meta === 'string' && req.body.meta.trim()) {
      try {
        const parsed = JSON.parse(req.body.meta);
        if (Array.isArray(parsed)) metaList = parsed;
      } catch {
        // Ignore malformed optional metadata; fallback to filename
      }
    }

    const savedImages: StoredImage[] = [];
    try {
      for (const file of files) {
        const saved = await saveValidatedImage(file);
        savedImages.push(saved);
      }
    } catch (err) {
      // Preserve previous gallery intact on any validation/upload failure
      savedImages.forEach((img) => safeUnlinkUpload(img.filename));
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to validate uploaded images.',
      });
      return;
    }

    const now = new Date().toISOString();
    const startOrder = store.heroGallery.length;
    const hasFeatured = store.heroGallery.some((i) => i.featured);

    const newItems: StoredHeroGalleryItem[] = savedImages.map((img, idx) => {
      const meta = metaList[idx] ?? {};
      const fallbackTitle = path
        .basename(img.originalName, path.extname(img.originalName))
        .replace(/[_-]+/g, ' ')
        .trim();
      return {
        id: `hero-${crypto.randomUUID()}`,
        title: sanitizeText(meta.title, 100) || fallbackTitle || `Showcase ${startOrder + idx + 1}`,
        category: sanitizeText(meta.category, 60) || 'Graphic Design',
        url: img.url,
        filename: img.filename,
        originalName: img.originalName,
        mimeType: img.mimeType,
        size: img.size,
        enabled: true,
        featured: !hasFeatured && idx === 0,
        order: startOrder + idx,
        createdAt: now,
        updatedAt: now,
      };
    });

    store.heroGallery.push(...newItems);
    normalizeHeroGalleryOrder();
    await persistStore();
    res.status(201).json({ items: newItems, heroGallery: getSortedHeroGallery() });
  }
);

app.put('/api/admin/hero-gallery/reorder', requireAdmin, async (req, res) => {
  const orderedIds = Array.isArray(req.body?.orderedIds)
    ? req.body.orderedIds.filter((id: unknown): id is string => typeof id === 'string')
    : [];

  if (orderedIds.length === 0) {
    res.status(400).json({ error: 'Ordered image IDs are required.' });
    return;
  }

  const byId = new Map(store.heroGallery.map((item) => [item.id, item]));
  const reordered: StoredHeroGalleryItem[] = [];
  const seen = new Set<string>();

  for (const id of orderedIds) {
    const found = byId.get(id);
    if (found && !seen.has(id)) {
      reordered.push(found);
      seen.add(id);
    }
  }
  // Keep any remaining items safely at the end
  for (const item of getSortedHeroGallery()) {
    if (!seen.has(item.id)) {
      reordered.push(item);
    }
  }

  const now = new Date().toISOString();
  reordered.forEach((item, idx) => {
    item.order = idx;
    item.updatedAt = now;
  });

  store.heroGallery = reordered;
  await persistStore();
  res.json({ heroGallery: getSortedHeroGallery() });
});

app.patch('/api/admin/hero-gallery/:id', requireAdmin, async (req, res) => {
  const id = String(req.params.id || '');
  const item = store.heroGallery.find((i) => i.id === id);
  if (!item) {
    res.status(404).json({ error: 'Hero gallery image not found.' });
    return;
  }

  if (typeof req.body?.title === 'string') {
    const clean = sanitizeText(req.body.title, 100);
    if (!clean) {
      res.status(400).json({ error: 'Title cannot be empty.' });
      return;
    }
    item.title = clean;
  }
  if (typeof req.body?.category === 'string') {
    item.category = sanitizeText(req.body.category, 60) || 'Graphic Design';
  }
  if (typeof req.body?.enabled === 'boolean') {
    item.enabled = req.body.enabled;
  }
  if (typeof req.body?.featured === 'boolean') {
    if (req.body.featured) {
      store.heroGallery.forEach((other) => {
        other.featured = other.id === item.id;
      });
    } else {
      item.featured = false;
    }
  }

  item.updatedAt = new Date().toISOString();
  await persistStore();
  res.json({ item, heroGallery: getSortedHeroGallery() });
});

app.post(
  '/api/admin/hero-gallery/:id/replace',
  requireAdmin,
  upload.single('image'),
  async (req, res) => {
    const id = String(req.params.id || '');
    const item = store.heroGallery.find((i) => i.id === id);
    if (!item) {
      res.status(404).json({ error: 'Hero gallery image not found.' });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Please select a replacement image.' });
      return;
    }

    let saved: StoredImage;
    try {
      saved = await saveValidatedImage(file);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Invalid replacement image.',
      });
      return;
    }

    const oldFilename = item.filename;
    item.url = saved.url;
    item.filename = saved.filename;
    item.originalName = saved.originalName;
    item.mimeType = saved.mimeType;
    item.size = saved.size;
    item.updatedAt = new Date().toISOString();

    await persistStore();
    safeUnlinkUpload(oldFilename);
    res.json({ item, heroGallery: getSortedHeroGallery() });
  }
);

app.delete('/api/admin/hero-gallery/:id', requireAdmin, async (req, res) => {
  const id = String(req.params.id || '');
  const idx = store.heroGallery.findIndex((i) => i.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Hero gallery image not found.' });
    return;
  }

  const [removed] = store.heroGallery.splice(idx, 1);
  normalizeHeroGalleryOrder();
  await persistStore();
  safeUnlinkUpload(removed.filename);
  res.json({ ok: true, id, heroGallery: getSortedHeroGallery() });
});

// Admin delete review moderation
app.delete('/api/admin/reviews/:id', requireAdmin, async (req, res) => {
  const id = String(req.params.id || '');
  const idx = store.reviews.findIndex((r) => r.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Review not found.' });
    return;
  }
  store.reviews.splice(idx, 1);
  await persistStore();
  res.json({ ok: true, id });
});

// Categories management
app.post('/api/admin/categories', requireAdmin, async (req, res) => {
  const name = sanitizeText(req.body?.name, 60);
  const filterGroup = sanitizeText(req.body?.filterGroup, 30) || 'Other';

  if (!name) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  const slug = slugify(name);
  const exists = store.categories.some(
    (c) => c.slug === slug || c.name.toLowerCase() === name.toLowerCase()
  );
  if (exists) {
    res.status(409).json({ error: 'A category with this name already exists.' });
    return;
  }

  const newCategory: StoredCategory = {
    id: `cat-${slug}-${crypto.randomBytes(2).toString('hex')}`,
    name,
    slug,
    filterGroup,
    createdAt: new Date().toISOString(),
  };
  store.categories.push(newCategory);
  await persistStore();
  res.status(201).json({ category: newCategory });
});

app.delete('/api/admin/categories/:id', requireAdmin, async (req, res) => {
  const categoryId = String(req.params.id || '');
  const index = store.categories.findIndex((c) => c.id === categoryId);
  if (index === -1) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }
  const used = store.projects.some((p) => p.categoryId === categoryId);
  if (used) {
    res.status(409).json({
      error: 'Cannot delete a category that is currently used by existing projects. Move those projects first.',
    });
    return;
  }
  store.categories.splice(index, 1);
  await persistStore();
  res.json({ ok: true });
});

// Create new project with multiple uploaded images
app.post('/api/admin/projects', requireAdmin, upload.array('images', 20), async (req, res) => {
  const title = sanitizeText(req.body?.title, 120);
  const categoryId = sanitizeText(req.body?.categoryId, 120);
  const description = sanitizeText(req.body?.description, 2500);
  const projectDate =
    sanitizeText(req.body?.projectDate, 30) || new Date().toISOString().slice(0, 10);
  const projectUrl = sanitizeSafeUrl(req.body?.projectUrl);
  const published = req.body?.published !== 'false' && req.body?.published !== false;
  const fitMode = req.body?.fitMode === 'cover' ? 'cover' : 'contain';

  if (!title) {
    res.status(400).json({ error: 'Project title is required.' });
    return;
  }
  const category = store.categories.find((c) => c.id === categoryId);
  if (!category) {
    res.status(400).json({ error: 'Please select a valid project category.' });
    return;
  }

  const files = (req.files as Express.Multer.File[]) || [];
  if (files.length === 0) {
    res.status(400).json({ error: 'Please upload at least one project image.' });
    return;
  }

  const savedImages: StoredImage[] = [];
  try {
    for (const file of files) {
      const img = await saveValidatedImage(file);
      savedImages.push(img);
    }
  } catch (err) {
    savedImages.forEach((img) => safeUnlinkUpload(img.filename));
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Failed to validate uploaded images.',
    });
    return;
  }

  const now = new Date().toISOString();
  const project: StoredProject = {
    id: `proj-${crypto.randomUUID()}`,
    title,
    categoryId: category.id,
    categoryName: category.name,
    description,
    projectDate,
    projectUrl,
    images: savedImages,
    published,
    fitMode,
    createdAt: now,
    updatedAt: now,
  };

  store.projects.unshift(project);
  await persistStore();
  res.status(201).json({ project });
});

// Update existing project metadata
app.patch('/api/admin/projects/:id', requireAdmin, async (req, res) => {
  const id = String(req.params.id || '');
  const project = store.projects.find((p) => p.id === id);
  if (!project) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }

  if (typeof req.body?.title === 'string') {
    const clean = sanitizeText(req.body.title, 120);
    if (!clean) {
      res.status(400).json({ error: 'Project title cannot be empty.' });
      return;
    }
    project.title = clean;
  }

  if (typeof req.body?.categoryId === 'string') {
    const category = store.categories.find((c) => c.id === req.body.categoryId);
    if (!category) {
      res.status(400).json({ error: 'Selected category does not exist.' });
      return;
    }
    project.categoryId = category.id;
    project.categoryName = category.name;
  }

  if (typeof req.body?.description === 'string') {
    project.description = sanitizeText(req.body.description, 2500);
  }
  if (typeof req.body?.projectDate === 'string') {
    project.projectDate = sanitizeText(req.body.projectDate, 30);
  }
  if (typeof req.body?.projectUrl === 'string') {
    project.projectUrl = sanitizeSafeUrl(req.body.projectUrl);
  }
  if (typeof req.body?.published === 'boolean') {
    project.published = req.body.published;
  }
  if (req.body?.fitMode === 'cover' || req.body?.fitMode === 'contain') {
    project.fitMode = req.body.fitMode;
  }

  project.updatedAt = new Date().toISOString();
  await persistStore();
  res.json({ project });
});

// Add more images (or replace all images) for an existing project
app.post(
  '/api/admin/projects/:id/images',
  requireAdmin,
  upload.array('images', 20),
  async (req, res) => {
    const id = String(req.params.id || '');
    const project = store.projects.find((p) => p.id === id);
    if (!project) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    const files = (req.files as Express.Multer.File[]) || [];
    if (files.length === 0) {
      res.status(400).json({ error: 'Please select at least one image to upload.' });
      return;
    }

    const replaceAll = req.body?.replace === 'true' || req.body?.replace === true;
    const savedImages: StoredImage[] = [];

    try {
      for (const file of files) {
        const img = await saveValidatedImage(file);
        savedImages.push(img);
      }
    } catch (err) {
      savedImages.forEach((img) => safeUnlinkUpload(img.filename));
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Invalid image file.',
      });
      return;
    }

    if (replaceAll) {
      const oldFiles = project.images.map((i) => i.filename);
      project.images = savedImages;
      oldFiles.forEach((f) => safeUnlinkUpload(f));
    } else {
      project.images.push(...savedImages);
    }

    project.updatedAt = new Date().toISOString();
    await persistStore();
    res.json({ project });
  }
);

// Remove a single image from a project
app.delete('/api/admin/projects/:id/images/:imageId', requireAdmin, async (req, res) => {
  const id = String(req.params.id || '');
  const imageId = String(req.params.imageId || '');
  const project = store.projects.find((p) => p.id === id);
  if (!project) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }

  const imgIdx = project.images.findIndex((i) => i.id === imageId);
  if (imgIdx === -1) {
    res.status(404).json({ error: 'Image not found in project.' });
    return;
  }

  const [removed] = project.images.splice(imgIdx, 1);
  safeUnlinkUpload(removed.filename);
  project.updatedAt = new Date().toISOString();
  await persistStore();
  res.json({ project });
});

// Delete entire project + its stored image files
app.delete('/api/admin/projects/:id', requireAdmin, async (req, res) => {
  const id = String(req.params.id || '');
  const idx = store.projects.findIndex((p) => p.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }

  const [deleted] = store.projects.splice(idx, 1);
  deleted.images.forEach((img) => safeUnlinkUpload(img.filename));
  await persistStore();
  res.json({ ok: true, id });
});

// Update public profile metadata (keeps design details synced to server)
app.put('/api/admin/profile', requireAdmin, async (req, res) => {
  const incoming = req.body as Partial<StoredProfile>;
  if (!incoming || typeof incoming !== 'object') {
    res.status(400).json({ error: 'Invalid profile payload.' });
    return;
  }

  store.profile = {
    ...store.profile,
    fullName: sanitizeText(incoming.fullName ?? store.profile.fullName, 80) || '[Your Full Name]',
    professionalTitle:
      sanitizeText(incoming.professionalTitle ?? store.profile.professionalTitle, 60) ||
      'Graphic Designer',
    shortTagline: sanitizeText(incoming.shortTagline ?? store.profile.shortTagline, 120),
    portfolioYear: sanitizeText(incoming.portfolioYear ?? store.profile.portfolioYear, 10) || '2026',
    heroIntro: sanitizeText(incoming.heroIntro ?? store.profile.heroIntro, 300),
    profilePhoto:
      incoming.profilePhoto === ''
        ? ''
        : sanitizeSafeUrl(incoming.profilePhoto ?? store.profile.profilePhoto) ||
          store.profile.profilePhoto,
    aboutMe: sanitizeText(incoming.aboutMe ?? store.profile.aboutMe, 1200),
    handwrittenTagline: sanitizeText(
      incoming.handwrittenTagline ?? store.profile.handwrittenTagline,
      100
    ),
    location: sanitizeText(incoming.location ?? store.profile.location, 100),
    email: sanitizeText(incoming.email ?? store.profile.email, 140),
    phone: sanitizeText(incoming.phone ?? store.profile.phone, 40),
    socials: {
      instagram: sanitizeSafeUrl(incoming.socials?.instagram ?? store.profile.socials.instagram),
      linkedin: sanitizeSafeUrl(incoming.socials?.linkedin ?? store.profile.socials.linkedin),
      dribbble: sanitizeSafeUrl(incoming.socials?.dribbble ?? store.profile.socials.dribbble),
    },
    skills: Array.isArray(incoming.skills)
      ? incoming.skills.slice(0, 6).map((s) => ({
          id: s.id === 'illustrator' ? 'illustrator' : 'photoshop',
          name: sanitizeText(s.name, 40),
          shortLabel: sanitizeText(s.shortLabel, 10),
          level: sanitizeText(s.level, 30),
        }))
      : store.profile.skills,
    timelineMode:
      incoming.timelineMode === 'learning' ? 'learning' : 'experience',
    experiences: Array.isArray(incoming.experiences)
      ? incoming.experiences.slice(0, 12).map((e) => ({
          id: sanitizeText(e.id, 60) || `exp-${crypto.randomUUID()}`,
          title: sanitizeText(e.title, 100),
          organization: sanitizeText(e.organization, 100),
          duration: sanitizeText(e.duration, 60),
          description: sanitizeText(e.description, 500),
        }))
      : store.profile.experiences,
    learningJourney: Array.isArray(incoming.learningJourney)
      ? incoming.learningJourney.slice(0, 12).map((e) => ({
          id: sanitizeText(e.id, 60) || `learn-${crypto.randomUUID()}`,
          title: sanitizeText(e.title, 100),
          organization: sanitizeText(e.organization, 100),
          duration: sanitizeText(e.duration, 60),
          description: sanitizeText(e.description, 500),
        }))
      : store.profile.learningJourney,
    services: Array.isArray(incoming.services)
      ? incoming.services.slice(0, 6).map((s) => ({
          id: sanitizeText(s.id, 60) || `srv-${crypto.randomUUID()}`,
          icon: s.icon === 'brand' || s.icon === 'uiux' || s.icon === 'print' ? s.icon : 'social',
          title: sanitizeText(s.title, 80),
          description: sanitizeText(s.description, 320),
        }))
      : store.profile.services,
  };

  await persistStore();
  res.json({ profile: store.profile });
});

app.post(
  '/api/admin/profile-photo',
  requireAdmin,
  upload.single('photo'),
  async (req, res) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Please select a profile image.' });
      return;
    }
    try {
      const saved = await saveValidatedImage(file);
      if (store.profile.profilePhoto.startsWith('/uploads/')) {
        safeUnlinkUpload(path.basename(store.profile.profilePhoto));
      }
      store.profile.profilePhoto = saved.url;
      await persistStore();
      res.json({ profilePhoto: saved.url });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Invalid profile image.',
      });
    }
  }
);

// Error handler for Multer & API routes
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  if (req.path.startsWith('/api/')) {
    if (err instanceof multer.MulterError) {
      const msg =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Each image must be 10 MB or smaller.'
          : err.code === 'LIMIT_FILE_COUNT'
            ? 'You can upload up to 20 images at once.'
            : err.message;
      res.status(400).json({ error: msg });
      return;
    }
    res.status(400).json({ error: err.message || 'Request failed.' });
    return;
  }
  next(err);
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
        res.status(404).end();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Portfolio server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
