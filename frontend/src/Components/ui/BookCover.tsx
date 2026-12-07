import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { coverUrl } from '../../api/openLibrary';
import './ui.css';

interface BookCoverProps {
  coverId?: number;
  title: string;
  size?: 'S' | 'M' | 'L';
  className?: string;
  eager?: boolean;
}

// Cover-less books get a muted slate-blue "cloth binding" that varies slightly by title, so neighbours
// stay distinguishable without introducing colors that could be mistaken for reading status.
function shade(title: string): { hue: number; light: number } {
  let h = 0;
  for (let i = 0; i < title.length; i++) h = (h * 31 + title.charCodeAt(i)) >>> 0;
  return { hue: 200 + (h % 60), light: 30 + ((h >> 8) % 10) };
}

export default function BookCover({ coverId, title, size = 'M', className = '', eager = false }: BookCoverProps) {
  const [failed, setFailed] = useState(false);
  const src = coverUrl(coverId, size);

  if (!src || failed) {
    const { hue, light } = shade(title);
    return (
      <div
        className={`cover coverPlaceholder ${className}`}
        style={{ background: `linear-gradient(160deg, hsl(${hue} 22% ${light + 8}%), hsl(${hue + 10} 26% ${light - 8}%))` }}
        role="img"
        aria-label={title}
      >
        <BookOpen size={22} />
        <span>{title}</span>
      </div>
    );
  }

  return (
    <img
      className={`cover ${className}`}
      src={src}
      alt={title}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
