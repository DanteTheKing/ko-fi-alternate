import type { CreatorProfileData, SupporterEntry } from '../types';

export const OWNER_EMAIL = 'apwokaeliza@gmail.com';
export const PROFILE_DOC_ID = 'profile';
export const PROFILE_COLLECTION = 'creatorPage';
export const SUPPORTERS_COLLECTION = 'supporters';

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const MAX_DISPLAY_NAME = 60;
export const MAX_HANDLE = 40;
export const MAX_BIO = 280;
export const MAX_PAYSTACK_URL = 500;
export const MAX_CURRENCY_SYMBOL = 4;
export const MAX_GOAL_AMOUNT = 1000000;
export const MAX_EARLIER_COUNT = 100000;
export const MAX_EARLIER_TOTAL = 10000000;
export const MAX_SUPPORTER_NAME = 80;
export const MAX_SUPPORTER_AMOUNT = 1000000;
export const MAX_NOTE = 240;
export const MAX_DATE_LABEL = 40;

export const HANDLE_REGEX = /^[a-zA-Z0-9._-]+$/;
export const PAYSTACK_URL_REGEX = /^https:\/\/[a-zA-Z0-9][a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/;

export const COVER_BANNER_URL =
  'https://storage.ko-fi.com/cdn/useruploads/620260f1-9c78-4ca5-abb5-7fa0fe385200_png_1ebe76ce-680b-4dbc-820f-b07e77309894cover.png?v=36841914-c385-40ea-9d53-b03cc23f111f';

export const PROFILE_AVATAR_URL =
  'https://storage.ko-fi.com/cdn/useruploads/8faf1bb3-5b90-48e2-8c6e-53426c70e54c_3bd2ff4f-ee06-4731-bf8a-4f564ee11aff.png';

export const COFFEE_UNIT_PRICE = 5;

export const CREATOR_TAGS = [
  'Animation',
  'Blogging',
  'Fundraising',
  'Software',
  'Art',
  'Photography',
  'Education',
  'Comedy',
];

export const INITIAL_PROFILE: CreatorProfileData = {
  displayName: 'Daniel',
  handle: 'danielelizabeth',
  bio: "Daniel is an artist, game developer, designer, and developer. This page is managed by Daniel's parent/guardian. Contributions support creative work, art supplies, software, and game development tools.",
  paystackUrl: 'https://paystack.shop/pay/zq-11az4gh',
  goalAmount: 1000,
  currencySymbol: '$',
  // 13 listed supporters + 3 earlier supporters = 16 total supporters.
  earlierSupportersCount: 3,
  // Reconciles the unlisted individual amounts with the 3 known tips ($30 + $75 + $50 = $155)
  // to reach 37% of the $1,000 goal ($370).
  earlierSupportersTotal: 215,
  isCloudBacked: false,
};

export const INITIAL_SUPPORTERS: SupporterEntry[] = [
  {
    id: 'seed-supporter-spiderkate',
    name: 'SpiderKate',
    isAnonymous: false,
    amount: 0,
    note: 'Wish you luck <3',
    dateLabel: '2h ago',
    sortOrder: 1798390000000,
    isCloudBacked: false,
    pinned: true,
    repliedViaDm: true,
  },
  {
    id: 'seed-supporter-12',
    name: 'Ciciu99',
    isAnonymous: false,
    amount: 0,
    note: '',
    dateLabel: '3 days ago',
    sortOrder: 1798140000000,
    isCloudBacked: false,
    pinned: true,
    repliedViaDm: true,
  },
  {
    id: 'seed-supporter-1',
    name: 'Daniel',
    isAnonymous: false,
    amount: 0,
    note: '',
    dateLabel: '8h ago',
    sortOrder: 1798370000000,
    isCloudBacked: false,
    repliedViaDm: true,
  },
  {
    id: 'seed-supporter-2',
    name: 'Cygnus',
    isAnonymous: false,
    amount: 0,
    note: '',
    dateLabel: '11h ago',
    sortOrder: 1798360000000,
    isCloudBacked: false,
    repliedViaDm: true,
  },
  {
    id: 'seed-supporter-3',
    name: 'Supporter',
    isAnonymous: true,
    amount: 0,
    note: '',
    dateLabel: '15h ago',
    sortOrder: 1798350000000,
    isCloudBacked: false,
    repliedViaDm: true,
  },
  {
    id: 'seed-supporter-4',
    name: 'Supporter',
    isAnonymous: true,
    amount: 0,
    note: '',
    dateLabel: '15h ago',
    sortOrder: 1798349000000,
    isCloudBacked: false,
    repliedViaDm: true,
  },
  {
    id: 'seed-supporter-5',
    name: 'Zuzu',
    isAnonymous: false,
    amount: 0,
    note: '',
    dateLabel: '17h ago',
    sortOrder: 1798340000000,
    isCloudBacked: false,
    repliedViaDm: true,
  },
  {
    id: 'seed-supporter-6',
    name: 'Myri',
    isAnonymous: false,
    amount: 0,
    note: 'Stay strong <3',
    dateLabel: '21h ago',
    sortOrder: 1798330000000,
    isCloudBacked: false,
    repliedViaDm: true,
  },
  {
    id: 'seed-supporter-7',
    name: 'Supporter',
    isAnonymous: true,
    amount: 30,
    note: '',
    dateLabel: 'Yesterday',
    sortOrder: 1798300300000,
    isCloudBacked: false,
    repliedViaDm: true,
  },
  {
    id: 'seed-supporter-8',
    name: 'Jonathan Joestar',
    isAnonymous: false,
    amount: 75,
    note: 'good luck man',
    dateLabel: 'Yesterday',
    sortOrder: 1798300200000,
    isCloudBacked: false,
    repliedViaDm: true,
  },
  {
    id: 'seed-supporter-9',
    name: 'Ash',
    isAnonymous: false,
    amount: 50,
    note: '',
    dateLabel: 'Yesterday',
    sortOrder: 1798300100000,
    isCloudBacked: false,
    repliedViaDm: true,
  },
  {
    id: 'seed-supporter-10',
    name: 'Supporter',
    isAnonymous: true,
    amount: 0,
    note: '',
    dateLabel: '2 days ago',
    sortOrder: 1798220000000,
    isCloudBacked: false,
    creatorReply:
      "Thank you bro, am happy man, am really HAPPY. I could try but am holding it in, hope my mom doesn't read this :)",
  },
  {
    id: 'seed-supporter-11',
    name: 'WolfTamer',
    isAnonymous: false,
    amount: 0,
    note: '',
    dateLabel: '2 days ago',
    sortOrder: 1798210000000,
    isCloudBacked: false,
    creatorReply: 'YOOOOOOOOOOOOOOOOOOOOOOOOOO, WHAT....I MEAN WHATTTTT',
  },
];

export function isValidHttpsUrl(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed === '') return true;
  if (trimmed.length > MAX_PAYSTACK_URL) return false;
  return PAYSTACK_URL_REGEX.test(trimmed);
}

export function formatMoney(amount: number, currencySymbol = '$'): string {
  const hasDecimals = Math.abs(amount - Math.round(amount)) > 0.001;
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  });
  return `${currencySymbol}${formatted}`;
}
