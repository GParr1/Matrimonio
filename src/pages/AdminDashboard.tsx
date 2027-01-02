import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  updateDoc,
} from 'firebase/firestore';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  LogOut,
  Pencil,
  Plus,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  ADMIN_EMAIL_ALLOWLIST,
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { DIETARY_LABELS, WEDDING_CONFIG } from '../config/weddingConfig';
import type {
  BnbStructure,
  GalleryPhoto,
  GameScoreRecord,
  Invitation,
  RsvpPayload,
  RsvpRecord,
  WeddingTable,
} from '../types/wedding';
import AdminLogin from '../components/Admin/AdminLogin';
import { AdminGuestModal } from '../components/Admin/AdminGuestModal';
import { AdminTablesTab } from '../components/Admin/AdminTablesTab';
import { AdminGalleryTab } from '../components/Admin/AdminGalleryTab';
import { AdminInvitationsTab } from '../components/Admin/AdminInvitationsTab';
import { AdminBnbsTab } from '../components/Admin/AdminBnbsTab';
import { AdminAnalyticsTab } from '../components/Admin/AdminAnalyticsTab';
import { AdminGamesTab } from '../components/Admin/AdminGamesTab';
import { exportGuestsToCsv, exportGuestsToExcel } from '../utils/exportGuests';

type AdminTab = 'invitati' | 'codici' | 'grafici' | 'bnb' | 'tavoli' | 'galleria' | 'giochi';
type GuestFilter = 'tutti' | 'si' | 'no' | 'allergie' | 'senza_tavolo';

