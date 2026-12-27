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
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { CreatorProfileData, SupporterEntry } from '../types';
import {
  HANDLE_REGEX,
  INITIAL_PROFILE,
  INITIAL_SUPPORTERS,
  isValidHttpsUrl,
  MAX_BIO,
  MAX_CURRENCY_SYMBOL,
  MAX_DATE_LABEL,
  MAX_DISPLAY_NAME,
  MAX_EARLIER_COUNT,
  MAX_EARLIER_TOTAL,
  MAX_GOAL_AMOUNT,
  MAX_HANDLE,
  MAX_NOTE,
  MAX_SUPPORTER_AMOUNT,
  MAX_SUPPORTER_NAME,
  PROFILE_COLLECTION,
  PROFILE_DOC_ID,
  SUPPORTERS_COLLECTION,
} from './constants';
import { db, handleFirestoreError, OperationType } from './firebase';

export interface LoadedTipJarData {
  profile: CreatorProfileData | null;
  supporters: SupporterEntry[];
}

export interface ProfileInput {
  displayName: string;
  handle: string;
  bio: string;
  paystackUrl: string;
  goalAmount: number;
  currencySymbol: string;
  earlierSupportersCount: number;
  earlierSupportersTotal: number;
}

export interface SupporterInput {
  name: string;
  isAnonymous: boolean;
  amount: number;
  note: string;
  dateLabel: string;
  sortOrder?: number;
}

export function validateProfileInput(input: ProfileInput): string | null {
  const name = input.displayName.trim();
  const handle = input.handle.trim();
  const bio = input.bio.trim();
  const url = input.paystackUrl.trim();
  const symbol = input.currencySymbol.trim();

  if (name.length < 1 || name.length > MAX_DISPLAY_NAME) {
    return `Display name must be between 1 and ${MAX_DISPLAY_NAME} characters.`;
  }
  if (handle.length < 1 || handle.length > MAX_HANDLE || !HANDLE_REGEX.test(handle)) {
    return 'Handle can only contain letters, numbers, dots, underscores, or hyphens.';
  }
  if (bio.length > MAX_BIO) {
    return `Short bio must be ${MAX_BIO} characters or fewer.`;
  }
  if (!isValidHttpsUrl(url)) {
    return 'Paystack link must be a valid https:// URL (or left blank for now).';
  }
  if (!Number.isFinite(input.goalAmount) || input.goalAmount <= 0 || input.goalAmount > MAX_GOAL_AMOUNT) {
    return 'Funding goal must be a positive number up to 1,000,000.';
  }
  if (symbol.length < 1 || symbol.length > MAX_CURRENCY_SYMBOL) {
    return 'Currency symbol must be 1 to 4 characters.';
  }
  if (
    !Number.isFinite(input.earlierSupportersCount) ||
    input.earlierSupportersCount < 0 ||
    input.earlierSupportersCount > MAX_EARLIER_COUNT
  ) {
    return 'Earlier supporters count must be 0 or more.';
  }
  if (
    !Number.isFinite(input.earlierSupportersTotal) ||
    input.earlierSupportersTotal < 0 ||
    input.earlierSupportersTotal > MAX_EARLIER_TOTAL
  ) {
    return 'Earlier supporters total must be 0 or more.';
  }
  return null;
}

export function validateSupporterInput(input: SupporterInput): string | null {
  const displayName = input.isAnonymous ? 'Supporter' : input.name.trim();
  const note = input.note.trim();
  const dateLabel = input.dateLabel.trim();

  if (displayName.length < 1 || displayName.length > MAX_SUPPORTER_NAME) {
    return `Supporter name must be between 1 and ${MAX_SUPPORTER_NAME} characters.`;
  }
  if (!Number.isFinite(input.amount) || input.amount < 0 || input.amount > MAX_SUPPORTER_AMOUNT) {
    return 'Amount must be 0 or greater.';
  }
  if (note.length > MAX_NOTE) {
    return `Note must be ${MAX_NOTE} characters or fewer.`;
  }
  if (dateLabel.length < 1 || dateLabel.length > MAX_DATE_LABEL) {
    return `Date label must be between 1 and ${MAX_DATE_LABEL} characters.`;
  }
  return null;
}

