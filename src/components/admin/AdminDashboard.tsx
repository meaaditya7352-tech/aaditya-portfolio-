import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  FolderPlus,
  Images,
  LogOut,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  HeroGalleryItem,
  PortfolioCategory,
  PortfolioProject,
  PortfolioReview,
  ProfileData,
  TimelineEntry,
} from '../../types/portfolio';
import {
  PUBLIC_FILTER_GROUPS,
  SKILL_LEVEL_OPTIONS,
  formatProjectDate,
} from '../../data/defaultPortfolio';
import {
  createCategory,
  deleteAdminReview,
  deleteCategory,
  deleteProject,
  logoutAdmin,
  saveAdminProfile,
  updateProject,
  uploadAdminProfilePhoto,
} from '../../utils/api';
import { ProjectFormModal } from './ProjectFormModal';
import { HeroGalleryManager } from './HeroGalleryManager';

interface AdminDashboardProps {
  adminEmail: string;
  initialTab?: 'hero' | 'projects' | 'categories' | 'profile' | 'reviews';
  profile: ProfileData;
  categories: PortfolioCategory[];
  projects: PortfolioProject[];
  reviews: PortfolioReview[];
  heroGallery: HeroGalleryItem[];
  onDataChange: (next: {
    profile?: ProfileData;
    categories?: PortfolioCategory[];
    projects?: PortfolioProject[];
    reviews?: PortfolioReview[];
    heroGallery?: HeroGalleryItem[];
  }) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
  onBackToSite: () => void;
  onSignedOut: () => void;
}

