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

// Deterministic placeholder tint from the title, so cover-less books stay distinguishable.
function tint(title: string): number {
  let h = 0;
  for (let i = 0; i < title.length; i++) h = (h * 31 + title.charCodeAt(i)) % 360;
  return h;
}

export default function BookCover({ coverId, title, size = 'M', className = '', eager = false }: BookCoverProps) {
  const [failed, setFailed] = useState(false);
  const src = coverUrl(coverId, size);

  if (!src || failed) {
    const h = tint(title);
    return (
      <div
        className={`cover coverPlaceholder ${className}`}
        style={{ background: `linear-gradient(160deg, hsl(${h} 45% 42%), hsl(${(h + 40) % 360} 50% 28%))` }}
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
