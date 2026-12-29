// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi, beforeEach } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@testing-library/jest-dom/vitest';

const mockOpenModal = vi.fn();
let mockInvitation: {
  id: string;
  codice: string;
  nomeVisualizzato: string;
  tipo: 'famiglia';
  haBnB: boolean;
  dataCreazione: string;
} | null = null;

vi.mock('../context/InviteContext', () => ({
  useInvite: () => ({
    invitation: mockInvitation,
    assignedBnb: null,
    loadingBnb: false,
    localRsvp: null,
    recordLocalRsvp: vi.fn(),
    isModalOpen: false,
    openModal: mockOpenModal,
    closeModal: vi.fn(),
    lookupAndActivateCode: vi.fn(),
    clearInvitation: vi.fn(),
  }),
}));

import { EditorialImage } from '../components/EditorialImage';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { OliveSprigMark, SectionHeading } from '../components/GreekOrnament';
import { LoadingOverlay } from '../components/LoadingSpinner';
import { GiftSection } from '../components/GiftSection';
import { ContactsSection, Footer } from '../components/ContactsAndFooter';
import { WeddingDetailsSection } from '../components/WeddingDetailsSection';
import { HeroSection } from '../components/HeroSection';
import { Navbar } from '../components/Navbar';
import { SiteLayout } from '../components/SiteLayout';

describe('Core UI components', () => {
  beforeEach(() => {
    mockInvitation = null;
    mockOpenModal.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it('EditorialImage mostra immagine e gestisce fallback in caso di errore', () => {
    const { rerender } = render(
      <EditorialImage src="/test.webp" alt="Foto prova" fallbackTitle="Titolo fallback" />
    );
    const img = screen.getByRole('img', { name: 'Foto prova' });
    expect(img).toBeInTheDocument();

    fireEvent.error(img);
    expect(screen.getByText('Titolo fallback')).toBeInTheDocument();

    rerender(<EditorialImage src="" alt="Vuota" fallbackTitle="Nessuna foto" />);
    expect(screen.getByText('Nessuna foto')).toBeInTheDocument();
  });

  it('ErrorBoundary cattura errori figli e mostra schermata di recupero', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const Bomb = () => {
      throw new Error('boom');
    };
    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>
    );
    expect(screen.getByText('Qualcosa è andato storto')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Ricarica la pagina/i })).toBeInTheDocument();
    spy.mockRestore();
  });

  it('GreekOrnament renderizza SectionHeading e OliveSprigMark', () => {
    const { container } = render(
      <>
        <SectionHeading kicker="Kicker" title="Titolo" subtitle="Sottotitolo" tone="ceramic" align="left" />
        <OliveSprigMark />
      </>
    );
    expect(screen.getByText('Kicker')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Titolo' })).toBeInTheDocument();
    expect(screen.getByText('Sottotitolo')).toBeInTheDocument();
    expect(container.querySelector('.greek-meander-ceramic')).toBeInTheDocument();
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('LoadingSpinner mostra overlay accessibile con messaggio e sottomessaggio', () => {
    render(<LoadingOverlay message="Salvataggio in corso..." submessage="Attendere" />);
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Salvataggio in corso...')).toBeInTheDocument();
    expect(screen.getByText('Attendere')).toBeInTheDocument();
  });

  it('GiftSection mostra coordinate bancarie e copia IBAN negli appunti', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    render(<GiftSection />);
    expect(screen.getByRole('heading', { name: 'Il nostro viaggio' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Copia/i }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Copiato')).toBeInTheDocument();
    });
  });

  it('ContactsSection e Footer nascondono B&B senza diritto e lo mostrano se haBnB è true', () => {
    const { rerender } = render(
      <MemoryRouter>
        <ContactsSection />
        <Footer />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: 'Contatti' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'B&B' })).not.toBeInTheDocument();

    mockInvitation = {
      id: 'FAM-1',
      codice: 'FAM-1',
      nomeVisualizzato: 'Famiglia Test',
      tipo: 'famiglia',
      haBnB: true,
      dataCreazione: '2026-12-01T10:00:00.000Z',
    };
    rerender(
      <MemoryRouter>
        <ContactsSection />
        <Footer />
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: 'B&B' })).toBeInTheDocument();
  });

  it('WeddingDetailsSection mostra cerimonia, ricevimento e programma senza Sala Cristal', () => {
    render(<WeddingDetailsSection />);
    expect(screen.getByText('Chiesa di San Domenico')).toBeInTheDocument();
    expect(screen.getByText('Tenuta Balzano')).toBeInTheDocument();
    expect(screen.getByText('Taglio della torta')).toBeInTheDocument();
    expect(screen.queryByText(/Cristal/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Fig\. 01/i)).not.toBeInTheDocument();
  });

  it('HeroSection mostra immagine responsiva, titolo, countdown e pulsanti CTA', () => {
    const { container } = render(
      <MemoryRouter>
        <HeroSection />
      </MemoryRouter>
    );
    expect(container.querySelector('picture source[media="(max-width: 767px)"]')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: /Giovanni/i })).toBeInTheDocument();
    expect(screen.getByText('Giorni')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Scopri il nostro giorno' })).toHaveAttribute('href', '/matrimonio');
    expect(screen.getByRole('link', { name: 'Conferma la presenza' })).toHaveAttribute('href', '/rsvp');
  });

  it('Navbar mostra label mobile visibili, apre il menu Altro e SiteLayout avvolge i contenuti', () => {
    render(
      <MemoryRouter>
        <SiteLayout>
          <div>Corpo pagina</div>
        </SiteLayout>
      </MemoryRouter>
    );
    expect(screen.getByText('Corpo pagina')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Navigazione mobile' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Apri menu altro' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Apri menu altro' }));
    expect(screen.getByRole('dialog', { name: 'Altre sezioni' })).toBeInTheDocument();
    expect(screen.getByText('Tableau Mariage')).toBeInTheDocument();
  });
});
