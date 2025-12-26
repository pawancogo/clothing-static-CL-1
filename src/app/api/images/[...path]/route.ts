/**
 * GET /api/images/[...path]
 * 
 * Image serving endpoint
 * Generates signed URLs for S3 images or serves from CDN
 * 
 * In production, this should:
 * 1. Generate signed S3 URLs with expiration
 * 2. Or proxy through CDN
 * 3. Handle image transformations (resize, crop, etc.)
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const resolvedParams = await params;
    const imagePath = resolvedParams.path.join('/');
    
    // Try to find the image in the database by s3Key, thumbnailKey, mediumKey, or originalKey
    const image = await prisma.image.findFirst({
      where: {
        OR: [
          { s3Key: imagePath },
          { thumbnailKey: imagePath },
          { mediumKey: imagePath },
          { originalKey: imagePath },
        ],
      },
    });

    // If image exists in database and has a URL, redirect to it
    if (image?.url) {
      // Return the URL directly (Unsplash or CDN URL)
      return NextResponse.redirect(image.url, 302);
    }

    // If image exists but no URL, try to use the appropriate key
    if (image) {
      // Determine which key matches the requested path
      const matchingKey = 
        image.thumbnailKey === imagePath ? image.thumbnailKey :
        image.mediumKey === imagePath ? image.mediumKey :
        image.originalKey === imagePath ? image.originalKey :
        image.s3Key;

      // Check for CDN base URL
      const cdnBaseUrl = process.env.CDN_BASE_URL || process.env.NEXT_PUBLIC_CDN_BASE_URL;
      
      if (cdnBaseUrl) {
        // Redirect to CDN
        return NextResponse.redirect(`${cdnBaseUrl}/${matchingKey}`, 302);
      }

      // For development: Try to construct S3 URL if S3_BUCKET is configured
      const s3Bucket = process.env.S3_BUCKET;
      const s3Region = process.env.S3_REGION || 'us-east-1';
      
      if (s3Bucket) {
        const s3Url = `https://${s3Bucket}.s3.${s3Region}.amazonaws.com/${matchingKey}`;
        return NextResponse.redirect(s3Url, 302);
      }
    }

    // If no image found in DB, still try CDN or S3 as fallback
    const cdnBaseUrl = process.env.CDN_BASE_URL || process.env.NEXT_PUBLIC_CDN_BASE_URL;
    
    if (cdnBaseUrl) {
      return NextResponse.redirect(`${cdnBaseUrl}/${imagePath}`, 302);
    }

    const s3Bucket = process.env.S3_BUCKET;
    const s3Region = process.env.S3_REGION || 'us-east-1';
    
    if (s3Bucket) {
      const s3Url = `https://${s3Bucket}.s3.${s3Region}.amazonaws.com/${imagePath}`;
      return NextResponse.redirect(s3Url, 302);
    }

    // Fallback: Return 404 when image is not found
    // Client-side components should handle this with their own fallback UI
    return new NextResponse(null, { status: 404 });
    
  } catch (error) {
    console.error('Error in GET /api/images:', error);
    // Return 500 error - client should handle with fallback UI
    return new NextResponse(null, { status: 500 });
  }
}
