'use client';

import { useState } from 'react';

interface ImageGalleryProps {
  images: string[];
  name: string;
}

export default function ImageGallery({ images, name }: ImageGalleryProps) {
  const [selected, setSelected] = useState(0);

  const handlePrev = () => setSelected((p) => (p === 0 ? images.length - 1 : p - 1));
  const handleNext = () => setSelected((p) => (p === images.length - 1 ? 0 : p + 1));

  return (
    <div>
      <div className="relative h-[288px] md:h-[384px] rounded-lg overflow-hidden mb-[12px]">
        <img
          src={images[selected]}
          alt={`${name} - Image ${selected + 1} of ${images.length}`}
          className="w-full h-full object-cover"
          loading={selected === 0 ? 'eager' : 'lazy'}
        />
        <button
          onClick={handlePrev}
          aria-label="Previous image"
          className="absolute left-[12px] top-1/2 -translate-y-1/2 w-[40px] h-[40px] bg-white/90 rounded-full flex items-center justify-center hover:bg-white transition-colors duration-150"
        >
          <svg className="w-[16px] h-[16px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <button
          onClick={handleNext}
          aria-label="Next image"
          className="absolute right-[12px] top-1/2 -translate-y-1/2 w-[40px] h-[40px] bg-white/90 rounded-full flex items-center justify-center hover:bg-white transition-colors duration-150"
        >
          <svg className="w-[16px] h-[16px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
        <div className="absolute bottom-[12px] left-1/2 -translate-x-1/2 bg-black/50 text-white text-xs px-[8px] py-[4px] rounded">
          {selected + 1} / {images.length}
        </div>
      </div>
      <div className="flex gap-[8px] overflow-x-auto pb-[4px]">
        {images.map((img, i) => (
          <button
            key={i}
            onClick={() => setSelected(i)}
            aria-label={`View image ${i + 1}`}
            aria-current={i === selected ? 'true' : undefined}
            className={`w-[64px] h-[48px] rounded overflow-hidden flex-shrink-0 transition-opacity duration-150 ${i === selected ? 'ring-2 ring-blue-600' : 'opacity-60 hover:opacity-80'}`}
          >
            <img
              src={img}
              alt=""
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </button>
        ))}
      </div>
    </div>
  );
}
