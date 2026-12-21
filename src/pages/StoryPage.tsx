import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SiteLayout } from '../components/SiteLayout';
import { StorySection } from '../components/StorySection';

export default function StoryPage() {
  return (
    <SiteLayout>
      <StorySection />
      <div className="bg-[#F3EFE6] border-t border-[#DDD4C4] py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-serif italic text-xl text-[#23201B]">
            Scopri i luoghi e gli orari del 9 Maggio
          </p>
          <Link
            to="/matrimonio"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#4A5D3A] text-white text-sm font-medium hover:bg-[#37472B] transition-colors whitespace-nowrap"
          >
            <span>Il Nostro Matrimonio</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </SiteLayout>
  );
}
