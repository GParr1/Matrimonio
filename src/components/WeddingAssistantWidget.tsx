import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ExternalLink,
  KeyRound,
  MessageCircle,
  MessageCircleQuestion,
  Phone,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useInvite } from '../context/InviteContext';
import {
  ASSISTANT_UI,
  buildSmartReply,
  buildWhatsAppUrl,
  isSafeHttps,
  sanitizeTel,
  type AssistantLanguage,
  type ChatMessage,
} from '../data/assistantReplies';

export default function WeddingAssistantWidget() {
  const { pathname } = useLocation();
  const { invitation, assignedBnb, openModal } = useInvite();

  const [isOpen, setIsOpen] = useState(false);
  const [showCallout, setShowCallout] = useState(false);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [lang, setLang] = useState<AssistantLanguage>('it');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: ASSISTANT_UI.it.welcome,
    },
  ]);

  const [mobileViewport, setMobileViewport] = useState<{
    top: number;
    height: number;
    isKeyboardOpen: boolean;
  } | null>(null);

  const endRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isThinking, isOpen]);

  // Gestisce tastiera virtuale e scroll-lock su mobile tramite visualViewport
  useEffect(() => {
    if (!isOpen) {
      setMobileViewport(null);
      return;
    }

    const isMobileViewport = () => window.innerWidth < 640;
    const prevOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;

    const updateViewport = () => {
      if (!isMobileViewport()) {
        setMobileViewport(null);
        document.body.style.overflow = prevOverflow;
        document.body.style.overscrollBehavior = prevOverscroll;
        return;
      }

      document.body.style.overflow = 'hidden';
      document.body.style.overscrollBehavior = 'none';

      const vv = window.visualViewport;
      const height = vv ? Math.round(vv.height) : window.innerHeight;
      const top = vv ? Math.max(0, Math.round(vv.offsetTop)) : 0;
      const isKeyboardOpen = height < window.innerHeight - 130;

      setMobileViewport({ top, height, isKeyboardOpen });

      if (messagesRef.current) {
        messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
      }
    };

    updateViewport();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', updateViewport);
    vv?.addEventListener('scroll', updateViewport);
    window.addEventListener('resize', updateViewport);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
      vv?.removeEventListener('resize', updateViewport);
      vv?.removeEventListener('scroll', updateViewport);
      window.removeEventListener('resize', updateViewport);
    };
  }, [isOpen]);

  // Mostra un discreto avviso quando l'invitato scorre la pagina (o dopo pochi secondi)
  useEffect(() => {
    if (pathname.startsWith('/admin') || isOpen) return;
    try {
      if (window.sessionStorage.getItem('assistant_callout_dismissed') === '1') {
        return;
      }
    } catch {
      // sessionStorage potrebbe non essere disponibile
    }

    const onScroll = () => {
      if (window.scrollY > 140) {
        setShowCallout(true);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    const timer = window.setTimeout(() => {
      setShowCallout(true);
    }, 4500);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(timer);
    };
  }, [pathname, isOpen]);

  const dismissCallout = () => {
    setShowCallout(false);
    try {
      window.sessionStorage.setItem('assistant_callout_dismissed', '1');
    } catch {
      // ignora
    }
  };

  if (pathname.startsWith('/admin')) {
    return null;
  }

  const ui = ASSISTANT_UI[lang];
  const quickQuestions = invitation?.haBnB ? ui.quickQuestionsWithBnb : ui.quickQuestionsDefault;

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isThinking) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsThinking(true);

    const minDelay = new Promise((resolve) => window.setTimeout(resolve, 750));
    try {
      const [{ reply, lang: detectedLang }] = await Promise.all([
        buildSmartReply(trimmed, invitation, assignedBnb, lang),
        minDelay,
      ]);
      setLang(detectedLang);
      const botMsg: ChatMessage = {
        id: `b-${Date.now()}`,
        sender: 'bot',
        ...reply,
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isThinking) return;
    void sendMessage(input);
    if (window.innerWidth >= 640) {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  };

  return (
    <>
      {/* Finestra chat: a schermo intero adattiva su mobile (visualViewport), card flottante su desktop */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={ui.headerTitle}
          style={
            mobileViewport
              ? { top: `${mobileViewport.top}px`, height: `${mobileViewport.height}px` }
              : undefined
          }
          className="fixed inset-x-0 top-0 z-50 w-full h-[100dvh] sm:inset-auto sm:bottom-24 sm:right-5 sm:w-[390px] sm:h-[560px] sm:max-h-[78vh] bg-[#FCF9F1] sm:border-2 sm:border-[#C48F1A] sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header Blu Ceramica */}
          <div className="bg-[#194B73] text-[#F8F2E4] px-5 pb-3.5 pt-[calc(0.9rem+env(safe-area-inset-top))] sm:py-4 border-b-2 border-[#C48F1A] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#10324E] border-2 border-[#C48F1A] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-[#F3D27A]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="font-serif text-xl leading-none text-white truncate">
                  {ui.headerTitle}
                </p>
                <p className="text-[10px] tracking-[0.14em] uppercase text-[#F3D27A] mt-1 truncate">
                  {isThinking
                    ? `${ui.thinkingLabel}...`
                    : invitation
                      ? invitation.nomeVisualizzato
                      : ui.headerSubtitleDefault}
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label={ui.closeAriaLabel}
              onClick={() => setIsOpen(false)}
              className="w-9 h-9 rounded-full bg-[#10324E]/60 hover:bg-[#10324E] flex items-center justify-center text-[#F3D27A] hover:text-white cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Area messaggi con bubble arrotondate */}
          <div
            ref={messagesRef}
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 sm:py-5 space-y-4 bg-[#F8F2E4]"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`flex items-end gap-2 max-w-[92%] ${
                    msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  {msg.sender === 'bot' && (
                    <div
                      aria-hidden="true"
                      className="w-7 h-7 rounded-full bg-[#194B73] border border-[#C48F1A] flex items-center justify-center shrink-0 mb-0.5"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#F3D27A]" />
                    </div>
                  )}
                  <div
                    className={`px-4 py-2.5 text-[13px] leading-relaxed whitespace-pre-line shadow-sm ${
                      msg.sender === 'user'
                        ? 'bg-[#194B73] text-white rounded-2xl rounded-br-sm'
                        : 'bg-white text-[#1F1B14] border border-[#CDB88E]/80 rounded-2xl rounded-bl-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>

                {/* Schede contatto dirette (Chiamata + WhatsApp) per Giovanni e Alma */}
                {msg.contacts && msg.contacts.length > 0 && (
                  <div className="mt-2.5 ml-9 w-[calc(100%-2.25rem)] max-w-xs space-y-2">
                    {msg.contacts.map((contact) => (
                      <div
                        key={contact.nome}
                        className="bg-white border border-[#CDB88E] rounded-2xl p-3 flex items-center justify-between gap-2 shadow-sm"
                      >
                        <div className="min-w-0">
                          <p className="font-serif text-lg leading-tight text-[#10324E]">
                            {contact.nome}
                          </p>
                          <p className="text-[11px] text-[#4E4536] truncate tabular-nums">
                            {contact.telefono}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={`tel:${sanitizeTel(contact.telefono)}`}
                            aria-label={`${ui.callAriaPrefix} ${contact.nome}`}
                            title={`${ui.callAriaPrefix} ${contact.nome}`}
                            className="w-9 h-9 rounded-full bg-[#194B73] hover:bg-[#10324E] text-white flex items-center justify-center transition-colors"
                          >
                            <Phone className="w-4 h-4" aria-hidden="true" />
                          </a>
                          <a
                            href={buildWhatsAppUrl(contact.telefono, contact.waMessage)}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${ui.whatsappAriaPrefix} ${contact.nome}`}
                            title={`${ui.whatsappAriaPrefix} ${contact.nome}`}
                            className="w-9 h-9 rounded-full bg-[#2E4420] hover:bg-[#213217] text-white flex items-center justify-center transition-colors"
                          >
                            <MessageCircle className="w-4 h-4" aria-hidden="true" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {msg.links && msg.links.length > 0 && (
                  <div
                    className={`mt-2 flex flex-wrap gap-1.5 max-w-[92%] ${
                      msg.sender === 'bot' ? 'ml-9' : ''
                    }`}
                  >
                    {msg.links.map((lk) => {
                      if (lk.action === 'open_invite_modal') {
                        return (
                          <button
                            key={lk.label}
                            type="button"
                            onClick={() => {
                              setIsOpen(false);
                              openModal();
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#C48F1A] text-[#10324E] text-[11px] font-bold hover:bg-[#D8A42E] cursor-pointer shadow-sm"
                          >
                            <KeyRound className="w-3 h-3" aria-hidden="true" />
                            <span>{lk.label}</span>
                          </button>
                        );
                      }
                      if (lk.to) {
                        return (
                          <Link
                            key={lk.label}
                            to={lk.to}
                            onClick={() => setIsOpen(false)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#2E4420] text-white text-[11px] font-semibold hover:bg-[#213217] shadow-sm"
                          >
                            <span>{lk.label}</span>
                          </Link>
                        );
                      }
                      if (lk.href && isSafeHttps(lk.href)) {
                        return (
                          <a
                            key={lk.label}
                            href={lk.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#194B73] text-white text-[11px] font-semibold hover:bg-[#10324E] shadow-sm"
                          >
                            <span>{lk.label}</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        );
                      }
                      return null;
                    })}
                  </div>
                )}
              </div>
            ))}

            {/* Bubble animata "Thinking..." */}
            {isThinking && (
              <div className="flex items-end gap-2 max-w-[92%]" aria-live="polite">
                <div
                  aria-hidden="true"
                  className="w-7 h-7 rounded-full bg-[#194B73] border border-[#C48F1A] flex items-center justify-center shrink-0 mb-0.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#F3D27A] animate-pulse" />
                </div>
                <div className="px-4 py-2.5 bg-white text-[#4E4536] border border-[#CDB88E]/80 rounded-2xl rounded-bl-sm shadow-sm inline-flex items-center gap-2 text-[13px] italic">
                  <span>{ui.thinkingLabel}</span>
                  <span className="inline-flex items-center gap-1" aria-hidden="true">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C48F1A] animate-bounce [animation-delay:0ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C48F1A] animate-bounce [animation-delay:150ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C48F1A] animate-bounce [animation-delay:300ms]" />
                  </span>
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Domande rapide (nascoste su mobile mentre la tastiera è aperta per lasciare spazio ai messaggi) */}
          <div
            className={`px-4 pt-3 pb-2 bg-[#FCF9F1] border-t border-[#CDB88E]/70 gap-2 overflow-x-auto shrink-0 ${
              mobileViewport?.isKeyboardOpen ? 'hidden sm:flex' : 'flex'
            }`}
          >
            {quickQuestions.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isThinking}
                onClick={() => void sendMessage(q)}
                className="px-3 py-1.5 rounded-full bg-[#F2E3BA] border border-[#C48F1A] text-[#10324E] text-[11px] font-semibold whitespace-nowrap hover:bg-[#E8D299] disabled:opacity-50 cursor-pointer shrink-0 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Barra di invio arrotondata con safe-area bottom */}
          <form
            onSubmit={handleSubmit}
            className={`px-4 pt-2 bg-[#FCF9F1] flex items-center gap-2 shrink-0 border-t sm:border-t-0 border-[#CDB88E]/50 ${
              mobileViewport?.isKeyboardOpen
                ? 'pb-2.5'
                : 'pb-[max(0.9rem,env(safe-area-inset-bottom))]'
            }`}
          >
            <input
              ref={inputRef}
              type="text"
              maxLength={240}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={ui.placeholder}
              aria-busy={isThinking}
              className="flex-1 min-w-0 px-4 py-2.5 rounded-full bg-white border border-[#CDB88E] focus:border-[#194B73] focus:outline-none text-base sm:text-xs text-[#1F1B14]"
            />
            <button
              type="submit"
              aria-label={ui.sendAriaLabel}
              disabled={!input.trim() || isThinking}
              className="w-10 h-10 rounded-full bg-[#194B73] text-white hover:bg-[#10324E] disabled:opacity-50 cursor-pointer shrink-0 flex items-center justify-center transition-colors"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      )}

      {/* Avviso discreto accanto al pulsante chat (appare allo scroll, sempre sopra la bottom bar) */}
      {!isOpen && showCallout && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(9.75rem+env(safe-area-inset-bottom))] right-4 sm:bottom-6 sm:right-[5.25rem] z-[45] max-w-[260px] bg-[#FCF9F1] border-2 border-[#C48F1A] rounded-2xl shadow-xl pl-4 pr-2.5 py-2.5 flex items-center gap-2"
        >
          <button
            type="button"
            onClick={() => {
              dismissCallout();
              setIsOpen(true);
            }}
            className="text-left text-xs font-semibold text-[#10324E] leading-snug hover:text-[#194B73] cursor-pointer"
          >
            <span className="block font-serif text-[14px] text-[#194B73] leading-tight">
              {ui.headerTitle}
            </span>
            <span className="block text-[11px] font-medium text-[#4E4536] mt-0.5">
              {ui.calloutText}
            </span>
          </button>
          <button
            type="button"
            aria-label={ui.calloutDismissAria}
            onClick={dismissCallout}
            className="w-6 h-6 rounded-full text-[#4E4536] hover:bg-[#EAF0F5] hover:text-[#9E2118] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Pulsante flottante rotondo (sopra la bottom bar su mobile) */}
      <button
        type="button"
        aria-expanded={isOpen}
        aria-label={isOpen ? ui.closeAriaLabel : ui.headerTitle}
        title={isOpen ? ui.closeAriaLabel : ui.headerTitle}
        onClick={() => {
          dismissCallout();
          setIsOpen((v) => !v);
        }}
        className={`fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-4 sm:bottom-5 sm:right-5 z-[45] w-14 h-14 rounded-full bg-[#194B73] hover:bg-[#10324E] text-[#F3D27A] border-2 border-[#C48F1A] shadow-xl items-center justify-center cursor-pointer transition-transform duration-200 hover:scale-105 ${
          isOpen ? 'hidden sm:flex' : 'flex'
        }`}
      >
        {!isOpen && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 flex h-4 w-4"
          >
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F3D27A] opacity-75" />
            <span className="relative inline-flex rounded-full h-4 w-4 bg-[#C48F1A] border-2 border-[#FCF9F1]" />
          </span>
        )}
        {isOpen ? (
          <X className="w-6 h-6" aria-hidden="true" />
        ) : (
          <MessageCircleQuestion className="w-6 h-6" aria-hidden="true" />
        )}
      </button>
    </>
  );
}
