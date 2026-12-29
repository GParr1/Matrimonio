import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Si è verificato un errore imprevisto.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Errore interfaccia:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F2E4] text-[#1F1B14] flex items-center justify-center px-6 py-16">
          <div className="max-w-lg w-full border border-[#CDB88E] bg-white p-10 text-center">
            <div className="greek-meander-border w-56 sm:w-72 max-w-full mx-auto mb-6" aria-hidden="true" />
            <h1 className="font-serif text-3xl text-[#1F1B14] mb-3">
              Qualcosa è andato storto
            </h1>
            <p className="text-sm text-[#4E4536] leading-relaxed mb-6">
              Ci scusiamo per l’inconveniente. Puoi ricaricare la pagina per continuare la navigazione.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#2E4420] text-white text-sm font-medium hover:bg-[#213217] transition-colors cursor-pointer"
            >
              Ricarica la pagina
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
