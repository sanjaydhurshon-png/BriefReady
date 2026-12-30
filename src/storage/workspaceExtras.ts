import { BriefDraft } from '../types/brief';
import { BriefSnapshot, LocalUserSession } from '../types/workspace';

const SESSION_KEY = 'briefready.session.v1';
const SNAPSHOTS_KEY = 'briefready.snapshots.v1';
export const DEFAULT_NOTIFICATION_EMAIL = 'aaradhyassanjay@gmail.com';

export function loadUserSession(): LocalUserSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalUserSession>;
    if (typeof parsed.email === 'string' && typeof parsed.name === 'string') {
      return {
        id: typeof parsed.id === 'string' ? parsed.id : 'usr_local',
        name: parsed.name,
        email: parsed.email,
        provider: parsed.provider === 'google_pending' ? 'google_pending' : 'local',
        signedInAt: typeof parsed.signedInAt === 'string' ? parsed.signedInAt : new Date().toISOString(),
        notificationEmail: DEFAULT_NOTIFICATION_EMAIL,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveUserSession(session: LocalUserSession | null): void {
  try {
    if (session) {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      window.localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore storage issues silently
  }
}

export function loadSnapshotsByDraft(): Record<string, BriefSnapshot[]> {
  try {
    const raw = window.localStorage.getItem(SNAPSHOTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, BriefSnapshot[]>) : {};
  } catch {
    return {};
  }
}

export function saveSnapshotsByDraft(map: Record<string, BriefSnapshot[]>): void {
  try {
    window.localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage issues silently
  }
}

export function buildLoginNotificationEmail(session: LocalUserSession): {
  to: string;
  subject: string;
  body: string;
  mailtoHref: string;
} {
  const to = DEFAULT_NOTIFICATION_EMAIL;
  const formattedTime = new Date(session.signedInAt).toLocaleString();
  const method = session.provider === 'google_pending' ? 'Google sign-in flow' : 'BriefReady Login Form';
  const subject = `BriefReady Sign-In Notice — ${session.name}`;
  const body = [
    'Hello,',
    '',
    'A sign-in occurred in BriefReady:',
    '',
    `Name: ${session.name}`,
    `Email: ${session.email}`,
    `Method: ${method}`,
    `Time: ${formattedTime}`,
    `Workspace: ${typeof window !== 'undefined' ? window.location.origin : 'BriefReady'}`,
    '',
    'This notification was prepared inside BriefReady so you can review or send it from your email app.',
  ].join('\n');

  const mailtoHref = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return { to, subject, body, mailtoHref };
}

export function buildClientClarificationEmail(draft: BriefDraft): {
  to: string;
  subject: string;
  body: string;
  mailtoHref: string;
} {
  const title = draft.title || 'Project brief';
  const subject = `Quick questions before we finalize scope — ${title}`;
  const lines: string[] = [
    'Hi,',
    '',
    `Thanks for sending over your notes for "${title}". I put together a quick scope review so we make sure nothing gets missed or assumed.`,
    '',
  ];

  const conflicts = draft.missing.filter((m) => m.state === 'conflict');
  if (conflicts.length > 0) {
    lines.push('Items to confirm first:');
    conflicts.forEach((c) => {
      lines.push(`- ${c.topic}: ${c.text}`);
    });
    lines.push('');
  }

  const exclusions = draft.confirmed.filter((c) => c.polarity === 'excluded');
  if (exclusions.length > 0) {
    lines.push('Noted as out of scope:');
    exclusions.forEach((ex) => {
      lines.push(`- ${ex.text.replace(/^Excluded:\s*/i, '')}`);
    });
    lines.push('');
  }

  if (draft.questions.length > 0) {
    lines.push('A few quick questions before I confirm the timeline and estimate:');
    draft.questions.forEach((q, idx) => {
      lines.push(`${idx + 1}. ${q.text}`);
    });
    lines.push('');
  }

  lines.push('Once you reply to these, I will send over a finalized scope summary for approval.');
  lines.push('');
  lines.push('Best,');

  const body = lines.join('\n');
  const mailtoHref = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return { to: '', subject, body, mailtoHref };
}
