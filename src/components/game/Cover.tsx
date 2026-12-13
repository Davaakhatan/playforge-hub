'use client';
import Image, { type ImageProps } from 'next/image';
import { useState } from 'react';
import studio from '../../../catalog/studio.json';
import arcade from '../../../catalog/games.json';

const covers = new Map(
  [...studio, ...arcade].map((game) => [game.slug, game.thumbnail]),
);
export function Cover({
  slug,
  src,
  alt,
  ...props
}: ImageProps & { slug: string }) {
  const primary = covers.get(slug) || src;
  const [failed, setFailed] = useState<ImageProps['src']>();
  const fallback = failed === primary;
  return (
    <Image
      {...props}
      alt={alt}
      src={fallback ? '/images/logo.png' : primary}
      unoptimized={
        fallback || (typeof primary === 'string' && primary.startsWith('/'))
      }
      onError={() => setFailed(primary)}
    />
  );
}
