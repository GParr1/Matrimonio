import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { BedDouble, Download, Loader2, MapPin, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  scrollToFirstError,
  validateHttpsUrl,
  validateNumberRange,
  validatePhone,
  validateRequiredText,
} from '../../utils/formValidation';
import type { BnbStructure, Invitation } from '../../types/wedding';

interface AdminBnbsTabProps {
  bnbs: BnbStructure[];
  invitations: Invitation[];
  onRefresh: () => Promise<void>;
}

function parseCsvLine(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === sep && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function sanitizeHttpsUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? trimmed.slice(0, 512) : '';
  } catch {
    return '';
  }
}

export function AdminBnbsTab({ bnbs, invitations, onRefresh }: AdminBnbsTabProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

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
  const [feedback, setFeedback] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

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
    setFieldErrors({});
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
    setFeedback('');
    setFieldErrors({});

    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.setTimeout(() => nameInputRef.current?.focus({ preventScroll: true }), 250);
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    const nameErr = validateRequiredText(nome, 'Nome struttura', 2);
    if (nameErr) errors.nome = nameErr;
    const addrErr = validateRequiredText(indirizzo, 'Indirizzo', 2);
    if (addrErr) errors.indirizzo = addrErr;
    const cityErr = validateRequiredText(citta, 'Città', 2);
    if (cityErr) errors.citta = cityErr;
    const phoneErr = validatePhone(telefono, false);
    if (phoneErr) errors.telefono = phoneErr;
    const mapsErr = validateHttpsUrl(mapsUrl, false);
    if (mapsErr) errors.mapsUrl = mapsErr;
    const roomsErr = validateNumberRange(Number(capienzaCamere), 'Camere', 1, 100);
    if (roomsErr) errors.capienzaCamere = roomsErr;

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setFeedback('Controlla i campi evidenziati prima di salvare.');
      scrollToFirstError(formRef.current);
      return;
    }

    const safeMapsUrl = sanitizeHttpsUrl(mapsUrl);
    setSaving(true);
    setFeedback('');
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
        setFeedback(`Struttura “${payload.nome}” aggiornata.`);
      } else {
        await addDoc(collection(db, 'bnbs'), payload);
        setFeedback(`Struttura “${payload.nome}” aggiunta.`);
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

  const handleDownloadTemplate = () => {
    const csv = [
      'nome;indirizzo;citta;telefono;checkIn;checkOut;camere;mapsUrl;note',
      'B&B Ulivi Antichi;Via Roma 12;Lamezia Terme (CZ);+39 0968 000001;14:00 (9 Maggio);10:30 (10 Maggio);6;https://maps.google.com/?q=Lamezia+Terme;Colazione inclusa e parcheggio',
      'Dimora dei Cedri;Contrada Maida 4;Maida (CZ);+39 0968 000002;14:30 (9 Maggio);10:30 (10 Maggio);4;https://maps.google.com/?q=Maida+CZ;A 5 minuti da Tenuta Balzano',
    ].join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'modello-bnb-matrimonio.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportCsv = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_048_576) {
      setFeedback('Il file CSV supera il limite massimo di 1 MB.');
      if (fileRef.current) fileRef.current.value = '';
      return;
    }

    setSaving(true);
    setFeedback('');
    try {
      const text = await file.text();
      const rawLines = text
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/)
        .filter((l) => l.trim().length > 0)
        .slice(0, 205);

      if (rawLines.length === 0) {
        setFeedback('Il file CSV è vuoto.');
        return;
      }

      const sep = rawLines.slice(0, 5).some((l) => l.includes(';')) ? ';' : ',';
      const parsedRows = rawLines.map((l) => parseCsvLine(l, sep));

      // Riconoscimento intestazioni opzionali
      let headerIdx = -1;
      const colMap: Record<string, number> = {};
      for (let i = 0; i < Math.min(5, parsedRows.length); i++) {
        const lower = parsedRows[i].map((c) => c.toLowerCase().trim());
        if (lower.some((c) => c === 'nome' || c === 'struttura' || c.includes('bnb'))) {
          headerIdx = i;
          lower.forEach((col, idx) => {
            if (col === 'nome' || col === 'struttura' || col.includes('nome b')) colMap.nome = idx;
            else if (col.includes('indirizz') || col.includes('via')) colMap.indirizzo = idx;
            else if (col.includes('citt') || col.includes('comune') || col.includes('paese')) colMap.citta = idx;
            else if (col.includes('tel') || col.includes('cell')) colMap.telefono = idx;
            else if (col.includes('check-in') || col.includes('checkin')) colMap.checkIn = idx;
            else if (col.includes('check-out') || col.includes('checkout')) colMap.checkOut = idx;
            else if (col.includes('camer') || col.includes('capienz') || col.includes('posti')) colMap.camere = idx;
            else if (col.includes('map') || col.includes('link') || col.includes('url')) colMap.mapsUrl = idx;
            else if (col.includes('note') || col.includes('descr')) colMap.note = idx;
          });
          break;
        }
      }

      // Anti-duplicato: abbina B&B già presenti per nome (case-insensitive) preservando l'id e gli ospiti assegnati
      const existingByName = new Map(bnbs.map((b) => [b.nome.trim().toLowerCase(), b]));
      let addedCount = 0;
      let updatedCount = 0;

      for (let i = headerIdx >= 0 ? headerIdx + 1 : 0; i < parsedRows.length; i++) {
        const parts = parsedRows[i];
        const rawNome = (headerIdx >= 0 && colMap.nome !== undefined ? parts[colMap.nome] : parts[0])?.trim() || '';
        if (rawNome.length < 2) continue;

        const rawIndirizzo =
          (headerIdx >= 0 && colMap.indirizzo !== undefined ? parts[colMap.indirizzo] : parts[1])?.trim() || '';
        const rawCitta =
          (headerIdx >= 0 && colMap.citta !== undefined ? parts[colMap.citta] : parts[2])?.trim() || '';
        const rawTel =
          (headerIdx >= 0 && colMap.telefono !== undefined ? parts[colMap.telefono] : parts[3])?.trim() || '';
        const rawCheckIn =
          (headerIdx >= 0 && colMap.checkIn !== undefined ? parts[colMap.checkIn] : parts[4])?.trim() || '';
        const rawCheckOut =
          (headerIdx >= 0 && colMap.checkOut !== undefined ? parts[colMap.checkOut] : parts[5])?.trim() || '';
        const rawCamere =
          (headerIdx >= 0 && colMap.camere !== undefined ? parts[colMap.camere] : parts[6])?.trim() || '';
        const rawMaps =
          (headerIdx >= 0 && colMap.mapsUrl !== undefined ? parts[colMap.mapsUrl] : parts[7])?.trim() || '';
        const rawNote =
          (headerIdx >= 0 && colMap.note !== undefined ? parts[colMap.note] : parts[8])?.trim() || '';

        const existing = existingByName.get(rawNome.toLowerCase());
        const nextPayload = {
          nome: rawNome.slice(0, 140),
          indirizzo: (rawIndirizzo || existing?.indirizzo || 'Da definire').slice(0, 220),
          citta: (rawCitta || existing?.citta || 'Lamezia Terme (CZ)').slice(0, 100),
          telefono: (rawTel || existing?.telefono || '').slice(0, 40),
          checkIn: (rawCheckIn || existing?.checkIn || '14:00 (9 Maggio)').slice(0, 80),
          checkOut: (rawCheckOut || existing?.checkOut || '10:30 (10 Maggio)').slice(0, 80),
          capienzaCamere: rawCamere && /^\d+$/.test(rawCamere)
            ? Math.min(100, Math.max(1, Number(rawCamere)))
            : (existing?.capienzaCamere ?? 5),
          mapsUrl: sanitizeHttpsUrl(rawMaps) || existing?.mapsUrl || '',
          note: (rawNote || existing?.note || '').slice(0, 500),
          dataCreazione: existing?.dataCreazione ?? new Date().toISOString(),
        };

        if (existing) {
          await updateDoc(doc(db, 'bnbs', existing.id), nextPayload);
          existingByName.set(rawNome.toLowerCase(), { id: existing.id, ...nextPayload });
          updatedCount++;
        } else {
          const ref = await addDoc(collection(db, 'bnbs'), nextPayload);
          existingByName.set(rawNome.toLowerCase(), { id: ref.id, ...nextPayload });
          addedCount++;
        }
      }

      const total = addedCount + updatedCount;
      await onRefresh();
      setFeedback(
        total > 0
          ? `Importazione B&B completata: ${addedCount} nuovi aggiunti e ${updatedCount} già presenti aggiornati senza duplicati.`
          : 'Nessuna struttura valida trovata nel CSV. Scarica il “Modello CSV B&B” per controllare le colonne.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'bnbs');
    } finally {
      setSaving(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const unassignedBnbInvitations = invitations.filter((i) => i.haBnB && !i.bnbId?.trim());

  return (
    <div className="space-y-8">
      {unassignedBnbInvitations.length > 0 && (
        <div className="bg-[#F9EBE8] border-2 border-[#9E2118] rounded-2xl shadow-sm p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#9E2118]">
            {unassignedBnbInvitations.length}{' '}
            {unassignedBnbInvitations.length === 1 ? 'famiglia' : 'famiglie'} con B&amp;B da assegnare
          </p>
          <p className="text-xs text-[#4E4536] mt-1">
            Aggiungi qui sotto i nomi delle strutture B&amp;B, poi assegnale alle famiglie dalla scheda{' '}
            <strong>Conferme Parziali</strong>:
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {unassignedBnbInvitations.map((inv) => (
              <span
                key={inv.id}
                className="px-3 py-1 rounded-full bg-white border border-[#9E2118]/40 text-xs text-[#1F1B14]"
              >
                <strong>{inv.nomeVisualizzato}</strong>
                {inv.nomeBnbRichiesto ? ` (Excel: ${inv.nomeBnbRichiesto})` : ''}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Form Creazione / Modifica B&B + Import CSV anti-duplicato */}
      <form
        ref={formRef}
        noValidate
        onSubmit={handleSubmit}
        className={`bg-white border-2 rounded-3xl shadow-sm p-6 space-y-4 scroll-mt-24 transition-colors ${
          editing ? 'border-[#C48F1A] bg-[#FCF9F1]' : 'border-[#2E4420]/30'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl text-[#10324E]">
              {editing ? `Modifica B&B: ${editing.nome}` : 'Aggiungi una struttura B&B'}
            </h2>
            <p className="text-xs text-[#4E4536] mt-0.5">
              Ricaricando il CSV, le strutture con lo stesso nome vengono aggiornate senza duplicati mantenendo gli ospiti già assegnati.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#CDB88E] bg-[#FCF9F1] text-[#10324E] text-xs font-medium hover:border-[#2E4420] cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Modello CSV B&amp;B</span>
            </button>
            <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2E4420] text-white text-xs font-semibold hover:bg-[#213217] cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Importa CSV B&amp;B</span>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleImportCsv}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {feedback && (
          <div className="p-3 rounded-xl bg-[#EDF2E8] border border-[#2E4420]/40 text-[#213217] text-xs font-medium">
            {feedback}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <input
              ref={nameInputRef}
              type="text"
              required
              maxLength={140}
              aria-invalid={Boolean(fieldErrors.nome)}
              value={nome}
              onChange={(e) => {
                setNome(e.target.value);
                clearFieldError('nome');
              }}
              placeholder="Nome struttura * (es. B&B Ulivi Antichi)"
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
          <div>
            <input
              type="text"
              required
              maxLength={220}
              aria-invalid={Boolean(fieldErrors.indirizzo)}
              value={indirizzo}
              onChange={(e) => {
                setIndirizzo(e.target.value);
                clearFieldError('indirizzo');
              }}
              placeholder="Indirizzo completo *"
              className={`w-full px-3.5 py-2 rounded-xl border text-sm focus:outline-none ${
                fieldErrors.indirizzo
                  ? 'border-[#9E2118] bg-[#FDF4F3]'
                  : 'border-[#CDB88E] bg-[#F8F2E4]'
              }`}
            />
            {fieldErrors.indirizzo && (
              <p data-field-error="true" role="alert" className="mt-1 text-xs font-medium text-[#9E2118]">
                {fieldErrors.indirizzo}
              </p>
            )}
          </div>
          <div>
            <input
              type="text"
              required
              maxLength={100}
              aria-invalid={Boolean(fieldErrors.citta)}
              value={citta}
              onChange={(e) => {
                setCitta(e.target.value);
                clearFieldError('citta');
              }}
              placeholder="Città * (es. Maida / Lamezia Terme)"
              className={`w-full px-3.5 py-2 rounded-xl border text-sm focus:outline-none ${
                fieldErrors.citta
                  ? 'border-[#9E2118] bg-[#FDF4F3]'
                  : 'border-[#CDB88E] bg-[#F8F2E4]'
              }`}
            />
            {fieldErrors.citta && (
              <p data-field-error="true" role="alert" className="mt-1 text-xs font-medium text-[#9E2118]">
                {fieldErrors.citta}
              </p>
            )}
          </div>
          <div>
            <input
              type="tel"
              maxLength={40}
              aria-invalid={Boolean(fieldErrors.telefono)}
              value={telefono}
              onChange={(e) => {
                setTelefono(e.target.value);
                clearFieldError('telefono');
              }}
              placeholder="Telefono struttura"
              className={`w-full px-3.5 py-2 rounded-xl border text-sm focus:outline-none ${
                fieldErrors.telefono
                  ? 'border-[#9E2118] bg-[#FDF4F3]'
                  : 'border-[#CDB88E] bg-[#F8F2E4]'
              }`}
            />
            {fieldErrors.telefono && (
              <p data-field-error="true" role="alert" className="mt-1 text-xs font-medium text-[#9E2118]">
                {fieldErrors.telefono}
              </p>
            )}
          </div>
          <input
            type="text"
            maxLength={80}
            value={checkIn}
            onChange={(e) => setCheckIn(e.target.value)}
            placeholder="Orario check-in"
            className="px-3.5 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm self-start"
          />
          <input
            type="text"
            maxLength={80}
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
            placeholder="Orario check-out"
            className="px-3.5 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm self-start"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <input
              type="number"
              min={1}
              max={100}
              aria-invalid={Boolean(fieldErrors.capienzaCamere)}
              value={capienzaCamere}
              onChange={(e) => {
                setCapienzaCamere(Number(e.target.value));
                clearFieldError('capienzaCamere');
              }}
              aria-label="Numero camere riservate"
              placeholder="Camere"
              className={`w-full px-3.5 py-2 rounded-xl border text-sm tabular-nums focus:outline-none ${
                fieldErrors.capienzaCamere
                  ? 'border-[#9E2118] bg-[#FDF4F3]'
                  : 'border-[#CDB88E] bg-[#F8F2E4]'
              }`}
            />
            {fieldErrors.capienzaCamere && (
              <p data-field-error="true" role="alert" className="mt-1 text-xs font-medium text-[#9E2118]">
                {fieldErrors.capienzaCamere}
              </p>
            )}
          </div>
          <div className="sm:col-span-2">
            <input
              type="url"
              maxLength={512}
              aria-invalid={Boolean(fieldErrors.mapsUrl)}
              value={mapsUrl}
              onChange={(e) => {
                setMapsUrl(e.target.value);
                clearFieldError('mapsUrl');
              }}
              placeholder="Link Google Maps (https://...)"
              className={`w-full px-3.5 py-2 rounded-xl border text-sm focus:outline-none ${
                fieldErrors.mapsUrl
                  ? 'border-[#9E2118] bg-[#FDF4F3]'
                  : 'border-[#CDB88E] bg-[#F8F2E4]'
              }`}
            />
            {fieldErrors.mapsUrl && (
              <p data-field-error="true" role="alert" className="mt-1 text-xs font-medium text-[#9E2118]">
                {fieldErrors.mapsUrl}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <input
            type="text"
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note utili (parcheggio, colazione inclusa, tariffe notti extra...)"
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
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#2E4420] text-white text-sm font-semibold hover:bg-[#213217] disabled:opacity-70 cursor-pointer whitespace-nowrap transition-colors"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{saving ? 'Salvataggio...' : editing ? 'Aggiorna' : 'Aggiungi B&B'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Elenco B&B con ospiti assegnati */}
      {bnbs.length === 0 ? (
        <div className="bg-white border border-[#CDB88E] rounded-3xl shadow-sm p-10 text-center">
          <BedDouble className="w-9 h-9 text-[#6B4A08] mx-auto mb-3" aria-hidden="true" />
          <p className="font-serif text-2xl text-[#1F1B14]">
            Nessuna struttura B&amp;B ancora inserita
          </p>
          <p className="mt-1.5 text-sm text-[#4E4536]">
            Aggiungi i B&amp;B convenzionati qui sopra oppure importa un file CSV: potrai poi assegnarli alle famiglie dalla scheda Conferme Parziali.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {bnbs.map((bnb) => {
            const assigned = invitations.filter((i) => i.haBnB && i.bnbId === bnb.id);
            return (
              <article
                key={bnb.id}
                className="bg-white border-2 border-[#CDB88E] rounded-3xl shadow-sm overflow-hidden flex flex-col"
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
                      className="p-1.5 rounded-full text-[#F3D27A] hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Elimina ${bnb.nome}`}
                      onClick={() => handleDelete(bnb.id)}
                      className="p-1.5 rounded-full text-[#F3D27A] hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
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
                  {bnb.telefono && (
                    <a
                      href={`tel:${bnb.telefono.replace(/[^\d+]/g, '')}`}
                      className="text-[#194B73] font-medium hover:underline tabular-nums w-fit"
                    >
                      Tel: {bnb.telefono}
                    </a>
                  )}

                  <div className="mt-3 pt-3 border-t border-[#CDB88E] flex-1">
                    <p className="font-semibold uppercase tracking-wider text-[10px] text-[#194B73] mb-1.5">
                      Ospiti assegnati
                    </p>
                    {assigned.length === 0 ? (
                      <p className="italic text-[#4E4536]">Nessun invito ancora assegnato.</p>
                    ) : (
                      <ul className="space-y-1.5 text-xs text-[#1F1B14]">
                        {assigned.map((inv) => (
                          <li key={inv.id} className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="block truncate font-medium">{inv.nomeVisualizzato}</span>
                              {inv.telefono && (
                                <a
                                  href={`tel:${inv.telefono.replace(/[^\d+]/g, '')}`}
                                  className="text-[10px] text-[#194B73] hover:underline tabular-nums"
                                >
                                  {inv.telefono}
                                </a>
                              )}
                            </div>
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
