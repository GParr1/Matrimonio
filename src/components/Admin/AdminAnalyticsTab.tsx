import { useMemo } from 'react';
import { BedDouble, CheckCircle2, Clock, Gift, Phone, Users, XCircle } from 'lucide-react';
import type { BnbStructure, Invitation, RsvpRecord } from '../../types/wedding';

interface AdminAnalyticsTabProps {
  invitations: Invitation[];
  rsvps: RsvpRecord[];
  bnbs: BnbStructure[];
}

interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

function SvgDonut({ slices, centerLabel, centerSub }: { slices: DonutSlice[]; centerLabel: string; centerSub: string }) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const arcs = total > 0
    ? slices
        .filter((s) => s.value > 0)
        .map((s) => {
          const length = (s.value / total) * circumference;
          const arc = { ...s, length, dashOffset: -offset };
          offset += length;
          return arc;
        })
    : [];

  return (
    <div className="relative w-40 h-40 shrink-0 mx-auto">
      <svg viewBox="0 0 144 144" className="w-full h-full -rotate-90" role="img" aria-label={centerSub}>
        <circle cx="72" cy="72" r={radius} fill="none" stroke="#EFE5CE" strokeWidth="22" />
        {arcs.map((arc) => (
          <circle
            key={arc.label}
            cx="72"
            cy="72"
            r={radius}
            fill="none"
            stroke={arc.color}
            strokeWidth="22"
            strokeDasharray={`${arc.length} ${circumference}`}
            strokeDashoffset={arc.dashOffset}
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="font-serif text-3xl font-semibold text-[#10324E] leading-none tabular-nums">
          {centerLabel}
        </span>
        <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-[#4E4536]">
          {centerSub}
        </span>
      </div>
    </div>
  );
}

export function AdminAnalyticsTab({ invitations, rsvps, bnbs }: AdminAnalyticsTabProps) {
  const metrics = useMemo(() => {
    let invAdulti = 0;
    let invBambini = 0;
    let provvSiAdulti = 0;
    let provvSiBambini = 0;
    let provvSiFamiglie = 0;
    let provvNoFamiglie = 0;
    let provvAttesaFamiglie = 0;

    let bombTotali = 0;
    let bombSi = 0;
    let bombAttesa = 0;
    let bombNo = 0;

    let bnbAssegnati = 0;
    let bnbDaAssegnare = 0;
    let bnbNonRichiesto = 0;

    const familyRows: Array<{
      id: string;
      nome: string;
      bomboniere: number;
      adulti: number;
      bambini: number;
      status: 'si' | 'no' | 'in_attesa';
    }> = [];

    for (const inv of invitations) {
      const a = inv.adulti ?? Math.max(1, inv.numeroOspitiStimati ?? 1);
      const b = inv.bambini ?? 0;
      const bomb = inv.bomboniere ?? 1;
      const status = inv.confermaProvvisoria || 'in_attesa';

      invAdulti += a;
      invBambini += b;
      bombTotali += bomb;

      if (status === 'si') {
        provvSiAdulti += a;
        provvSiBambini += b;
        provvSiFamiglie++;
        bombSi += bomb;
      } else if (status === 'no') {
        provvNoFamiglie++;
        bombNo += bomb;
      } else {
        provvAttesaFamiglie++;
        bombAttesa += bomb;
      }

      if (inv.haBnB) {
        if (inv.bnbId?.trim()) bnbAssegnati++;
        else bnbDaAssegnare++;
      } else {
        bnbNonRichiesto++;
      }

      familyRows.push({
        id: inv.id,
        nome: inv.nomeVisualizzato,
        bomboniere: bomb,
        adulti: a,
        bambini: b,
        status,
      });
    }

    familyRows.sort((x, y) => y.bomboniere - x.bomboniere || x.nome.localeCompare(y.nome));

    const rsvpSi = rsvps.filter((r) => r.partecipa === 'si');
    const rsvpNo = rsvps.filter((r) => r.partecipa === 'no');
    const rsvpTotPersone = rsvpSi.reduce((s, r) => s + (r.numeroPartecipanti ?? 1), 0);
    const rsvpBambini = rsvpSi.reduce((s, r) => s + (r.bambini ?? 0), 0);
    const rsvpAdulti = Math.max(0, rsvpTotPersone - rsvpBambini);

    const unassignedBnbs = invitations.filter((i) => i.haBnB && !i.bnbId?.trim());

    return {
      totFamiglie: invitations.length,
      invAdulti,
      invBambini,
      invTotPersone: invAdulti + invBambini,
      provvSiFamiglie,
      provvNoFamiglie,
      provvAttesaFamiglie,
      provvSiAdulti,
      provvSiBambini,
      provvSiTotPersone: provvSiAdulti + provvSiBambini,
      rsvpSiFamiglie: rsvpSi.length,
      rsvpNoFamiglie: rsvpNo.length,
      rsvpAdulti,
      rsvpBambini,
      rsvpTotPersone,
      bombTotali,
      bombSi,
      bombAttesa,
      bombNo,
      familyRows,
      bnbAssegnati,
      bnbDaAssegnare,
      bnbNonRichiesto,
      unassignedBnbs,
    };
  }, [invitations, rsvps]);

  const comparisonGroups = [
    {
      label: 'Famiglie / Inviti',
      lista: metrics.totFamiglie,
      provv: metrics.provvSiFamiglie,
      rsvp: metrics.rsvpSiFamiglie,
    },
    {
      label: 'Adulti',
      lista: metrics.invAdulti,
      provv: metrics.provvSiAdulti,
      rsvp: metrics.rsvpAdulti,
    },
    {
      label: 'Bambini',
      lista: metrics.invBambini,
      provv: metrics.provvSiBambini,
      rsvp: metrics.rsvpBambini,
    },
    {
      label: 'Totale Persone',
      lista: metrics.invTotPersone,
      provv: metrics.provvSiTotPersone,
      rsvp: metrics.rsvpTotPersone,
    },
  ];

  const maxComparison = Math.max(
    1,
    ...comparisonGroups.flatMap((g) => [g.lista, g.provv, g.rsvp])
  );

  const maxFamilyBomb = Math.max(1, ...metrics.familyRows.map((f) => f.bomboniere));

  const ageBars = [
    {
      label: 'Lista invitati',
      adulti: metrics.invAdulti,
      bambini: metrics.invBambini,
    },
    {
      label: 'Conferme provvisorie (Sì)',
      adulti: metrics.provvSiAdulti,
      bambini: metrics.provvSiBambini,
    },
    {
      label: 'Conferme invitati (RSVP Sì)',
      adulti: metrics.rsvpAdulti,
      bambini: metrics.rsvpBambini,
    },
  ];

  const bombSlices: DonutSlice[] = [
    { label: 'Conferma provv. Sì', value: metrics.bombSi, color: '#2E4420' },
    { label: 'In attesa', value: metrics.bombAttesa, color: '#C48F1A' },
    { label: 'Conferma provv. No', value: metrics.bombNo, color: '#9E2118' },
  ];

  const bnbSlices: DonutSlice[] = [
    { label: 'B&B assegnati', value: metrics.bnbAssegnati, color: '#2E4420' },
    { label: 'B&B da assegnare', value: metrics.bnbDaAssegnare, color: '#9E2118' },
    { label: 'Senza B&B', value: metrics.bnbNonRichiesto, color: '#194B73' },
  ];

  return (
    <div className="space-y-8">
      {/* KPI principali */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FCF9F1] border-2 border-[#C48F1A] rounded-2xl shadow-sm p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4A08] inline-flex items-center gap-1.5">
            <Gift className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Bomboniere totali</span>
          </p>
          <p className="mt-2 font-serif text-4xl font-semibold text-[#10324E] tabular-nums">
            {metrics.bombTotali}
          </p>
          <p className="mt-1 text-xs text-[#4E4536] tabular-nums">
            {metrics.bombSi} su provvisori “Sì” · {metrics.bombAttesa} in attesa
          </p>
        </div>

        <div className="bg-[#FCF9F1] border-2 border-[#194B73] rounded-2xl shadow-sm p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#194B73] inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Adulti / Bambini (Provv.)</span>
          </p>
          <p className="mt-2 font-serif text-4xl font-semibold text-[#10324E] tabular-nums">
            {metrics.provvSiAdulti} / {metrics.provvSiBambini}
          </p>
          <p className="mt-1 text-xs text-[#4E4536] tabular-nums">
            Su {metrics.invAdulti} adulti e {metrics.invBambini} bambini invitati
          </p>
        </div>

        <div className="bg-[#EDF2E8] border-2 border-[#2E4420] rounded-2xl shadow-sm p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#2E4420] inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>RSVP vs Provvisori</span>
          </p>
          <p className="mt-2 font-serif text-4xl font-semibold text-[#213217] tabular-nums">
            {metrics.rsvpTotPersone} / {metrics.provvSiTotPersone}
          </p>
          <p className="mt-1 text-xs text-[#4E4536] tabular-nums">
            Persone confermate da invitati / stimate
          </p>
        </div>

        <div
          className={`border-2 rounded-2xl shadow-sm p-5 ${
            metrics.bnbDaAssegnare > 0
              ? 'bg-[#F9EBE8] border-[#9E2118]'
              : 'bg-[#EDF2E8] border-[#2E4420]'
          }`}
        >
          <p
            className={`text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 ${
              metrics.bnbDaAssegnare > 0 ? 'text-[#9E2118]' : 'text-[#2E4420]'
            }`}
          >
            <BedDouble className="w-3.5 h-3.5" aria-hidden="true" />
            <span>B&amp;B da assegnare</span>
          </p>
          <p
            className={`mt-2 font-serif text-4xl font-semibold tabular-nums ${
              metrics.bnbDaAssegnare > 0 ? 'text-[#9E2118]' : 'text-[#213217]'
            }`}
          >
            {metrics.bnbDaAssegnare}
          </p>
          <p className="mt-1 text-xs text-[#4E4536] tabular-nums">
            {metrics.bnbAssegnati} assegnati · {bnbs.length} strutture
          </p>
        </div>
      </div>

      {/* Grafico 1: Confronto Conferme Provvisorie vs Conferme Invitati */}
      <div className="bg-white border-2 border-[#194B73]/30 rounded-3xl shadow-sm p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <p className="font-classical text-[11px] tracking-[0.22em] uppercase text-[#6B4A08]">
              Confronto diretto
            </p>
            <h2 className="mt-1 font-serif text-3xl text-[#10324E]">
              Conferme provvisorie vs Conferme degli invitati
            </h2>
          </div>
          <div className="flex flex-wrap gap-4 text-xs font-medium text-[#1F1B14]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#194B73] inline-block" aria-hidden="true" />
              Lista invitati
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#C48F1A] inline-block" aria-hidden="true" />
              Provvisorie (Sì)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#2E4420] inline-block" aria-hidden="true" />
              RSVP invitati (Sì)
            </span>
          </div>
        </div>

        <div className="space-y-6">
          {comparisonGroups.map((g) => (
            <div key={g.label} className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#10324E]">
                <span>{g.label}</span>
                <span className="text-[#4E4536] font-normal tabular-nums">
                  Scarto RSVP vs provvisorie:{' '}
                  <strong className={g.rsvp - g.provv >= 0 ? 'text-[#2E4420]' : 'text-[#9E2118]'}>
                    {g.rsvp - g.provv >= 0 ? '+' : ''}
                    {g.rsvp - g.provv}
                  </strong>
                </span>
              </div>

              <div className="space-y-1.5">
                {[
                  { key: 'lista', name: 'Invitati', val: g.lista, bg: 'bg-[#194B73]' },
                  { key: 'provv', name: 'Provvisorie', val: g.provv, bg: 'bg-[#C48F1A]' },
                  { key: 'rsvp', name: 'RSVP', val: g.rsvp, bg: 'bg-[#2E4420]' },
                ].map((bar) => {
                  const pct = Math.max(bar.val > 0 ? 3 : 0, Math.round((bar.val / maxComparison) * 100));
                  return (
                    <div key={bar.key} className="flex items-center gap-3 text-xs">
                      <span className="w-20 shrink-0 text-[#4E4536]">{bar.name}</span>
                      <div className="flex-1 h-5 rounded-full bg-[#EFE5CE] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${bar.bg} transition-all duration-300`}
                          style={{ width: `${pct}%` }}
                          aria-hidden="true"
                        />
                      </div>
                      <span className="w-8 text-right font-bold text-[#10324E] tabular-nums">
                        {bar.val}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Grafico 2 & Grafico 3 affiancati */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Proporzione Adulti / Bambini */}
        <div className="bg-white border-2 border-[#2E4420]/30 rounded-3xl shadow-sm p-6 sm:p-7">
          <p className="font-classical text-[11px] tracking-[0.22em] uppercase text-[#6B4A08]">
            Composizione ospiti
          </p>
          <h2 className="mt-1 font-serif text-2xl sm:text-3xl text-[#10324E]">
            Adulti e bambini
          </h2>

          <div className="mt-5 flex flex-wrap gap-4 text-xs font-medium text-[#1F1B14]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#194B73] inline-block" aria-hidden="true" />
              Adulti
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#C48F1A] inline-block" aria-hidden="true" />
              Bambini
            </span>
          </div>

          <div className="mt-6 space-y-5">
            {ageBars.map((row) => {
              const tot = row.adulti + row.bambini;
              const adultPct = tot > 0 ? Math.round((row.adulti / tot) * 100) : 0;
              const kidPct = tot > 0 ? 100 - adultPct : 0;
              return (
                <div key={row.label}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-[#10324E]">{row.label}</span>
                    <span className="tabular-nums text-[#4E4536]">
                      <strong className="text-[#194B73]">{row.adulti} ad.</strong> ({adultPct}%) ·{' '}
                      <strong className="text-[#6B4A08]">{row.bambini} bamb.</strong> ({kidPct}%)
                    </span>
                  </div>
                  <div className="w-full h-7 rounded-full bg-[#EFE5CE] flex overflow-hidden">
                    {tot > 0 && (
                      <>
                        <div
                          className="h-full bg-[#194B73] flex items-center justify-center text-[11px] font-bold text-white tabular-nums"
                          style={{ width: `${adultPct}%` }}
                        >
                          {adultPct >= 14 ? row.adulti : ''}
                        </div>
                        <div
                          className="h-full bg-[#C48F1A] flex items-center justify-center text-[11px] font-bold text-[#10324E] tabular-nums"
                          style={{ width: `${kidPct}%` }}
                        >
                          {kidPct >= 14 ? row.bambini : ''}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Stato Bomboniere (ciambella) */}
        <div className="bg-white border-2 border-[#C48F1A] rounded-3xl shadow-sm p-6 sm:p-7">
          <p className="font-classical text-[11px] tracking-[0.22em] uppercase text-[#6B4A08]">
            Conteggio per stato
          </p>
          <h2 className="mt-1 font-serif text-2xl sm:text-3xl text-[#10324E]">
            Bomboniere previste
          </h2>

          <div className="mt-6 flex flex-col sm:flex-row items-center gap-6">
            <SvgDonut
              slices={bombSlices}
              centerLabel={String(metrics.bombTotali)}
              centerSub="Bomboniere"
            />
            <div className="flex-1 w-full space-y-3 text-sm">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#EDF2E8] border border-[#2E4420]/30">
                <span className="inline-flex items-center gap-2 font-medium text-[#213217]">
                  <CheckCircle2 className="w-4 h-4 text-[#2E4420]" aria-hidden="true" />
                  Provvisorie Sì
                </span>
                <strong className="tabular-nums text-[#213217]">{metrics.bombSi}</strong>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#F2E3BA] border border-[#C48F1A]/60">
                <span className="inline-flex items-center gap-2 font-medium text-[#6B4A08]">
                  <Clock className="w-4 h-4 text-[#6B4A08]" aria-hidden="true" />
                  In attesa
                </span>
                <strong className="tabular-nums text-[#6B4A08]">{metrics.bombAttesa}</strong>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#F9EBE8] border border-[#9E2118]/40">
                <span className="inline-flex items-center gap-2 font-medium text-[#9E2118]">
                  <XCircle className="w-4 h-4 text-[#9E2118]" aria-hidden="true" />
                  Provvisorie No
                </span>
                <strong className="tabular-nums text-[#9E2118]">{metrics.bombNo}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bomboniere per famiglia */}
      <div className="bg-white border-2 border-[#194B73]/30 rounded-3xl shadow-sm p-6 sm:p-8">
        <p className="font-classical text-[11px] tracking-[0.22em] uppercase text-[#6B4A08]">
          Dettaglio singolo nucleo
        </p>
        <h2 className="mt-1 font-serif text-2xl sm:text-3xl text-[#10324E]">
          Bomboniere per famiglia
        </h2>

        {metrics.familyRows.length === 0 ? (
          <p className="mt-4 text-sm italic text-[#4E4536]">
            Importa il CSV dalla scheda Conferme Parziali per visualizzare il grafico per famiglia.
          </p>
        ) : (
          <div className="mt-5 space-y-2.5 max-h-[380px] overflow-y-auto pr-2">
            {metrics.familyRows.map((row) => {
              const widthPct = Math.max(row.bomboniere > 0 ? 6 : 0, Math.round((row.bomboniere / maxFamilyBomb) * 100));
              const barColor =
                row.status === 'si'
                  ? 'bg-[#2E4420]'
                  : row.status === 'no'
                    ? 'bg-[#9E2118]'
                    : 'bg-[#C48F1A]';
              const statusLabel =
                row.status === 'si' ? 'Sì' : row.status === 'no' ? 'No' : 'Attesa';

              return (
                <div key={row.id} className="flex items-center gap-3 text-xs">
                  <span className="w-36 sm:w-48 truncate font-medium text-[#1F1B14]" title={row.nome}>
                    {row.nome}
                  </span>
                  <div className="flex-1 h-5 rounded-full bg-[#EFE5CE] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${widthPct}%` }}
                      aria-hidden="true"
                    />
                  </div>
                  <span className="w-8 text-right font-bold text-[#10324E] tabular-nums">
                    {row.bomboniere}
                  </span>
                  <span className="w-12 text-right text-[10px] font-semibold uppercase text-[#4E4536]">
                    {statusLabel}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Grafico 4: Stato B&B + elenco da assegnare */}
      <div className="bg-white border-2 border-[#2E4420]/30 rounded-3xl shadow-sm p-6 sm:p-8">
        <p className="font-classical text-[11px] tracking-[0.22em] uppercase text-[#6B4A08]">
          Ospitalità
        </p>
        <h2 className="mt-1 font-serif text-2xl sm:text-3xl text-[#10324E]">
          Stato assegnazioni B&amp;B
        </h2>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <SvgDonut
              slices={bnbSlices}
              centerLabel={String(metrics.bnbAssegnati + metrics.bnbDaAssegnare)}
              centerSub="Richiesti"
            />
            <div className="flex-1 w-full space-y-2.5 text-sm">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#EDF2E8] border border-[#2E4420]/30">
                <span className="font-medium text-[#213217]">Assegnati</span>
                <strong className="tabular-nums text-[#213217]">{metrics.bnbAssegnati}</strong>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#F9EBE8] border border-[#9E2118]/40">
                <span className="font-medium text-[#9E2118]">Da assegnare</span>
                <strong className="tabular-nums text-[#9E2118]">{metrics.bnbDaAssegnare}</strong>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#EAF0F5] border border-[#194B73]/30">
                <span className="font-medium text-[#10324E]">Senza B&amp;B</span>
                <strong className="tabular-nums text-[#10324E]">{metrics.bnbNonRichiesto}</strong>
              </div>
            </div>
          </div>

          <div className="border border-[#CDB88E] rounded-2xl bg-[#FCF9F1] p-5">
            <h3 className="font-serif text-xl text-[#9E2118] mb-3">
              Famiglie con B&amp;B da assegnare ({metrics.unassignedBnbs.length})
            </h3>
            {metrics.unassignedBnbs.length === 0 ? (
              <p className="text-xs text-[#2E4420] font-medium">
                Tutte le famiglie con ospitalità inclusa hanno già una struttura assegnata.
              </p>
            ) : (
              <ul className="space-y-2 text-xs max-h-48 overflow-y-auto">
                {metrics.unassignedBnbs.map((inv) => (
                  <li
                    key={inv.id}
                    className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#CDB88E]/60 last:border-b-0 last:pb-0"
                  >
                    <div>
                      <span className="font-semibold text-[#1F1B14]">{inv.nomeVisualizzato}</span>
                      {inv.nomeBnbRichiesto && (
                        <span className="block text-[11px] text-[#6B4A08]">
                          Excel: {inv.nomeBnbRichiesto}
                        </span>
                      )}
                    </div>
                    {inv.telefono && (
                      <a
                        href={`tel:${inv.telefono.replace(/[^\d+]/g, '')}`}
                        className="inline-flex items-center gap-1 text-[#194B73] font-medium hover:underline tabular-nums"
                      >
                        <Phone className="w-3 h-3" aria-hidden="true" />
                        <span>{inv.telefono}</span>
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
