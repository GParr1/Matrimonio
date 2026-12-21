import { motion } from 'framer-motion';
import { WEDDING_CONFIG, WEDDING_IMAGES } from '../config/weddingConfig';
import { EditorialImage } from './EditorialImage';
import { OliveSprigMark, SectionHeading } from './GreekOrnament';

export function StorySection() {
  return (
    <section id="storia" className="py-20 md:py-28 px-6 bg-[#FAF8F3]">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
          {/* Left Editorial Narrative */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <SectionHeading
                kicker="Capitolo I · Le Nostre Radici"
                title="La Nostra Storia"
                align="left"
              />

              <div className="mt-8 space-y-5 text-[15px] sm:text-base leading-[1.85] text-[#453F35] max-w-2xl">
                <p className="first-letter:font-serif first-letter:text-6xl first-letter:font-medium first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-[0.82] first-letter:text-[#4A5D3A]">
                  {WEDDING_CONFIG.storia.introduzione}
                </p>
                <p>{WEDDING_CONFIG.storia.paragrafoSecondo}</p>
              </div>

              {/* Editorial Pull Quote */}
              <blockquote className="mt-10 py-6 border-y border-[#DDD4C4] max-w-2xl">
                <p className="font-serif italic text-2xl sm:text-[1.65rem] text-[#1F4E6C] leading-snug">
                  {WEDDING_CONFIG.storia.citazione}
                </p>
              </blockquote>
            </div>

            <div className="mt-10 flex items-center gap-4 text-xs tracking-[0.18em] uppercase text-[#5C5549]">
              <OliveSprigMark className="w-16 h-6 text-[#4A5D3A] shrink-0" />
              <span>{WEDDING_CONFIG.dataBreve} · {WEDDING_CONFIG.regione}</span>
            </div>
          </div>

          {/* Right Portrait Image */}
          <motion.figure
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex flex-col"
          >
            <div className="relative flex-1 min-h-[420px] lg:min-h-0 overflow-hidden bg-[#F3EFE6] border border-[#DDD4C4]">
              <EditorialImage
                src={WEDDING_IMAGES.storyCouple}
                alt="Giovanni e Alma passeggiano tra gli ulivi secolari della Calabria al tramonto"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <figcaption className="mt-3 font-serif italic text-sm text-[#5C5549]">
              Fig. 01 — Tra gli ulivi secolari della costa calabrese, verso il mare Ionio
            </figcaption>
          </motion.figure>
        </div>

        {/* Clean Hairline Timeline */}
        <div className="mt-20 pt-12 border-t border-[#DDD4C4]">
          <p className="text-xs font-medium tracking-[0.22em] uppercase text-[#765B29] mb-8">
            Le tappe del nostro cammino
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
            {WEDDING_CONFIG.storia.timeline.map((step, index) => (
              <motion.article
                key={step.anno}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{
                  duration: 0.5,
                  delay: index * 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="flex flex-col border-t border-[#9A7B3E]/45 pt-5"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-serif text-3xl font-medium text-[#1F4E6C] tabular-nums">
                    {step.anno}
                  </span>
                  <span className="text-[11px] tracking-wider uppercase text-[#5C5549]">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="mt-3 font-serif text-2xl font-medium text-[#23201B]">
                  {step.titolo}
                </h3>
                <p className="mt-1 text-xs text-[#765B29]">{step.luogo}</p>
                <p className="mt-3 text-sm leading-relaxed text-[#5C5549]">
                  {step.testo}
                </p>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
