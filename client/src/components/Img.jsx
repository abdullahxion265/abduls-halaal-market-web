import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { assetUrl } from '../lib';

export default function Img({ src, alt = '', className = '' }) {
  const [failed, setFailed] = useState(false);
  if (failed || !src) {
    return (
      <div className={`grid place-items-center bg-sand-deep text-muted ${className}`}>
        <ImageOff size={22} strokeWidth={1.75} aria-hidden="true" />
      </div>
    );
  }
  return (
    <img
      src={assetUrl(src)}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
