import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { deleteDoc, doc, setDoc, updateDoc } from 'firebase/firestore';
import {
  scrollToFirstError,
  validateInviteCode,
  validateNumberRange,
  validatePhone,
  validateRequiredText,
} from '../../utils/formValidation';
import {
  AlertTriangle,
  BedDouble,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Gift,
  Loader2,
  MessageCircle,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { DEMO_INVITATION } from '../../config/weddingConfig';
import { normalizeInviteCode } from '../../context/InviteContext';
import type {
  BnbStructure,
  Invitation,
  InvitationType,
  ProvisionalStatus,
  RsvpRecord,
} from '../../types/wedding';

interface AdminInvitationsTabProps {
  invitations: Invitation[];
  bnbs: BnbStructure[];
  rsvps: RsvpRecord[];
  onRefresh: () => Promise<void>;
}

type InviteFilter = 'tutti' | 'si' | 'no' | 'in_attesa' | 'bnb_da_assegnare' | 'con_rsvp';

function generateRandomCode(name: string): string {
  const prefix =
    name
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

function buildDefaultWelcomeMessage(nome: string, tipo: InvitationType, haBnB: boolean): string {
  const clean = nome.trim();
  const base =
    tipo === 'singolo'
      ? `Ciao ${clean}, non vediamo l’ora di festeggiare insieme a te il nostro giorno il 9 maggio 2027 tra la Chiesa di San Domenico a Lamezia Terme e Tenuta Balzano a Maida!`
      : `Carissimi ${clean}, non vediamo l’ora di festeggiare insieme a voi il nostro giorno il 9 maggio 2027 tra la Chiesa di San Domenico a Lamezia Terme e Tenuta Balzano a Maida!`;
  return haBnB
    ? `${base} Per il vostro invito è inclusa la sezione B&B dedicata alla notte del matrimonio.`
    : base;
}

function countOutsideQuotes(line: string, sep: string): number {
  let count = 0;
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') i++;
      else inQuotes = !inQuotes;
    } else if (ch === sep && !inQuotes) {
      count++;
    }
  }
  return count;
}

function detectCsvSeparator(text: string): string {
  const sampleLines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 5);
  let semi = 0;
  let comma = 0;
  for (const line of sampleLines) {
    semi += countOutsideQuotes(line, ';');
    comma += countOutsideQuotes(line, ',');
  }
  return semi >= comma ? ';' : ',';
}

function parseCsvRows(text: string, sep: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === sep && !inQuotes) {
      row.push(cur.trim());
      cur = '';
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cur.trim());
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      cur = '';
    } else {
      cur += ch;
    }
  }

  row.push(cur.trim());
  if (row.some((cell) => cell.length > 0)) {
    rows.push(row);
  }
  return rows;
}

async function readCsvTextWithFallback(file: File): Promise<string | null> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  // Riconosce eventuali file binari .xlsx (zip header "PK\x03\x04") caricati per errore
  if (bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b) {
    return null;
  }
  const utf8 = new TextDecoder('utf-8').decode(bytes);
  if (utf8.includes('\uFFFD')) {
    return new TextDecoder('windows-1252').decode(bytes);
  }
  return utf8;
}

function parseYesNo(raw: string | undefined): boolean {
  const v = (raw || '').trim().toLowerCase();
  return ['si', 'sì', 'yes', 'true', '1', 'x', 'ok'].includes(v);
}

function parseProvisional(raw: string | undefined): ProvisionalStatus {
  const v = (raw || '').trim().toLowerCase();
  if (['si', 'sì', 'yes', 'true', '1', 'confermato', 'ok'].includes(v)) return 'si';
  if (['no', 'false', '0', 'assente'].includes(v)) return 'no';
  return 'in_attesa';
}

function countTextNames(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned
    .split(/[,;&]|\be\b/i)
    .map((s) => s.trim())
    .filter(Boolean).length;
}

function parsePersonCell(raw: string | undefined, isExcelOriginalAdditional: boolean): { count: number; text: string } {
  const val = (raw || '').trim();
  if (!val) return { count: isExcelOriginalAdditional ? 0 : 0, text: '' };
  if (/^\d+$/.test(val)) {
    return { count: Math.min(20, Math.max(0, Number(val))), text: '' };
  }
  return { count: Math.min(20, Math.max(1, countTextNames(val))), text: val };
}

