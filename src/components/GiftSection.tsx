import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { WEDDING_CONFIG } from '../config/weddingConfig';

export function GiftSection() {
  const [copied, setCopied] = useState(false);

  const handleCopyIban = async () => {
    try {
      await navigator.clipboard.writeText(WEDDING_CONFIG.regalo.iban.replace(/\s+/g, ''));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="regalo" className="bg-[#F2E3BA]">
      {/* Blu Ceramica Header Band */}
      <div className="bg-[#194B73] text-[#F8F2E4] py-16 md:py-20 px-6 border-b-4 border-[#C48F1A]">
        <div className="max-w-3xl mx-auto text-center">
          <p className="font-classical text-xs tracking-[0.26em] uppercase text-[#F3D27A] mb-3">
            Capitolo V · Un Pensiero
          </p>
          <h1 className="font-serif text-5xl sm:text-6xl font-medium text-white">
            {WEDDING_CONFIG.regalo.titolo}
          </h1>
          <div className="greek-meander-border w-64 sm:w-80 md:w-[26rem] max-w-full mx-auto my-5" aria-hidden="true" />
          <p className="text-[15px] text-[#F8F2E4]/95 leading-relaxed">
            {WEDDING_CONFIG.regalo.descrizione}
          </p>
        </div>
      </div>

      <div className="py-16 md:py-24 px-6">
        <div className="max-w-3xl mx-auto">
          <div className="bg-[#10324E] text-[#F8F2E4] border-2 border-[#C48F1A] rounded-3xl shadow-sm p-7 sm:p-11">
            <p className="font-classical text-[11px] tracking-[0.24em] uppercase text-[#F3D27A] mb-6 text-center">
              Coordinate Bancarie · Viaggio di Nozze
            </p>
            <dl className="divide-y divide-[#C48F1A]/40">
              <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <dt className="text-xs font-semibold tracking-[0.16em] uppercase text-[#F3D27A]">
                  Intestatario
                </dt>
                <dd className="text-sm font-medium text-white">
                  {WEDDING_CONFIG.regalo.intestatario}
                </dd>
              </div>
              <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <dt className="text-xs font-semibold tracking-[0.16em] uppercase text-[#F3D27A]">
                  Istituto
                </dt>
                <dd className="text-sm font-medium text-white">
                  {WEDDING_CONFIG.regalo.banca}
                </dd>
              </div>
              <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <dt className="text-xs font-semibold tracking-[0.16em] uppercase text-[#F3D27A]">
                  IBAN
                </dt>
                <dd className="flex flex-wrap items-center gap-3">
                  <code className="font-mono text-xs sm:text-sm text-[#F3D27A] font-semibold tabular-nums tracking-wide">
                    {WEDDING_CONFIG.regalo.iban}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyIban}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#C48F1A] text-[#10324E] text-xs font-bold uppercase tracking-wider hover:bg-[#F3D27A] transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copiato</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copia</span>
                      </>
                    )}
                  </button>
                </dd>
              </div>
              <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <dt className="text-xs font-semibold tracking-[0.16em] uppercase text-[#F3D27A]">
                  Causale
                </dt>
                <dd className="text-sm font-medium text-white">
                  {WEDDING_CONFIG.regalo.causale}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
