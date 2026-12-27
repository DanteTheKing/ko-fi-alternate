export interface CreatorProfileData {
  displayName: string;
  handle: string;
  bio: string;
  paystackUrl: string;
  goalAmount: number;
  currencySymbol: string;
  earlierSupportersCount: number;
  earlierSupportersTotal: number;
  ownerUid?: string;
  isCloudBacked?: boolean;
}

export interface SupporterEntry {
  id: string;
  name: string;
  isAnonymous: boolean;
  amount: number;
  note: string;
  dateLabel: string;
  sortOrder: number;
  ownerUid?: string;
  isCloudBacked?: boolean;
  pinned?: boolean;
  repliedViaDm?: boolean;
  creatorReply?: string;
}

export type SupporterFilter = 'all' | 'notes' | 'amounts';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'neutral' | 'error';
}
