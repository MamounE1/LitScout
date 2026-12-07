import { useState, type KeyboardEvent, type MouseEvent } from 'react';
import { Star } from 'lucide-react';
import './ui.css';

/** Five stars showing a 0–10 score with half-star precision. */
export function Stars({ score, size = 16 }: { score: number; size?: number }) {
  return (
    <span className="stars" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, (score - (i - 1) * 2) / 2));
        return (
          <span key={i} className="starSlot" style={{ width: size, height: size }}>
            <Star size={size} className="starEmpty" />
            <span className="starFull" style={{ width: `${fill * 100}%` }}>
              <Star size={size} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

interface StarInputProps {
  value: number;           // 0–10
  onChange: (value: number) => void;
  size?: number;
}

/** Clickable half-star input mapped to a 10-point score. Arrow keys adjust by one point. */
export function StarInput({ value, onChange, size = 28 }: StarInputProps) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value;

  function scoreAt(e: MouseEvent<HTMLButtonElement>, i: number) {
    const rect = e.currentTarget.getBoundingClientRect();
    const half = e.clientX - rect.left < rect.width / 2;
    return (i - 1) * 2 + (half ? 1 : 2);
  }

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onChange(Math.min(10, value + 1));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onChange(Math.max(0, value - 1));
    } else if (e.key === '0' || e.key === 'Backspace' || e.key === 'Delete') {
      onChange(0);
    }
  }

  return (
    <div className="starInputWrap">
      <div
        className="starInput"
        role="slider"
        tabIndex={0}
        aria-label="Your score"
        aria-valuemin={0}
        aria-valuemax={10}
        aria-valuenow={value}
        aria-valuetext={value ? `${value} out of 10` : 'Not scored'}
        onKeyDown={onKey}
        onMouseLeave={() => setHover(null)}
      >
        {[1, 2, 3, 4, 5].map((i) => {
          const fill = Math.max(0, Math.min(1, (shown - (i - 1) * 2) / 2));
          return (
            <button
              key={i}
              type="button"
              tabIndex={-1}
              className="starSlot starButton"
              style={{ width: size, height: size }}
              onMouseMove={(e) => setHover(scoreAt(e, i))}
              onClick={(e) => {
                const s = scoreAt(e, i);
                onChange(s === value ? 0 : s);
              }}
              aria-hidden="true"
            >
              <Star size={size} className="starEmpty" />
              <span className="starFull" style={{ width: `${fill * 100}%` }}>
                <Star size={size} />
              </span>
            </button>
          );
        })}
      </div>
      <span className="starValue">{shown ? `${shown}/10` : 'No score'}</span>
    </div>
  );
}
