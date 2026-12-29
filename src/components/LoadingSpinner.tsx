import { Loader2 } from 'lucide-react';

interface LoadingOverlayProps {
  message: string;
  submessage?: string;
}

export function LoadingOverlay({ message, submessage }: LoadingOverlayProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="fixed inset-0 z-[70] bg-[#10324E]/55 backdrop-blur-[2px] flex items-center justify-center p-6"
    >
      <div className="bg-[#FCF9F1] border-2 border-[#C48F1A] rounded-3xl shadow-2xl px-8 py-7 max-w-xs w-full text-center flex flex-col items-center gap-3">
        <div className="w-14 h-14 rounded-full bg-[#EAF0F5] border-2 border-[#194B73]/25 flex items-center justify-center">
          <Loader2
            className="w-7 h-7 text-[#194B73] animate-spin"
            aria-hidden="true"
          />
        </div>
        <p className="font-serif text-xl font-semibold text-[#10324E]">
          {message}
        </p>
        {submessage && (
          <p className="text-xs text-[#4E4536] leading-relaxed">{submessage}</p>
        )}
      </div>
    </div>
  );
}
