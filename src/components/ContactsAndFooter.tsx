import { Link } from 'react-router-dom';
import { Mail, Phone } from 'lucide-react';
import { WEDDING_CONFIG } from '../config/weddingConfig';
import { OliveSprigMark } from './GreekOrnament';
import { useInvite } from '../context/InviteContext';

export function ContactsSection() {
  return (
    <section id="contatti" className="bg-[#F8F2E4]">
      {/* Verde Ulivo Header Band */}
      <div className="bg-[#2E4420] text-[#F8F2E4] py-16 md:py-20 px-6 border-b-4 border-[#C48F1A]">
        <div className="max-w-4xl mx-auto text-center">
          <p className="font-classical text-xs tracking-[0.26em] uppercase text-[#F3D27A] mb-3">
            Informazioni &amp; Supporto
          </p>
          <h1 className="font-serif text-5xl sm:text-6xl font-medium text-white">
            Contatti
          </h1>
          <div className="greek-meander-border w-64 sm:w-80 md:w-[26rem] max-w-full mx-auto my-5" aria-hidden="true" />
          <p className="text-[15px] text-[#F8F2E4]/90 max-w-xl mx-auto leading-relaxed">
            Per qualsiasi domanda su orari, alloggi nei dintorni di Lamezia Terme e Maida, trasporti o esigenze particolari, scriveteci o chiamateci senza esitazione.
          </p>
        </div>
      </div>

      <div className="py-16 md:py-24 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            {WEDDING_CONFIG.contatti.map((contatto, idx) => (
              <div
                key={contatto.nome}
                className="bg-[#FCF9F1] border border-[#CDB88E] rounded-3xl shadow-sm overflow-hidden flex flex-col text-center"
              >
                <div
                  className={`py-4 px-6 text-[#F8F2E4] ${
                    idx === 0 ? 'bg-[#194B73]' : 'bg-[#9E2118]'
                  }`}
                >
                  <p className="font-classical text-[11px] font-medium tracking-[0.22em] uppercase text-[#F3D27A]">
                    {contatto.ruolo}
                  </p>
                  <h2 className="mt-1 font-serif text-3xl text-white">
                    {contatto.nome}
                  </h2>
                </div>

                <div className="p-7 flex flex-col gap-3.5 text-sm text-[#1F1B14]">
                  <a
                    href={`tel:${contatto.telefono.replace(/\s+/g, '')}`}
                    className="inline-flex items-center justify-center gap-2 font-medium text-[#194B73] hover:text-[#10324E] transition-colors tabular-nums"
                  >
                    <Phone className="w-4 h-4 text-[#6B4A08]" aria-hidden="true" />
                    <span>{contatto.telefono}</span>
                  </a>
                  <a
                    href={`mailto:${contatto.email}`}
                    className="inline-flex items-center justify-center gap-2 font-medium text-[#2E4420] hover:text-[#213217] transition-colors"
                  >
                    <Mail className="w-4 h-4 text-[#6B4A08]" aria-hidden="true" />
                    <span>{contatto.email}</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const { invitation, openModal } = useInvite();

  return (
    <footer className="bg-[#10324E] text-[#F8F2E4] pt-14 pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-14 px-6 border-t-4 border-[#C48F1A]">
      <div className="max-w-7xl mx-auto flex flex-col items-center text-center">
        <OliveSprigMark className="w-16 h-6 text-[#F3D27A] mb-5" />
        <p className="font-serif text-3xl sm:text-4xl text-white tracking-wide">
          {WEDDING_CONFIG.titoloCoppia}
        </p>
        <p className="mt-2 font-classical text-xs tracking-[0.22em] uppercase text-[#F3D27A]">
          {WEDDING_CONFIG.tema} · {WEDDING_CONFIG.dataTesto}
        </p>
        <p className="mt-1.5 font-serif italic text-lg text-[#F8F2E4]/90">
          {WEDDING_CONFIG.sigilloFinale}
        </p>

        <div className="greek-meander-border w-64 sm:w-80 md:w-96 max-w-full my-7" aria-hidden="true" />

        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-[#F8F2E4]/90">
          <Link to="/" className="hover:text-[#F3D27A] transition-colors">Home</Link>
          <Link to="/matrimonio" className="hover:text-[#F3D27A] transition-colors">Matrimonio</Link>
          <Link to="/rsvp" className="hover:text-[#F3D27A] transition-colors">RSVP</Link>
          {invitation?.haBnB && (
            <Link to="/bnb" className="hover:text-[#F3D27A] transition-colors font-semibold text-[#F3D27A]">
              B&amp;B
            </Link>
          )}
          <Link to="/tableau" className="hover:text-[#F3D27A] transition-colors">Tableau</Link>
          <Link to="/galleria" className="hover:text-[#F3D27A] transition-colors">Galleria</Link>
          <Link to="/giochi" className="hover:text-[#F3D27A] transition-colors">Giochi</Link>
          <Link to="/regalo" className="hover:text-[#F3D27A] transition-colors">Regalo</Link>
          <Link to="/contatti" className="hover:text-[#F3D27A] transition-colors">Contatti</Link>
          <button
            type="button"
            onClick={openModal}
            className="hover:text-[#F3D27A] transition-colors cursor-pointer"
          >
            Codice invito
          </button>
          <Link to="/admin" className="text-[#F3D27A] hover:text-white transition-colors font-semibold">
            Area Sposi
          </Link>
        </div>
      </div>
    </footer>
  );
}
