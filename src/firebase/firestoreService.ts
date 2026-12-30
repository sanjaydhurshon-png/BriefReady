import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { BriefDraft } from '../types/brief';
import { BriefSnapshot } from '../types/workspace';
import { DEFAULT_EXPORT_SECTIONS } from '../storage/draftStorage';
import { db } from './config';
import { handleFirestoreError, OperationType } from './errors';

const MAX_TITLE = 160;
const MAX_TEXT = 50000;
const MAX_LIST = 150;
const MAX_LABEL = 120;
const MAX_NAME = 120;
const MAX_EMAIL = 254;
const MAX_PHOTO = 500;

/** Recursively strips undefined keys so Firestore never rejects optional properties. */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object' && !(value instanceof Timestamp)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function toIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val.length > 0) return val;
  return new Date().toISOString();
}

function clampString(val: string, maxLen: number): string {
  return val.length > maxLen ? val.slice(0, maxLen) : val;
}

function clampNumber(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export async function upsertUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const displayName = clampString(
    user.displayName?.trim() || user.email?.split('@')[0] || 'Workspace Member',
    MAX_NAME
  );
  const email = clampString(user.email?.trim() || 'unknown@example.com', MAX_EMAIL);
  const photoURL = user.photoURL ? clampString(user.photoURL, MAX_PHOTO) : undefined;

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        uid: user.uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) payload.photoURL = photoURL;
      await setDoc(userRef, payload);
    } else {
      const patch: Record<string, unknown> = {
        displayName,
        email,
        updatedAt: serverTimestamp(),
      };
      if (photoURL) patch.photoURL = photoURL;
      await updateDoc(userRef, patch);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listUserBriefs(uid: string): Promise<BriefDraft[]> {
  const path = `users/${uid}/briefs`;
  try {
    const q = query(
      collection(db, 'users', uid, 'briefs'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    const items: BriefDraft[] = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        title: typeof data.title === 'string' ? data.title : 'Untitled brief',
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
        originalRequest: typeof data.originalRequest === 'string' ? data.originalRequest : '',
        analyzedRequest: typeof data.analyzedRequest === 'string' ? data.analyzedRequest : '',
        hasAnalyzed: Boolean(data.hasAnalyzed),
        hasUserEdits: Boolean(data.hasUserEdits),
        activeStep: data.activeStep === 2 || data.activeStep === 3 ? data.activeStep : 1,
        confirmed: Array.isArray(data.confirmed) ? (data.confirmed as BriefDraft['confirmed']) : [],
        unclear: Array.isArray(data.unclear) ? (data.unclear as BriefDraft['unclear']) : [],
        missing: Array.isArray(data.missing) ? (data.missing as BriefDraft['missing']) : [],
        needsReview: Array.isArray(data.needsReview)
          ? (data.needsReview as BriefDraft['needsReview'])
          : [],
        deliverables: Array.isArray(data.deliverables)
          ? (data.deliverables as BriefDraft['deliverables'])
          : [],
        questions: Array.isArray(data.questions) ? (data.questions as BriefDraft['questions']) : [],
        exportSections: {
          ...DEFAULT_EXPORT_SECTIONS,
          ...(data.exportSections && typeof data.exportSections === 'object'
            ? (data.exportSections as Partial<BriefDraft['exportSections']>)
            : {}),
        },
      };
    });
    return items.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function serializeBriefFields(draft: BriefDraft) {
  return {
    title: clampString((draft.title || 'Untitled brief').trim() || 'Untitled brief', MAX_TITLE),
    originalRequest: clampString(draft.originalRequest, MAX_TEXT),
    analyzedRequest: clampString(draft.analyzedRequest, MAX_TEXT),
    hasAnalyzed: Boolean(draft.hasAnalyzed),
    hasUserEdits: Boolean(draft.hasUserEdits),
    activeStep: draft.activeStep === 2 || draft.activeStep === 3 ? draft.activeStep : 1,
    confirmed: stripUndefined(draft.confirmed.slice(0, MAX_LIST)),
    unclear: stripUndefined(draft.unclear.slice(0, MAX_LIST)),
    missing: stripUndefined(draft.missing.slice(0, MAX_LIST)),
    needsReview: stripUndefined(draft.needsReview.slice(0, MAX_LIST)),
    deliverables: stripUndefined(draft.deliverables.slice(0, MAX_LIST)),
    questions: stripUndefined(draft.questions.slice(0, MAX_LIST)),
    exportSections: {
      originalRequest: Boolean(draft.exportSections.originalRequest),
      confirmed: Boolean(draft.exportSections.confirmed),
      unclear: Boolean(draft.exportSections.unclear),
      missing: Boolean(draft.exportSections.missing),
      deliverables: Boolean(draft.exportSections.deliverables),
      questions: Boolean(draft.exportSections.questions),
    },
  };
}

export async function saveCloudBrief(uid: string, draft: BriefDraft, isNew = false): Promise<void> {
  const path = `users/${uid}/briefs/${draft.id}`;
  const briefRef = doc(db, 'users', uid, 'briefs', draft.id);
  const fields = serializeBriefFields(draft);

  try {
    if (isNew) {
      await setDoc(briefRef, {
        id: draft.id,
        ownerId: uid,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const existing = await getDoc(briefRef);
    if (!existing.exists()) {
      await setDoc(briefRef, {
        id: draft.id,
        ownerId: uid,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(briefRef, {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCloudBrief(uid: string, briefId: string): Promise<void> {
  const path = `users/${uid}/briefs/${briefId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'briefs', briefId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listBriefSnapshots(uid: string, briefId: string): Promise<BriefSnapshot[]> {
  const path = `users/${uid}/briefs/${briefId}/snapshots`;
  try {
    const q = query(
      collection(db, 'users', uid, 'briefs', briefId, 'snapshots'),
      where('ownerId', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const raw = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          label: typeof raw.label === 'string' ? raw.label : 'Snapshot',
          createdAt: toIso(raw.createdAt),
          readinessScore: typeof raw.readinessScore === 'number' ? raw.readinessScore : 0,
          confirmedCount: typeof raw.confirmedCount === 'number' ? raw.confirmedCount : 0,
          unclearCount: typeof raw.unclearCount === 'number' ? raw.unclearCount : 0,
          openDecisionsCount:
            typeof raw.openDecisionsCount === 'number' ? raw.openDecisionsCount : 0,
          conflictCount: typeof raw.conflictCount === 'number' ? raw.conflictCount : 0,
          data: raw.data as BriefSnapshot['data'],
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCloudSnapshot(
  uid: string,
  briefId: string,
  snap: BriefSnapshot
): Promise<void> {
  const path = `users/${uid}/briefs/${briefId}/snapshots/${snap.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'briefs', briefId, 'snapshots', snap.id), {
      id: snap.id,
      ownerId: uid,
      briefId,
      label: clampString(snap.label.trim() || 'Snapshot', MAX_LABEL),
      readinessScore: clampNumber(snap.readinessScore, 0, 100),
      confirmedCount: clampNumber(snap.confirmedCount, 0, 500),
      unclearCount: clampNumber(snap.unclearCount, 0, 500),
      openDecisionsCount: clampNumber(snap.openDecisionsCount, 0, 500),
      conflictCount: clampNumber(snap.conflictCount, 0, 500),
      data: stripUndefined({
        title: clampString((snap.data.title || 'Untitled brief').trim() || 'Untitled brief', MAX_TITLE),
        originalRequest: clampString(snap.data.originalRequest, MAX_TEXT),
        analyzedRequest: clampString(snap.data.analyzedRequest, MAX_TEXT),
        confirmed: snap.data.confirmed.slice(0, MAX_LIST),
        unclear: snap.data.unclear.slice(0, MAX_LIST),
        missing: snap.data.missing.slice(0, MAX_LIST),
        needsReview: snap.data.needsReview.slice(0, MAX_LIST),
        deliverables: snap.data.deliverables.slice(0, MAX_LIST),
        questions: snap.data.questions.slice(0, MAX_LIST),
      }),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCloudSnapshot(
  uid: string,
  briefId: string,
  snapshotId: string
): Promise<void> {
  const path = `users/${uid}/briefs/${briefId}/snapshots/${snapshotId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'briefs', briefId, 'snapshots', snapshotId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
