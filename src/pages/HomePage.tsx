import { Link } from 'react-router-dom';
import { ArrowRight, Camera, Coins, Flower2, Trophy, Zap } from 'lucide-react';
import { SiteLayout } from '../components/SiteLayout';
import { HeroSection } from '../components/HeroSection';
import { EditorialImage } from '../components/EditorialImage';
import { SectionHeading } from '../components/GreekOrnament';
import { WEDDING_CONFIG, WEDDING_IMAGES } from '../config/weddingConfig';
import { getPrefetchHandlers } from '../utils/routePrefetch';

const CHAPTER_LINKS = [
  {
    index: '01',
    title: 'Il Nostro Matrimonio',
    summary: 'Chiesa di San Domenico alle ore 16:00 a Lamezia Terme e ricevimento a Tenuta Balzano, Maida.',
    to: '/matrimonio',
    image: WEDDING_IMAGES.ceremony,
    width: 697,
    height: 487,
    barClass: 'bg-[#194B73] text-[#F8F2E4]',
    linkClass: 'text-[#194B73]',
  },
  {
    index: '02',
    title: 'Tableau Mariage',
    summary: 'Scopri la disposizione dei tavoli per la serata a Tenuta Balzano: nomi e assegnazioni saranno pubblicati qui prima del matrimonio.',
    to: '/tableau',
    image: WEDDING_IMAGES.tableauBanner,
    width: 800,
    height: 597,
    barClass: 'bg-[#2E4420] text-[#F8F2E4]',
    linkClass: 'text-[#2E4420]',
  },
  {
    index: '03',
    title: 'Galleria Fotografica',
    summary: 'Atmosfere ed echi del nostro matrimonio e lo spazio dove condividere le fotografie della festa.',
    to: '/galleria',
    image: WEDDING_IMAGES.calabriaCoast,
    width: 800,
    height: 597,
    barClass: 'bg-[#9E2118] text-[#F8F2E4]',
    linkClass: 'text-[#9E2118]',
  },
] as const;