type AdminTab = 'hero' | 'projects' | 'categories' | 'profile' | 'reviews';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  adminEmail,
  initialTab = 'projects',
  profile,
  categories,
  projects,
  reviews,
  heroGallery,
  onDataChange,
  onNotify,
  onBackToSite,
  onSignedOut,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCatId, setFilterCatId] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<PortfolioProject | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PortfolioProject | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Categories form
  const [newCatName, setNewCatName] = useState('');
  const [newCatGroup, setNewCatGroup] = useState('Other');
  const [addingCat, setAddingCat] = useState(false);

  // Profile editor draft
  const [profileDraft, setProfileDraft] = useState<ProfileData>(profile);
  const [savingProfile, setSavingProfile] = useState(false);
  const profilePhotoInputRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(() => {
    const publishedCount = projects.filter((p) => p.published).length;
    const totalImages = projects.reduce((sum, p) => sum + p.images.length, 0);
    return {
      total: projects.length,
      published: publishedCount,
      drafts: projects.length - publishedCount,
      images: totalImages,
    };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (filterCatId !== 'ALL' && p.categoryId !== filterCatId) return false;
      if (filterStatus === 'PUBLISHED' && !p.published) return false;
      if (filterStatus === 'DRAFT' && p.published) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.categoryName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [projects, filterCatId, filterStatus, searchQuery]);

  const handleSignOut = async () => {
    await logoutAdmin();
    onSignedOut();
  };

  const handleTogglePublish = async (project: PortfolioProject) => {
    try {
      const { project: updated } = await updateProject(project.id, {
        published: !project.published,
      });
      onDataChange({
        projects: projects.map((p) => (p.id === updated.id ? updated : p)),
      });
      onNotify(
        'success',
        updated.published
          ? `"${updated.title}" is now published on your portfolio.`
          : `"${updated.title}" moved to drafts.`
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleQuickCategoryChange = async (project: PortfolioProject, newCategoryId: string) => {
    try {
      const { project: updated } = await updateProject(project.id, {
        categoryId: newCategoryId,
      });
      onDataChange({
        projects: projects.map((p) => (p.id === updated.id ? updated : p)),
      });
      onNotify('success', `Moved "${updated.title}" to ${updated.categoryName}.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to change category.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProject(deleteTarget.id);
      onDataChange({
        projects: projects.filter((p) => p.id !== deleteTarget.id),
      });
      onNotify('success', `Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete project.');
    } finally {
      setDeleting(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setAddingCat(true);
    try {
      const { category } = await createCategory(newCatName.trim(), newCatGroup);
      onDataChange({ categories: [...categories, category] });
      setNewCatName('');
      onNotify('success', `Added category "${category.name}".`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not add category.');
    } finally {
      setAddingCat(false);
    }
  };

  const handleRemoveCategory = async (cat: PortfolioCategory) => {
    try {
      await deleteCategory(cat.id);
      onDataChange({ categories: categories.filter((c) => c.id !== cat.id) });
      onNotify('success', `Removed category "${cat.name}".`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not remove category.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { profile: saved } = await saveAdminProfile(profileDraft);
      setProfileDraft(saved);
      onDataChange({ profile: saved });
      onNotify('success', 'Portfolio profile saved.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUploadPhoto = async (file: File) => {
    try {
      const { profilePhoto } = await uploadAdminProfilePhoto(file);
      const updated = { ...profileDraft, profilePhoto };
      setProfileDraft(updated);
      onDataChange({ profile: updated });
      onNotify('success', 'Profile photo uploaded to server storage.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to upload profile photo.');
    }
  };

  const updateTimelineEntry = (
    mode: 'experience' | 'learning',
    id: string,
    patch: Partial<TimelineEntry>
  ) => {
    const key = mode === 'experience' ? 'experiences' : 'learningJourney';
    setProfileDraft((prev) => ({
      ...prev,
      [key]: prev[key].map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const addTimelineEntry = (mode: 'experience' | 'learning') => {
    const key = mode === 'experience' ? 'experiences' : 'learningJourney';
    setProfileDraft((prev) => ({
      ...prev,
      [key]: [
        ...prev[key],
        {
          id: `${mode}-${Date.now()}`,
          title: mode === 'experience' ? '[Job Title]' : '[Course / Milestone]',
          organization: mode === 'experience' ? '[Company Name]' : '[Institution]',
          duration: '[Start – End]',
          description: '[Add a concise description.]',
        },
      ],
    }));
  };

  const removeTimelineEntry = (mode: 'experience' | 'learning', id: string) => {
    const key = mode === 'experience' ? 'experiences' : 'learningJourney';
    setProfileDraft((prev) => ({
      ...prev,
      [key]: prev[key].filter((item) => item.id !== id),
    }));
  };

  const handleDeleteReview = async (review: PortfolioReview) => {
    try {
      await deleteAdminReview(review.id);
      onDataChange({ reviews: reviews.filter((r) => r.id !== review.id) });
      onNotify('success', `Deleted review from "${review.authorName}".`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not delete review.');
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FF] border border-[#082B55]/15 text-sm text-[#102D50] focus:outline-none focus:ring-2 focus:ring-[#064A91]';
  const labelClass = 'block text-xs font-semibold text-[#082B55] mb-1.5';

  return (
    <div className="min-h-screen bg-[#F5F9FF] text-[#102D50]">
      {/* Admin top bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#082B55]/10">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display text-lg font-extrabold text-[#082B55] whitespace-nowrap">
              Admin Dashboard
            </span>
            <span className="hidden sm:inline text-xs text-[#102D50]/55 truncate">
              · {adminEmail}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#DCEBFF] text-[#082B55] text-xs font-semibold hover:bg-[#c8e0ff] transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>View Portfolio</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#082B55]/18 text-[#082B55] text-xs font-semibold hover:bg-[#F5F9FF] transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1200px] mx-auto px-5 sm:px-8 py-8 space-y-8">
        {/* Tabs + primary action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex items-center flex-wrap p-1 rounded-full bg-white border border-[#082B55]/10 shadow-sm self-start">
            {(
              [
                { id: 'hero', label: `Hero Gallery (${heroGallery.length})` },
                { id: 'projects', label: 'Projects' },
                { id: 'categories', label: 'Categories' },
                { id: 'reviews', label: `Reviews (${reviews.length})` },
                { id: 'profile', label: 'Profile & Bio' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id === 'profile') setProfileDraft(profile);
                }}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-[#082B55] text-white'
                    : 'text-[#102D50]/75 hover:text-[#082B55]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'projects' && (
            <button
              type="button"
              onClick={() => {
                setEditingProject(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#082B55] text-white text-sm font-semibold hover:bg-[#064A91] shadow-[0_10px_24px_-10px_rgba(8,43,85,0.5)] transition-all whitespace-nowrap self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Project</span>
            </button>
          )}
        </div>

        {/* HERO GALLERY TAB */}
        {activeTab === 'hero' && (
          <HeroGalleryManager
            items={heroGallery}
            onChange={(next) => onDataChange({ heroGallery: next })}
            onNotify={onNotify}
          />
        )}

        {/* PROJECTS TAB */}
        {activeTab === 'projects' && (
          <div className="space-y-6">
            {/* Compact numeric summary */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Projects', value: stats.total },
                { label: 'Published', value: stats.published },
                { label: 'Drafts', value: stats.drafts },
                { label: 'Stored Images', value: stats.images },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl bg-white px-5 py-4 border border-[#082B55]/8 shadow-sm"
                >
                  <div className="text-xs font-medium text-[#102D50]/65">{stat.label}</div>
                  <div className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-[#082B55] tabular-nums">
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Search & filters */}
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#102D50]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search projects by title or category..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#082B55]/12 text-sm focus:outline-none focus:ring-2 focus:ring-[#064A91]"
                />
              </div>

              <select
                aria-label="Filter by category"
                value={filterCatId}
                onChange={(e) => setFilterCatId(e.target.value)}
                className="px-4 py-2.5 rounded-xl bg-white border border-[#082B55]/12 text-sm focus:outline-none focus:ring-2 focus:ring-[#064A91]"
              >
                <option value="ALL">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by publish status"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as 'ALL' | 'PUBLISHED' | 'DRAFT')}
                className="px-4 py-2.5 rounded-xl bg-white border border-[#082B55]/12 text-sm focus:outline-none focus:ring-2 focus:ring-[#064A91]"
              >
                <option value="ALL">All Statuses</option>
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Drafts</option>
              </select>
            </div>

            {/* Projects list */}
            {filteredProjects.length === 0 ? (
              <div className="rounded-[26px] bg-white border border-dashed border-[#75A9E8] p-12 text-center">
                <div className="w-14 h-14 rounded-2xl bg-[#DCEBFF] text-[#082B55] flex items-center justify-center mx-auto mb-4">
                  <Images className="w-7 h-7" />
                </div>
                <h2 className="font-display text-xl font-bold text-[#082B55]">
                  {projects.length === 0 ? 'No projects uploaded yet' : 'No matching projects'}
                </h2>
                <p className="mt-2 text-sm text-[#102D50]/70 max-w-md mx-auto">
                  {projects.length === 0
                    ? 'Click "Add New Project" to upload your first graphic design showcase with one or multiple images.'
                    : 'Try adjusting your search or category filter.'}
                </p>
                {projects.length === 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProject(null);
                      setFormOpen(true);
                    }}
                    className="mt-6 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#082B55] text-white text-sm font-semibold hover:bg-[#064A91]"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add New Project</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredProjects.map((project) => {
                  const cover = project.images[0]?.url;
                  return (
                    <article
                      key={project.id}
                      className="rounded-2xl bg-white p-3.5 border border-[#082B55]/8 shadow-[0_10px_28px_-18px_rgba(8,43,85,0.2)] flex flex-col"
                    >
                      <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#F0F6FF]">
                        {cover ? (
                          <img
                            src={cover}
                            alt={project.title}
                            className={`w-full h-full ${
                              project.fitMode === 'cover' ? 'object-cover' : 'object-contain p-1.5'
                            }`}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs font-medium text-[#102D50]/50">
                            No images
                          </div>
                        )}
                        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                              project.published
                                ? 'bg-[#082B55]/90 text-white'
                                : 'bg-white/95 text-[#102D50] border border-[#082B55]/15'
                            }`}
                          >
                            {project.published ? 'Published' : 'Draft'}
                          </span>
                          <span className="px-2 py-1 rounded-full bg-white/92 text-[#082B55] text-[11px] font-semibold tabular-nums">
                            {project.images.length} img
                          </span>
                        </div>
                      </div>

                      <div className="pt-3.5 px-1 flex-1 flex flex-col gap-3">
                        <div>
                          <h3 className="font-display text-base font-bold text-[#082B55] leading-snug">
                            {project.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-[#102D50]/60 tabular-nums">
                            {formatProjectDate(project.projectDate)}
                          </p>
                        </div>

                        {/* Quick inline category switcher */}
                        <select
                          aria-label={`Category for ${project.title}`}
                          value={project.categoryId}
                          onChange={(e) => handleQuickCategoryChange(project, e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#F5F9FF] border border-[#082B55]/12 text-xs font-medium text-[#102D50] focus:outline-none focus:ring-2 focus:ring-[#064A91]"
                        >
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>

                        <div className="pt-2.5 mt-auto border-t border-[#082B55]/8 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleTogglePublish(project)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#064A91] hover:text-[#082B55]"
                          >
                            {project.published ? (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                <span>Unpublish</span>
                              </>
                            ) : (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                <span>Publish</span>
                              </>
                            )}
                          </button>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProject(project);
                                setFormOpen(true);
                              }}
                              aria-label={`Edit ${project.title}`}
                              title="Edit project & manage images"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F5F9FF] text-[#082B55] hover:bg-[#DCEBFF] text-xs font-semibold"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(project)}
                              aria-label={`Delete ${project.title}`}
                              title="Delete project"
                              className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* CATEGORIES TAB */}
        {activeTab === 'categories' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleAddCategory}
              className="lg:col-span-5 rounded-2xl bg-white p-6 border border-[#082B55]/8 shadow-sm space-y-4"
            >
              <div className="flex items-center gap-2.5">
                <FolderPlus className="w-5 h-5 text-[#064A91]" />
                <h2 className="font-display text-lg font-bold text-[#082B55]">
                  Add New Category
                </h2>
              </div>

              <div>
                <label htmlFor="cat-name" className={labelClass}>
                  Category Name
                </label>
                <input
                  id="cat-name"
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="e.g. Packaging Design"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="cat-group" className={labelClass}>
                  Public Filter Group
                </label>
                <select
                  id="cat-group"
                  value={newCatGroup}
                  onChange={(e) => setNewCatGroup(e.target.value)}
                  className={inputClass}
                >
                  {PUBLIC_FILTER_GROUPS.filter((g) => g !== 'All').map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                  <option value="Other">Other</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={addingCat || !newCatName.trim()}
                className="w-full py-2.5 rounded-full bg-[#082B55] text-white text-sm font-semibold hover:bg-[#064A91] disabled:opacity-60 transition-colors"
              >
                {addingCat ? 'Adding...' : 'Create Category'}
              </button>
            </form>

            <div className="lg:col-span-7 rounded-2xl bg-white p-6 border border-[#082B55]/8 shadow-sm">
              <h2 className="font-display text-lg font-bold text-[#082B55] mb-4">
                All Categories ({categories.length})
              </h2>
              <ul className="divide-y divide-[#082B55]/8">
                {categories.map((cat) => {
                  const count = projects.filter((p) => p.categoryId === cat.id).length;
                  return (
                    <li
                      key={cat.id}
                      className="py-3.5 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-[#082B55] truncate">
                          {cat.name}
                        </div>
                        <div className="text-xs text-[#102D50]/60 mt-0.5">
                          Filter: {cat.filterGroup} · {count} {count === 1 ? 'project' : 'projects'}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={count > 0}
                        onClick={() => handleRemoveCategory(cat)}
                        title={
                          count > 0
                            ? 'Move projects out of this category before deleting'
                            : 'Delete category'
                        }
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}

        {/* PROFILE TAB */}
        {activeTab === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl bg-white p-6 sm:p-8 border border-[#082B55]/8 shadow-sm space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#082B55]/10 pb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#082B55]">
                  Portfolio Profile &amp; Content
                </h2>
                <p className="text-xs text-[#102D50]/65 mt-0.5">
                  Updates your public portfolio immediately and persists on the server.
                </p>
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-6 py-2.5 rounded-full bg-[#082B55] text-white text-sm font-semibold hover:bg-[#064A91] disabled:opacity-60"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </div>

            {/* Profile Photo Upload */}
            <div className="flex flex-wrap items-center gap-4 p-4 rounded-2xl bg-[#F5F9FF]">
              <div className="w-20 h-20 rounded-2xl overflow-hidden bg-[#DCEBFF] flex items-center justify-center text-xs font-bold text-[#082B55] shrink-0">
                {profileDraft.profilePhoto ? (
                  <img
                    src={profileDraft.profilePhoto}
                    alt="Profile preview"
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  'No Photo'
                )}
              </div>
              <div>
                <div className="font-display text-sm font-bold text-[#082B55]">Profile Photo</div>
                <p className="text-xs text-[#102D50]/65 mt-0.5">
                  Stored securely as JPG, PNG, or WEBP on the server.
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => profilePhotoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#082B55] text-white text-xs font-semibold hover:bg-[#064A91]"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Photo</span>
                  </button>
                  {profileDraft.profilePhoto && (
                    <button
                      type="button"
                      onClick={() => setProfileDraft((p) => ({ ...p, profilePhoto: '' }))}
                      className="px-3.5 py-1.5 rounded-full bg-white text-[#082B55] border border-[#082B55]/15 text-xs font-semibold hover:bg-[#DCEBFF]"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  ref={profilePhotoInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUploadPhoto(file);
                    e.target.value = '';
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className={labelClass}>Full Name</label>
                <input
                  type="text"
                  value={profileDraft.fullName}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, fullName: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Professional Title</label>
                <input
                  type="text"
                  value={profileDraft.professionalTitle}
                  onChange={(e) =>
                    setProfileDraft((p) => ({ ...p, professionalTitle: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Portfolio Year</label>
                <input
                  type="text"
                  value={profileDraft.portfolioYear}
                  onChange={(e) =>
                    setProfileDraft((p) => ({ ...p, portfolioYear: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Short Tagline</label>
                <input
                  type="text"
                  value={profileDraft.shortTagline}
                  onChange={(e) =>
                    setProfileDraft((p) => ({ ...p, shortTagline: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Location</label>
                <input
                  type="text"
                  value={profileDraft.location}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, location: e.target.value }))}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Hero Introduction</label>
                <textarea
                  rows={3}
                  value={profileDraft.heroIntro}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, heroIntro: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>About Me</label>
                <textarea
                  rows={3}
                  value={profileDraft.aboutMe}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, aboutMe: e.target.value }))}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className={labelClass}>Handwritten About Tagline</label>
                <input
                  type="text"
                  value={profileDraft.handwrittenTagline}
                  onChange={(e) =>
                    setProfileDraft((p) => ({ ...p, handwrittenTagline: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Email Address</label>
                <input
                  type="email"
                  value={profileDraft.email}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, email: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Phone Number</label>
                <input
                  type="text"
                  value={profileDraft.phone}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, phone: e.target.value }))}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[#082B55]/10">
              <h3 className="font-display text-sm font-bold text-[#082B55] mb-3">
                Social Links
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {(['instagram', 'linkedin', 'dribbble'] as const).map((key) => (
                  <div key={key}>
                    <label className={labelClass}>
                      {key.charAt(0).toUpperCase() + key.slice(1)} URL
                    </label>
                    <input
                      type="text"
                      value={profileDraft.socials[key]}
                      placeholder={`https://${key}.com/...`}
                      onChange={(e) =>
                        setProfileDraft((p) => ({
                          ...p,
                          socials: { ...p.socials, [key]: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[#082B55]/10">
              <h3 className="font-display text-sm font-bold text-[#082B55] mb-3">
                Skills Levels
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {profileDraft.skills.map((skill) => (
                  <div
                    key={skill.id}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F5F9FF]"
                  >
                    <span className="font-display text-sm font-bold text-[#082B55]">
                      {skill.name}
                    </span>
                    <select
                      aria-label={`${skill.name} level`}
                      value={skill.level}
                      onChange={(e) =>
                        setProfileDraft((p) => ({
                          ...p,
                          skills: p.skills.map((s) =>
                            s.id === skill.id ? { ...s, level: e.target.value } : s
                          ),
                        }))
                      }
                      className="px-3 py-1.5 rounded-lg bg-white border border-[#082B55]/15 text-xs font-medium"
                    >
                      {SKILL_LEVEL_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt === '[Set Skill Level]' ? 'Set Skill Level' : opt}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Experience / Learning Journey */}
            <div className="pt-4 border-t border-[#082B55]/10 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-sm font-bold text-[#082B55]">
                  Timeline Section
                </h3>
                <div className="inline-flex p-0.5 rounded-full bg-[#F5F9FF] border border-[#082B55]/12">
                  <button
                    type="button"
                    onClick={() => setProfileDraft((p) => ({ ...p, timelineMode: 'experience' }))}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${
                      profileDraft.timelineMode === 'experience'
                        ? 'bg-[#082B55] text-white'
                        : 'text-[#102D50]/75'
                    }`}
                  >
                    Experience
                  </button>
                  <button
                    type="button"
                    onClick={() => setProfileDraft((p) => ({ ...p, timelineMode: 'learning' }))}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${
                      profileDraft.timelineMode === 'learning'
                        ? 'bg-[#082B55] text-white'
                        : 'text-[#102D50]/75'
                    }`}
                  >
                    My Learning Journey
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {(profileDraft.timelineMode === 'experience'
                  ? profileDraft.experiences
                  : profileDraft.learningJourney
                ).map((entry) => (
                  <div
                    key={entry.id}
                    className="p-4 rounded-xl bg-[#F5F9FF] space-y-3"
                  >
                    <div className="flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => removeTimelineEntry(profileDraft.timelineMode, entry.id)}
                        className="text-xs font-semibold text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={entry.title}
                        onChange={(e) =>
                          updateTimelineEntry(profileDraft.timelineMode, entry.id, {
                            title: e.target.value,
                          })
                        }
                        placeholder="Title"
                        className="px-3 py-2 rounded-lg bg-white border border-[#082B55]/12 text-sm"
                      />
                      <input
                        type="text"
                        value={entry.organization}
                        onChange={(e) =>
                          updateTimelineEntry(profileDraft.timelineMode, entry.id, {
                            organization: e.target.value,
                          })
                        }
                        placeholder="Organization"
                        className="px-3 py-2 rounded-lg bg-white border border-[#082B55]/12 text-sm"
                      />
                      <input
                        type="text"
                        value={entry.duration}
                        onChange={(e) =>
                          updateTimelineEntry(profileDraft.timelineMode, entry.id, {
                            duration: e.target.value,
                          })
                        }
                        placeholder="Duration"
                        className="px-3 py-2 rounded-lg bg-white border border-[#082B55]/12 text-sm"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={entry.description}
                      onChange={(e) =>
                        updateTimelineEntry(profileDraft.timelineMode, entry.id, {
                          description: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#082B55]/12 text-sm"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => addTimelineEntry(profileDraft.timelineMode)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#064A91] hover:text-[#082B55]"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Timeline Entry</span>
                </button>
              </div>
            </div>

            {/* Services Editor */}
            <div className="pt-4 border-t border-[#082B55]/10 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#082B55]">
                Services Section
              </h3>
              {profileDraft.services.map((service) => (
                <div
                  key={service.id}
                  className="p-4 rounded-xl bg-[#F5F9FF] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#064A91]">Service</span>
                    {profileDraft.services.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setProfileDraft((p) => ({
                            ...p,
                            services: p.services.filter((s) => s.id !== service.id),
                          }))
                        }
                        className="text-xs font-semibold text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={service.title}
                    onChange={(e) =>
                      setProfileDraft((p) => ({
                        ...p,
                        services: p.services.map((s) =>
                          s.id === service.id ? { ...s, title: e.target.value } : s
                        ),
                      }))
                    }
                    placeholder="Service title"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#082B55]/12 text-sm"
                  />
                  <textarea
                    rows={2}
                    value={service.description}
                    onChange={(e) =>
                      setProfileDraft((p) => ({
                        ...p,
                        services: p.services.map((s) =>
                          s.id === service.id ? { ...s, description: e.target.value } : s
                        ),
                      }))
                    }
                    placeholder="Service description"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#082B55]/12 text-sm"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setProfileDraft((p) => ({
                    ...p,
                    services: [
                      ...p.services,
                      {
                        id: `srv-${Date.now()}`,
                        icon: 'social',
                        title: 'New Service',
                        description: 'Describe what you offer in this service.',
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#064A91] hover:text-[#082B55]"
              >
                <Plus className="w-4 h-4" />
                <span>Add Service</span>
              </button>
            </div>

            <div className="pt-4 border-t border-[#082B55]/10 flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-7 py-2.5 rounded-full bg-[#082B55] text-white text-sm font-semibold hover:bg-[#064A91] disabled:opacity-60"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        )}

        {/* REVIEWS TAB */}
        {activeTab === 'reviews' && (
          <div className="rounded-2xl bg-white p-6 sm:p-8 border border-[#082B55]/8 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#082B55]/10 pb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#082B55]">
                  Visitor Reviews ({reviews.length})
                </h2>
                <p className="text-xs text-[#102D50]/65 mt-0.5">
                  Reviews submitted from the public portfolio page appear here. Delete any spam or unwanted comments.
                </p>
              </div>
            </div>

            {reviews.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#102D50]/60">
                No visitor reviews have been submitted yet.
              </div>
            ) : (
              <ul className="divide-y divide-[#082B55]/8">
                {reviews.map((rev) => (
                  <li
                    key={rev.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-display font-bold text-[#082B55]">
                          {rev.authorName}
                        </span>
                        {rev.authorRole && (
                          <span className="text-xs text-[#102D50]/60">· {rev.authorRole}</span>
                        )}
                        <span className="text-xs font-semibold text-[#B45309] tabular-nums">
                          · {rev.rating}/5 Stars
                        </span>
                        <span className="text-xs text-[#102D50]/55 tabular-nums">
                          · {rev.likes} Likes
                        </span>
                      </div>
                      <p className="text-sm text-[#102D50]/80 whitespace-pre-line">{rev.comment}</p>
                      <div className="text-xs text-[#102D50]/50 tabular-nums">
                        {formatProjectDate(rev.createdAt)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteReview(rev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors shrink-0 self-start"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </main>

      {/* Add/Edit project modal */}
      <ProjectFormModal
        isOpen={formOpen}
        editingProject={editingProject}
        categories={categories}
        onClose={() => setFormOpen(false)}
        onCategoryCreated={(cat) => onDataChange({ categories: [...categories, cat] })}
        onSaved={(saved, isNew) => {
          const nextProjects = isNew
            ? [saved, ...projects]
            : projects.map((p) => (p.id === saved.id ? saved : p));
          onDataChange({ projects: nextProjects });
          onNotify(
            'success',
            isNew ? `Created "${saved.title}".` : `Saved updates to "${saved.title}".`
          );
        }}
      />

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#082B55]/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-confirm-title"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-[24px] bg-white p-6 sm:p-7 shadow-[0_28px_70px_-20px_rgba(8,43,85,0.45)]"
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              id="delete-confirm-title"
              className="font-display text-xl font-extrabold text-[#082B55]"
            >
              Delete Project?
            </h3>
            <p className="mt-2 text-sm text-[#102D50]/78 leading-relaxed">
              Are you sure you want to permanently delete{' '}
              <span className="font-semibold text-[#082B55]">"{deleteTarget.title}"</span>{' '}
              and all {deleteTarget.images.length} attached{' '}
              {deleteTarget.images.length === 1 ? 'image' : 'images'}? This cannot be undone.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-full border border-[#082B55]/20 text-sm font-semibold text-[#082B55] hover:bg-[#F5F9FF]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-full bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
