import { useEffect, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface MobileFullscreenStageProps {
  open: boolean;
  onClose: () => void;
  title: string;
  hud?: ReactNode;
  children: ReactNode;
  controls?: ReactNode;
}

export function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768;
}

/**
 * Overlay a schermo intero orizzontale per i giochi su smartphone.
 * Se lo schermo è in verticale e il browser non supporta orientation.lock (es. iOS Safari),
 * ruota automaticamente la scena di 90° offrendo comunque un pulsante "Chiudi" comodo.
 */
export function MobileFullscreenStage({
  open,
  onClose,
  title,
  hud,
  children,
  controls,
}: MobileFullscreenStageProps) {
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? window.innerHeight : 844,
  }));

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const updateSize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    window.addEventListener('orientationchange', updateSize);

    // Best-effort native fullscreen + landscape lock on supported mobile browsers
    const docEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (mode: string) => Promise<void>;
      unlock?: () => void;
    };

    try {
      if (!document.fullscreenElement && typeof docEl.requestFullscreen === 'function') {
        void docEl.requestFullscreen().catch(() => undefined);
      }
      if (typeof orientation?.lock === 'function') {
        void orientation.lock('landscape').catch(() => undefined);
      }
    } catch {
      // Orientation lock not supported (e.g. iOS Safari) — CSS rotation fallback handles it cleanly
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('orientationchange', updateSize);
      window.removeEventListener('keydown', onKeyDown);
      try {
        if (typeof orientation?.unlock === 'function') {
          orientation.unlock();
        }
        if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
          void document.exitFullscreen().catch(() => undefined);
        }
      } catch {
        // Ignore cleanup errors
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  const isPortrait = viewport.h > viewport.w && viewport.w < 768;

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#10324E] overflow-hidden select-none touch-none"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} a schermo intero`}
    >
      <div
        className="flex flex-col justify-between bg-[#10324E]"
        style={
          isPortrait
            ? {
                position: 'fixed',
                top: '50%',
                left: '50%',
                width: `${viewport.h}px`,
                height: `${viewport.w}px`,
                transform: 'translate(-50%, -50%) rotate(90deg)',
              }
            : {
                width: '100%',
                height: '100%',
              }
        }
      >
        {/* Slim Top Bar with HUD & Close */}
        <div className="flex items-center justify-between gap-3 px-3.5 py-2 bg-[#10324E]/95 border-b border-[#C48F1A]/50 shrink-0">
          <div className="flex items-center gap-3 min-w-0 text-[#F8F2E4]">
            <span className="font-serif text-base sm:text-lg text-[#F3D27A] truncate">
              {title}
            </span>
            {hud && <div className="flex items-center gap-3 text-xs tabular-nums shrink-0">{hud}</div>}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi schermo intero"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-[#9E2118] text-white text-xs font-semibold hover:bg-[#7A1811] active:scale-95 transition-transform cursor-pointer shrink-0 min-h-[38px] min-w-[38px]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Chiudi</span>
          </button>
        </div>

        {/* Maximized Game Canvas Area */}
        <div className="flex-1 min-h-0 flex items-center justify-center p-1.5 sm:p-2 relative overflow-hidden">
          {children}
        </div>

        {/* Optional Bottom Touch Bar */}
        {controls && (
          <div className="px-3 py-2 bg-[#10324E]/95 border-t border-[#C48F1A]/30 shrink-0">
            {controls}
          </div>
        )}
      </div>
    </div>
  );
}