export async function fetchTipJarData(): Promise<LoadedTipJarData> {
  let profile: CreatorProfileData | null = null;
  let supporters: SupporterEntry[] = [];

  const profilePath = `${PROFILE_COLLECTION}/${PROFILE_DOC_ID}`;
  try {
    const profileSnap = await getDoc(doc(db, PROFILE_COLLECTION, PROFILE_DOC_ID));
    if (profileSnap.exists()) {
      const data = profileSnap.data();
      profile = {
        displayName: String(data.displayName ?? INITIAL_PROFILE.displayName),
        handle: String(data.handle ?? INITIAL_PROFILE.handle),
        bio: String(data.bio ?? INITIAL_PROFILE.bio),
        paystackUrl: String(data.paystackUrl ?? ''),
        goalAmount: Number(data.goalAmount ?? INITIAL_PROFILE.goalAmount),
        currencySymbol: String(data.currencySymbol ?? '$'),
        earlierSupportersCount: Number(data.earlierSupportersCount ?? 0),
        earlierSupportersTotal: Number(data.earlierSupportersTotal ?? 0),
        ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : undefined,
        isCloudBacked: true,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  try {
    const q = query(
      collection(db, SUPPORTERS_COLLECTION),
      where('amount', '>=', 0),
      limit(100)
    );
    const snap = await getDocs(q);
    supporters = snap.docs
      .map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          name: String(data.name ?? 'Supporter'),
          isAnonymous: Boolean(data.isAnonymous),
          amount: Number(data.amount ?? 0),
          note: String(data.note ?? ''),
          dateLabel: String(data.dateLabel ?? 'Today'),
          sortOrder: Number(data.sortOrder ?? 0),
          ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : undefined,
          isCloudBacked: true,
        };
      })
      .sort((a, b) => b.sortOrder - a.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, SUPPORTERS_COLLECTION);
  }

  return { profile, supporters };
}

export async function saveProfileSettings(
  ownerUid: string,
  input: ProfileInput,
  existsInCloud: boolean
): Promise<void> {
  const errorMessage = validateProfileInput(input);
  if (errorMessage) {
    throw new Error(errorMessage);
  }

  const sanitized = {
    displayName: input.displayName.trim(),
    handle: input.handle.trim(),
    bio: input.bio.trim(),
    paystackUrl: input.paystackUrl.trim(),
    goalAmount: Number(input.goalAmount),
    currencySymbol: input.currencySymbol.trim(),
    earlierSupportersCount: Math.max(0, Math.round(Number(input.earlierSupportersCount))),
    earlierSupportersTotal: Math.max(0, Number(input.earlierSupportersTotal)),
  };

  const path = `${PROFILE_COLLECTION}/${PROFILE_DOC_ID}`;
  const ref = doc(db, PROFILE_COLLECTION, PROFILE_DOC_ID);

  try {
    if (existsInCloud) {
      await updateDoc(ref, {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...sanitized,
        ownerUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existsInCloud ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function createSupporterEntry(
  ownerUid: string,
  input: SupporterInput
): Promise<string> {
  const errorMessage = validateSupporterInput(input);
  if (errorMessage) {
    throw new Error(errorMessage);
  }

  const id = `sup_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `${SUPPORTERS_COLLECTION}/${id}`;
  const finalName = input.isAnonymous ? 'Supporter' : input.name.trim();

  try {
    await setDoc(doc(db, SUPPORTERS_COLLECTION, id), {
      name: finalName,
      isAnonymous: input.isAnonymous,
      amount: Number(input.amount),
      note: input.note.trim(),
      dateLabel: input.dateLabel.trim(),
      sortOrder: typeof input.sortOrder === 'number' ? input.sortOrder : Date.now(),
      ownerUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSupporterEntry(
  id: string,
  input: SupporterInput
): Promise<void> {
  const errorMessage = validateSupporterInput(input);
  if (errorMessage) {
    throw new Error(errorMessage);
  }

  const path = `${SUPPORTERS_COLLECTION}/${id}`;
  const finalName = input.isAnonymous ? 'Supporter' : input.name.trim();

  try {
    await updateDoc(doc(db, SUPPORTERS_COLLECTION, id), {
      name: finalName,
      isAnonymous: input.isAnonymous,
      amount: Number(input.amount),
      note: input.note.trim(),
      dateLabel: input.dateLabel.trim(),
      sortOrder: typeof input.sortOrder === 'number' ? input.sortOrder : Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSupporterEntry(id: string): Promise<void> {
  const path = `${SUPPORTERS_COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(db, SUPPORTERS_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedBaselineTipJar(
  ownerUid: string,
  profileExists: boolean
): Promise<void> {
  try {
    const batch = writeBatch(db);

    if (!profileExists) {
      batch.set(doc(db, PROFILE_COLLECTION, PROFILE_DOC_ID), {
        displayName: INITIAL_PROFILE.displayName,
        handle: INITIAL_PROFILE.handle,
        bio: INITIAL_PROFILE.bio,
        paystackUrl: INITIAL_PROFILE.paystackUrl,
        goalAmount: INITIAL_PROFILE.goalAmount,
        currencySymbol: INITIAL_PROFILE.currencySymbol,
        earlierSupportersCount: INITIAL_PROFILE.earlierSupportersCount,
        earlierSupportersTotal: INITIAL_PROFILE.earlierSupportersTotal,
        ownerUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    INITIAL_SUPPORTERS.forEach((entry, idx) => {
      const docId = `seed_supporter_${idx + 1}`;
      batch.set(doc(db, SUPPORTERS_COLLECTION, docId), {
        name: entry.name,
        isAnonymous: entry.isAnonymous,
        amount: entry.amount,
        note: entry.note,
        dateLabel: entry.dateLabel,
        sortOrder: entry.sortOrder,
        ownerUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${PROFILE_COLLECTION}/${PROFILE_DOC_ID}`);
  }
}
