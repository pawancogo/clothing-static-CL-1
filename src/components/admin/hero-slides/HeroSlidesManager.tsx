'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import Image from 'next/image';
import { Loader2, Pencil, Trash2, Eye, EyeOff, RefreshCcw } from 'lucide-react';

type HeroSlide = {
  id: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  imageUrl: string;
  linkUrl?: string | null;
  buttonText?: string | null;
  order: number;
  overlay: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

type HeroSlideFormState = {
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  linkUrl: string;
  buttonText: string;
  order: number;
  overlay: boolean;
  isActive: boolean;
};

const emptyFormState = (orderHint = 0): HeroSlideFormState => ({
  title: '',
  subtitle: '',
  description: '',
  imageUrl: '',
  linkUrl: '',
  buttonText: '',
  order: orderHint,
  overlay: true,
  isActive: true,
});

function HeroSlidePreview({ slide }: { slide: HeroSlideFormState }) {
  const displayTitle = slide.title || 'Your next hero headline';
  const displaySubtitle = slide.subtitle || 'Add a supporting subtitle';
  const displayDescription =
    slide.description ||
    'Tell shoppers what is special about this collection. This copy will sit on top of the hero image.';
  const displayButton = slide.buttonText || 'Shop now';
  const displayLink = slide.linkUrl || 'Link not set';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs uppercase tracking-[0.35em] text-gray-400">
        <span>Live Preview</span>
        <span className={slide.isActive ? 'text-emerald-500' : 'text-rose-500'}>
          {slide.isActive ? 'Visible on storefront' : 'Hidden from storefront'}
        </span>
      </div>
      <div className="relative aspect-[16/7] overflow-hidden rounded-3xl border border-gray-100 bg-gray-900 shadow-[0_20px_45px_rgba(15,23,42,0.25)]">
        {slide.imageUrl ? (
          <Image
            src={slide.imageUrl}
            alt={displayTitle}
            fill
            className="object-cover"
            sizes="(max-width: 1024px) 100vw, 1200px"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-gray-400">
            <span>No image selected</span>
            <span className="text-xs">Add an image URL to see the hero preview.</span>
          </div>
        )}
        {slide.overlay && (
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-transparent" />
        )}
        <div className="relative z-10 flex h-full flex-col justify-center px-8 py-10 text-white sm:px-14 sm:py-14">
          <div className="max-w-2xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.45em] text-white/70">
              Hero Section
            </p>
            <h3 className="text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
              {displayTitle}
            </h3>
            <p className="text-lg font-medium text-white/80">{displaySubtitle}</p>
            <p className="text-base text-white/80">{displayDescription}</p>
            <div className="flex flex-wrap items-center gap-4 pt-4">
              <button className="rounded-full bg-white px-6 py-2 text-sm font-semibold text-gray-900 shadow-lg">
                {displayButton}
              </button>
              <span className="text-xs text-white/70">{displayLink}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HeroSlidesManager({ initialSlides }: { initialSlides: HeroSlide[] }) {
  const [slides, setSlides] = useState<HeroSlide[]>(initialSlides);
  const [formState, setFormState] = useState<HeroSlideFormState>(
    emptyFormState(initialSlides.length)
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const nextOrder = useMemo(() => slides.length, [slides.length]);

  const resetForm = () => {
    setFormState(emptyFormState(nextOrder));
    setEditingId(null);
  };

  const handleChange = (field: keyof HeroSlideFormState, value: string | number | boolean) => {
    setFormState((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleEdit = (slide: HeroSlide) => {
    setEditingId(slide.id);
    setFormState({
      title: slide.title,
      subtitle: slide.subtitle || '',
      description: slide.description || '',
      imageUrl: slide.imageUrl,
      linkUrl: slide.linkUrl || '',
      buttonText: slide.buttonText || '',
      order: slide.order,
      overlay: slide.overlay,
      isActive: slide.isActive,
    });
  };

  const submitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const payload = {
      title: formState.title.trim(),
      subtitle: formState.subtitle.trim() || null,
      description: formState.description.trim() || null,
      imageUrl: formState.imageUrl.trim(),
      linkUrl: formState.linkUrl.trim() || null,
      buttonText: formState.buttonText.trim() || null,
      order: Number.isFinite(formState.order) ? Number(formState.order) : 0,
      overlay: formState.overlay,
      isActive: formState.isActive,
    };

    try {
      const endpoint = editingId ? `/api/admin/hero-slides/${editingId}` : '/api/admin/hero-slides';
      const method = editingId ? 'PUT' : 'POST';
      const response = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to save hero slide');
      }

      if (editingId) {
        setSlides((prev) =>
          prev.map((slide) => (slide.id === editingId ? { ...slide, ...data } : slide))
        );
        toast.success('Slide updated');
      } else {
        setSlides((prev) => [...prev, data].sort((a, b) => a.order - b.order));
        toast.success('Slide created');
      }

      resetForm();
    } catch (error: any) {
      toast.error(error.message || 'Something went wrong');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this slide? This action cannot be undone.')) return;
    setDeletingId(id);
    try {
      const response = await fetch(`/api/admin/hero-slides/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data?.error || 'Unable to delete slide');
      }
      setSlides((prev) => prev.filter((slide) => slide.id !== id));
      if (editingId === id) {
        resetForm();
      }
      toast.success('Slide deleted');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete slide');
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleActive = async (slide: HeroSlide) => {
    try {
      const response = await fetch(`/api/admin/hero-slides/${slide.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !slide.isActive }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to update slide');
      }
      setSlides((prev) => prev.map((s) => (s.id === slide.id ? { ...s, ...data } : s)));
      toast.success(`Slide ${slide.isActive ? 'hidden' : 'published'}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update slide');
    }
  };

  return (
    <div className="space-y-12">
      <HeroSlidePreview slide={formState} />

      <form
        onSubmit={submitForm}
        className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
      >
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              {editingId ? 'Edit Slide' : 'Create Slide'}
            </h2>
            <p className="text-sm text-gray-500">
              Upload an image, craft the messaging, and decide if the CTA should appear.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
            >
              <RefreshCcw className="h-4 w-4" />
              New slide
            </button>
          )}
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-gray-700">Title</span>
              <input
                type="text"
                value={formState.title}
                onChange={(e) => handleChange('title', e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
                required
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-gray-700">Subtitle</span>
              <input
                type="text"
                value={formState.subtitle}
                onChange={(e) => handleChange('subtitle', e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
                placeholder="Optional"
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-gray-700">Description</span>
              <textarea
                value={formState.description}
                onChange={(e) => handleChange('description', e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
                rows={3}
                placeholder="Optional supporting copy"
              />
            </label>
          </div>

          <div className="space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-gray-700">Image URL</span>
              <input
                type="text"
                value={formState.imageUrl}
                onChange={(e) => handleChange('imageUrl', e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
                required
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-gray-700">Link URL</span>
              <input
                type="text"
                value={formState.linkUrl}
                onChange={(e) => handleChange('linkUrl', e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
                placeholder="/products or https://..."
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block sm:col-span-2">
                <span className="text-sm font-medium text-gray-700">Button Text</span>
                <input
                  type="text"
                  value={formState.buttonText}
                  onChange={(e) => handleChange('buttonText', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
                  placeholder="Shop Now"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-gray-700">Order</span>
                <input
                  type="number"
                  value={formState.order}
                  min={0}
                  onChange={(e) => handleChange('order', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-4 pt-2">
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                <input
                  type="checkbox"
                  checked={formState.overlay}
                  onChange={(e) => handleChange('overlay', e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-gray-900 focus:ring-gray-900"
                />
                Enable overlay
              </label>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                <input
                  type="checkbox"
                  checked={formState.isActive}
                  onChange={(e) => handleChange('isActive', e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-gray-900 focus:ring-gray-900"
                />
                Visible
              </label>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-full bg-gray-900 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {editingId ? 'Update slide' : 'Create slide'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-6 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Existing Slides</h2>
            <p className="text-sm text-gray-500">
              {slides.length
                ? 'Drag order numbers lower to move slides forward.'
                : 'No slides yet. Create one above to get started.'}
            </p>
          </div>
        </div>

        {slides.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 p-10 text-center text-gray-500">
            No slides configured. The storefront will fall back to default placeholders until you
            publish at least one slide.
          </div>
        ) : (
          <div className="space-y-4">
            {slides
              .slice()
              .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title))
              .map((slide) => (
                <div
                  key={slide.id}
                  className="flex flex-col gap-4 rounded-xl border border-gray-100 p-4 shadow-sm sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-4">
                    <div className="relative h-24 w-40 overflow-hidden rounded-lg bg-gray-100">
                      {slide.imageUrl ? (
                        <Image
                          src={slide.imageUrl}
                          alt={slide.title}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-gray-400">
                          No image
                        </div>
                      )}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-gray-400">
                        <span>#{slide.order}</span>
                        <span>•</span>
                        <span>{slide.overlay ? 'Overlay On' : 'Overlay Off'}</span>
                        <span>•</span>
                        <span className={slide.isActive ? 'text-emerald-600' : 'text-rose-500'}>
                          {slide.isActive ? 'Active' : 'Hidden'}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-gray-900">{slide.title}</h3>
                      {slide.subtitle && (
                        <p className="text-sm text-gray-600">{slide.subtitle}</p>
                      )}
                      {slide.buttonText && (
                        <p className="text-xs font-medium text-gray-500">
                          CTA: {slide.buttonText}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleEdit(slide)}
                      className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <Pencil className="h-4 w-4" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(slide)}
                      className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      {slide.isActive ? (
                        <>
                          <EyeOff className="h-4 w-4" />
                          Hide
                        </>
                      ) : (
                        <>
                          <Eye className="h-4 w-4" />
                          Publish
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(slide.id)}
                      disabled={deletingId === slide.id}
                      className="inline-flex items-center gap-2 rounded-full border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
                    >
                      {deletingId === slide.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                      Delete
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

