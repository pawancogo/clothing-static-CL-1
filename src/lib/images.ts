/**
 * Image URL utilities
 * Handles S3 keys, CDN URLs, and signed URL generation
 */

export interface ImageData {
  s3_key?: string;
  url?: string;
  thumbnail_key?: string;
  medium_key?: string;
  original_key?: string;
}

/**
 * Get a valid Unsplash image URL
 * Uses clothing/fashion photos from Unsplash
 */
export function getUnsplashImageUrl(seed?: string | number): string {
  const photos = [
    '1441986300917-64674bd600d8',
    '1434389677669-e08b4cac3105',
    '1515886657613-9f3515b0c78f',
    '1521572163474-6864f9cf17ab',
    '1490481651871-ab68de25d43d',
    '1483985988355-763728e1935b',
    '1445205170230-053b83016050',
    '1469334031218-e382a7b716e5',
    '1441984904996-e0b6ba687e04',
    '1506629905607-2b0c0a0c0c0c',
    '1490578474895-699b404aab24',
    '1515889587615-0a7df0a5b8b4',
    '1539533018445-649b0e0c5b1a',
    '1542272604-48cabe61b5c5',
  ];
  
  const index = seed 
    ? (typeof seed === 'number' ? seed : seed.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0))
    : Math.floor(Math.random() * photos.length);
  
  const photoId = photos[index % photos.length];
  return `https://images.unsplash.com/photo-${photoId}?w=800&h=1000&fit=crop&auto=format&q=80`;
}

/**
 * Get the best available image URL
 * Priority: Valid CDN URL > Unsplash fallback > API route with s3Key
 */
export function getImageUrl(
  image: ImageData | null | undefined,
  size: 'thumbnail' | 'medium' | 'original' = 'medium'
): string | null {
  if (!image) return null;

  // Use CDN URL if available and NOT placeholder.com
  if (image.url && !image.url.includes('placeholder.com')) {
    return image.url;
  }

  // If placeholder.com or no URL, use Unsplash fallback
  if (!image.url || image.url.includes('placeholder.com')) {
    return getUnsplashImageUrl(image.s3_key || image.thumbnail_key || image.medium_key);
  }

  // Use size-specific key
  const keyMap = {
    thumbnail: image.thumbnail_key || image.s3_key,
    medium: image.medium_key || image.s3_key,
    original: image.original_key || image.s3_key
  };

  const key = keyMap[size];
  if (!key) return getUnsplashImageUrl();

  // Generate signed URL from S3 key
  // In production, this should call your backend to generate signed URLs
  return `/api/images/${key}`;
}

/**
 * Get multiple image URLs for a gallery
 */
export function getImageUrls(
  images: ImageData[],
  size: 'thumbnail' | 'medium' | 'original' = 'medium'
): string[] {
  return images.map(img => getImageUrl(img, size)).filter((url): url is string => url !== null);
}

/**
 * Get a simple image URL - always returns a valid URL (Unsplash if needed)
 */
export function getSimpleImageUrl(image: { url?: string; s3_key?: string } | null | undefined): string {
  if (!image) return getUnsplashImageUrl();
  
  // Use URL if it's valid (not placeholder.com)
  if (image.url && !image.url.includes('placeholder.com')) {
    return image.url;
  }
  
  // If s3Key exists, use API route
  if (image.s3_key) {
    return `/api/images/${image.s3_key}`;
  }
  
  // Fallback to Unsplash
  return getUnsplashImageUrl(image.s3_key);
}
