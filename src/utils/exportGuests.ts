import * as XLSX from 'xlsx';
import { DIETARY_LABELS } from '../config/weddingConfig';
import type { RsvpRecord, WeddingTable } from '../types/wedding';

function sanitizeSpreadsheetCell(value: string | number): string | number {
  if (typeof value === 'number') return value;
  const str = String(value ?? '');
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}

function mapRows(guests: RsvpRecord[], tables: WeddingTable[]) {
  const tableNameById = new Map(tables.map((t) => [t.id, t.nome]));

  return guests.map((g) => ({
    Nome: sanitizeSpreadsheetCell(g.nome),
    Partecipa: g.partecipa === 'si' ? 'Sì' : 'No',
    Partecipanti: g.partecipa === 'si' ? (g.numeroPartecipanti ?? 1) : 0,
    Bambini: g.partecipa === 'si' ? (g.bambini ?? 0) : 0,
    Accompagnatori: sanitizeSpreadsheetCell(g.accompagnatori || ''),
    Menu: g.preferenzeAlimentari ? DIETARY_LABELS[g.preferenzeAlimentari] : 'Menu tradizionale',
    Allergie: sanitizeSpreadsheetCell(g.allergie || ''),
    Tavolo: sanitizeSpreadsheetCell(g.tavoloId ? tableNameById.get(g.tavoloId) || '' : ''),
    Email: sanitizeSpreadsheetCell(g.email || ''),
    Telefono: sanitizeSpreadsheetCell(g.telefono || ''),
    Messaggio: sanitizeSpreadsheetCell(g.messaggio || ''),
    DataInvio: g.dataInvio ? new Date(g.dataInvio).toLocaleDateString('it-IT') : '',
  }));
}

export function exportGuestsToCsv(guests: RsvpRecord[], tables: WeddingTable[]) {
  const rows = mapRows(guests, tables);
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]) as Array<keyof (typeof rows)[number]>;

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n\r;]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.join(';'),
    ...rows.map((row) => headers.map((h) => escapeCsv(row[h])).join(';')),
  ];

  // BOM UTF-8 per apertura corretta con caratteri accentati in Excel italiano
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `invitati-matrimonio-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportGuestsToExcel(guests: RsvpRecord[], tables: WeddingTable[]) {
  const rows = mapRows(guests, tables);
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Invitati RSVP');

  const tableRows = tables.map((t) => ({
    Ordine: t.ordine,
    Tavolo: t.nome,
    Sottotitolo: t.sottotitolo || '',
    Capienza: t.capienza,
    Invitati: (t.invitatiDisplay || []).join(', '),
  }));
  const tableSheet = XLSX.utils.json_to_sheet(tableRows);
  XLSX.utils.book_append_sheet(workbook, tableSheet, 'Tableau Mariage');

  XLSX.writeFile(workbook, `matrimonio-giovanni-alma-${new Date().toISOString().slice(0, 10)}.xlsx`);
}