function clampInt(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function buildWhatsAppUrl(phone: string | undefined, message: string): string {
  const digitsOnly = (phone || '').replace(/[^\d]/g, '');
  let normalized = digitsOnly;
  if (normalized.startsWith('00')) {
    normalized = normalized.slice(2);
  } else if (normalized.length === 9 || normalized.length === 10) {
    // Numero italiano inserito senza prefisso internazionale
    if (normalized.startsWith('3')) {
      normalized = `39${normalized}`;
    }
  }
  const encodedText = encodeURIComponent(message);
  return normalized
    ? `https://wa.me/${normalized}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;
}

export function AdminInvitationsTab({
  invitations,
  bnbs,
  rsvps,
  onRefresh,
}: AdminInvitationsTabProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [editing, setEditing] = useState<Invitation | null>(null);
  const [codice, setCodice] = useState('');
  const [nomeVisualizzato, setNomeVisualizzato] = useState('');
  const [telefono, setTelefono] = useState('');
  const [tipo, setTipo] = useState<InvitationType>('famiglia');
  const [membri, setMembri] = useState('');
  const [adulti, setAdulti] = useState(2);
  const [bambini, setBambini] = useState(0);
  const [bomboniere, setBomboniere] = useState(1);
  const [confermaProvvisoria, setConfermaProvvisoria] = useState<ProvisionalStatus>('in_attesa');
  const [haBnB, setHaBnB] = useState(false);
  const [bnbId, setBnbId] = useState('');
  const [nomeBnbRichiesto, setNomeBnbRichiesto] = useState('');
  const [messaggioBenvenuto, setMessaggioBenvenuto] = useState('');
  const [noteBnb, setNoteBnb] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [filter, setFilter] = useState<InviteFilter>('tutti');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const rsvpByCode = useMemo(() => {
    const map = new Map<string, RsvpRecord>();
    for (const r of rsvps) {
      const code = (r.codiceInvito || '').trim().toUpperCase();
      if (code) map.set(code, r);
    }
    return map;
  }, [rsvps]);

  const summary = useMemo(() => {
    let adultiInvitati = 0;
    let bambiniInvitati = 0;
    let adultiProvv = 0;
    let bambiniProvv = 0;
    let bomboniereTotali = 0;
    let bomboniereProvv = 0;
    let bnbDaAssegnare = 0;
    for (const inv of invitations) {
      const a = inv.adulti ?? Math.max(1, inv.numeroOspitiStimati ?? 1);
      const b = inv.bambini ?? 0;
      const bomb = inv.bomboniere ?? 1;
      adultiInvitati += a;
      bambiniInvitati += b;
      bomboniereTotali += bomb;
      if (inv.confermaProvvisoria === 'si') {
        adultiProvv += a;
        bambiniProvv += b;
        bomboniereProvv += bomb;
      }
      if (inv.haBnB && !inv.bnbId?.trim()) {
        bnbDaAssegnare++;
      }
    }
    return {
      adultiInvitati,
      bambiniInvitati,
      adultiProvv,
      bambiniProvv,
      bomboniereTotali,
      bomboniereProvv,
      bnbDaAssegnare,
    };
  }, [invitations]);

  const filteredInvitations = useMemo(() => {
    return invitations.filter((inv) => {
      const status = inv.confermaProvvisoria || 'in_attesa';
      if (filter === 'si' && status !== 'si') return false;
      if (filter === 'no' && status !== 'no') return false;
      if (filter === 'in_attesa' && status !== 'in_attesa') return false;
      if (filter === 'bnb_da_assegnare' && (!inv.haBnB || Boolean(inv.bnbId?.trim()))) return false;
      if (filter === 'con_rsvp' && !rsvpByCode.has(inv.codice.toUpperCase())) return false;
      return true;
    });
  }, [invitations, filter, rsvpByCode]);

  const resetForm = () => {
    setEditing(null);
    setCodice('');
    setNomeVisualizzato('');
    setTelefono('');
    setTipo('famiglia');
    setMembri('');
    setAdulti(2);
    setBambini(0);
    setBomboniere(1);
    setConfermaProvvisoria('in_attesa');
    setHaBnB(false);
    setBnbId('');
    setNomeBnbRichiesto('');
    setMessaggioBenvenuto('');
    setNoteBnb('');
  };

  const startEdit = (inv: Invitation) => {
    setEditing(inv);
    setCodice(inv.codice);
    setNomeVisualizzato(inv.nomeVisualizzato);
    setTelefono(inv.telefono || '');
    setTipo(inv.tipo);
    setMembri(inv.membri || '');
    setAdulti(inv.adulti ?? Math.max(1, inv.numeroOspitiStimati ?? 1));
    setBambini(inv.bambini ?? 0);
    setBomboniere(inv.bomboniere ?? 1);
    setConfermaProvvisoria(inv.confermaProvvisoria || 'in_attesa');
    setHaBnB(inv.haBnB);
    setBnbId(inv.bnbId || '');
    setNomeBnbRichiesto(inv.nomeBnbRichiesto || '');
    setMessaggioBenvenuto(inv.messaggioBenvenuto || '');
    setNoteBnb(inv.noteBnb || '');
    setFeedback('');
    setFieldErrors({});

    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.setTimeout(() => nameInputRef.current?.focus({ preventScroll: true }), 250);
    });
  };

  const buildUpdatePayload = (inv: Invitation, overrides: Partial<Invitation>): Omit<Invitation, 'id'> => {
    const merged: Invitation = { ...inv, ...overrides };
    const safeAdulti = clampInt(merged.adulti ?? Math.max(1, merged.numeroOspitiStimati ?? 1), 0, 20);
    const safeBambini = clampInt(merged.bambini ?? 0, 0, 20);
    return {
      codice: merged.codice,
      nomeVisualizzato: merged.nomeVisualizzato.slice(0, 140),
      tipo: merged.tipo,
      telefono: (merged.telefono || '').slice(0, 40),
      membri: (merged.membri || '').slice(0, 400),
      adulti: safeAdulti,
      bambini: safeBambini,
      bomboniere: clampInt(merged.bomboniere ?? 1, 0, 20),
      confermaProvvisoria: merged.confermaProvvisoria || 'in_attesa',
      numeroOspitiStimati: clampInt(safeAdulti + safeBambini, 0, 30),
      haBnB: merged.haBnB,
      bnbId: merged.haBnB ? (merged.bnbId || '').slice(0, 128) : '',
      nomeBnbRichiesto: merged.haBnB ? (merged.nomeBnbRichiesto || '').slice(0, 140) : '',
      messaggioBenvenuto: (merged.messaggioBenvenuto || '').slice(0, 500),
      noteBnb: merged.haBnB ? (merged.noteBnb || '').slice(0, 400) : '',
      confermato: merged.confermato ?? false,
      dataCreazione: merged.dataCreazione,
    };
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    const nameErr = validateRequiredText(nomeVisualizzato, 'Famiglia / Nome', 2);
    if (nameErr) errors.nomeVisualizzato = nameErr;

    const phoneErr = validatePhone(telefono, false);
    if (phoneErr) errors.telefono = phoneErr;

    const cleanCode = normalizeInviteCode(codice || generateRandomCode(nomeVisualizzato));
    if (codice.trim()) {
      const codeErr = validateInviteCode(codice, false);
      if (codeErr) errors.codice = codeErr;
    } else if (cleanCode.length < 3) {
      errors.codice = 'Inserisci un codice invito valido (min. 3 caratteri).';
    }

    const adultiErr = validateNumberRange(Number(adulti), 'Adulti', 0, 20);
    if (adultiErr) errors.adulti = adultiErr;
    const bambiniErr = validateNumberRange(Number(bambini), 'Bambini', 0, 20);
    if (bambiniErr) errors.bambini = bambiniErr;
    const bombErr = validateNumberRange(Number(bomboniere), 'Bomboniere', 0, 20);
    if (bombErr) errors.bomboniere = bombErr;

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setFeedback('Controlla i campi evidenziati prima di salvare la famiglia.');
      scrollToFirstError(formRef.current);
      return;
    }

    setSaving(true);
    setFeedback('');
    try {
      const safeAdulti = clampInt(Number(adulti), 0, 20);
      const safeBambini = clampInt(Number(bambini), 0, 20);
      const safeMessage =
        messaggioBenvenuto.trim() ||
        buildDefaultWelcomeMessage(nomeVisualizzato.trim(), tipo, haBnB);

      const payload: Omit<Invitation, 'id'> = {
        codice: cleanCode,
        nomeVisualizzato: nomeVisualizzato.trim().slice(0, 140),
        tipo,
        telefono: telefono.trim().slice(0, 40),
        membri: membri.trim().slice(0, 400),
        adulti: safeAdulti,
        bambini: safeBambini,
        bomboniere: clampInt(Number(bomboniere), 0, 20),
        confermaProvvisoria,
        numeroOspitiStimati: clampInt(safeAdulti + safeBambini, 0, 30),
        haBnB,
        bnbId: haBnB ? bnbId.trim().slice(0, 128) : '',
        nomeBnbRichiesto: haBnB ? nomeBnbRichiesto.trim().slice(0, 140) : '',
        messaggioBenvenuto: safeMessage.slice(0, 500),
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

  const handleQuickUpdate = async (inv: Invitation, overrides: Partial<Invitation>) => {
    try {
      await updateDoc(doc(db, 'invitations', inv.id), buildUpdatePayload(inv, overrides));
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

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      setCopiedKey('');
    }
  };

  const handleDownloadTemplate = () => {
    const csv = [
      'bomboniere;famiglia;adulti;bambini;confermaProvvisoria;haBnB;nomeBnb;telefono;membri;codice;messaggio',
      '1;Famiglia Rossi;2;1;Si;Si;B&B Ulivi Antichi;+39 340 123 4567;Marco Rossi, Laura Bianchi e Sofia;;',
      '1;Hans;2;0;Si;Si;;+39 340 987 6543;;;',
      '1;Pippo;1;0;No;No;;+39 347 555 0011;;;',
    ].join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'modello-invitati-conferme-parziali.csv';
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
      const decoded = await readCsvTextWithFallback(file);
      if (decoded === null) {
        setFeedback(
          'Hai selezionato un file Excel binario (.xlsx). Salvalo prima come “CSV UTF-8 (.csv)” da Excel (File → Salva con nome) e ricaricalo qui.'
        );
        return;
      }

      const cleanedText = decoded.replace(/^\uFEFF/, '');
      if (!cleanedText.trim()) {
        setFeedback('Il file CSV è vuoto.');
        return;
      }

      // Rileva separatore (; oppure ,) contando le occorrenze fuori dalle virgolette
      const sep = detectCsvSeparator(cleanedText);
      const parsedRows = parseCsvRows(cleanedText, sep).slice(0, 505);

      if (parsedRows.length === 0) {
        setFeedback('Il file CSV è vuoto.');
        return;
      }

      // Controlla se è il nuovo modello CSV con intestazioni esplicite o l'export diretto dell'Excel originale
      let isTemplateMode = false;
      let headerIdx = -1;
      const colMap: Record<string, number> = {};

      for (let i = 0; i < Math.min(8, parsedRows.length); i++) {
        const lower = parsedRows[i].map((c) => c.toLowerCase().trim());
        const hasFamiglia = lower.some((c) => c === 'famiglia' || c === 'nome');
        const hasAdulti = lower.some((c) => c === 'adulti');
        const hasBomb = lower.some((c) => c.includes('bombon') || c.includes('bomon'));
        if (hasFamiglia && (hasAdulti || hasBomb)) {
          isTemplateMode = true;
          headerIdx = i;
          lower.forEach((col, idx) => {
            if (col.includes('bombon') || col.includes('bomon')) colMap.bomboniere = idx;
            else if (col === 'famiglia' || col === 'nome' || col === 'invitato') colMap.nome = idx;
            else if (col === 'adulti') colMap.adulti = idx;
            else if (col === 'bambini') colMap.bambini = idx;
            else if (col.includes('conferma') || col.includes('provvis')) colMap.conferma = idx;
            else if (col === 'habnb' || col === 'bnb' || col === 'b&b') colMap.haBnB = idx;
            else if (col.includes('nomebnb') || col.includes('struttura')) colMap.nomeBnb = idx;
            else if (col.includes('tel') || col.includes('cell')) colMap.telefono = idx;
            else if (col.includes('membr') || col.includes('accomp')) colMap.membri = idx;
            else if (col.includes('codic')) colMap.codice = idx;
            else if (col.includes('messagg') || col.includes('benven')) colMap.messaggio = idx;
          });
          break;
        }
      }

      const bnbLookup = bnbs.map((b) => ({ id: b.id, lower: b.nome.trim().toLowerCase() }));
      const existingCodes = new Set(invitations.map((i) => i.codice.toUpperCase()));
      const existingByCode = new Map(invitations.map((i) => [i.codice.toUpperCase(), i]));
      const existingByName = new Map(
        invitations.map((i) => [i.nomeVisualizzato.trim().toLowerCase(), i])
      );

      interface PendingWrite {
        rowNum: number;
        rawName: string;
        cleanCode: string;
        isUpdate: boolean;
        payload: Omit<Invitation, 'id'>;
      }

      const seenCsvCodes = new Set<string>();
      const duplicateNotices: string[] = [];
      const errorNotices: string[] = [];
      const writesByCode = new Map<string, PendingWrite>();
      const originalDbCodes = new Set(invitations.map((i) => i.codice.toUpperCase()));
      let skippedCount = 0;
      const maxRows = Math.min(parsedRows.length, 500 + (headerIdx >= 0 ? headerIdx + 1 : 0));

      for (let i = isTemplateMode ? headerIdx + 1 : 0; i < maxRows; i++) {
        const rowNum = i + 1;
        const parts = parsedRows[i];
        const joinedLower = parts.join(' ').toLowerCase();

        // Salta righe di riepilogo dell'Excel originale (es. "Invitati", "Parzialmente confermati", "Adulti Bambini")
        if (
          !isTemplateMode &&
          (joinedLower.includes('bomonier') ||
            joinedLower.includes('bombonier') ||
            joinedLower.includes('parzialmente') ||
            joinedLower.includes('conferma provvis') ||
            (parts[1] || '').trim().toLowerCase() === 'invitati' ||
            (parts[1] || '').trim().toLowerCase() === 'adulti' ||
            (parts[1] || '').trim() === '' ||
            /^\d+$/.test((parts[1] || '').trim()))
        ) {
          skippedCount++;
          continue;
        }

        const rawBomb = isTemplateMode ? parts[colMap.bomboniere] : parts[0];
        const rawName = (isTemplateMode ? parts[colMap.nome] : parts[1])?.trim() || '';
        if (rawName.length < 2) {
          skippedCount++;
          continue;
        }

        const rawAdulti = isTemplateMode ? parts[colMap.adulti] : parts[2];
        const rawBambini = isTemplateMode ? parts[colMap.bambini] : parts[3];
        const rawConf = isTemplateMode ? parts[colMap.conferma] : parts[4];
        const rawBnbFlag = isTemplateMode ? parts[colMap.haBnB] : parts[5];
        const rawBnbName = (isTemplateMode ? parts[colMap.nomeBnb] : parts[6])?.trim() || '';
        const rawPhone = (isTemplateMode ? parts[colMap.telefono] : parts[7])?.trim() || '';
        const rawMembers = isTemplateMode ? (parts[colMap.membri] || '').trim() : '';
        const rawCode = isTemplateMode ? parts[colMap.codice] : parts[8];
        const rawMsg = isTemplateMode ? parts[colMap.messaggio] : parts[9];

        // Calcola adulti e bambini supportando sia il modello CSV sia l'Excel originale (dove col 2 è accompagnatori)
        const parsedAdulti = parsePersonCell(rawAdulti, !isTemplateMode);
        const parsedBambini = parsePersonCell(rawBambini, !isTemplateMode);

        const totalAdulti = isTemplateMode
          ? clampInt(parsedAdulti.count || 1, 0, 20)
          : clampInt(1 + parsedAdulti.count, 1, 20);
        const totalBambini = clampInt(parsedBambini.count, 0, 20);
        const totalBomb =
          rawBomb && /^\d+$/.test(rawBomb.trim()) ? clampInt(Number(rawBomb.trim()), 0, 20) : 1;

        const memberNotes = [rawMembers, parsedAdulti.text, parsedBambini.text]
          .filter(Boolean)
          .join(', ')
          .slice(0, 400);

        const totalPeople = totalAdulti + totalBambini;
        const inferredType: InvitationType =
          totalPeople <= 1 ? 'singolo' : totalPeople === 2 && totalBambini === 0 ? 'coppia' : 'famiglia';

        const eligibleBnb = parseYesNo(rawBnbFlag) || Boolean(rawBnbName);
        const provisional = parseProvisional(rawConf);

        // Regola anti-duplicato:
        // - se nel CSV è indicato un codice esplicito (>= 3 caratteri), abbina SOLO per codice
        //   (così due omonimi con codici diversi non si sovrascrivono mai)
        // - se il codice è vuoto, abbina per nome famiglia
        const providedCode = rawCode ? normalizeInviteCode(rawCode) : '';
        const existingRecord =
          providedCode.length >= 3
            ? existingByCode.get(providedCode)
            : existingByName.get(rawName.toLowerCase());

        // Cerca corrispondenza automatica con una struttura B&B già salvata
        let matchedBnbId = existingRecord?.haBnB && eligibleBnb ? (existingRecord.bnbId || '') : '';
        if (eligibleBnb && rawBnbName) {
          const lowerTarget = rawBnbName.toLowerCase();
          const match = bnbLookup.find(
            (b) => b.lower === lowerTarget || b.lower.includes(lowerTarget) || lowerTarget.includes(b.lower)
          );
          if (match) matchedBnbId = match.id;
        }

        // Mantiene il codice esistente se la famiglia è già presente; altrimenti ne genera uno nuovo unico
        let cleanCode = existingRecord?.codice || providedCode;
        if (cleanCode.length < 3) {
          do {
            cleanCode = generateRandomCode(rawName);
          } while (existingCodes.has(cleanCode));
        }

        if (seenCsvCodes.has(cleanCode)) {
          duplicateNotices.push(`riga ${rowNum}: ${rawName} (${cleanCode})`);
        }
        seenCsvCodes.add(cleanCode);
        existingCodes.add(cleanCode);

        const welcomeMessage = (rawMsg || '').trim()
          ? (rawMsg || '').trim().slice(0, 500)
          : existingRecord?.messaggioBenvenuto ||
            buildDefaultWelcomeMessage(rawName, inferredType, eligibleBnb);

        const nextPayload: Omit<Invitation, 'id'> = {
          codice: cleanCode,
          nomeVisualizzato: rawName.slice(0, 140),
          tipo: inferredType,
          telefono: (rawPhone || existingRecord?.telefono || '').slice(0, 40),
          membri: (memberNotes || existingRecord?.membri || '').slice(0, 400),
          adulti: totalAdulti,
          bambini: totalBambini,
          bomboniere: totalBomb,
          confermaProvvisoria: provisional,
          numeroOspitiStimati: clampInt(totalPeople, 0, 30),
          haBnB: eligibleBnb,
          bnbId: eligibleBnb ? matchedBnbId : '',
          nomeBnbRichiesto: eligibleBnb
            ? (rawBnbName || existingRecord?.nomeBnbRichiesto || '').slice(0, 140)
            : '',
          messaggioBenvenuto: welcomeMessage,
          noteBnb: eligibleBnb ? (existingRecord?.noteBnb || '') : '',
          confermato: existingRecord?.confermato ?? false,
          dataCreazione: existingRecord?.dataCreazione ?? new Date().toISOString(),
        };

        writesByCode.set(cleanCode, {
          rowNum,
          rawName,
          cleanCode,
          isUpdate: originalDbCodes.has(cleanCode),
          payload: nextPayload,
        });

        const savedRecord: Invitation = { id: cleanCode, ...nextPayload };
        existingByCode.set(cleanCode, savedRecord);
        if (providedCode.length < 3) {
          existingByName.set(rawName.toLowerCase(), savedRecord);
        }
      }

      // Esegue le scritture deduplicate in blocchi da 10 con isolamento errori per singola riga
      // (una riga problematica non blocca mai tutte le successive)
      const writes = Array.from(writesByCode.values());
      let addedCount = 0;
      let updatedCount = 0;
      const BATCH_SIZE = 10;

      for (let start = 0; start < writes.length; start += BATCH_SIZE) {
        const chunk = writes.slice(start, start + BATCH_SIZE);
        await Promise.all(
          chunk.map(async (item) => {
            try {
              if (item.isUpdate) {
                await updateDoc(doc(db, 'invitations', item.cleanCode), item.payload);
                updatedCount++;
              } else {
                await setDoc(doc(db, 'invitations', item.cleanCode), item.payload);
                addedCount++;
              }
            } catch (rowErr) {
              const reason = rowErr instanceof Error ? rowErr.message : 'errore scrittura';
              errorNotices.push(`riga ${item.rowNum} (${item.rawName} / ${item.cleanCode}): ${reason}`);
            }
          })
        );
      }

      await onRefresh();
      const totalImported = addedCount + updatedCount;
      if (totalImported === 0 && errorNotices.length === 0) {
        setFeedback(
          'Nessuna riga valida trovata nel CSV. Usa il pulsante “Modello CSV” per controllare le colonne.'
        );
        return;
      }

      const reportLines: string[] = [
        `Importazione completata (${isTemplateMode ? 'formato Modello CSV' : 'formato Excel originale'}, separatore “${sep}”): ${addedCount} nuove famiglie aggiunte e ${updatedCount} aggiornate.`,
      ];
      if (duplicateNotices.length > 0) {
        reportLines.push(
          `Codici duplicati nello stesso CSV (la riga successiva ha sovrascritto la precedente): ${duplicateNotices.slice(0, 8).join(', ')}${duplicateNotices.length > 8 ? ` (+ altri ${duplicateNotices.length - 8})` : ''}.`
        );
      }
      if (skippedCount > 0) {
        reportLines.push(`Righe vuote/intestazione saltate: ${skippedCount}.`);
      }
      if (errorNotices.length > 0) {
        reportLines.push(
          `Righe non salvate (${errorNotices.length}): ${errorNotices.slice(0, 5).join(' · ')}${errorNotices.length > 5 ? ` (+ altri ${errorNotices.length - 5})` : ''}.`
        );
      }
      setFeedback(reportLines.join('\n'));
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
      {/* Riepilogo rapido Conferme Parziali (stile Excel) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[#FCF9F1] border-2 border-[#194B73]/40 rounded-2xl shadow-sm p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#194B73]">
            Lista Invitati
          </p>
          <p className="mt-1 font-serif text-2xl font-semibold text-[#10324E] tabular-nums">
            {summary.adultiInvitati} <span className="text-sm font-sans font-normal text-[#4E4536]">ad.</span> ·{' '}
            {summary.bambiniInvitati} <span className="text-sm font-sans font-normal text-[#4E4536]">bamb.</span>
          </p>
        </div>
        <div className="bg-[#EDF2E8] border-2 border-[#2E4420]/40 rounded-2xl shadow-sm p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#2E4420]">
            Parzialmente Confermati
          </p>
          <p className="mt-1 font-serif text-2xl font-semibold text-[#213217] tabular-nums">
            {summary.adultiProvv} <span className="text-sm font-sans font-normal text-[#4E4536]">ad.</span> ·{' '}
            {summary.bambiniProvv} <span className="text-sm font-sans font-normal text-[#4E4536]">bamb.</span>
          </p>
        </div>
        <div className="bg-[#F2E3BA] border-2 border-[#C48F1A] rounded-2xl shadow-sm p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4A08] inline-flex items-center gap-1">
            <Gift className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Bomboniere</span>
          </p>
          <p className="mt-1 font-serif text-2xl font-semibold text-[#10324E] tabular-nums">
            {summary.bomboniereTotali}{' '}
            <span className="text-xs font-sans font-medium text-[#6B4A08]">
              ({summary.bomboniereProvv} conf. provv.)
            </span>
          </p>
        </div>
        <div
          className={`border-2 rounded-2xl shadow-sm p-4 ${
            summary.bnbDaAssegnare > 0
              ? 'bg-[#F9EBE8] border-[#9E2118]'
              : 'bg-[#FCF9F1] border-[#CDB88E]'
          }`}
        >
          <p
            className={`text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1 ${
              summary.bnbDaAssegnare > 0 ? 'text-[#9E2118]' : 'text-[#4E4536]'
            }`}
          >
            <BedDouble className="w-3.5 h-3.5" aria-hidden="true" />
            <span>B&amp;B da assegnare</span>
          </p>
          <p
            className={`mt-1 font-serif text-2xl font-semibold tabular-nums ${
              summary.bnbDaAssegnare > 0 ? 'text-[#9E2118]' : 'text-[#2E4420]'
            }`}
          >
            {summary.bnbDaAssegnare}
          </p>
        </div>
      </div>

      {/* Form + Import CSV */}
      <form
        ref={formRef}
        noValidate
        onSubmit={handleSubmit}
        className={`border-2 rounded-3xl shadow-sm p-6 space-y-4 scroll-mt-24 transition-colors ${
          editing ? 'bg-[#FCF9F1] border-[#C48F1A]' : 'bg-white border-[#194B73]/30'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl text-[#10324E]">
              {editing ? `Modifica famiglia: ${editing.codice}` : 'Nuova famiglia / Conferma parziale'}
            </h2>
            <p className="text-xs text-[#4E4536] mt-0.5">
              Importando il CSV (anche salvato direttamente dal tuo Excel) il codice invito e il messaggio di benvenuto vengono generati in automatico.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!hasDemoInDb && (
              <button
                type="button"
                disabled={saving}
                onClick={handleSeedDemo}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#C48F1A] bg-[#F2E3BA] text-[#10324E] text-xs font-semibold hover:bg-[#E8D299] cursor-pointer transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Carica esempio</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#CDB88E] bg-[#FCF9F1] text-[#10324E] text-xs font-medium hover:border-[#194B73] cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Modello CSV</span>
            </button>
            <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#194B73] text-white text-xs font-semibold hover:bg-[#10324E] cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Importa CSV (Excel)</span>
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
          <div className="p-3.5 rounded-xl bg-[#EDF2E8] border border-[#2E4420]/40 text-[#213217] text-xs font-medium whitespace-pre-line">
            {feedback}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
              Famiglia / Nome *
            </label>
            <input
              ref={nameInputRef}
              type="text"
              required
              maxLength={140}
              aria-invalid={Boolean(fieldErrors.nomeVisualizzato)}
              value={nomeVisualizzato}
              onChange={(e) => {
                setNomeVisualizzato(e.target.value);
                clearFieldError('nomeVisualizzato');
              }}
              placeholder="Es. Mario Rossi"
              className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none ${
                fieldErrors.nomeVisualizzato
                  ? 'border-[#9E2118] bg-[#FDF4F3]'
                  : 'border-[#CDB88E] bg-[#F8F2E4]'
              }`}
            />
            {fieldErrors.nomeVisualizzato && (
              <p data-field-error="true" role="alert" className="mt-1 text-xs font-medium text-[#9E2118]">
                {fieldErrors.nomeVisualizzato}
              </p>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
              Telefono
            </label>
            <input
              type="tel"
              maxLength={40}
              aria-invalid={Boolean(fieldErrors.telefono)}
              value={telefono}
              onChange={(e) => {
                setTelefono(e.target.value);
                clearFieldError('telefono');
              }}
              placeholder="+39 340 123 4567"
              className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none ${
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

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
              Codice invito (auto se vuoto)
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                maxLength={64}
                disabled={Boolean(editing)}
                aria-invalid={Boolean(fieldErrors.codice)}
                value={codice}
                onChange={(e) => {
                  setCodice(e.target.value.toUpperCase());
                  clearFieldError('codice');
                }}
                placeholder="Auto"
                className={`flex-1 min-w-0 px-3 py-2 rounded-xl border text-sm font-mono uppercase disabled:opacity-60 focus:outline-none ${
                  fieldErrors.codice
                    ? 'border-[#9E2118] bg-[#FDF4F3]'
                    : 'border-[#CDB88E] bg-[#F8F2E4]'
                }`}
              />
              {!editing && (
                <button
                  type="button"
                  title="Genera codice casuale"
                  onClick={() => {
                    setCodice(generateRandomCode(nomeVisualizzato));
                    clearFieldError('codice');
                  }}
                  className="px-2.5 rounded-xl border border-[#CDB88E] bg-white text-[#194B73] hover:bg-[#EAF0F5] cursor-pointer transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              )}
            </div>
            {fieldErrors.codice && (
              <p data-field-error="true" role="alert" className="mt-1 text-xs font-medium text-[#9E2118]">
                {fieldErrors.codice}
              </p>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
              Conferma provvisoria
            </label>
            <select
              value={confermaProvvisoria}
              onChange={(e) => setConfermaProvvisoria(e.target.value as ProvisionalStatus)}
              className="w-full px-3 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm"
            >
              <option value="in_attesa">In attesa</option>
              <option value="si">Sì (parziale)</option>
              <option value="no">No (assente)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
              Adulti
            </label>
            <input
              type="number"
              min={0}
              max={20}
              aria-invalid={Boolean(fieldErrors.adulti)}
              value={adulti}
              onChange={(e) => {
                setAdulti(Number(e.target.value));
                clearFieldError('adulti');
              }}
              className={`w-full px-3 py-2 rounded-xl border text-sm tabular-nums focus:outline-none ${
                fieldErrors.adulti
                  ? 'border-[#9E2118] bg-[#FDF4F3]'
                  : 'border-[#CDB88E] bg-[#F8F2E4]'
              }`}
            />
            {fieldErrors.adulti && (
              <p data-field-error="true" role="alert" className="mt-1 text-xs font-medium text-[#9E2118]">
                {fieldErrors.adulti}
              </p>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
              Bambini
            </label>
            <input
              type="number"
              min={0}
              max={20}
              aria-invalid={Boolean(fieldErrors.bambini)}
              value={bambini}
              onChange={(e) => {
                setBambini(Number(e.target.value));
                clearFieldError('bambini');
              }}
              className={`w-full px-3 py-2 rounded-xl border text-sm tabular-nums focus:outline-none ${
                fieldErrors.bambini
                  ? 'border-[#9E2118] bg-[#FDF4F3]'
                  : 'border-[#CDB88E] bg-[#F8F2E4]'
              }`}
            />
            {fieldErrors.bambini && (
              <p data-field-error="true" role="alert" className="mt-1 text-xs font-medium text-[#9E2118]">
                {fieldErrors.bambini}
              </p>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
              Bomboniere
            </label>
            <input
              type="number"
              min={0}
              max={20}
              aria-invalid={Boolean(fieldErrors.bomboniere)}
              value={bomboniere}
              onChange={(e) => {
                setBomboniere(Number(e.target.value));
                clearFieldError('bomboniere');
              }}
              className={`w-full px-3 py-2 rounded-xl border text-sm tabular-nums focus:outline-none ${
                fieldErrors.bomboniere
                  ? 'border-[#9E2118] bg-[#FDF4F3]'
                  : 'border-[#CDB88E] bg-[#F8F2E4]'
              }`}
            />
            {fieldErrors.bomboniere && (
              <p data-field-error="true" role="alert" className="mt-1 text-xs font-medium text-[#9E2118]">
                {fieldErrors.bomboniere}
              </p>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
              Tipo invito
            </label>
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value as InvitationType)}
              className="w-full px-3 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm"
            >
              <option value="famiglia">Famiglia</option>
              <option value="coppia">Coppia</option>
              <option value="singolo">Singolo</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
              Accompagnatori / Nomi inclusi
            </label>
            <input
              type="text"
              maxLength={400}
              value={membri}
              onChange={(e) => setMembri(e.target.value)}
              placeholder="Es. Moglie, Figlia (o Marco, Laura e Sofia)"
              className="w-full px-3 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
              Messaggio di benvenuto (auto se vuoto)
            </label>
            <input
              type="text"
              maxLength={500}
              value={messaggioBenvenuto}
              onChange={(e) => setMessaggioBenvenuto(e.target.value)}
              placeholder="Mostrato nella popup dopo l’inserimento del codice..."
              className="w-full px-3 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm"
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
            <span>Richiede / include B&amp;B</span>
          </label>

          {haBnB && (
            <>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
                  B&amp;B assegnato
                </label>
                <select
                  value={bnbId}
                  onChange={(e) => setBnbId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm"
                >
                  <option value="">Da assegnare (dopo conferma)</option>
                  {bnbs.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.nome} ({b.citta})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1">
                  Nome B&amp;B da Excel / nota camera
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={nomeBnbRichiesto}
                  onChange={(e) => setNomeBnbRichiesto(e.target.value)}
                  placeholder="Es. B&B Ulivi Antichi / camera tripla"
                  className="w-full px-3 py-2 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-sm"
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
              className="px-4 py-2 rounded-full border border-[#CDB88E] text-sm text-[#4E4536] cursor-pointer"
            >
              Annulla
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#2E4420] text-white text-sm font-semibold hover:bg-[#213217] disabled:opacity-70 cursor-pointer transition-colors"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{saving ? 'Salvataggio...' : editing ? 'Aggiorna famiglia' : 'Salva famiglia'}</span>
          </button>
        </div>
      </form>

      {/* Filtri rapidi */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'tutti', label: `Tutti (${invitations.length})` },
            { id: 'si', label: 'Provvisori: Sì' },
            { id: 'in_attesa', label: 'In attesa' },
            { id: 'no', label: 'Provvisori: No' },
            { id: 'bnb_da_assegnare', label: `B&B da assegnare (${summary.bnbDaAssegnare})` },
            { id: 'con_rsvp', label: 'RSVP ricevuto' },
          ] as Array<{ id: InviteFilter; label: string }>
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium border cursor-pointer transition-colors ${
              filter === f.id
                ? 'bg-[#EFE5CE] border-[#C48F1A] text-[#10324E] font-semibold'
                : 'bg-white border-[#CDB88E] text-[#4E4536] hover:text-[#10324E]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Tabella Conferme Parziali */}
      <div className="bg-white border-2 border-[#194B73]/30 rounded-3xl shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[980px]">
          <thead>
            <tr className="bg-[#194B73] border-b-2 border-[#C48F1A] text-[11px] font-semibold tracking-[0.12em] uppercase text-[#F3D27A]">
              <th className="px-3.5 py-3.5">Codice</th>
              <th className="px-3.5 py-3.5">Famiglia &amp; Telefono</th>
              <th className="px-3.5 py-3.5 text-center">Adulti / Bamb.</th>
              <th className="px-3.5 py-3.5 text-center">Bomb.</th>
              <th className="px-3.5 py-3.5">Provvisoria</th>
              <th className="px-3.5 py-3.5">RSVP Invitato</th>
              <th className="px-3.5 py-3.5">B&amp;B</th>
              <th className="px-3.5 py-3.5 text-right">Azioni</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#CDB88E]/70 text-sm">
            {filteredInvitations.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-[#4E4536] italic">
                  Nessuna famiglia trovata per questo filtro. Carica il tuo CSV o aggiungi un invito qui sopra.
                </td>
              </tr>
            ) : (
              filteredInvitations.map((inv) => {
                const status = inv.confermaProvvisoria || 'in_attesa';
                const linkedRsvp = rsvpByCode.get(inv.codice.toUpperCase());
                const adultCount = inv.adulti ?? Math.max(1, inv.numeroOspitiStimati ?? 1);
                const kidCount = inv.bambini ?? 0;
                const bombCount = inv.bomboniere ?? 1;
                const shareMessage = `${inv.messaggioBenvenuto || buildDefaultWelcomeMessage(inv.nomeVisualizzato, inv.tipo, inv.haBnB)}\n\nCodice d’invito: ${inv.codice}\nSito: https://matrimonio-dce46.web.app`;

                return (
                  <tr key={inv.id} className="hover:bg-[#F8F2E4]">
                    <td className="px-3.5 py-3 align-top">
                      <button
                        type="button"
                        onClick={() => handleCopy(`code-${inv.id}`, inv.codice)}
                        className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#10324E] bg-[#F2E3BA] px-2.5 py-1 rounded-full border border-[#C48F1A] cursor-pointer"
                        title="Copia codice invito"
                      >
                        <span>{inv.codice}</span>
                        {copiedKey === `code-${inv.id}` ? (
                          <Check className="w-3 h-3 text-[#2E4420]" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(`msg-${inv.id}`, shareMessage)}
                        className="mt-1.5 flex items-center gap-1 text-[10px] font-semibold text-[#194B73] hover:underline cursor-pointer"
                        title="Copia messaggio di benvenuto e codice da inviare"
                      >
                        {copiedKey === `msg-${inv.id}` ? (
                          <>
                            <Check className="w-3 h-3 text-[#2E4420]" />
                            <span className="text-[#2E4420]">Copiato</span>
                          </>
                        ) : (
                          <>
                            <MessageSquare className="w-3 h-3" />
                            <span>Copia invito</span>
                          </>
                        )}
                      </button>
                      <a
                        href={buildWhatsAppUrl(inv.telefono, shareMessage)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#2E4420] hover:bg-[#213217] text-white text-[10px] font-semibold transition-colors"
                        title={
                          inv.telefono
                            ? `Apri WhatsApp verso ${inv.telefono} con messaggio precompilato`
                            : 'Apri WhatsApp con messaggio precompilato e scegli il contatto'
                        }
                      >
                        <MessageCircle className="w-3 h-3" aria-hidden="true" />
                        <span>WhatsApp</span>
                      </a>
                    </td>

                    <td className="px-3.5 py-3 align-top">
                      <div className="font-semibold text-[#1F1B14]">{inv.nomeVisualizzato}</div>
                      {inv.membri && (
                        <div className="text-xs text-[#4E4536] mt-0.5">{inv.membri}</div>
                      )}
                      {inv.telefono && (
                        <a
                          href={`tel:${inv.telefono.replace(/[^\d+]/g, '')}`}
                          className="inline-flex items-center gap-1 text-xs text-[#194B73] font-medium hover:underline mt-0.5 tabular-nums"
                        >
                          <Phone className="w-3 h-3" aria-hidden="true" />
                          <span>{inv.telefono}</span>
                        </a>
                      )}
                    </td>

                    <td className="px-3.5 py-3 align-top text-center tabular-nums">
                      <div className="text-xs font-semibold text-[#10324E]">
                        {adultCount} ad. · {kidCount} b.
                      </div>
                      <div className="text-[11px] text-[#4E4536]">Tot: {adultCount + kidCount}</div>
                    </td>

                    <td className="px-3.5 py-3 align-top text-center tabular-nums font-semibold text-[#6B4A08]">
                      {bombCount}
                    </td>

                    <td className="px-3.5 py-3 align-top">
                      <select
                        aria-label={`Conferma provvisoria per ${inv.nomeVisualizzato}`}
                        value={status}
                        onChange={(e) =>
                          handleQuickUpdate(inv, {
                            confermaProvvisoria: e.target.value as ProvisionalStatus,
                          })
                        }
                        className={`px-2.5 py-1 rounded-full border text-xs font-semibold cursor-pointer ${
                          status === 'si'
                            ? 'bg-[#EDF2E8] border-[#2E4420] text-[#2E4420]'
                            : status === 'no'
                              ? 'bg-[#F9EBE8] border-[#9E2118] text-[#9E2118]'
                              : 'bg-[#F2E3BA] border-[#C48F1A] text-[#6B4A08]'
                        }`}
                      >
                        <option value="in_attesa">In attesa</option>
                        <option value="si">Sì</option>
                        <option value="no">No</option>
                      </select>
                    </td>

                    <td className="px-3.5 py-3 align-top text-xs">
                      {linkedRsvp ? (
                        linkedRsvp.partecipa === 'si' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#2E4420]">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              Sì ({linkedRsvp.numeroPartecipanti ?? 1}
                              {(linkedRsvp.bambini ?? 0) > 0 ? `, ${linkedRsvp.bambini} b.` : ''})
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#9E2118]">
                            <XCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>No</span>
                          </span>
                        )
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#4E4536]">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>Non inviato</span>
                        </span>
                      )}
                    </td>

                    <td className="px-3.5 py-3 align-top">
                      {inv.haBnB ? (
                        <div className="space-y-1">
                          <select
                            aria-label={`Assegna B&B per ${inv.nomeVisualizzato}`}
                            value={inv.bnbId || ''}
                            onChange={(e) => handleQuickUpdate(inv, { bnbId: e.target.value })}
                            className={`px-2.5 py-1 rounded-full border text-xs w-full max-w-[165px] ${
                              inv.bnbId
                                ? 'border-[#2E4420] bg-[#EDF2E8] text-[#213217]'
                                : 'border-[#9E2118] bg-[#F9EBE8] text-[#9E2118] font-semibold'
                            }`}
                          >
                            <option value="">Da assegnare</option>
                            {bnbs.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.nome}
                              </option>
                            ))}
                          </select>
                          {!inv.bnbId && inv.nomeBnbRichiesto && (
                            <p className="inline-flex items-center gap-1 text-[10px] text-[#6B4A08]">
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                              <span>Excel: {inv.nomeBnbRichiesto}</span>
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-[#4E4536]">No</span>
                      )}
                    </td>

                    <td className="px-3.5 py-3 align-top text-right whitespace-nowrap">
                      <button
                        type="button"
                        aria-label={`Modifica ${inv.codice}`}
                        onClick={() => startEdit(inv)}
                        className="p-1.5 rounded-full text-[#4E4536] hover:text-[#194B73] hover:bg-[#EAF0F5] cursor-pointer transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Elimina ${inv.codice}`}
                        onClick={() => handleDelete(inv.id)}
                        className="p-1.5 rounded-full text-[#4E4536] hover:text-[#9E2118] hover:bg-[#F9EBE8] cursor-pointer ml-1 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
