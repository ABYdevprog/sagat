import React, { useState } from 'react';

export interface ImageGalleryProps {
  images?: string[];
  thumbnailUrl?: string;
  watchName?: string;
}

export const ImageGallery: React.FC<ImageGalleryProps> = ({
  images = [],
  thumbnailUrl,
  watchName = 'Watch',
}) => {
  const allImages = React.useMemo(() => {
    const list: string[] = [];
    if (thumbnailUrl) list.push(thumbnailUrl);
    if (Array.isArray(images)) {
      images.forEach((img) => {
        if (img && !list.includes(img)) list.push(img);
      });
    }
    return list.length > 0 ? list : ['/images/watch-placeholder.svg'];
  }, [images, thumbnailUrl]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomCoords, setZoomCoords] = useState({ x: 50, y: 50 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - left) / width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - top) / height) * 100));
    setZoomCoords({ x, y });
  };

  const activeImage = allImages[activeIndex] || allImages[0];

  return (
    <div className="flex flex-col gap-4">
      {/* Hero Display with Zoom Magnifier */}
      <div
        className="relative aspect-square w-full overflow-hidden rounded-2xl border border-obsidian-800 bg-obsidian-950 cursor-crosshair group shadow-xl"
        onMouseEnter={() => setIsZoomed(true)}
        onMouseLeave={() => setIsZoomed(false)}
        onMouseMove={handleMouseMove}
      >
        <img
          src={activeImage}
          alt={`${watchName} angle ${activeIndex + 1}`}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = '/images/watch-placeholder.svg';
          }}
          className="h-full w-full object-contain p-6 transition-transform duration-200"
          style={
            isZoomed
              ? {
                  transformOrigin: `${zoomCoords.x}% ${zoomCoords.y}%`,
                  transform: 'scale(2.2)',
                }
              : undefined
          }
        />

        <div className="absolute bottom-3 right-3 rounded-md bg-obsidian-900/80 px-2 py-1 text-[11px] font-mono text-stone-400 backdrop-blur-sm border border-obsidian-800">
          {activeIndex + 1} / {allImages.length}
        </div>
      </div>

      {/* Thumbnails Row */}
      {allImages.length > 1 && (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {allImages.map((img, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-xl border bg-obsidian-950 p-1.5 transition-all ${
                activeIndex === idx
                  ? 'border-gold-500 ring-2 ring-gold-500/40 opacity-100 scale-105'
                  : 'border-obsidian-800 opacity-60 hover:opacity-100'
              }`}
            >
              <img
                src={img}
                alt={`Thumbnail ${idx + 1}`}
                className="h-full w-full object-contain"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/images/watch-placeholder.svg';
                }}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ImageGallery;
