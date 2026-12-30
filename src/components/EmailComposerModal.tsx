import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, ExternalLink, Mail, X } from 'lucide-react';
import { BriefDraft } from '../types/brief';
import { LocalUserSession } from '../types/workspace';
import {
  buildClientClarificationEmail,
  buildLoginNotificationEmail,
  DEFAULT_NOTIFICATION_EMAIL,
} from '../storage/workspaceExtras';

interface EmailComposerModalProps {
  open: boolean;
  initialTab: 'client' | 'login';
  draft: BriefDraft | null;
  session: LocalUserSession | null;
  onClose: () => void;
  onCopy: (text: string, label: string) => Promise<boolean>;
}

const SPRING_MODAL = { type: 'spring' as const, stiffness: 360, damping: 32 };

export function EmailComposerModal({
  open,
  initialTab,
  draft,
  session,
  onClose,
  onCopy,
}: EmailComposerModalProps) {
  const [tab, setTab] = useState<'client' | 'login'>(initialTab);
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    if (tab === 'login') {
      const targetSession: LocalUserSession = session ?? {
        id: 'guest',
        name: 'Guest reviewer',
        email: 'Not signed in',
        provider: 'local',
        signedInAt: new Date().toISOString(),
        notificationEmail: DEFAULT_NOTIFICATION_EMAIL,
      };
      const built = buildLoginNotificationEmail(targetSession);
      setTo(built.to);
      setSubject(built.subject);
      setBody(built.body);
    } else if (draft) {
      const built = buildClientClarificationEmail(draft);
      setTo(built.to);
      setSubject(built.subject);
      setBody(built.body);
    }
  }, [open, tab, draft, session]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const mailtoHref = `mailto:${encodeURIComponent(to.trim())}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;

  const handleCopy = async () => {
    const full = `To: ${to || '(client email)'}\nSubject: ${subject}\n\n${body}`;
    const ok = await onCopy(full, 'Email message');
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="email-composer-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={SPRING_MODAL}
            className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-[#131D31]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Mail className="h-5 w-5 text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
                <div>
                  <h2
                    id="email-composer-title"
                    className="text-lg font-semibold text-slate-900 dark:text-slate-50"
                  >
                    Email composer
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Review before sending from your mail app. Nothing is sent automatically without your permission.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close email composer"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#0B1120]">
              <button
                type="button"
                onClick={() => setTab('login')}
                className={`relative z-10 flex-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  tab === 'login' ? 'text-slate-900 dark:text-slate-50' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {tab === 'login' && (
                  <motion.span
                    layoutId="email-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-lg bg-white shadow-xs dark:bg-[#1E2C47]"
                  />
                )}
                Login notice
              </button>
              <button
                type="button"
                disabled={!draft}
                onClick={() => setTab('client')}
                className={`relative z-10 flex-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-40 ${
                  tab === 'client' ? 'text-slate-900 dark:text-slate-50' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {tab === 'client' && (
                  <motion.span
                    layoutId="email-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-lg bg-white shadow-xs dark:bg-[#1E2C47]"
                  />
                )}
                Client clarification email
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label htmlFor="email-to" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  To
                </label>
                <input
                  id="email-to"
                  type="email"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  placeholder="client@company.com"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-100"
                />
              </div>

              <div>
                <label htmlFor="email-subject" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Subject
                </label>
                <input
                  id="email-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-100"
                />
              </div>

              <div>
                <label htmlFor="email-body" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Message
                </label>
                <textarea
                  id="email-body"
                  rows={8}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full resize-y rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 font-sans text-sm leading-relaxed text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-100"
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy email'}
              </button>
              <a
                href={mailtoHref}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#1E40AF] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1E3A8A] dark:bg-[#3B82F6] dark:text-[#0E1116] dark:hover:bg-[#60A5FA]"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                Open in mail app
              </a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
