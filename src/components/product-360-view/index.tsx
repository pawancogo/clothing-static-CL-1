'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';

interface Image360Frame {
  id: string;
  s3_key: string;
  url?: string;
  order_index: number;
}

interface Product360ViewProps {
  images: Image360Frame[];
  productName: string;
  autoRotate?: boolean;
  rotationSpeed?: number; // frames per second
}

export function Product360View({ 
  images, 
  productName, 
  autoRotate = false,
  rotationSpeed = 2 
}: Product360ViewProps) {
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [isPlaying, setIsPlaying] = useState(autoRotate);

  // Sort images by order_index
  const sortedImages = [...images].sort((a, b) => a.order_index - b.order_index);

  useEffect(() => {
    if (!isPlaying || sortedImages.length === 0) return;

    const interval = setInterval(() => {
      setCurrentFrame((prev) => (prev + 1) % sortedImages.length);
    }, 1000 / rotationSpeed);

    return () => clearInterval(interval);
  }, [isPlaying, sortedImages.length, rotationSpeed]);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setStartX(e.clientX);
    setIsPlaying(false);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;

    const deltaX = e.clientX - startX;
    const frameDelta = Math.round(deltaX / 10); // Adjust sensitivity
    const newFrame = (currentFrame + frameDelta + sortedImages.length) % sortedImages.length;
    setCurrentFrame(newFrame);
    setStartX(e.clientX);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true);
    setStartX(e.touches[0].clientX);
    setIsPlaying(false);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;

    const deltaX = e.touches[0].clientX - startX;
    const frameDelta = Math.round(deltaX / 10);
    const newFrame = (currentFrame + frameDelta + sortedImages.length) % sortedImages.length;
    setCurrentFrame(newFrame);
    setStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  if (sortedImages.length === 0) {
    return null;
  }

  const currentImage = sortedImages[currentFrame];
  const imageUrl = currentImage.url || 
    (currentImage.s3_key ? `/api/images/${currentImage.s3_key}` : null);

  return (
    <div className="relative w-full">
      <div
        className="relative aspect-square bg-gray-100 rounded-lg overflow-hidden cursor-grab active:cursor-grabbing"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={`${productName} - 360° view frame ${currentFrame + 1}`}
            fill
            className="object-contain select-none"
            draggable={false}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-gray-400">No image</span>
          </div>
        )}

        {/* Controls */}
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex items-center gap-4 bg-black/50 text-white px-4 py-2 rounded-full">
          <button
            onClick={() => setCurrentFrame((prev) => (prev - 1 + sortedImages.length) % sortedImages.length)}
            className="hover:opacity-80"
            aria-label="Previous frame"
          >
            ←
          </button>
          
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="px-3 py-1 bg-white/20 rounded hover:bg-white/30"
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? '⏸' : '▶'}
          </button>
          
          <span className="text-xs">
            {currentFrame + 1} / {sortedImages.length}
          </span>
          
          <button
            onClick={() => setCurrentFrame((prev) => (prev + 1) % sortedImages.length)}
            className="hover:opacity-80"
            aria-label="Next frame"
          >
            →
          </button>
        </div>

        {/* Instructions */}
        <div className="absolute top-4 left-4 bg-black/50 text-white px-3 py-1 rounded text-xs">
          Drag to rotate • Click to pause/play
        </div>
      </div>

      {/* Frame indicator dots */}
      <div className="flex justify-center gap-1 mt-2">
        {sortedImages.map((_, index) => (
          <button
            key={index}
            onClick={() => {
              setCurrentFrame(index);
              setIsPlaying(false);
            }}
            className={`w-2 h-2 rounded-full transition-all ${
              index === currentFrame
                ? 'bg-blue-600 w-4'
                : 'bg-gray-300 hover:bg-gray-400'
            }`}
            aria-label={`Go to frame ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
}

