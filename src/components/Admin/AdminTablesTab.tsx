import { useRef, useState, type FormEvent } from 'react';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { Loader2, Plus, Trash2, Pencil, Sparkles } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { DEFAULT_DEMO_TABLES } from '../../config/weddingConfig';
import {
  scrollToFirstError,
  validateNumberRange,
  validateRequiredText,
} from '../../utils/formValidation';
import type { RsvpRecord, WeddingTable } from '../../types/wedding';

interface AdminTablesTabProps {
  tables: WeddingTable[];
  guests: RsvpRecord[];
  onRefresh: () => Promise<void>;
}

export function AdminTablesTab({ tables, guests, onRefresh }: AdminTablesTabProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [editing, setEditing] = useState<WeddingTable | null>(null);
  const [nome, setNome] = useState('');
  const [sottotitolo, setSottotitolo] = useState('');
  const [descrizione, setDescrizione] = useState('');
  const [capienza, setCapienza] = useState(10);
  const [ordine, setOrdine] = useState(tables.length + 1);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const startEdit = (table: WeddingTable) => {
    setEditing(table);
    setNome(table.nome);
    setSottotitolo(table.sottotitolo || '');
    setDescrizione(table.descrizione || '');
    setCapienza(table.capienza);
    setOrdine(table.ordine);
    setFieldErrors({});
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const resetForm = () => {
    setEditing(null);
    setNome('');
    setSottotitolo('');
    setDescrizione('');
    setCapienza(10);
    setOrdine(tables.length + 1);
    setFieldErrors({});
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    const nameErr = validateRequiredText(nome, 'Nome tavolo', 2);
    if (nameErr) errors.nome = nameErr;
    const capErr = validateNumberRange(Number(capienza), 'Capienza', 1, 30);
    if (capErr) errors.capienza = capErr;
    const ordErr = validateNumberRange(Number(ordine), 'Ordine', 0, 200);
    if (ordErr) errors.ordine = ordErr;

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      scrollToFirstError(formRef.current);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        nome: nome.trim().slice(0, 100),
        sottotitolo: sottotitolo.trim().slice(0, 160),
        descrizione: descrizione.trim().slice(0, 360),
        capienza: Math.min(30, Math.max(1, Number(capienza) || 8)),
        ordine: Math.min(200, Math.max(0, Number(ordine) || 1)),
        invitatiDisplay: editing?.invitatiDisplay || [],
      };
      if (editing) {
        await updateDoc(doc(db, 'tables', editing.id), payload);
      } else {
        await addDoc(collection(db, 'tables'), payload);
      }
      resetForm();
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, editing ? OperationType.UPDATE : OperationType.CREATE, 'tables');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'tables', id));
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `tables/${id}`);
    }
  };

  const handleSeedStarterTables = async () => {
    setSaving(true);
    try {
      for (const t of DEFAULT_DEMO_TABLES) {
        await addDoc(collection(db, 'tables'), {
          nome: t.nome,
          sottotitolo: t.sottotitolo || '',
          descrizione: t.descrizione || '',
          capienza: t.capienza,
          ordine: t.ordine,
          invitatiDisplay: [],
        });
      }
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'tables');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncDisplayNames = async () => {
    setSaving(true);
    try {
      for (const table of tables) {
        const assigned = guests
          .filter((g) => g.partecipa === 'si' && g.tavoloId === table.id)
          .map((g) => (g.accompagnatori ? `${g.nome} + ${g.accompagnatori}` : g.nome))
          .slice(0, 30);

        await updateDoc(doc(db, 'tables', table.id), {
          nome: table.nome,
          sottotitolo: table.sottotitolo || '',
          descrizione: table.descrizione || '',
          capienza: table.capienza,
          ordine: table.ordine,
          invitatiDisplay: assigned,
        });
      }
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'tables');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Form Creazione / Modifica Tavolo */}
      <form
        ref={formRef}
        noValidate
        onSubmit={handleSubmit}
        className="bg-white border border-[#CDB88E] rounded-2xl shadow-sm p-6 space-y-4 scroll-mt-24"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-2xl text-[#1F1B14]">
            {editing ? `Modifica: ${editing.nome}` : 'Crea un nuovo tavolo'}
          </h2>
          <div className="flex flex-wrap gap-2">
            {tables.length === 0 && (
              <button
                type="button"
                disabled={saving}
                onClick={handleSeedStarterTables}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#C48F1A] text-[#6B4A08] text-xs font-medium hover:bg-[#EFE5CE] cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Carica 8 tavoli Echi di Magna Grecia</span>
              </button>
            )}
            {tables.length > 0 && (
              <button
                type="button"
                disabled={saving}
                onClick={handleSyncDisplayNames}
                className="px-4 py-2 rounded-full bg-[#194B73] text-white text-xs font-medium hover:bg-[#10324E] cursor-pointer"
              >
                Pubblica assegnazioni sul Tableau
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <input
              type="text"
              required
              maxLength={100}
              aria-invalid={Boolean(fieldErrors.nome)}
              value={nome}
              onChange={(e) => {
                setNome(e.target.value);
                clearFieldError('nome');
              }}
              placeholder="Nome tavolo * (es. Tavolo Kroton)"
              className={`w-full px-3.5 py-2 rounded-xl border text-sm focus:outline-none ${
                fieldErrors.nome
                  ? 'border-[#9E2118] bg-[#FDF4F3]'
                  : 'border-[#CDB88E] bg-[#F8F2E4]'
              }`}
            />
            {fieldErrors.nome && (
              <p data-field-error="true" role="alert" className="mt-1 text-xs font-medium text-[#9E2118]">
                {fieldErrors.nome}
              </p>
            )}
          </div>
          <input
            type="text"
            maxLength={160}
            value={sottotitolo}
            onChange={(e) => setSottotitolo(e.target.value)}
            placeholder="Sottotitolo (es. Magna Grecia)"
            className="px-3.5 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm self-start"
          />
          <div>
            <input
              type="number"
              min={1}
              max={30}
              aria-invalid={Boolean(fieldErrors.capienza)}
              value={capienza}
              onChange={(e) => {
                setCapienza(Number(e.target.value));
                clearFieldError('capienza');
              }}
              aria-label="Capienza tavolo"
              className={`w-full px-3.5 py-2 rounded-xl border text-sm tabular-nums focus:outline-none ${
                fieldErrors.capienza
                  ? 'border-[#9E2118] bg-[#FDF4F3]'
                  : 'border-[#CDB88E] bg-[#F8F2E4]'
              }`}
            />
            {fieldErrors.capienza && (
              <p data-field-error="true" role="alert" className="mt-1 text-xs font-medium text-[#9E2118]">
                {fieldErrors.capienza}
              </p>
            )}
          </div>
          <div>
            <input
              type="number"
              min={0}
              max={200}
              aria-invalid={Boolean(fieldErrors.ordine)}
              value={ordine}
              onChange={(e) => {
                setOrdine(Number(e.target.value));
                clearFieldError('ordine');
              }}
              aria-label="Ordine di visualizzazione"
              className={`w-full px-3.5 py-2 rounded-xl border text-sm tabular-nums focus:outline-none ${
                fieldErrors.ordine
                  ? 'border-[#9E2118] bg-[#FDF4F3]'
                  : 'border-[#CDB88E] bg-[#F8F2E4]'
              }`}
            />
            {fieldErrors.ordine && (
              <p data-field-error="true" role="alert" className="mt-1 text-xs font-medium text-[#9E2118]">
                {fieldErrors.ordine}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <input
            type="text"
            maxLength={360}
            value={descrizione}
            onChange={(e) => setDescrizione(e.target.value)}
            placeholder="Breve descrizione poetica del nome scelto..."
            className="flex-1 px-3.5 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm"
          />
          <div className="flex gap-2">
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 rounded-full border border-[#CDB88E] text-sm text-[#4E4536] cursor-pointer"
              >
                Annulla
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#2E4420] text-white text-sm font-medium hover:bg-[#213217] disabled:opacity-70 cursor-pointer whitespace-nowrap"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{saving ? 'Salvataggio...' : editing ? 'Aggiorna' : 'Aggiungi'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Anteprima Tableau Aggiornato */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {tables.map((table) => {
          const assignedGuests = guests.filter(
            (g) => g.partecipa === 'si' && g.tavoloId === table.id
          );
          const seatsUsed = assignedGuests.reduce(
            (sum, g) => sum + (g.numeroPartecipanti ?? 1),
            0
          );

          return (
            <article
              key={table.id}
              className="bg-white border border-[#CDB88E] rounded-2xl shadow-sm p-6 flex flex-col"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#6B4A08] tabular-nums">
                    Tavolo {String(table.ordine).padStart(2, '0')} · {seatsUsed}/{table.capienza} posti
                  </p>
                  <h3 className="mt-1 font-serif text-2xl text-[#194B73]">{table.nome}</h3>
                  {table.sottotitolo && (
                    <p className="text-xs text-[#4E4536]">{table.sottotitolo}</p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Modifica ${table.nome}`}
                    onClick={() => startEdit(table)}
                    className="p-1.5 rounded-full text-[#4E4536] hover:bg-[#EAF0F5] hover:text-[#194B73] cursor-pointer transition-colors"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Elimina ${table.nome}`}
                    onClick={() => handleDelete(table.id)}
                    className="p-1.5 rounded-full text-[#4E4536] hover:bg-[#F9EBE8] hover:text-[#9E2118] cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#CDB88E] flex-1">
                {assignedGuests.length === 0 ? (
                  <p className="text-xs italic text-[#4E4536]">
                    Nessun invitato ancora assegnato (modifica un invitato nella scheda Invitati).
                  </p>
                ) : (
                  <ul className="space-y-1 text-sm text-[#1F1B14]">
                    {assignedGuests.map((g) => (
                      <li key={g.id} className="flex justify-between gap-2">
                        <span className="truncate">{g.nome}</span>
                        <span className="text-xs text-[#4E4536] tabular-nums shrink-0">
                          {g.numeroPartecipanti ?? 1}p
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
