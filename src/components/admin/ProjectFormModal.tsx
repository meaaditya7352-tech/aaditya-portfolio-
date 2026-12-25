import React, { useEffect, useRef, useState } from 'react';
import {
  ImagePlus,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { PortfolioCategory, PortfolioProject } from '../../types/portfolio';
import { PUBLIC_FILTER_GROUPS } from '../../data/defaultPortfolio';
import {
  createCategory,
  createProject,
  deleteProjectImage,
  updateProject,
  uploadProjectImages,
} from '../../utils/api';

interface QueuedFile {
  id: string;
  file: File;
  previewUrl: string;
}

interface ProjectFormModalProps {
  isOpen: boolean;
  editingProject: PortfolioProject | null;
  categories: PortfolioCategory[];
  onClose: () => void;
  onCategoryCreated: (category: PortfolioCategory) => void;
  onSaved: (project: PortfolioProject, isNew: boolean) => void;
}

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_FILE_BYTES = 10 * 1024 * 1024;

export const ProjectFormModal: React.FC<ProjectFormModalProps> = ({
  isOpen,
  editingProject,
  categories,
  onClose,
  onCategoryCreated,
  onSaved,
}) => {
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [projectDate, setProjectDate] = useState('');
  const [projectUrl, setProjectUrl] = useState('');
  const [published, setPublished] = useState(true);
  const [fitMode, setFitMode] = useState<'contain' | 'cover'>('contain');
  const [replaceExisting, setReplaceExisting] = useState(false);

  const [existingImages, setExistingImages] = useState(editingProject?.images ?? []);
  const [queuedFiles, setQueuedFiles] = useState<QueuedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingImgId, setDeletingImgId] = useState<string | null>(null);
  const [error, setError] = useState('');

  // Quick inline category creator
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatGroup, setNewCatGroup] = useState('Other');
  const [creatingCat, setCreatingCat] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync form state whenever modal opens or target project changes
  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setReplaceExisting(false);
    setShowNewCat(false);
    setNewCatName('');

    if (editingProject) {
      setTitle(editingProject.title);
      setCategoryId(editingProject.categoryId);
      setDescription(editingProject.description);
      setProjectDate(editingProject.projectDate || new Date().toISOString().slice(0, 10));
      setProjectUrl(editingProject.projectUrl || '');
      setPublished(editingProject.published);
      setFitMode(editingProject.fitMode || 'contain');
      setExistingImages(editingProject.images);
    } else {
      setTitle('');
      setCategoryId(categories[0]?.id || '');
      setDescription('');
      setProjectDate(new Date().toISOString().slice(0, 10));
      setProjectUrl('');
      setPublished(true);
      setFitMode('contain');
      setExistingImages([]);
    }

    setQueuedFiles((prev) => {
      prev.forEach((q) => URL.revokeObjectURL(q.previewUrl));
      return [];
    });
  }, [isOpen, editingProject, categories]);

  // Cleanup preview object URLs on unmount
  useEffect(() => {
    return () => {
      queuedFiles.forEach((q) => URL.revokeObjectURL(q.previewUrl));
    };
  }, [queuedFiles]);

  if (!isOpen) return null;

  const appendFiles = (fileList: FileList | File[]) => {
    setError('');
    const incoming = Array.from(fileList);
    const rejected: string[] = [];
    const accepted: QueuedFile[] = [];

    for (const file of incoming) {
      if (!ACCEPTED_TYPES.has(file.type.toLowerCase())) {
        rejected.push(`${file.name} (unsupported format)`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        rejected.push(`${file.name} (exceeds 10 MB)`);
        continue;
      }
      accepted.push({
        id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (rejected.length > 0) {
      setError(
        `Skipped: ${rejected.join(', ')}. Supported formats: JPG, JPEG, PNG, WEBP (max 10 MB each).`
      );
    }
    if (accepted.length > 0) {
      setQueuedFiles((prev) => [...prev, ...accepted]);
    }
  };

  const removeQueuedFile = (id: string) => {
    setQueuedFiles((prev) => {
      const target = prev.find((q) => q.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((q) => q.id !== id);
    });
  };

  const handleDeleteExistingImage = async (imageId: string) => {
    if (!editingProject) return;
    setDeletingImgId(imageId);
    setError('');
    try {
      const res = await deleteProjectImage(editingProject.id, imageId);
      setExistingImages(res.project.images);
      onSaved(res.project, false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove image.');
    } finally {
      setDeletingImgId(null);
    }
  };

  const handleQuickCreateCategory = async () => {
    if (!newCatName.trim()) return;
    setCreatingCat(true);
    setError('');
    try {
      const { category } = await createCategory(newCatName.trim(), newCatGroup);
      onCategoryCreated(category);
      setCategoryId(category.id);
      setNewCatName('');
      setShowNewCat(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create category.');
    } finally {
      setCreatingCat(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Please enter a project title.');
      return;
    }
    if (!categoryId) {
      setError('Please choose a project category.');
      return;
    }
    if (!editingProject && queuedFiles.length === 0) {
      setError('Please upload at least one project image (JPG, JPEG, PNG, or WEBP).');
      return;
    }

    setSaving(true);
    try {
      if (!editingProject) {
        const formData = new FormData();
        formData.append('title', title.trim());
        formData.append('categoryId', categoryId);
        formData.append('description', description.trim());
        formData.append('projectDate', projectDate);
        formData.append('projectUrl', projectUrl.trim());
        formData.append('published', String(published));
        formData.append('fitMode', fitMode);
        queuedFiles.forEach((q) => formData.append('images', q.file));

        const { project } = await createProject(formData);
        onSaved(project, true);
        onClose();
      } else {
        const metaRes = await updateProject(editingProject.id, {
          title: title.trim(),
          categoryId,
          description: description.trim(),
          projectDate,
          projectUrl: projectUrl.trim(),
          published,
          fitMode,
        });

        let finalProject = metaRes.project;
        if (queuedFiles.length > 0) {
          const uploadRes = await uploadProjectImages(
            editingProject.id,
            queuedFiles.map((q) => q.file),
            replaceExisting
          );
          finalProject = uploadRes.project;
        }

        onSaved(finalProject, false);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-4 py-2.5 rounded-xl bg-[#F5F9FF] border border-[#082B55]/15 text-sm text-[#102D50] focus:outline-none focus:ring-2 focus:ring-[#064A91]';
  const labelClass = 'block text-xs font-semibold text-[#082B55] mb-1.5';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#082B55]/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-form-heading"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-[28px] bg-white shadow-[0_32px_80px_-20px_rgba(8,43,85,0.45)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 sm:px-8 py-5 border-b border-[#082B55]/10 flex items-center justify-between gap-4">
          <div>
            <h2
              id="project-form-heading"
              className="font-display text-2xl font-extrabold text-[#082B55]"
            >
              {editingProject ? 'Edit Project' : 'Add New Project'}
            </h2>
            <p className="text-xs text-[#102D50]/65 mt-0.5">
              Upload one or multiple images (JPG, JPEG, PNG, WEBP — max 10 MB each).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="w-9 h-9 rounded-full bg-[#F5F9FF] text-[#082B55] hover:bg-[#DCEBFF] flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto custom-scroll p-6 sm:p-8 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pf-title" className={labelClass}>
                Project Title *
              </label>
              <input
                id="pf-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Tech Channel Thumbnail Pack"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="pf-date" className={labelClass}>
                Project Date
              </label>
              <input
                id="pf-date"
                type="date"
                value={projectDate}
                onChange={(e) => setProjectDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {/* Category selector + quick add */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label htmlFor="pf-category" className="text-xs font-semibold text-[#082B55]">
                Project Category *
              </label>
              <button
                type="button"
                onClick={() => setShowNewCat((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#064A91] hover:text-[#082B55]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showNewCat ? 'Cancel' : 'New Category'}</span>
              </button>
            </div>
            <select
              id="pf-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              required
              className={inputClass}
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            {showNewCat && (
              <div className="mt-2.5 p-3.5 rounded-xl bg-[#EAF3FF] border border-[#75A9E8]/40 flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="New category name"
                  className="flex-1 px-3 py-2 rounded-lg bg-white border border-[#082B55]/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#064A91]"
                />
                <select
                  aria-label="Filter group"
                  value={newCatGroup}
                  onChange={(e) => setNewCatGroup(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-white border border-[#082B55]/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#064A91]"
                >
                  {PUBLIC_FILTER_GROUPS.filter((g) => g !== 'All').map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                  <option value="Other">Other</option>
                </select>
                <button
                  type="button"
                  disabled={creatingCat || !newCatName.trim()}
                  onClick={handleQuickCreateCategory}
                  className="px-4 py-2 rounded-lg bg-[#082B55] text-white text-xs font-semibold hover:bg-[#064A91] disabled:opacity-60 whitespace-nowrap"
                >
                  {creatingCat ? 'Adding...' : 'Add'}
                </button>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="pf-desc" className={labelClass}>
              Project Description
            </label>
            <textarea
              id="pf-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the design brief, visual style, tools used, and final deliverables..."
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="pf-url" className={labelClass}>
              Optional Project Link
            </label>
            <input
              id="pf-url"
              type="text"
              value={projectUrl}
              onChange={(e) => setProjectUrl(e.target.value)}
              placeholder="https://behance.net/gallery/..."
              className={inputClass}
            />
          </div>

          {/* Existing saved images when editing */}
          {editingProject && existingImages.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#082B55]">
                  Saved Project Images ({existingImages.length})
                </span>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#102D50]/80 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={replaceExisting}
                    onChange={(e) => setReplaceExisting(e.target.checked)}
                    className="rounded border-[#082B55]/30 text-[#082B55] focus:ring-[#064A91]"
                  />
                  <span>Replace all with new uploads below</span>
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {existingImages.map((img, i) => (
                  <div
                    key={img.id}
                    className={`relative group aspect-[4/3] rounded-xl overflow-hidden bg-[#F0F6FF] border border-[#082B55]/10 ${
                      replaceExisting ? 'opacity-45' : ''
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={img.originalName || `Image ${i + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      disabled={deletingImgId === img.id}
                      onClick={() => handleDeleteExistingImage(img.id)}
                      aria-label={`Remove ${img.originalName}`}
                      title="Remove image"
                      className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-red-600 text-white flex items-center justify-center opacity-95 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    {i === 0 && !replaceExisting && (
                      <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded bg-[#082B55]/85 text-white text-[10px] font-semibold">
                        Cover
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Drag-and-drop multi-image uploader */}
          <div>
            <span className={labelClass}>
              {editingProject
                ? replaceExisting
                  ? 'Upload Replacement Images'
                  : 'Add More Images'
                : 'Upload Project Images *'}
            </span>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragging(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files?.length) {
                  appendFiles(e.dataTransfer.files);
                }
              }}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`rounded-2xl border-2 border-dashed px-6 py-8 text-center cursor-pointer transition-all ${
                isDragging
                  ? 'border-[#064A91] bg-[#DCEBFF]/70'
                  : 'border-[#75A9E8] bg-[#F5F9FF] hover:bg-[#EAF3FF]'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-white text-[#064A91] shadow-sm flex items-center justify-center mx-auto mb-3">
                {isDragging ? <Upload className="w-6 h-6" /> : <ImagePlus className="w-6 h-6" />}
              </div>
              <p className="font-display text-sm font-bold text-[#082B55]">
                Drag &amp; drop multiple images here, or click to browse
              </p>
              <p className="mt-1 text-xs text-[#102D50]/65">
                Supports JPG, JPEG, PNG, and WEBP · Up to 20 files per batch · Max 10 MB each
              </p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/jpg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    appendFiles(e.target.files);
                  }
                  e.target.value = '';
                }}
              />
            </div>

            {/* Queued image previews before publishing */}
            {queuedFiles.length > 0 && (
              <div className="mt-4">
                <div className="text-xs font-semibold text-[#064A91] mb-2">
                  Ready to upload ({queuedFiles.length} {queuedFiles.length === 1 ? 'image' : 'images'})
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {queuedFiles.map((q, i) => (
                    <div
                      key={q.id}
                      className="relative group aspect-[4/3] rounded-xl overflow-hidden bg-[#F0F6FF] border border-[#064A91]/25"
                    >
                      <img
                        src={q.previewUrl}
                        alt={q.file.name}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeQueuedFile(q.id)}
                        aria-label={`Remove ${q.file.name}`}
                        className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-[#082B55]/85 text-white flex items-center justify-center hover:bg-red-600 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <div className="absolute inset-x-0 bottom-0 px-2 py-1 bg-[#082B55]/75 text-white text-[10px] truncate">
                        {i === 0 && (!editingProject || existingImages.length === 0 || replaceExisting)
                          ? `Cover · ${q.file.name}`
                          : q.file.name}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Display options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#082B55]/10">
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F5F9FF]">
              <div>
                <div className="text-xs font-bold text-[#082B55]">Publish Status</div>
                <div className="text-[11px] text-[#102D50]/65">
                  {published ? 'Visible on public portfolio' : 'Saved as private draft'}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={published}
                onClick={() => setPublished((p) => !p)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  published ? 'bg-[#082B55] text-white' : 'bg-white text-[#102D50] border border-[#082B55]/20'
                }`}
              >
                {published ? 'Published' : 'Draft'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F5F9FF]">
              <div>
                <div className="text-xs font-bold text-[#082B55]">Card Image Fit</div>
                <div className="text-[11px] text-[#102D50]/65">
                  Full aspect ratio or edge-to-edge crop
                </div>
              </div>
              <div className="inline-flex rounded-full bg-white p-0.5 border border-[#082B55]/15">
                <button
                  type="button"
                  onClick={() => setFitMode('contain')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                    fitMode === 'contain' ? 'bg-[#082B55] text-white' : 'text-[#102D50]/70'
                  }`}
                >
                  Full
                </button>
                <button
                  type="button"
                  onClick={() => setFitMode('cover')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                    fitMode === 'cover' ? 'bg-[#082B55] text-white' : 'text-[#102D50]/70'
                  }`}
                >
                  Crop
                </button>
              </div>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-4 py-3 rounded-xl"
            >
              {error}
            </p>
          )}

          {/* Footer buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-[#082B55]/20 text-sm font-semibold text-[#082B55] hover:bg-[#F5F9FF] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#082B55] text-white text-sm font-semibold hover:bg-[#064A91] disabled:opacity-60 transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>
                {saving
                  ? 'Uploading & Saving...'
                  : editingProject
                    ? 'Save Changes'
                    : published
                      ? 'Publish Project'
                      : 'Save Draft'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
