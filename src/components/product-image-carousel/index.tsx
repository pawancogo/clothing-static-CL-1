'use client';

import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import styles from './product-image-carousel.module.css';

export interface ProductImageCarouselProps {
  /**
   * Array of image URLs (max 5 images)
   */
  images: string[];
  /**
   * Product name for alt text
   */
  productName: string;
  /**
   * Optional Image component (e.g., Next.js Image)
   * If not provided, uses regular img tag
   */
  ImageComponent?: React.ComponentType<{
    src: string;
    alt: string;
    fill?: boolean;
    className?: string;
    priority?: boolean;
  }>;
  /**
   * Optional className for the container
   */
  className?: string;
}

export function ProductImageCarousel({
  images,
  productName,
  ImageComponent,
  className = '',
}: ProductImageCarouselProps) {
  // Limit to max 5 images
  const displayImages = images.slice(0, 5);
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Keyboard navigation - must be called before any early returns (React hooks rule)
  useEffect(() => {
    if (displayImages.length === 0) return;
    
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev === 0 ? displayImages.length - 1 : prev - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev === displayImages.length - 1 ? 0 : prev + 1));
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [displayImages.length]);

  if (displayImages.length === 0) {
    return (
      <div className={`${styles.emptyState} ${className}`}>
        <span className={styles.emptyStateText}>No Image</span>
      </div>
    );
  }

  const goToPrevious = () => {
    setSelectedIndex((prev) => (prev === 0 ? displayImages.length - 1 : prev - 1));
  };

  const goToNext = () => {
    setSelectedIndex((prev) => (prev === displayImages.length - 1 ? 0 : prev + 1));
  };

  const goToImage = (index: number) => {
    setSelectedIndex(index);
  };

  return (
    <div className={`${styles.carousel} ${className}`}>
      {/* Main Image with Carousel */}
      <div className={styles.mainImageContainer}>
        {ImageComponent ? (
          <ImageComponent
            src={displayImages[selectedIndex]}
            alt={`${productName} - Image ${selectedIndex + 1}`}
            fill
            className={styles.mainImage}
            priority={selectedIndex === 0}
          />
        ) : (
          <img
            src={displayImages[selectedIndex]}
            alt={`${productName} - Image ${selectedIndex + 1}`}
            className={styles.mainImage}
          />
        )}

        {/* Navigation Arrows - Only show if more than 1 image */}
        {displayImages.length > 1 && (
          <>
            <button
              onClick={goToPrevious}
              className={`${styles.navButton} ${styles.navButtonPrev}`}
              aria-label="Previous image"
            >
              <ChevronLeft className={styles.navButtonIcon} />
            </button>
            <button
              onClick={goToNext}
              className={`${styles.navButton} ${styles.navButtonNext}`}
              aria-label="Next image"
            >
              <ChevronRight className={styles.navButtonIcon} />
            </button>
          </>
        )}

        {/* Image Counter */}
        {displayImages.length > 1 && (
          <div className={styles.imageCounter}>
            {selectedIndex + 1} / {displayImages.length}
          </div>
        )}
      </div>

      {/* Thumbnail Navigation */}
      {displayImages.length > 1 && (
        <div className={styles.thumbnailGrid}>
          {displayImages.map((image, index) => (
            <button
              key={index}
              onClick={() => goToImage(index)}
              className={`${styles.thumbnailButton} ${
                selectedIndex === index ? styles.thumbnailButtonActive : ''
              }`}
              aria-label={`View image ${index + 1}`}
            >
              {ImageComponent ? (
                <ImageComponent
                  src={image}
                  alt={`${productName} thumbnail ${index + 1}`}
                  fill
                  className={styles.thumbnailImage}
                />
              ) : (
                <img
                  src={image}
                  alt={`${productName} thumbnail ${index + 1}`}
                  className={styles.thumbnailImage}
                />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

