import { useState, type FormEvent } from 'react';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { BedDouble, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type { BnbStructure, Invitation } from '../../types/wedding';

interface AdminBnbsTabProps {
  bnbs: BnbStructure[];
  invitations: Invitation[];
  onRefresh: () => Promise<void>;
}

export function AdminBnbsTab({ bnbs, invitations, onRefresh }: AdminBnbsTabProps) {
  const [editing, setEditing] = useState<BnbStructure | null>(null);
  const [nome, setNome] = useState('');
  const [indirizzo, setIndirizzo] = useState('');
  const [citta, setCitta] = useState('Lamezia Terme (CZ)');
  const [telefono, setTelefono] = useState('');
  const [checkIn, setCheckIn] = useState('14:00 (9 Maggio)');
  const [checkOut, setCheckOut] = useState('10:30 (10 Maggio)');
  const [capienzaCamere, setCapienzaCamere] = useState(5);
  const [mapsUrl, setMapsUrl] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditing(null);
    setNome('');
    setIndirizzo('');
    setCitta('Lamezia Terme (CZ)');
    setTelefono('');
    setCheckIn('14:00 (9 Maggio)');
    setCheckOut('10:30 (10 Maggio)');
    setCapienzaCamere(5);
    setMapsUrl('');
    setNote('');
  };

  const startEdit = (bnb: BnbStructure) => {
    setEditing(bnb);
    setNome(bnb.nome);
    setIndirizzo(bnb.indirizzo);
    setCitta(bnb.citta);
    setTelefono(bnb.telefono || '');
    setCheckIn(bnb.checkIn || '');
    setCheckOut(bnb.checkOut || '');
    setCapienzaCamere(bnb.capienzaCamere || 5);
    setMapsUrl(bnb.mapsUrl || '');
    setNote(bnb.note || '');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (nome.trim().length < 2 || indirizzo.trim().length < 2 || citta.trim().length < 2) return;

    const cleanMapsUrl = mapsUrl.trim();
    const safeMapsUrl = /^https:\/\//i.test(cleanMapsUrl) ? cleanMapsUrl.slice(0, 512) : '';

    setSaving(true);
    try {
      const payload = {
        nome: nome.trim().slice(0, 140),
        indirizzo: indirizzo.trim().slice(0, 220),
        citta: citta.trim().slice(0, 100),
        telefono: telefono.trim().slice(0, 40),
        checkIn: checkIn.trim().slice(0, 80),
        checkOut: checkOut.trim().slice(0, 80),
        capienzaCamere: Math.min(100, Math.max(1, Number(capienzaCamere) || 1)),
        mapsUrl: safeMapsUrl,
        note: note.trim().slice(0, 500),
        dataCreazione: editing?.dataCreazione ?? new Date().toISOString(),
      };

      if (editing) {
        await updateDoc(doc(db, 'bnbs', editing.id), payload);
      } else {
        await addDoc(collection(db, 'bnbs'), payload);
      }
      resetForm();
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, editing ? OperationType.UPDATE : OperationType.CREATE, 'bnbs');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'bnbs', id));
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `bnbs/${id}`);
    }
  };

  return (
    <div className="space-y-8">
      {/* Form Creazione / Modifica B&B */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border-2 border-[#2E4420]/30 p-6 space-y-4"
      >
        <h2 className="font-serif text-2xl text-[#10324E]">
          {editing ? `Modifica B&B: ${editing.nome}` : 'Aggiungi una struttura B&B'}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <input
            type="text"
            required
            maxLength={140}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Nome struttura (es. B&B Ulivi Antichi)"
            className="px-3.5 py-2 border border-[#CDB88E] bg-[#F8F2E4] text-sm"
          />
          <input
            type="text"
            required
            maxLength={220}
            value={indirizzo}
            onChange={(e) => setIndirizzo(e.target.value)}
            placeholder="Indirizzo completo"
            className="px-3.5 py-2 border border-[#CDB88E] bg-[#F8F2E4] text-sm"
          />
          <input
            type="text"
            required
            maxLength={100}
            value={citta}
            onChange={(e) => setCitta(e.target.value)}
            placeholder="Città (es. Maida / Lamezia Terme)"
            className="px-3.5 py-2 border border-[#CDB88E] bg-[#F8F2E4] text-sm"
          />
          <input
            type="tel"
            maxLength={40}
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            placeholder="Telefono struttura"
            className="px-3.5 py-2 border border-[#CDB88E] bg-[#F8F2E4] text-sm"
          />
          <input
            type="text"
            maxLength={80}
            value={checkIn}
            onChange={(e) => setCheckIn(e.target.value)}
            placeholder="Orario check-in"
            className="px-3.5 py-2 border border-[#CDB88E] bg-[#F8F2E4] text-sm"
          />
          <input
            type="text"
            maxLength={80}
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
            placeholder="Orario check-out"
            className="px-3.5 py-2 border border-[#CDB88E] bg-[#F8F2E4] text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            type="number"
            min={1}
            max={100}
            value={capienzaCamere}
            onChange={(e) => setCapienzaCamere(Number(e.target.value))}
            aria-label="Numero camere riservate"
            placeholder="Camere"
            className="px-3.5 py-2 border border-[#CDB88E] bg-[#F8F2E4] text-sm tabular-nums"
          />
          <input
            type="url"
            maxLength={512}
            value={mapsUrl}
            onChange={(e) => setMapsUrl(e.target.value)}
            placeholder="Link Google Maps (https://...)"
            className="sm:col-span-2 px-3.5 py-2 border border-[#CDB88E] bg-[#F8F2E4] text-sm"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <input
            type="text"
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note utili (parcheggio, colazione inclusa, tariffe notti extra...)"
            className="flex-1 px-3.5 py-2 border border-[#CDB88E] bg-[#F8F2E4] text-sm"
          />
          <div className="flex gap-2">
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 border border-[#CDB88E] text-sm text-[#4E4536] cursor-pointer"
              >
                Annulla
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#2E4420] text-white text-sm font-semibold hover:bg-[#213217] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{editing ? 'Aggiorna' : 'Aggiungi B&B'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Elenco B&B con ospiti assegnati */}
      {bnbs.length === 0 ? (
        <div className="bg-white border border-[#CDB88E] p-10 text-center">
          <BedDouble className="w-9 h-9 text-[#6B4A08] mx-auto mb-3" aria-hidden="true" />
          <p className="font-serif text-2xl text-[#1F1B14]">
            Nessuna struttura B&amp;B ancora inserita
          </p>
          <p className="mt-1.5 text-sm text-[#4E4536]">
            Aggiungi i B&amp;B convenzionati qui sopra: potrai poi assegnarli agli invitati dalla scheda Codici Invito.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {bnbs.map((bnb) => {
            const assigned = invitations.filter((i) => i.haBnB && i.bnbId === bnb.id);
            return (
              <article
                key={bnb.id}
                className="bg-white border-2 border-[#CDB88E] overflow-hidden flex flex-col"
              >
                <div className="bg-[#2E4420] text-[#F8F2E4] px-5 py-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-serif text-2xl text-white truncate">{bnb.nome}</h3>
                    <p className="text-[11px] text-[#F3D27A] tabular-nums">
                      {assigned.length}/{bnb.capienzaCamere || '—'} inviti assegnati
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={`Modifica ${bnb.nome}`}
                      onClick={() => startEdit(bnb)}
                      className="p-1.5 text-[#F3D27A] hover:text-white cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Elimina ${bnb.nome}`}
                      onClick={() => handleDelete(bnb.id)}
                      className="p-1.5 text-[#F3D27A] hover:text-white cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col gap-2 text-xs text-[#4E4536]">
                  <p className="inline-flex items-start gap-1.5 text-[#1F1B14] font-medium">
                    <MapPin className="w-3.5 h-3.5 text-[#9E2118] mt-0.5 shrink-0" />
                    <span>
                      {bnb.indirizzo}, {bnb.citta}
                    </span>
                  </p>
                  {(bnb.checkIn || bnb.checkOut) && (
                    <p>
                      Check-in: {bnb.checkIn || '—'} · Check-out: {bnb.checkOut || '—'}
                    </p>
                  )}
                  {bnb.telefono && <p className="tabular-nums">Tel: {bnb.telefono}</p>}

                  <div className="mt-3 pt-3 border-t border-[#CDB88E] flex-1">
                    <p className="font-semibold uppercase tracking-wider text-[10px] text-[#194B73] mb-1.5">
                      Ospiti assegnati
                    </p>
                    {assigned.length === 0 ? (
                      <p className="italic text-[#4E4536]">Nessun invito ancora assegnato.</p>
                    ) : (
                      <ul className="space-y-1 text-xs text-[#1F1B14]">
                        {assigned.map((inv) => (
                          <li key={inv.id} className="flex justify-between gap-2">
                            <span className="truncate font-medium">{inv.nomeVisualizzato}</span>
                            <span className="font-mono text-[10px] text-[#6B4A08] shrink-0">
                              {inv.codice}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
