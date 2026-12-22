import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { deleteDoc, doc, setDoc, updateDoc } from 'firebase/firestore';
import {
  BedDouble,
  Check,
  Copy,
  Download,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { DEMO_INVITATION } from '../../config/weddingConfig';
import { normalizeInviteCode } from '../../context/InviteContext';
import type { BnbStructure, Invitation, InvitationType } from '../../types/wedding';

interface AdminInvitationsTabProps {
  invitations: Invitation[];
  bnbs: BnbStructure[];
  onRefresh: () => Promise<void>;
}

function generateRandomCode(name: string): string {
  const prefix = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 5) || 'OSP';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const randomBytes = new Uint8Array(6);
  crypto.getRandomValues(randomBytes);
  let suffix = '';
  for (let i = 0; i < randomBytes.length; i++) {
    suffix += chars[randomBytes[i] % chars.length];
  }
  return `${prefix}-${suffix}`;
}

export function AdminInvitationsTab({
  invitations,
  bnbs,
  onRefresh,
}: AdminInvitationsTabProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  const [editing, setEditing] = useState<Invitation | null>(null);
  const [codice, setCodice] = useState('');
  const [nomeVisualizzato, setNomeVisualizzato] = useState('');
  const [tipo, setTipo] = useState<InvitationType>('famiglia');
  const [membri, setMembri] = useState('');
  const [numeroOspitiStimati, setNumeroOspitiStimati] = useState(2);
  const [haBnB, setHaBnB] = useState(false);
  const [bnbId, setBnbId] = useState('');
  const [messaggioBenvenuto, setMessaggioBenvenuto] = useState('');
  const [noteBnb, setNoteBnb] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [copiedCode, setCopiedCode] = useState('');

  const resetForm = () => {
    setEditing(null);
    setCodice('');
    setNomeVisualizzato('');
    setTipo('famiglia');
    setMembri('');
    setNumeroOspitiStimati(2);
    setHaBnB(false);
    setBnbId('');
    setMessaggioBenvenuto('');
    setNoteBnb('');
  };

  const startEdit = (inv: Invitation) => {
    setEditing(inv);
    setCodice(inv.codice);
    setNomeVisualizzato(inv.nomeVisualizzato);
    setTipo(inv.tipo);
    setMembri(inv.membri || '');
    setNumeroOspitiStimati(inv.numeroOspitiStimati || 2);
    setHaBnB(inv.haBnB);
    setBnbId(inv.bnbId || '');
    setMessaggioBenvenuto(inv.messaggioBenvenuto || '');
    setNoteBnb(inv.noteBnb || '');
    setFeedback('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanCode = normalizeInviteCode(codice || generateRandomCode(nomeVisualizzato));
    if (cleanCode.length < 3 || nomeVisualizzato.trim().length < 2) {
      setFeedback('Inserisci almeno nome e codice invito (min. 3 caratteri).');
      return;
    }
    setSaving(true);
    setFeedback('');
    try {
      const payload: Omit<Invitation, 'id'> = {
        codice: cleanCode,
        nomeVisualizzato: nomeVisualizzato.trim().slice(0, 140),
        tipo,
        membri: membri.trim().slice(0, 400),
        numeroOspitiStimati: Math.min(20, Math.max(1, Number(numeroOspitiStimati) || 1)),
        haBnB,
        bnbId: haBnB ? bnbId.trim().slice(0, 128) : '',
        messaggioBenvenuto: messaggioBenvenuto.trim().slice(0, 500),
        noteBnb: haBnB ? noteBnb.trim().slice(0, 400) : '',
        confermato: editing?.confermato ?? false,
        dataCreazione: editing?.dataCreazione ?? new Date().toISOString(),
      };

      if (editing && editing.id === cleanCode) {
        await updateDoc(doc(db, 'invitations', cleanCode), payload);
      } else {
        await setDoc(doc(db, 'invitations', cleanCode), payload);
      }
      resetForm();
      await onRefresh();
      setFeedback(`Invito ${cleanCode} salvato correttamente.`);
    } catch (err) {
      handleFirestoreError(err, editing ? OperationType.UPDATE : OperationType.CREATE, 'invitations');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAssignBnb = async (inv: Invitation, nextBnbId: string) => {
    try {
      await updateDoc(doc(db, 'invitations', inv.id), {
        codice: inv.codice,
        nomeVisualizzato: inv.nomeVisualizzato,
        tipo: inv.tipo,
        membri: inv.membri || '',
        numeroOspitiStimati: inv.numeroOspitiStimati || 1,
        haBnB: inv.haBnB,
        bnbId: inv.haBnB ? nextBnbId : '',
        messaggioBenvenuto: inv.messaggioBenvenuto || '',
        noteBnb: inv.noteBnb || '',
        confermato: inv.confermato ?? false,
        dataCreazione: inv.dataCreazione,
      });
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `invitations/${inv.id}`);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'invitations', id));
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `invitations/${id}`);
    }
  };

  const handleSeedDemo = async () => {
    setSaving(true);
    setFeedback('');
    try {
      const { id: _ignore, ...payload } = DEMO_INVITATION;
      await setDoc(doc(db, 'invitations', DEMO_INVITATION.codice), {
        ...payload,
        dataCreazione: new Date().toISOString(),
      });
      await onRefresh();
      setFeedback(`Invitato d’esempio ${DEMO_INVITATION.codice} caricato in Firestore.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'invitations');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(''), 2000);
    } catch {
      setCopiedCode('');
    }
  };

  const handleDownloadTemplate = () => {
    const csv = [
      'codice;nome;tipo;membri;ospiti;haBnB;messaggio',
      'FAM-ROSSI27;Famiglia Rossi;famiglia;Marco Rossi, Laura Bianchi e Sofia;3;si;Non vediamo l ora di avervi con noi!',
      'COPPIA-VERDI;Luca e Anna;coppia;Luca Verdi e Anna Neri;2;no;Vi aspettiamo a Lamezia Terme!',
    ].join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'modello-invitati-codici.csv';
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
      const lines = text
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 501);

      let imported = 0;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const sep = line.includes(';') ? ';' : ',';
        const parts = line.split(sep).map((p) => p.trim().replace(/^"|"$/g, ''));
        if (i === 0 && parts[0]?.toLowerCase() === 'codice') continue;

        const [rawCode, rawName, rawType, rawMembers, rawGuests, rawBnb, rawMsg] = parts;
        const cleanCode = normalizeInviteCode(rawCode || generateRandomCode(rawName || 'OSP'));
        if (!rawName || rawName.length < 2 || cleanCode.length < 3) continue;

        const normalizedType: InvitationType =
          rawType?.toLowerCase() === 'singolo'
            ? 'singolo'
            : rawType?.toLowerCase() === 'coppia'
              ? 'coppia'
              : 'famiglia';
        const eligibleBnb = ['si', 'sì', 'true', '1', 'yes'].includes((rawBnb || '').toLowerCase());

        await setDoc(doc(db, 'invitations', cleanCode), {
          codice: cleanCode,
          nomeVisualizzato: rawName.slice(0, 140),
          tipo: normalizedType,
          membri: (rawMembers || '').slice(0, 400),
          numeroOspitiStimati: Math.min(20, Math.max(1, Number(rawGuests) || 1)),
          haBnB: eligibleBnb,
          bnbId: '',
          messaggioBenvenuto: (rawMsg || '').slice(0, 500),
          noteBnb: '',
          confermato: false,
          dataCreazione: new Date().toISOString(),
        });
        imported++;
      }

      await onRefresh();
      setFeedback(`Importati ${imported} invitati dal file CSV.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'invitations');
    } finally {
      setSaving(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const hasDemoInDb = invitations.some((i) => i.codice === DEMO_INVITATION.codice);

  return (
    <div className="space-y-8">
      {/* Form + Import CSV */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border-2 border-[#194B73]/30 p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-2xl text-[#10324E]">
            {editing ? `Modifica invito: ${editing.codice}` : 'Nuovo codice d’invito'}
          </h2>
          <div className="flex flex-wrap gap-2">
            {!hasDemoInDb && (
              <button
                type="button"
                disabled={saving}
                onClick={handleSeedDemo}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#C48F1A] bg-[#F2E3BA] text-[#10324E] text-xs font-semibold hover:bg-[#E8D299] cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Carica esempio FAM-ROSSI27</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#CDB88E] bg-[#FCF9F1] text-[#10324E] text-xs font-medium hover:border-[#194B73] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Modello CSV</span>
            </button>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#194B73] text-white text-xs font-semibold hover:bg-[#10324E] cursor-pointer">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Importa lista CSV</span>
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
          <div className="p-3 bg-[#EDF2E8] border border-[#2E4420]/40 text-[#213217] text-xs font-medium">
            {feedback}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
              Nome / Famiglia *
            </label>
            <input
              type="text"
              required
              maxLength={140}
              value={nomeVisualizzato}
              onChange={(e) => setNomeVisualizzato(e.target.value)}
              placeholder="Es. Famiglia Rossi"
              className="w-full px-3 py-2 border border-[#CDB88E] bg-[#F8F2E4] text-sm"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
              Codice univoco *
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                required
                maxLength={64}
                disabled={Boolean(editing)}
                value={codice}
                onChange={(e) => setCodice(e.target.value.toUpperCase())}
                placeholder="FAM-ROSSI27"
                className="flex-1 min-w-0 px-3 py-2 border border-[#CDB88E] bg-[#F8F2E4] text-sm font-mono uppercase disabled:opacity-60"
              />
              {!editing && (
                <button
                  type="button"
                  title="Genera codice casuale"
                  onClick={() => setCodice(generateRandomCode(nomeVisualizzato))}
                  className="px-2.5 border border-[#CDB88E] bg-white text-[#194B73] hover:bg-[#EAF0F5] cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
              Tipo invito
            </label>
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value as InvitationType)}
              className="w-full px-3 py-2 border border-[#CDB88E] bg-[#F8F2E4] text-sm"
            >
              <option value="famiglia">Famiglia</option>
              <option value="coppia">Coppia</option>
              <option value="singolo">Singolo</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
              Ospiti stimati
            </label>
            <input
              type="number"
              min={1}
              max={20}
              value={numeroOspitiStimati}
              onChange={(e) => setNumeroOspitiStimati(Number(e.target.value))}
              className="w-full px-3 py-2 border border-[#CDB88E] bg-[#F8F2E4] text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
              Nomi inclusi nell’invito
            </label>
            <input
              type="text"
              maxLength={400}
              value={membri}
              onChange={(e) => setMembri(e.target.value)}
              placeholder="Es. Marco Rossi, Laura Bianchi e Sofia"
              className="w-full px-3 py-2 border border-[#CDB88E] bg-[#F8F2E4] text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
              Messaggio personalizzato di benvenuto
            </label>
            <input
              type="text"
              maxLength={500}
              value={messaggioBenvenuto}
              onChange={(e) => setMessaggioBenvenuto(e.target.value)}
              placeholder="Compare nella popup dopo l’inserimento del codice..."
              className="w-full px-3 py-2 border border-[#CDB88E] bg-[#F8F2E4] text-sm"
            />
          </div>
        </div>

        {/* B&B Eligibility + Assignment */}
        <div className="pt-3 border-t border-[#CDB88E] grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#2E4420] cursor-pointer py-2">
            <input
              type="checkbox"
              checked={haBnB}
              onChange={(e) => setHaBnB(e.target.checked)}
              className="w-4 h-4 accent-[#2E4420]"
            />
            <span>Abilita sezione B&amp;B per questo invito</span>
          </label>

          {haBnB && (
            <>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
                  B&amp;B assegnato (vuoto = dopo conferma)
                </label>
                <select
                  value={bnbId}
                  onChange={(e) => setBnbId(e.target.value)}
                  className="w-full px-3 py-2 border border-[#CDB88E] bg-[#F8F2E4] text-sm"
                >
                  <option value="">Non ancora assegnato</option>
                  {bnbs.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.nome} ({b.citta})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
                  Nota B&amp;B personale (opzionale)
                </label>
                <input
                  type="text"
                  maxLength={400}
                  value={noteBnb}
                  onChange={(e) => setNoteBnb(e.target.value)}
                  placeholder="Es. Camera tripla con culla"
                  className="w-full px-3 py-2 border border-[#CDB88E] bg-[#F8F2E4] text-sm"
                />
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end gap-2">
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
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#2E4420] text-white text-sm font-semibold hover:bg-[#213217] disabled:opacity-60 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{editing ? 'Aggiorna invito' : 'Salva invito'}</span>
          </button>
        </div>
      </form>

      {/* Invitations List */}
      <div className="bg-white border-2 border-[#194B73]/30 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[780px]">
          <thead>
            <tr className="bg-[#194B73] border-b-2 border-[#C48F1A] text-[11px] font-semibold tracking-[0.14em] uppercase text-[#F3D27A]">
              <th className="px-4 py-3.5">Codice</th>
              <th className="px-4 py-3.5">Invitato / Famiglia</th>
              <th className="px-4 py-3.5">B&amp;B incluso</th>
              <th className="px-4 py-3.5">Struttura assegnata</th>
              <th className="px-4 py-3.5 text-right">Azioni</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#CDB88E]/70 text-sm">
            {invitations.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-[#4E4536] italic">
                  Nessun codice invito salvato. Crea un invito o usa “Carica esempio FAM-ROSSI27”.
                </td>
              </tr>
            ) : (
              invitations.map((inv) => (
                <tr key={inv.id} className="hover:bg-[#F8F2E4]">
                  <td className="px-4 py-3 align-top">
                    <button
                      type="button"
                      onClick={() => handleCopyCode(inv.codice)}
                      className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#10324E] bg-[#F2E3BA] px-2.5 py-1 border border-[#C48F1A] cursor-pointer"
                      title="Copia codice"
                    >
                      <span>{inv.codice}</span>
                      {copiedCode === inv.codice ? (
                        <Check className="w-3.5 h-3.5 text-[#2E4420]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="font-semibold text-[#1F1B14]">{inv.nomeVisualizzato}</div>
                    {inv.membri && (
                      <div className="text-xs text-[#4E4536] mt-0.5">{inv.membri}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 align-top">
                    {inv.haBnB ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E4420]">
                        <BedDouble className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Sì, incluso</span>
                      </span>
                    ) : (
                      <span className="text-xs text-[#4E4536]">No</span>
                    )}
                  </td>
                  <td className="px-4 py-3 align-top">
                    {inv.haBnB ? (
                      <select
                        aria-label={`Assegna B&B per ${inv.nomeVisualizzato}`}
                        value={inv.bnbId || ''}
                        onChange={(e) => handleQuickAssignBnb(inv, e.target.value)}
                        className="px-2.5 py-1.5 border border-[#CDB88E] bg-[#F8F2E4] text-xs"
                      >
                        <option value="">Dopo conferma</option>
                        {bnbs.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.nome}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-xs text-[#4E4536]">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                    <button
                      type="button"
                      aria-label={`Modifica ${inv.codice}`}
                      onClick={() => startEdit(inv)}
                      className="p-1.5 text-[#4E4536] hover:text-[#194B73] cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Elimina ${inv.codice}`}
                      onClick={() => handleDelete(inv.id)}
                      className="p-1.5 text-[#4E4536] hover:text-[#9E2118] cursor-pointer ml-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
