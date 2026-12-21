import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SiteLayout } from '../components/SiteLayout';
import { WeddingDetailsSection } from '../components/WeddingDetailsSection';

export default function WeddingPage() {
  return (
    <SiteLayout>
      <WeddingDetailsSection />
      <div className="bg-[#10324E] text-[#F8F2E4] py-12 px-6 border-t-4 border-[#C48F1A]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-serif italic text-2xl text-[#F3D27A]">
            Hai già verificato gli orari? Facci sapere se sarai con noi
          </p>
          <Link
            to="/rsvp"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#C48F1A] text-[#10324E] text-sm font-bold uppercase tracking-wider hover:bg-[#F3D27A] transition-colors whitespace-nowrap"
          >
            <span>Conferma Presenza</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </SiteLayout>
  );
}