export default function HomePage() {
  return (
    <SiteLayout heroOverlay>
      <HeroSection />

      {/* Deep Blu Ceramica Theme Showcase Band */}
      <section className="py-20 md:py-24 px-6 bg-[#194B73] text-[#F8F2E4] border-y-4 border-[#C48F1A]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7">
            <p className="font-classical text-[11px] sm:text-xs font-medium tracking-[0.26em] uppercase text-[#F3D27A]">
              Il Tema del Matrimonio
            </p>
            <h2 className="mt-2 font-serif italic text-4xl sm:text-6xl text-white">
              {WEDDING_CONFIG.tema}
            </h2>
            <div className="greek-meander-border w-64 sm:w-80 md:w-[26rem] max-w-full my-5" aria-hidden="true" />
            <p className="text-[15px] leading-[1.85] text-[#F8F2E4]/95 max-w-xl">
              I colori delle ceramiche dipinte a mano, il profumo dei limoni, del bergamotto e della zagara bianca, la forza dei rami d’ulivo e il tocco vivo del peperoncino calabrese: questo è il filo che unisce la cerimonia alla <strong className="text-[#F3D27A]">Chiesa di San Domenico</strong> a Lamezia Terme e la festa tra gli ulivi di <strong className="text-[#F3D27A]">Tenuta Balzano</strong> a Maida.
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="aspect-square overflow-hidden border-2 border-[#C48F1A] bg-[#10324E] p-1.5">
              <EditorialImage
                src={WEDDING_IMAGES.centerpiece}
                alt="Centrotavola Echi di Magna Grecia in ceramica blu con arance, limoni, fiori bianchi di zagara, ulivo e peperoncini calabresi"
                width={720}
                height={720}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Chapter Index on Warm Oro & Agrumi Parchment */}
      <section className="py-20 md:py-24 px-6 bg-[#F2E5C4]">
        <div className="max-w-7xl mx-auto">
          <SectionHeading
            kicker="Dalle radici della Magna Grecia alle nostre tradizioni"
            title="Esplora il nostro giorno"
            subtitle="Ogni dettaglio del matrimonio ha una pagina dedicata: sfogliale con calma e conferma la tua presenza entro il 31 Marzo 2027."
            tone="ceramic"
          />

          <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
            {CHAPTER_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                {...getPrefetchHandlers(item.to)}
                className="group flex flex-col bg-[#FCF9F1] border-2 border-[#C48F1A]/70 hover:border-[#194B73] transition-colors overflow-hidden"
              >
                <div className={`px-6 py-3 flex items-center justify-between ${item.barClass}`}>
                  <span className="font-classical text-[11px] font-medium tracking-[0.22em] uppercase text-[#F3D27A] tabular-nums">
                    Capitolo {item.index}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#F3D27A] transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </div>

                <div className="aspect-[4/3] overflow-hidden bg-[#EFE5CE]">
                  <EditorialImage
                    src={item.image}
                    alt={item.title}
                    width={item.width}
                    height={item.height}
                    className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                </div>

                <div className="p-7 flex flex-col flex-1">
                  <h3 className={`font-serif text-3xl font-semibold ${item.linkClass}`}>
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#4E4536] flex-1">
                    {item.summary}
                  </p>
                  <span className={`mt-6 inline-flex items-center gap-2 text-xs font-bold tracking-wider uppercase ${item.linkClass}`}>
                    <span>Apri pagina</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>

          {/* High-Contrast Color-Blocked Quick Actions */}
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <Link
              to="/rsvp"
              {...getPrefetchHandlers('/rsvp')}
              className="p-7 bg-[#2E4420] text-[#F8F2E4] border border-[#C48F1A] hover:bg-[#213217] transition-colors flex flex-col justify-between"
            >
              <div>
                <p className="font-classical text-[11px] font-medium tracking-[0.18em] uppercase text-[#F3D27A]">
                  Entro il {WEDDING_CONFIG.scadenzaRsvp}
                </p>
                <h3 className="mt-1.5 font-serif text-3xl text-white">Conferma RSVP</h3>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#F3D27A]">
                Rispondi ora <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </Link>

            <Link
              to="/regalo"
              {...getPrefetchHandlers('/regalo')}
              className="p-7 bg-[#194B73] text-[#F8F2E4] border border-[#C48F1A] hover:bg-[#10324E] transition-colors flex flex-col justify-between"
            >
              <div>
                <p className="font-classical text-[11px] font-medium tracking-[0.18em] uppercase text-[#F3D27A]">
                  Un pensiero
                </p>
                <h3 className="mt-1.5 font-serif text-3xl text-white">Il Nostro Viaggio</h3>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#F3D27A]">
                Dettagli lista nozze <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </Link>

            <Link
              to="/contatti"
              {...getPrefetchHandlers('/contatti')}
              className="p-7 bg-[#9E2118] text-[#F8F2E4] border border-[#C48F1A] hover:bg-[#7A1811] transition-colors flex flex-col justify-between"
            >
              <div>
                <p className="font-classical text-[11px] font-medium tracking-[0.18em] uppercase text-[#F3D27A]">
                  Supporto &amp; Info
                </p>
                <h3 className="mt-1.5 font-serif text-3xl text-white">Contatti</h3>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#F3D27A]">
                Scrivici o chiamaci <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Games & Challenge Showcase with Couple Caricature */}
      <section className="py-20 md:py-24 px-6 bg-[#10324E] text-[#F8F2E4] border-t-4 border-[#C48F1A]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-5 order-2 lg:order-1">
            <div className="max-w-sm mx-auto lg:max-w-none bg-[#FCF9F1] p-3 sm:p-4 border-2 border-[#C48F1A] shadow-xl">
              <div className="aspect-[600/635] overflow-hidden bg-[#F7F5F0]">
                <EditorialImage
                  src={WEDDING_IMAGES.sposiCaricatureCard}
                  alt="Caricatura illustrata di Giovanni e Alma per i giochi del matrimonio"
                  width={600}
                  height={635}
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 order-1 lg:order-2 space-y-6">
            <div>
              <p className="font-classical text-[11px] sm:text-xs font-medium tracking-[0.26em] uppercase text-[#F3D27A]">
                Giochi &amp; Sfida degli Invitati
              </p>
              <h2 className="mt-2 font-serif italic text-4xl sm:text-5xl text-white leading-tight">
                Gioca con Giovanni &amp; Alma
              </h2>
              <div className="greek-meander-border w-64 sm:w-80 max-w-full my-5" aria-hidden="true" />
              <p className="text-[15px] leading-[1.8] text-[#F8F2E4]/90 max-w-xl">
                Sfida gli altri invitati e porta il tuo tavolo in testa alla classifica per vincere il <strong className="text-[#F3D27A]">premio del viaggio di nozze</strong>: completa la caccia al tesoro fotografica o corri e salta con le nostre caricature personalizzate.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Link
                to="/giochi?tab=caccia"
                {...getPrefetchHandlers('/giochi')}
                className="group p-4 bg-[#FCF9F1] text-[#10324E] border border-[#C48F1A] hover:bg-[#FDF6E2] transition-colors flex items-start gap-3.5"
              >
                <div className="w-10 h-10 rounded-full bg-[#194B73] text-[#F3D27A] flex items-center justify-center shrink-0">
                  <Camera className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-serif text-xl font-semibold text-[#194B73] group-hover:underline">
                    Caccia al Tesoro
                  </h3>
                  <p className="text-xs text-[#4E4536] mt-0.5 leading-relaxed">
                    Carica le foto delle missioni direttamente in Galleria.
                  </p>
                </div>
              </Link>

              <Link
                to="/giochi?tab=monete"
                {...getPrefetchHandlers('/giochi')}
                className="group p-4 bg-[#FCF9F1] text-[#10324E] border border-[#C48F1A] hover:bg-[#FDF6E2] transition-colors flex items-start gap-3.5"
              >
                <div className="w-10 h-10 rounded-full bg-[#C48F1A] text-[#10324E] flex items-center justify-center shrink-0">
                  <Coins className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-serif text-xl font-semibold text-[#194B73] group-hover:underline">
                    Salto delle Monete
                  </h3>
                  <p className="text-xs text-[#4E4536] mt-0.5 leading-relaxed">
                    Platform con monete, blocchi “?” e l’arco nuziale finale.
                  </p>
                </div>
              </Link>

              <Link
                to="/giochi?tab=corsa"
                {...getPrefetchHandlers('/giochi')}
                className="group p-4 bg-[#FCF9F1] text-[#10324E] border border-[#C48F1A] hover:bg-[#FDF6E2] transition-colors flex items-start gap-3.5"
              >
                <div className="w-10 h-10 rounded-full bg-[#2E4420] text-[#F3D27A] flex items-center justify-center shrink-0">
                  <Zap className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-serif text-xl font-semibold text-[#194B73] group-hover:underline">
                    Corsa degli Sposi
                  </h3>
                  <p className="text-xs text-[#4E4536] mt-0.5 leading-relaxed">
                    Scegli la caricatura di Giovanni o Alma e salta gli ostacoli.
                  </p>
                </div>
              </Link>

              <Link
                to="/giochi?tab=bouquet"
                {...getPrefetchHandlers('/giochi')}
                className="group p-4 bg-[#FCF9F1] text-[#10324E] border border-[#C48F1A] hover:bg-[#FDF6E2] transition-colors flex items-start gap-3.5"
              >
                <div className="w-10 h-10 rounded-full bg-[#C48F1A]/90 text-[#10324E] flex items-center justify-center shrink-0">
                  <Flower2 className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-serif text-xl font-semibold text-[#194B73] group-hover:underline">
                    Lancio del Bouquet
                  </h3>
                  <p className="text-xs text-[#4E4536] mt-0.5 leading-relaxed">
                    Guida il bouquet tra gli ulivi e raccogli i cuori in volo.
                  </p>
                </div>
              </Link>

              <Link
                to="/giochi?tab=classifica"
                {...getPrefetchHandlers('/giochi')}
                className="group p-4 bg-[#FCF9F1] text-[#10324E] border border-[#C48F1A] hover:bg-[#FDF6E2] transition-colors flex items-start gap-3.5 sm:col-span-2"
              >
                <div className="w-10 h-10 rounded-full bg-[#9E2118] text-[#F3D27A] flex items-center justify-center shrink-0">
                  <Trophy className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-serif text-xl font-semibold text-[#194B73] group-hover:underline">
                    Classifica Live
                  </h3>
                  <p className="text-xs text-[#4E4536] mt-0.5 leading-relaxed">
                    Guarda sia la classifica degli invitati sia quella dei tavoli.
                  </p>
                </div>
              </Link>
            </div>

            <div className="pt-1">
              <Link
                to="/giochi"
                {...getPrefetchHandlers('/giochi')}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#C48F1A] text-[#10324E] text-sm font-bold hover:bg-[#E8C15A] transition-colors"
              >
                <span>Apri tutti i giochi</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
