import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { DIETARY_LABELS } from '../../config/weddingConfig';
import type { AttendanceStatus, DietaryPreference, RsvpPayload, RsvpRecord, WeddingTable } from '../../types/wedding';

interface AdminGuestModalProps {
  guest: RsvpRecord | null;
  tables: WeddingTable[];
  onClose: () => void;
  onSave: (payload: RsvpPayload, existingId?: string) => Promise<void>;
}

export function AdminGuestModal({ guest, tables, onClose, onSave }: AdminGuestModalProps) {
  const [nome, setNome] = useState(guest?.nome ?? '');
  const [email, setEmail] = useState(guest?.email ?? '');
  const [telefono, setTelefono] = useState(guest?.telefono ?? '');
  const [partecipa, setPartecipa] = useState<AttendanceStatus>(guest?.partecipa ?? 'si');
  const [numeroPartecipanti, setNumeroPartecipanti] = useState<number>(
    guest?.numeroPartecipanti ?? (guest?.partecipa === 'no' ? 0 : 1)
  );
  const [bambini, setBambini] = useState<number>(guest?.bambini ?? 0);
  const [accompagnatori, setAccompagnatori] = useState(guest?.accompagnatori ?? '');
  const [preferenzeAlimentari, setPreferenzeAlimentari] = useState<DietaryPreference>(
    guest?.preferenzeAlimentari ?? 'nessuna'
  );
  const [allergie, setAllergie] = useState(guest?.allergie ?? '');
  const [messaggio, setMessaggio] = useState(guest?.messaggio ?? '');
  const [tavoloId, setTavoloId] = useState(guest?.tavoloId ?? '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (nome.trim().length < 2) return;
    setSaving(true);
    try {
      await onSave(
        {
          nome: nome.trim().slice(0, 140),
          email: email.trim().slice(0, 160),
          telefono: telefono.trim().slice(0, 40),
          partecipa,
          numeroPartecipanti:
            partecipa === 'si' ? Math.min(15, Math.max(1, Number(numeroPartecipanti) || 1)) : 0,
          bambini: partecipa === 'si' ? Math.min(10, Math.max(0, Number(bambini) || 0)) : 0,
          accompagnatori: accompagnatori.trim().slice(0, 600),
          preferenzeAlimentari,
          allergie: allergie.trim().slice(0, 400),
          messaggio: messaggio.trim().slice(0, 1000),
          tavoloId: partecipa === 'si' ? tavoloId : '',
          dataInvio: guest?.dataInvio ?? new Date().toISOString(),
        },
        guest?.id
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={guest ? 'Modifica invitato' : 'Aggiungi invitato'}
      className="fixed inset-0 z-50 bg-[#181511]/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white border-2 border-[#C48F1A] rounded-3xl shadow-2xl max-h-[90vh] overflow-hidden flex flex-col"
      >
        <div className="px-6 py-4 border-b border-[#CDB88E] flex items-center justify-between bg-[#F8F2E4] shrink-0">
          <h2 className="font-serif text-2xl text-[#1F1B14]">
            {guest ? 'Modifica invitato' : 'Nuovo invitato'}
          </h2>
          <button
            type="button"
            aria-label="Chiudi"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#4E4536] hover:bg-black/5 hover:text-[#1F1B14] cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
                Nome e Cognome *
              </label>
              <input
                type="text"
                required
                maxLength={140}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
                Presenza
              </label>
              <select
                value={partecipa}
                onChange={(e) => setPartecipa(e.target.value as AttendanceStatus)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm"
              >
                <option value="si">Sì, partecipa</option>
                <option value="no">No, assente</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
                Tavolo assegnato
              </label>
              <select
                value={tavoloId}
                disabled={partecipa === 'no'}
                onChange={(e) => setTavoloId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm disabled:opacity-50"
              >
                <option value="">Nessun tavolo</option>
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome} ({t.capienza} posti)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
                Partecipanti totali
              </label>
              <input
                type="number"
                min={0}
                max={15}
                value={numeroPartecipanti}
                onChange={(e) => setNumeroPartecipanti(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
                Di cui bambini
              </label>
              <input
                type="number"
                min={0}
                max={10}
                value={bambini}
                onChange={(e) => setBambini(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm tabular-nums"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
                Accompagnatori
              </label>
              <input
                type="text"
                maxLength={600}
                value={accompagnatori}
                onChange={(e) => setAccompagnatori(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
                Preferenza menu
              </label>
              <select
                value={preferenzeAlimentari}
                onChange={(e) => setPreferenzeAlimentari(e.target.value as DietaryPreference)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm"
              >
                {Object.entries(DIETARY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
                Allergie / Intolleranze
              </label>
              <input
                type="text"
                maxLength={400}
                value={allergie}
                onChange={(e) => setAllergie(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
                Email
              </label>
              <input
                type="email"
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
                Telefono
              </label>
              <input
                type="tel"
                maxLength={40}
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
                Messaggio / Note
              </label>
              <textarea
                rows={2}
                maxLength={1000}
                value={messaggio}
                onChange={(e) => setMessaggio(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm resize-none"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#CDB88E] flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-full border border-[#CDB88E] text-sm text-[#4E4536] hover:text-[#1F1B14] cursor-pointer"
            >
              Annulla
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 rounded-full bg-[#2E4420] text-white text-sm font-medium hover:bg-[#213217] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Salvataggio...' : 'Salva'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
