import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  ImagePlus,
  RefreshCw,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { HeroGalleryItem } from '../../types/portfolio';
import {
  deleteHeroGalleryItem,
  reorderHeroGallery,
  replaceHeroGalleryImage,
  updateHeroGalleryItem,
  uploadHeroGalleryImages,
} from '../../utils/api';
import { HeroCurvedGallery } from '../HeroCurvedGallery';

interface HeroGalleryManagerProps {
  items: HeroGalleryItem[];
  onChange: (next: HeroGalleryItem[]) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

interface StagedUpload {
  id: string;
  file: File;
  previewUrl: string;
  title: string;
  category: string;
}

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

function cleanFilenameTitle(name: string): string {
  return name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
}

export const HeroGalleryManager: React.FC<HeroGalleryManagerProps> = ({
  items,
  onChange,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const replaceTargetIdRef = useRef<string | null>(null);

  const [dragZoneActive, setDragZoneActive] = useState(false);
  const [staged, setStaged] = useState<StagedUpload[]>([]);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Drag-and-drop reorder state
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  // Inline metadata drafts
  const [drafts, setDrafts] = useState<Record<string, { title: string; category: string }>>({});
  const [deleteTarget, setDeleteTarget] = useState<HeroGalleryItem | null>(null);

  useEffect(() => {
    setDrafts((prev) => {
      const next: Record<string, { title: string; category: string }> = {};
      items.forEach((it) => {
        next[it.id] = prev[it.id] ?? { title: it.title, category: it.category };
      });
      return next;
    });
  }, [items]);

  // Cleanup staged preview URLs on unmount
  useEffect(() => {
    return () => {
      staged.forEach((s) => URL.revokeObjectURL(s.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stageFiles = (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    const valid: StagedUpload[] = [];
    let rejected = 0;

    for (const file of incoming) {
      if (!ALLOWED_TYPES.has(file.type.toLowerCase())) {
        rejected += 1;
        continue;
      }
      valid.push({
        id: `stage-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        title: cleanFilenameTitle(file.name) || 'Untitled Artwork',
        category: 'Graphic Design',
      });
    }

    if (rejected > 0) {
      onNotify(
        'error',
        `${rejected} unsupported file(s) skipped. Use JPG, JPEG, PNG, or WEBP only.`
      );
    }
    if (valid.length > 0) {
      setStaged((prev) => [...prev, ...valid]);
    }
  };

  const removeStaged = (id: string) => {
    setStaged((prev) => {
      const found = prev.find((s) => s.id === id);
      if (found) URL.revokeObjectURL(found.previewUrl);
      return prev.filter((s) => s.id !== id);
    });
  };

  const handleUploadStaged = async () => {
    if (staged.length === 0) return;
    setUploading(true);
    try {
      const files = staged.map((s) => s.file);
      const meta = staged.map((s) => ({
        title: s.title.trim() || cleanFilenameTitle(s.file.name) || 'Showcase Artwork',
        category: s.category.trim() || 'Graphic Design',
      }));
      const { heroGallery, items: created } = await uploadHeroGalleryImages(files, meta);
      onChange(heroGallery);
      staged.forEach((s) => URL.revokeObjectURL(s.previewUrl));
      setStaged([]);
      onNotify('success', `Uploaded ${created.length} image(s) to the 3D Hero Gallery.`);
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error
          ? `${err.message} Previous gallery preserved.`
          : 'Upload failed. Previous gallery preserved.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSaveMeta = async (item: HeroGalleryItem) => {
    const draft = drafts[item.id];
    if (!draft) return;
    const title = draft.title.trim();
    const category = draft.category.trim() || 'Graphic Design';
    if (!title) {
      onNotify('error', 'Image title cannot be empty.');
      return;
    }
    setBusyId(item.id);
    try {
      const { heroGallery } = await updateHeroGalleryItem(item.id, { title, category });
      onChange(heroGallery);
      onNotify('success', `Updated "${title}".`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleEnabled = async (item: HeroGalleryItem) => {
    setBusyId(item.id);
    try {
      const { heroGallery } = await updateHeroGalleryItem(item.id, { enabled: !item.enabled });
      onChange(heroGallery);
      onNotify(
        'success',
        !item.enabled
          ? `"${item.title}" is now visible in the Hero Gallery.`
          : `"${item.title}" hidden from the Hero Gallery.`
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not update visibility.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleFeatured = async (item: HeroGalleryItem) => {
    setBusyId(item.id);
    try {
      const { heroGallery } = await updateHeroGalleryItem(item.id, { featured: !item.featured });
      onChange(heroGallery);
      onNotify(
        'success',
        !item.featured
          ? `"${item.title}" set as featured centerpiece.`
          : `Removed featured status from "${item.title}".`
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not update featured image.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReplaceFile = async (file: File) => {
    const targetId = replaceTargetIdRef.current;
    if (!targetId) return;
    if (!ALLOWED_TYPES.has(file.type.toLowerCase())) {
      onNotify('error', 'Replacement image must be JPG, JPEG, PNG, or WEBP.');
      return;
    }
    setBusyId(targetId);
    try {
      const { heroGallery } = await replaceHeroGalleryImage(targetId, file);
      onChange(heroGallery);
      onNotify('success', 'Image replaced successfully.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error
          ? `${err.message} Previous image preserved.`
          : 'Could not replace image. Previous image preserved.'
      );
    } finally {
      setBusyId(null);
      replaceTargetIdRef.current = null;
    }
  };

  const commitReorder = async (ordered: HeroGalleryItem[]) => {
    onChange(ordered.map((it, idx) => ({ ...it, order: idx })));
    try {
      const { heroGallery } = await reorderHeroGallery(ordered.map((it) => it.id));
      onChange(heroGallery);
      onNotify('success', 'Hero Gallery order saved.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save new order.');
    }
  };

  const handleMove = (index: number, delta: number) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    commitReorder(next);
  };

  const handleDropOnItem = (targetId: string) => {
    if (!draggingId || draggingId === targetId) {
      setDraggingId(null);
      setDragOverId(null);
      return;
    }
    const fromIdx = items.findIndex((i) => i.id === draggingId);
    const toIdx = items.findIndex((i) => i.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const next = [...items];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setDraggingId(null);
    setDragOverId(null);
    commitReorder(next);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      const { heroGallery } = await deleteHeroGalleryItem(deleteTarget.id);
      onChange(heroGallery);
      onNotify('success', `Removed "${deleteTarget.title}" from Hero Gallery.`);
      setDeleteTarget(null);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete image.');
    } finally {
      setBusyId(null);
    }
  };

  const enabledItems = items.filter((i) => i.enabled);

  return (
    <div className="space-y-6">
      {/* Live 3D Curved Preview */}
      <div className="rounded-2xl overflow-hidden bg-[#060506] border border-[#082B55]/15 shadow-sm">
        <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-white">
              Live 3D Hero Gallery Preview
            </h2>
            <p className="text-xs text-white/55">
              Showing {enabledItems.length} active {enabledItems.length === 1 ? 'image' : 'images'} out of {items.length} total · Changes update your public hero immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-orange-500 text-black text-xs font-bold hover:bg-orange-400 transition-colors whitespace-nowrap"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>Add Images</span>
          </button>
        </div>
        <div
          className="py-5 relative overflow-hidden"
          style={{
            background:
              'radial-gradient(60% 80% at 12% 10%, rgba(234,88,12,0.28) 0%, rgba(6,5,6,0) 65%), #060506',
          }}
        >
          <HeroCurvedGallery items={enabledItems} compact />
        </div>
      </div>

      {/* Multi-Image Upload Zone */}
      <div className="rounded-2xl bg-white p-5 sm:p-6 border border-[#082B55]/8 shadow-sm space-y-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#082B55]">
            Hero Gallery Management
          </h3>
          <p className="text-xs text-[#102D50]/65 mt-0.5">
            Upload multiple JPG, JPEG, PNG, or WEBP images at once. Drag and drop images below to reorder them anytime.
          </p>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragZoneActive(true);
          }}
          onDragLeave={() => setDragZoneActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragZoneActive(false);
            if (e.dataTransfer.files?.length) stageFiles(e.dataTransfer.files);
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
          className={`rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-colors ${
            dragZoneActive
              ? 'border-[#064A91] bg-[#DCEBFF]/60'
              : 'border-[#75A9E8]/70 bg-[#F5F9FF] hover:bg-[#DCEBFF]/40'
          }`}
        >
          <div className="w-12 h-12 rounded-2xl bg-white text-[#082B55] shadow-xs flex items-center justify-center mx-auto mb-3">
            <Upload className="w-6 h-6" />
          </div>
          <p className="font-display text-sm font-bold text-[#082B55]">
            Drop multiple images here or click to browse
          </p>
          <p className="mt-1 text-xs text-[#102D50]/60">
            Supports JPG, JPEG, PNG, WEBP · Up to 10 MB per image · Unlimited gallery size
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/jpg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) stageFiles(e.target.files);
            e.target.value = '';
          }}
        />

        <input
          ref={replaceInputRef}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleReplaceFile(file);
            e.target.value = '';
          }}
        />

        {/* Staged Upload Previews */}
        {staged.length > 0 && (
          <div className="pt-2 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-bold text-[#082B55]">
                Ready to upload ({staged.length} {staged.length === 1 ? 'image' : 'images'})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    staged.forEach((s) => URL.revokeObjectURL(s.previewUrl));
                    setStaged([]);
                  }}
                  className="px-3.5 py-1.5 rounded-full border border-[#082B55]/15 text-xs font-semibold text-[#102D50] hover:bg-[#F5F9FF]"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={handleUploadStaged}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#082B55] text-white text-xs font-semibold hover:bg-[#064A91] disabled:opacity-60"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? 'Uploading...' : `Publish ${staged.length} to Hero`}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {staged.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl bg-[#F5F9FF] border border-[#082B55]/10 p-3 flex gap-3 items-start"
                >
                  <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-white shrink-0 border border-[#082B55]/10">
                    <img
                      src={s.previewUrl}
                      alt={s.title}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <input
                      type="text"
                      value={s.title}
                      onChange={(e) =>
                        setStaged((prev) =>
                          prev.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x))
                        )
                      }
                      placeholder="Image title"
                      className="w-full px-2.5 py-1 rounded-md bg-white border border-[#082B55]/12 text-xs"
                    />
                    <input
                      type="text"
                      value={s.category}
                      onChange={(e) =>
                        setStaged((prev) =>
                          prev.map((x) => (x.id === s.id ? { ...x, category: e.target.value } : x))
                        )
                      }
                      placeholder="Category (e.g. Poster Design)"
                      className="w-full px-2.5 py-1 rounded-md bg-white border border-[#082B55]/12 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeStaged(s.id)}
                    aria-label="Remove staged image"
                    className="p-1 rounded-md text-[#102D50]/55 hover:text-red-600 hover:bg-red-50"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Existing Reorderable Gallery List */}
      <div className="rounded-2xl bg-white p-5 sm:p-6 border border-[#082B55]/8 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-lg font-bold text-[#082B55]">
            Gallery Order ({items.length})
          </h3>
          <span className="text-xs text-[#102D50]/55">
            Drag cards or use arrows to reorder
          </span>
        </div>

        {items.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#102D50]/60">
            No hero gallery images yet. Upload images above to fill your 3D curved showcase.
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item, idx) => {
              const draft = drafts[item.id] ?? { title: item.title, category: item.category };
              const dirty =
                draft.title !== item.title || draft.category !== item.category;
              const isBusy = busyId === item.id;

              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => setDraggingId(item.id)}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setDragOverId(null);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (draggingId && draggingId !== item.id) {
                      setDragOverId(item.id);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDropOnItem(item.id);
                  }}
                  className={`rounded-xl border p-3.5 flex flex-col lg:flex-row lg:items-center gap-4 transition-all ${
                    dragOverId === item.id
                      ? 'border-[#064A91] bg-[#DCEBFF]/45 ring-2 ring-[#064A91]/25'
                      : item.enabled
                        ? 'border-[#082B55]/10 bg-[#F8FBFF]'
                        : 'border-[#082B55]/10 bg-slate-100/80 opacity-75'
                  }`}
                >
                  {/* Drag Handle + Index + Thumbnail */}
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className="cursor-grab active:cursor-grabbing text-[#102D50]/40 hover:text-[#082B55]"
                      title="Drag to reorder"
                    >
                      <GripVertical className="w-5 h-5" />
                    </span>

                    <div className="w-6 text-center text-xs font-bold text-[#102D50]/55 tabular-nums">
                      {idx + 1}
                    </div>

                    <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#0E1015] border border-[#082B55]/12 flex items-center justify-center shrink-0">
                      <img
                        src={item.url}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  </div>

                  {/* Title & Category Inline Editor */}
                  <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={draft.title}
                      aria-label={`Title for image ${idx + 1}`}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [item.id]: { ...draft, title: e.target.value },
                        }))
                      }
                      placeholder="Image title"
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#082B55]/12 text-xs sm:text-sm font-medium text-[#082B55] focus:outline-none focus:ring-2 focus:ring-[#064A91]"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={draft.category}
                        aria-label={`Category for image ${idx + 1}`}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [item.id]: { ...draft, category: e.target.value },
                          }))
                        }
                        placeholder="Category"
                        className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-white border border-[#082B55]/12 text-xs sm:text-sm text-[#102D50] focus:outline-none focus:ring-2 focus:ring-[#064A91]"
                      />
                      {dirty && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSaveMeta(item)}
                          className="px-3.5 py-2 rounded-lg bg-[#082B55] text-white text-xs font-semibold hover:bg-[#064A91] shrink-0"
                        >
                          Save
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Action Controls */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0 || isBusy}
                      onClick={() => handleMove(idx, -1)}
                      aria-label="Move up"
                      title="Move up"
                      className="p-2 rounded-lg bg-white border border-[#082B55]/12 text-[#082B55] hover:bg-[#DCEBFF] disabled:opacity-35"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1 || isBusy}
                      onClick={() => handleMove(idx, 1)}
                      aria-label="Move down"
                      title="Move down"
                      className="p-2 rounded-lg bg-white border border-[#082B55]/12 text-[#082B55] hover:bg-[#DCEBFF] disabled:opacity-35"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleFeatured(item)}
                      aria-label={item.featured ? 'Unset featured' : 'Set as featured'}
                      title={item.featured ? 'Featured centerpiece' : 'Set as featured centerpiece'}
                      className={`p-2 rounded-lg border transition-colors ${
                        item.featured
                          ? 'bg-amber-50 border-amber-300 text-amber-600'
                          : 'bg-white border-[#082B55]/12 text-[#102D50]/65 hover:text-amber-600'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${item.featured ? 'fill-amber-400' : ''}`} />
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleEnabled(item)}
                      aria-label={item.enabled ? 'Disable image' : 'Enable image'}
                      title={item.enabled ? 'Visible in Hero (click to hide)' : 'Hidden (click to show)'}
                      className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                        item.enabled
                          ? 'bg-white border-[#082B55]/12 text-[#064A91] hover:bg-[#DCEBFF]'
                          : 'bg-slate-200/80 border-slate-300 text-slate-700 hover:bg-white'
                      }`}
                    >
                      {item.enabled ? (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">On</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Off</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        replaceTargetIdRef.current = item.id;
                        replaceInputRef.current?.click();
                      }}
                      title="Replace image file"
                      aria-label={`Replace ${item.title}`}
                      className="p-2 rounded-lg bg-white border border-[#082B55]/12 text-[#082B55] hover:bg-[#DCEBFF]"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setDeleteTarget(item)}
                      title="Delete from Hero Gallery"
                      aria-label={`Delete ${item.title}`}
                      className="p-2 rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Confirm Delete Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#082B55]/45 backdrop-blur-xs"
          onClick={() => setDeleteTarget(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-bold text-[#082B55]">
              Remove from Hero Gallery?
            </h3>
            <p className="text-sm text-[#102D50]/75">
              &ldquo;{deleteTarget.title}&rdquo; will be removed from the 3D Hero Gallery. Your
              portfolio Projects section stays untouched if the same artwork is used there.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-full border border-[#082B55]/15 text-sm font-semibold text-[#082B55]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === deleteTarget.id}
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-full bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60"
              >
                {busyId === deleteTarget.id ? 'Removing...' : 'Remove'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
