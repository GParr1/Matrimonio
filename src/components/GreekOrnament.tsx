interface SectionHeadingProps {
  kicker: string;
  title: string;
  subtitle?: string;
  tone?: 'gold' | 'ceramic';
  align?: 'center' | 'left';
}

export function SectionHeading({
  kicker,
  title,
  subtitle,
  tone = 'gold',
  align = 'center',
}: SectionHeadingProps) {
  const isCentered = align === 'center';
  return (
    <div className={isCentered ? 'text-center max-w-2xl mx-auto' : 'text-left max-w-2xl'}>
      <p className="font-classical text-[11px] sm:text-xs font-medium tracking-[0.24em] uppercase text-[#6B4A08] mb-3">
        {kicker}
      </p>
      <h2 className="font-serif text-4xl sm:text-5xl font-medium text-[#1F1B14] leading-[1.06]">
        {title}
      </h2>
      <div
        aria-hidden="true"
        className={`mt-5 ${tone === 'ceramic' ? 'greek-meander-ceramic' : 'greek-meander-border'} w-64 sm:w-80 md:w-[26rem] max-w-full ${isCentered ? 'mx-auto' : ''}`}
      />
      {subtitle && (
        <p className="mt-5 text-[15px] leading-relaxed text-[#4E4536] font-sans">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export function OliveSprigMark({ className = 'w-16 h-6 text-[#2E4420]' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M8 20C24 14 48 11 72 13"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M24 15C21 9 26 5 30 11C28 13 26 14 24 15Z"
        stroke="currentColor"
        strokeWidth="1.1"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <path
        d="M36 13C34 7 40 4 43 10C41 12 39 13 36 13Z"
        stroke="currentColor"
        strokeWidth="1.1"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <path
        d="M49 12C48 6 54 4 57 10C54 11 52 12 49 12Z"
        stroke="currentColor"
        strokeWidth="1.1"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <path
        d="M29 15C31 21 37 22 39 16C35 15 32 15 29 15Z"
        stroke="currentColor"
        strokeWidth="1.1"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <path
        d="M44 13C46 19 52 21 54 15C50 14 47 13 44 13Z"
        stroke="currentColor"
        strokeWidth="1.1"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <circle cx="62" cy="17" r="2.2" fill="#9E2118" fillOpacity="0.78" />
    </svg>
  );
}