export default function AdminDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('invitati');
  const [guests, setGuests] = useState<RsvpRecord[]>([]);
  const [tables, setTables] = useState<WeddingTable[]>([]);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [bnbs, setBnbs] = useState<BnbStructure[]>([]);
  const [gameScores, setGameScores] = useState<GameScoreRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState('');

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<GuestFilter>('tutti');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState<RsvpRecord | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setIsAuthorized(false);
        setAuthReady(true);
        return;
      }

      const emailMatch =
        currentUser.emailVerified &&
        currentUser.email &&
        (ADMIN_EMAIL_ALLOWLIST as readonly string[]).includes(currentUser.email);

      if (emailMatch) {
        setIsAuthorized(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminDoc = await getDoc(doc(db, 'admins', currentUser.uid));
        setIsAuthorized(adminDoc.exists());
      } catch {
        setIsAuthorized(false);
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  const loadAllData = useCallback(async () => {
    if (!auth.currentUser) return;
    setLoadingData(true);
    setDataError('');

    const [rsvpRes, tableRes, photoRes, invRes, bnbRes, gameScoreRes] = await Promise.allSettled([
      getDocs(query(collection(db, 'rsvps'), orderBy('dataInvio', 'desc'), limit(500))),
      getDocs(query(collection(db, 'tables'), orderBy('ordine', 'asc'), limit(100))),
      getDocs(query(collection(db, 'gallery'), orderBy('dataCaricamento', 'desc'), limit(200))),
      getDocs(query(collection(db, 'invitations'), orderBy('nomeVisualizzato', 'asc'), limit(500))),
      getDocs(query(collection(db, 'bnbs'), orderBy('nome', 'asc'), limit(100))),
      getDocs(query(collection(db, 'game_scores'), limit(200))),
    ]);

    const errors: string[] = [];

    if (rsvpRes.status === 'fulfilled') {
      setGuests(
        rsvpRes.value.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<RsvpRecord, 'id'>),
        }))
      );
    } else {
      const code = (rsvpRes.reason as { code?: string })?.code || 'errore';
      errors.push(`rsvps (${code})`);
      console.error('Errore lettura rsvps:', rsvpRes.reason);
    }

    if (tableRes.status === 'fulfilled') {
      setTables(
        tableRes.value.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<WeddingTable, 'id'>),
        }))
      );
    } else {
      const code = (tableRes.reason as { code?: string })?.code || 'errore';
      errors.push(`tables (${code})`);
      console.error('Errore lettura tables:', tableRes.reason);
    }

    if (photoRes.status === 'fulfilled') {
      setPhotos(
        photoRes.value.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<GalleryPhoto, 'id'>),
        }))
      );
    } else {
      const code = (photoRes.reason as { code?: string })?.code || 'errore';
      errors.push(`gallery (${code})`);
      console.error('Errore lettura gallery:', photoRes.reason);
    }

    if (invRes.status === 'fulfilled') {
      setInvitations(
        invRes.value.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Invitation, 'id'>),
        }))
      );
    } else {
      const code = (invRes.reason as { code?: string })?.code || 'errore';
      errors.push(`invitations (${code})`);
      console.error('Errore lettura invitations:', invRes.reason);
    }

    if (bnbRes.status === 'fulfilled') {
      setBnbs(
        bnbRes.value.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BnbStructure, 'id'>),
        }))
      );
    } else {
      const code = (bnbRes.reason as { code?: string })?.code || 'errore';
      errors.push(`bnbs (${code})`);
      console.error('Errore lettura bnbs:', bnbRes.reason);
    }

    if (gameScoreRes.status === 'fulfilled') {
      setGameScores(
        gameScoreRes.value.docs.map((d) => d.data() as GameScoreRecord)
      );
    } else {
      const code = (gameScoreRes.reason as { code?: string })?.code || 'errore';
      errors.push(`game_scores (${code})`);
      console.error('Errore lettura game_scores:', gameScoreRes.reason);
    }

    if (errors.length > 0) {
      setDataError(
        `Impossibile leggere: ${errors.join(', ')}. Pubblica le regole di firestore.rules sul database (default) di matrimonio-dce46.`
      );
    }

    setLoadingData(false);
  }, []);

  useEffect(() => {
    if (authReady && user && isAuthorized) {
      void loadAllData();
    }
  }, [authReady, user, isAuthorized, loadAllData]);

  const handleSaveGuest = async (payload: RsvpPayload, existingId?: string) => {
    try {
      if (existingId) {
        await updateDoc(doc(db, 'rsvps', existingId), { ...payload });
      } else {
        await addDoc(collection(db, 'rsvps'), payload);
      }
      await loadAllData();
    } catch (err) {
      handleFirestoreError(
        err,
        existingId ? OperationType.UPDATE : OperationType.CREATE,
        'rsvps'
      );
    }
  };

  const handleDeleteGuest = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'rsvps', id));
      await loadAllData();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `rsvps/${id}`);
    }
  };

  const handleQuickAssignTable = async (guest: RsvpRecord, tableId: string) => {
    try {
      await updateDoc(doc(db, 'rsvps', guest.id), {
        nome: guest.nome,
        email: guest.email || '',
        telefono: guest.telefono || '',
        partecipa: guest.partecipa,
        numeroPartecipanti: guest.numeroPartecipanti ?? (guest.partecipa === 'si' ? 1 : 0),
        accompagnatori: guest.accompagnatori || '',
        bambini: guest.bambini ?? 0,
        preferenzeAlimentari: guest.preferenzeAlimentari || 'nessuna',
        allergie: guest.allergie || '',
        messaggio: guest.messaggio || '',
        tavoloId: tableId,
        codiceInvito: guest.codiceInvito || '',
        dataInvio: guest.dataInvio,
      });
      await loadAllData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `rsvps/${guest.id}`);
    }
  };

  const stats = useMemo(() => {
    const confirmedRecords = guests.filter((g) => g.partecipa === 'si');
    const declinedRecords = guests.filter((g) => g.partecipa === 'no');
    const totalPeople = confirmedRecords.reduce(
      (sum, g) => sum + (g.numeroPartecipanti ?? 1),
      0
    );
    const totalChildren = confirmedRecords.reduce((sum, g) => sum + (g.bambini ?? 0), 0);
    const withAllergies = confirmedRecords.filter(
      (g) => Boolean(g.allergie?.trim()) || (g.preferenzeAlimentari && g.preferenzeAlimentari !== 'nessuna')
    ).length;

    return {
      risposte: guests.length,
      persone: totalPeople,
      bambini: totalChildren,
      assenti: declinedRecords.length,
      allergie: withAllergies,
    };
  }, [guests]);

  const filteredGuests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return guests.filter((g) => {
      if (filter === 'si' && g.partecipa !== 'si') return false;
      if (filter === 'no' && g.partecipa !== 'no') return false;
      if (
        filter === 'allergie' &&
        !g.allergie?.trim() &&
        (!g.preferenzeAlimentari || g.preferenzeAlimentari === 'nessuna')
      ) {
        return false;
      }
      if (filter === 'senza_tavolo' && (g.partecipa !== 'si' || Boolean(g.tavoloId))) {
        return false;
      }

      if (!q) return true;
      return (
        g.nome.toLowerCase().includes(q) ||
        (g.accompagnatori || '').toLowerCase().includes(q) ||
        (g.allergie || '').toLowerCase().includes(q) ||
        (g.email || '').toLowerCase().includes(q)
      );
    });
  }, [guests, search, filter]);

  const pendingPhotosCount = useMemo(
    () => photos.filter((p) => !p.approvata).length,
    [photos]
  );

  const unassignedBnbCount = useMemo(
    () => invitations.filter((i) => i.haBnB && !i.bnbId?.trim()).length,
    [invitations]
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8F2E4] flex items-center justify-center font-serif text-xl text-[#2E4420]">
        Verifica accesso...
      </div>
    );
  }

  if (!user) {
    return <AdminLogin />;
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-[#F8F2E4] flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-white border border-[#CDB88E] rounded-3xl shadow-sm p-8 text-center">
          <h1 className="font-serif text-3xl text-[#1F1B14]">Accesso non autorizzato</h1>
          <p className="mt-3 text-sm text-[#4E4536] leading-relaxed">
            L’account <strong>{user.email}</strong> non è abilitato alla gestione della dashboard sposi.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="px-5 py-2.5 rounded-full bg-[#1F1B14] text-white text-sm font-medium cursor-pointer"
            >
              Esci
            </button>
            <Link
              to="/"
              className="px-5 py-2.5 rounded-full border border-[#CDB88E] text-sm text-[#1F1B14]"
            >
              Torna al sito
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F2E4] text-[#1F1B14]">
      {/* Top Admin Header */}
      <header className="bg-[#10324E] text-[#F8F2E4] border-b-4 border-[#C48F1A] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F3D27A] hover:text-white whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Sito pubblico</span>
            </Link>
            <span className="h-4 w-px bg-[#C48F1A]/60" aria-hidden="true" />
            <h1 className="font-serif text-xl sm:text-2xl text-white truncate">
              Dashboard Sposi · {WEDDING_CONFIG.titoloCoppia}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline text-xs text-[#F8F2E4]/85 truncate max-w-[200px]">
              {user.email}
            </span>
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#9E2118] text-white text-xs font-semibold hover:bg-[#7A1811] whitespace-nowrap cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Esci</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 md:py-10">
        {dataError && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-2xl bg-[#F9EBE8] border-2 border-[#9E2118] text-[#9E2118] text-sm font-medium"
          >
            {dataError}
          </div>
        )}

        {/* KPI Ribbon (color-blocked Echi di Magna Grecia palette) */}
        <section aria-label="Statistiche di partecipazione" className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <div className="bg-[#194B73] text-white p-5 rounded-2xl shadow-sm border-b-4 border-[#C48F1A]">
            <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#F3D27A]">
              Risposte
            </p>
            <p className="mt-2 font-serif text-4xl font-medium text-white tabular-nums">
              {stats.risposte}
            </p>
          </div>
          <div className="bg-[#2E4420] text-white p-5 rounded-2xl shadow-sm border-b-4 border-[#C48F1A]">
            <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#F3D27A]">
              Partecipanti
            </p>
            <p className="mt-2 font-serif text-4xl font-medium text-white tabular-nums">
              {stats.persone}
            </p>
          </div>
          <div className="bg-[#10324E] text-white p-5 rounded-2xl shadow-sm border-b-4 border-[#C48F1A]">
            <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#F3D27A]">
              Bambini
            </p>
            <p className="mt-2 font-serif text-4xl font-medium text-white tabular-nums">
              {stats.bambini}
            </p>
          </div>
          <div className="bg-[#C48F1A] text-[#10324E] p-5 rounded-2xl shadow-sm border-b-4 border-[#10324E]">
            <p className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#10324E]">
              Esigenze menu
            </p>
            <p className="mt-2 font-serif text-4xl font-semibold text-[#10324E] tabular-nums">
              {stats.allergie}
            </p>
          </div>
          <div className="bg-[#9E2118] text-white p-5 rounded-2xl shadow-sm border-b-4 border-[#C48F1A] col-span-2 md:col-span-1">
            <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#F3D27A]">
              Assenti
            </p>
            <p className="mt-2 font-serif text-4xl font-medium text-white tabular-nums">
              {stats.assenti}
            </p>
          </div>
        </section>

        {/* Navigation Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#CDB88E] pb-4 mb-6">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist">
            {(
              [
                { id: 'invitati', label: `Conferme Invitati (${guests.length})` },
                { id: 'codici', label: `Conferme Parziali (${invitations.length})` },
                { id: 'grafici', label: 'Grafici' },
                {
                  id: 'bnb',
                  label:
                    unassignedBnbCount > 0
                      ? `B&B (${bnbs.length} · ${unassignedBnbCount} da ass.)`
                      : `B&B (${bnbs.length})`,
                },
                { id: 'tavoli', label: `Tavoli (${tables.length})` },
                {
                  id: 'galleria',
                  label:
                    pendingPhotosCount > 0
                      ? `Galleria (${pendingPhotosCount} in attesa)`
                      : `Galleria (${photos.length})`,
                },
                { id: 'giochi', label: `Classifiche (${gameScores.length})` },
              ] as Array<{ id: AdminTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold tracking-wider uppercase whitespace-nowrap cursor-pointer border transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[#194B73] border-[#194B73] text-white'
                    : 'bg-[#FCF9F1] border-[#CDB88E] text-[#10324E] hover:bg-[#EAF0F5] hover:border-[#194B73]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'invitati' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => exportGuestsToCsv(guests, tables)}
                disabled={guests.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#CDB88E] bg-white text-xs font-medium text-[#1F1B14] hover:border-[#C48F1A] disabled:opacity-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Esporta CSV</span>
              </button>
              <button
                type="button"
                onClick={() => exportGuestsToExcel(guests, tables)}
                disabled={guests.length === 0 && tables.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#CDB88E] bg-white text-xs font-medium text-[#1F1B14] hover:border-[#194B73] disabled:opacity-50 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#2E4420]" aria-hidden="true" />
                <span>Esporta Excel</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingGuest(null);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2E4420] text-white text-xs font-semibold tracking-wider uppercase hover:bg-[#213217] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Aggiungi invitato</span>
              </button>
            </div>
          )}
        </div>

        {/* Tab Contents */}
        {loadingData ? (
          <div className="py-16 text-center font-serif text-xl text-[#4E4536]">
            Caricamento dati...
          </div>
        ) : activeTab === 'invitati' ? (
          <div className="space-y-4">
            {/* Search & Status Filter */}
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <Search
                  className="w-4 h-4 text-[#4E4536] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cerca nome, accompagnatore, allergia o email..."
                  className="w-full pl-9 pr-3.5 py-2 rounded-full bg-white border border-[#CDB88E] text-sm focus:border-[#2E4420] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'tutti', label: 'Tutti' },
                    { id: 'si', label: 'Confermati' },
                    { id: 'no', label: 'Assenti' },
                    { id: 'allergie', label: 'Menu / Allergie' },
                    { id: 'senza_tavolo', label: 'Senza tavolo' },
                  ] as Array<{ id: GuestFilter; label: string }>
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer transition-colors ${
                      filter === f.id
                        ? 'bg-[#EFE5CE] border-[#C48F1A] text-[#1F1B14]'
                        : 'bg-white border-[#CDB88E] text-[#4E4536] hover:text-[#1F1B14]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Guest Data Table */}
            <div className="bg-white border-2 border-[#194B73]/30 rounded-2xl shadow-sm overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[820px]">
                <thead>
                  <tr className="bg-[#194B73] border-b-2 border-[#C48F1A] text-[11px] font-semibold tracking-[0.14em] uppercase text-[#F3D27A]">
                    <th className="px-4 py-3.5">Invitato</th>
                    <th className="px-4 py-3.5">Presenza</th>
                    <th className="px-4 py-3.5 text-right">Posti</th>
                    <th className="px-4 py-3.5">Menu &amp; Allergie</th>
                    <th className="px-4 py-3.5">Tavolo</th>
                    <th className="px-4 py-3.5 text-right">Azioni</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#CDB88E]/70 text-sm">
                  {filteredGuests.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-[#4E4536] italic">
                        Nessun invitato corrisponde ai filtri selezionati.
                      </td>
                    </tr>
                  ) : (
                    filteredGuests.map((g) => (
                      <tr key={g.id} className="hover:bg-[#F8F2E4] transition-colors">
                        <td className="px-4 py-3.5 align-top">
                          <div className="font-medium text-[#1F1B14]">{g.nome}</div>
                          {(g.codiceInvito || g.telefono) && (
                            <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px]">
                              {g.codiceInvito && (
                                <span className="font-mono font-semibold text-[#6B4A08] bg-[#F2E3BA] px-2 py-0.5 rounded-full border border-[#C48F1A]/60">
                                  {g.codiceInvito}
                                </span>
                              )}
                              {g.telefono && (
                                <a
                                  href={`tel:${g.telefono.replace(/[^\d+]/g, '')}`}
                                  className="text-[#194B73] hover:underline tabular-nums"
                                >
                                  {g.telefono}
                                </a>
                              )}
                            </div>
                          )}
                          {g.accompagnatori && (
                            <div className="text-xs text-[#4E4536] mt-0.5">
                              Con: {g.accompagnatori}
                            </div>
                          )}
                          {g.messaggio && (
                            <div className="text-xs italic text-[#6B4A08] mt-0.5 max-w-xs truncate" title={g.messaggio}>
                              “{g.messaggio}”
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <span
                            className={
                              g.partecipa === 'si'
                                ? 'inline-flex items-center gap-1 text-xs font-semibold text-[#2E4420]'
                                : 'inline-flex items-center gap-1 text-xs font-semibold text-[#4E4536]'
                            }
                          >
                            {g.partecipa === 'si' ? (
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>{g.partecipa === 'si' ? 'Sì' : 'No'}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3.5 align-top text-right tabular-nums text-[#1F1B14]">
                          {g.partecipa === 'si' ? (
                            <>
                              {g.numeroPartecipanti ?? 1}
                              {(g.bambini ?? 0) > 0 && (
                                <span className="block text-[11px] text-[#4E4536]">
                                  {g.bambini} bamb.
                                </span>
                              )}
                            </>
                          ) : (
                            '0'
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-top text-xs text-[#453F35]">
                          <div>
                            {g.preferenzeAlimentari
                              ? DIETARY_LABELS[g.preferenzeAlimentari]
                              : 'Menu tradizionale'}
                          </div>
                          {g.allergie && (
                            <div className="inline-flex items-center gap-1 text-[#9E2118] font-medium mt-0.5">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>{g.allergie}</span>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <select
                            aria-label={`Assegna tavolo per ${g.nome}`}
                            disabled={g.partecipa === 'no'}
                            value={g.tavoloId || ''}
                            onChange={(e) => handleQuickAssignTable(g, e.target.value)}
                            className="px-3 py-1.5 rounded-xl border border-[#CDB88E] bg-[#F8F2E4] text-xs disabled:opacity-40"
                          >
                            <option value="">Non assegnato</option>
                            {tables.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.nome}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                          <button
                            type="button"
                            aria-label={`Modifica ${g.nome}`}
                            onClick={() => {
                              setEditingGuest(g);
                              setModalOpen(true);
                            }}
                            className="p-1.5 rounded-full text-[#4E4536] hover:bg-[#EAF0F5] hover:text-[#194B73] cursor-pointer transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Elimina ${g.nome}`}
                            onClick={() => handleDeleteGuest(g.id)}
                            className="p-1.5 rounded-full text-[#4E4536] hover:bg-[#F9EBE8] hover:text-[#9E2118] cursor-pointer ml-1 transition-colors"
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
        ) : activeTab === 'codici' ? (
          <AdminInvitationsTab
            invitations={invitations}
            bnbs={bnbs}
            rsvps={guests}
            onRefresh={loadAllData}
          />
        ) : activeTab === 'grafici' ? (
          <AdminAnalyticsTab
            invitations={invitations}
            rsvps={guests}
            bnbs={bnbs}
          />
        ) : activeTab === 'bnb' ? (
          <AdminBnbsTab bnbs={bnbs} invitations={invitations} onRefresh={loadAllData} />
        ) : activeTab === 'tavoli' ? (
          <AdminTablesTab tables={tables} guests={guests} onRefresh={loadAllData} />
        ) : activeTab === 'giochi' ? (
          <AdminGamesTab scores={gameScores} onRefresh={loadAllData} />
        ) : (
          <AdminGalleryTab photos={photos} onRefresh={loadAllData} />
        )}
      </main>

      {modalOpen && (
        <AdminGuestModal
          guest={editingGuest}
          tables={tables}
          onClose={() => {
            setModalOpen(false);
            setEditingGuest(null);
          }}
          onSave={handleSaveGuest}
        />
      )}
    </div>
  );
}
