'use client';

import { useState } from 'react';
import Image from 'next/image';
import { normalizeProductImageSource, PRODUCT_IMAGE_FALLBACK } from '@/lib/imageUtils';

export default function SafeImage({ src, alt = '', className = '', ...props }) {
  const normalizedSource = normalizeProductImageSource(src);
  const [failedSource, setFailedSource] = useState('');
  const currentSource = failedSource === normalizedSource ? PRODUCT_IMAGE_FALLBACK : normalizedSource;

  return (
    <Image
      src={currentSource}
      alt={alt}
      width={1200}
      height={800}
      unoptimized
      decoding="async"
      className={`safe-product-image ${className}`.trim()}
      onError={() => setFailedSource(normalizedSource)}
      {...props}
    />
  );
}
