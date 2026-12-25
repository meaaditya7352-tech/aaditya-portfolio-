import {
  AdminAuthStatus,
  HeroGalleryItem,
  PortfolioCategory,
  PortfolioProject,
  PortfolioReview,
  ProfileData,
  PublicPortfolioPayload,
  ReviewEvaluations,
} from '../types/portfolio';

// Bearer token held strictly in JS memory — never written to localStorage or sessionStorage
let adminToken: string | null = null;

export function setAdminToken(token: string | null): void {
  adminToken = token;
}

export function getAdminToken(): string | null {
  return adminToken;
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  useAuth = false
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (useAuth && adminToken) {
    headers.set('Authorization', `Bearer ${adminToken}`);
  }
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  if (res.status === 401 && useAuth) {
    adminToken = null;
  }

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function fetchPublicPortfolio(): Promise<PublicPortfolioPayload> {
  return requestJson<PublicPortfolioPayload>('/api/portfolio/public', {
    cache: 'no-store',
  });
}

export function fetchAdminAuthStatus(): Promise<AdminAuthStatus> {
  return requestJson<AdminAuthStatus>('/api/admin/auth-status', {}, true);
}

export async function setupAdminAccount(
  email: string,
  password: string
): Promise<{ token: string; email: string }> {
  const res = await requestJson<{ token: string; email: string }>('/api/admin/setup', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setAdminToken(res.token);
  return res;
}

export async function loginAdmin(
  email: string,
  password: string
): Promise<{ token: string; email: string }> {
  const res = await requestJson<{ token: string; email: string }>('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setAdminToken(res.token);
  return res;
}

export async function logoutAdmin(): Promise<void> {
  try {
    await requestJson('/api/admin/logout', { method: 'POST' }, true);
  } finally {
    setAdminToken(null);
  }
}

export function fetchAdminOverview(): Promise<PublicPortfolioPayload> {
  return requestJson<PublicPortfolioPayload>('/api/admin/overview', {}, true);
}

export function createCategory(
  name: string,
  filterGroup: string
): Promise<{ category: PortfolioCategory }> {
  return requestJson<{ category: PortfolioCategory }>(
    '/api/admin/categories',
    {
      method: 'POST',
      body: JSON.stringify({ name, filterGroup }),
    },
    true
  );
}

export function deleteCategory(id: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(
    `/api/admin/categories/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    true
  );
}

export function createProject(formData: FormData): Promise<{ project: PortfolioProject }> {
  return requestJson<{ project: PortfolioProject }>(
    '/api/admin/projects',
    {
      method: 'POST',
      body: formData,
    },
    true
  );
}

export function updateProject(
  id: string,
  patch: Partial<{
    title: string;
    categoryId: string;
    description: string;
    projectDate: string;
    projectUrl: string;
    published: boolean;
    fitMode: 'contain' | 'cover';
  }>
): Promise<{ project: PortfolioProject }> {
  return requestJson<{ project: PortfolioProject }>(
    `/api/admin/projects/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(patch),
    },
    true
  );
}

export function uploadProjectImages(
  id: string,
  files: File[],
  replace = false
): Promise<{ project: PortfolioProject }> {
  const formData = new FormData();
  files.forEach((file) => formData.append('images', file));
  formData.append('replace', String(replace));
  return requestJson<{ project: PortfolioProject }>(
    `/api/admin/projects/${encodeURIComponent(id)}/images`,
    {
      method: 'POST',
      body: formData,
    },
    true
  );
}

export function deleteProjectImage(
  projectId: string,
  imageId: string
): Promise<{ project: PortfolioProject }> {
  return requestJson<{ project: PortfolioProject }>(
    `/api/admin/projects/${encodeURIComponent(projectId)}/images/${encodeURIComponent(imageId)}`,
    { method: 'DELETE' },
    true
  );
}

export function deleteProject(id: string): Promise<{ ok: boolean; id: string }> {
  return requestJson<{ ok: boolean; id: string }>(
    `/api/admin/projects/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    true
  );
}

export function saveAdminProfile(profile: ProfileData): Promise<{ profile: ProfileData }> {
  return requestJson<{ profile: ProfileData }>(
    '/api/admin/profile',
    {
      method: 'PUT',
      body: JSON.stringify(profile),
    },
    true
  );
}

export function uploadAdminProfilePhoto(file: File): Promise<{ profilePhoto: string }> {
  const formData = new FormData();
  formData.append('photo', file);
  return requestJson<{ profilePhoto: string }>(
    '/api/admin/profile-photo',
    {
      method: 'POST',
      body: formData,
    },
    true
  );
}

export function submitReview(payload: {
  authorName: string;
  authorRole?: string;
  rating: number;
  comment: string;
  evaluations?: Partial<ReviewEvaluations>;
}): Promise<{ review: PortfolioReview }> {
  return requestJson<{ review: PortfolioReview }>('/api/reviews', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function toggleReviewLike(
  id: string,
  action: 'like' | 'unlike'
): Promise<{ review: PortfolioReview }> {
  return requestJson<{ review: PortfolioReview }>(
    `/api/reviews/${encodeURIComponent(id)}/like`,
    {
      method: 'POST',
      body: JSON.stringify({ action }),
    }
  );
}

export function deleteAdminReview(id: string): Promise<{ ok: boolean; id: string }> {
  return requestJson<{ ok: boolean; id: string }>(
    `/api/admin/reviews/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    true
  );
}

export function uploadHeroGalleryImages(
  files: File[],
  meta: Array<{ title: string; category: string }> = []
): Promise<{ items: HeroGalleryItem[]; heroGallery: HeroGalleryItem[] }> {
  const formData = new FormData();
  files.forEach((file) => formData.append('images', file));
  if (meta.length > 0) {
    formData.append('meta', JSON.stringify(meta));
  }
  return requestJson<{ items: HeroGalleryItem[]; heroGallery: HeroGalleryItem[] }>(
    '/api/admin/hero-gallery',
    {
      method: 'POST',
      body: formData,
    },
    true
  );
}

export function updateHeroGalleryItem(
  id: string,
  patch: Partial<{
    title: string;
    category: string;
    enabled: boolean;
    featured: boolean;
  }>
): Promise<{ item: HeroGalleryItem; heroGallery: HeroGalleryItem[] }> {
  return requestJson<{ item: HeroGalleryItem; heroGallery: HeroGalleryItem[] }>(
    `/api/admin/hero-gallery/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(patch),
    },
    true
  );
}

export function replaceHeroGalleryImage(
  id: string,
  file: File
): Promise<{ item: HeroGalleryItem; heroGallery: HeroGalleryItem[] }> {
  const formData = new FormData();
  formData.append('image', file);
  return requestJson<{ item: HeroGalleryItem; heroGallery: HeroGalleryItem[] }>(
    `/api/admin/hero-gallery/${encodeURIComponent(id)}/replace`,
    {
      method: 'POST',
      body: formData,
    },
    true
  );
}

export function reorderHeroGallery(
  orderedIds: string[]
): Promise<{ heroGallery: HeroGalleryItem[] }> {
  return requestJson<{ heroGallery: HeroGalleryItem[] }>(
    '/api/admin/hero-gallery/reorder',
    {
      method: 'PUT',
      body: JSON.stringify({ orderedIds }),
    },
    true
  );
}

export function deleteHeroGalleryItem(
  id: string
): Promise<{ ok: boolean; id: string; heroGallery: HeroGalleryItem[] }> {
  return requestJson<{ ok: boolean; id: string; heroGallery: HeroGalleryItem[] }>(
    `/api/admin/hero-gallery/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    true
  );
}
