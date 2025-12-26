import { prisma } from '@/lib/db/prisma';
import { HeroSlidesManager } from '@/components/admin/hero-slides/HeroSlidesManager';

function serializeSlide(slide: any) {
  return {
    ...slide,
    subtitle: slide.subtitle ?? '',
    description: slide.description ?? '',
    linkUrl: slide.linkUrl ?? '',
    buttonText: slide.buttonText ?? '',
    createdAt: slide.createdAt.toISOString(),
    updatedAt: slide.updatedAt.toISOString(),
  };
}

export default async function AdminHeroSlidesPage() {
  const slides = await prisma.heroSlide.findMany({
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
  });

  const serialized = slides.map(serializeSlide);

  return (
    <div className="space-y-10 px-4 py-8 sm:px-8">
      <div className="space-y-3">
        <p className="text-sm uppercase tracking-[0.3em] text-gray-400">Homepage</p>
        <h1 className="text-3xl font-bold text-gray-900">Hero Slides</h1>
        <p className="max-w-3xl text-gray-600">
          Manage the carousel content for the public landing page. Slides are served
          dynamically to the storefront and only published slides marked as active will
          appear to shoppers.
        </p>
      </div>

      <HeroSlidesManager initialSlides={serialized} />
    </div>
  );
}

