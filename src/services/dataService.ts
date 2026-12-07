import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_APP_SETTINGS,
  PRE_POST_TEST_QUESTIONS,
  QUEST_STAGES,
} from '../data/mockData';
import {
  AnalyticsRecord,
  AnnouncementItem,
  AppSettings,
  DocumentItem,
  FaqItem,
  FontSizePreference,
  MicroLearningVideo,
  PersonnelType,
  PositionItem,
  QueueEntry,
  QueueStatus,
  SystemGuide,
  UnitInfo,
  UserLearningState,
  UserProfile,
} from '../types/sao';
import { db, handleFirestoreError, OperationType } from './firebase';

/**
 * Real-Time Cloud Data Service Layer for SAO Friends (Powered by Firebase Firestore)
 * - Public CMS collections (settings, units, queue, documents, videos, guides, faqs, announcements)
 *   sync live across ALL devices (Admin -> /tv display & mobile LINE OA newcomers).
 * - Personal learner preferences remain PDPA-safe on device localStorage, while anonymized
 *   learning metrics sync to Firestore /analytics for HR academic reporting.
 */

const STORAGE_KEYS = {
  PROFILE: 'sao_friends_profile_v2',
  LEARNING: 'sao_friends_learning_v2',
  FONT_SIZE: 'sao_friends_font_size_v1',
  NOTIF_OPTIN: 'sao_friends_notif_optin_v1',
} as const;

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function toIsoString(value: unknown, fallback = new Date().toISOString()): string {
  if (typeof value === 'string' && value.length > 0) return value;
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return fallback;
}

function sanitizeId(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  return cleaned || `${prefix}-${Date.now()}`;
}

function trimMax(value: string | undefined | null, maxLen: number): string {
  return (value || '').trim().slice(0, maxLen);
}

function formatCurrentTime(): string {
  return new Date().toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

// --- Smart URL Parsers (Google Drive Preview/Download & Video Embed) ---

export interface ParsedDriveLink {
  previewUrl: string;
  downloadUrl: string;
  originalUrl: string;
  isGoogleDrive: boolean;
  fileId: string | null;
}

export function parseGoogleDriveLink(rawUrl?: string): ParsedDriveLink | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const trimmed = rawUrl.trim();

  const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch?.[1]) {
    const id = fileMatch[1];
    return {
      previewUrl: `https://drive.google.com/file/d/${id}/preview`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
      originalUrl: trimmed,
      isGoogleDrive: true,
      fileId: id,
    };
  }

  const queryIdMatch = trimmed.match(/drive\.google\.com\/(?:open|uc)\?[^#]*id=([a-zA-Z0-9_-]+)/);
  if (queryIdMatch?.[1]) {
    const id = queryIdMatch[1];
    return {
      previewUrl: `https://drive.google.com/file/d/${id}/preview`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
      originalUrl: trimmed,
      isGoogleDrive: true,
      fileId: id,
    };
  }

  const docsMatch = trimmed.match(
    /docs\.google\.com\/(document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]+)/
  );
  if (docsMatch?.[1] && docsMatch?.[2]) {
    const kind = docsMatch[1];
    const id = docsMatch[2];
    return {
      previewUrl: `https://docs.google.com/${kind}/d/${id}/preview`,
      downloadUrl: `https://docs.google.com/${kind}/d/${id}/export?format=pdf`,
      originalUrl: trimmed,
      isGoogleDrive: true,
      fileId: id,
    };
  }

  return {
    previewUrl: trimmed,
    downloadUrl: trimmed,
    originalUrl: trimmed,
    isGoogleDrive: false,
    fileId: null,
  };
}

export interface ParsedVideoLink {
  embedUrl: string;
  provider: 'youtube' | 'gdrive' | 'external';
  youtubeId: string | null;
}

export function parseVideoLink(urlOrId?: string, fallbackYoutubeId?: string): ParsedVideoLink {
  const input = (urlOrId || fallbackYoutubeId || '').trim();
  if (!input) {
    return {
      embedUrl: '',
      provider: 'external',
      youtubeId: null,
    };
  }

  const driveMatch = input.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch?.[1]) {
    return {
      embedUrl: `https://drive.google.com/file/d/${driveMatch[1]}/preview`,
      provider: 'gdrive',
      youtubeId: null,
    };
  }

  const ytMatch = input.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch?.[1]) {
    return {
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0`,
      provider: 'youtube',
      youtubeId: ytMatch[1],
    };
  }

  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
    return {
      embedUrl: `https://www.youtube.com/embed/${input}?rel=0`,
      provider: 'youtube',
      youtubeId: input,
    };
  }

  return {
    embedUrl: input,
    provider: 'external',
    youtubeId: null,
  };
}

// --- Client-Side Image Compressor for Announcement Posters ---

export async function compressImageToDataUrl(
  file: File,
  maxWidth = 1200,
  maxChars = 420000
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ไฟล์รูปภาพไม่ถูกต้อง กรุณาเลือกไฟล์ JPG, PNG หรือ WebP'));
      img.onload = () => {
        let width = img.naturalWidth;
        let height = img.naturalHeight;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('เบราว์เซอร์ไม่รองรับการประมวลผลรูปภาพ'));
          return;
        }

        let currentWidth = width;
        let currentHeight = height;
        let quality = 0.82;
        let dataUrl = '';

        for (let attempt = 0; attempt < 6; attempt++) {
          canvas.width = currentWidth;
          canvas.height = currentHeight;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, currentWidth, currentHeight);
          ctx.drawImage(img, 0, 0, currentWidth, currentHeight);
          dataUrl = canvas.toDataURL('image/jpeg', quality);
          if (dataUrl.length <= maxChars) {
            resolve(dataUrl);
            return;
          }
          quality = Math.max(0.45, quality - 0.12);
          currentWidth = Math.round(currentWidth * 0.82);
          currentHeight = Math.round(currentHeight * 0.82);
        }

        if (dataUrl.length <= 448000) {
          resolve(dataUrl);
        } else {
          reject(new Error('รูปภาพมีขนาดใหญ่เกินไป กรุณาเลือกไฟล์ที่เล็กลง'));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

// --- Real System / Mobile Notification Helper (Service Worker + Web Notification API) ---

let swRegistrationPromise: Promise<ServiceWorkerRegistration | null> | null = null;

export function ensureNotificationServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return Promise.resolve(null);
  }
  if (!swRegistrationPromise) {
    swRegistrationPromise = navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => reg)
      .catch(() => null);
  }
  return swRegistrationPromise;
}

export async function triggerRealSystemNotification(
  title: string,
  body: string,
  tag?: string
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  try {
    const reg = await ensureNotificationServiceWorker();
    if (reg && typeof reg.showNotification === 'function') {
      await reg.showNotification(title, {
        body,
        tag: tag || `sao-${Date.now()}`,
        data: { url: '/' },
      });
      return true;
    }
  } catch {
    // Fallback to standard Notification constructor
  }

  try {
    new Notification(title, {
      body,
      tag: tag || `sao-${Date.now()}`,
    });
    return true;
  } catch {
    return false;
  }
}

// --- Local PDPA-Safe User Profile & Preferences ---

export function getUserProfile(): UserProfile | null {
  return safeParse<UserProfile | null>(localStorage.getItem(STORAGE_KEYS.PROFILE), null);
}

export function saveUserProfile(
  profile: Omit<UserProfile, 'anonymousId' | 'createdAt'>,
  documents?: DocumentItem[],
  videos?: MicroLearningVideo[]
): UserProfile {
  const existing = getUserProfile();
  const nextProfile: UserProfile = {
    anonymousId:
      existing?.anonymousId ||
      `SAO-${new Date().getFullYear() + 543}-${Math.floor(1000 + Math.random() * 9000)}`,
    createdAt: existing?.createdAt || new Date().toISOString(),
    ...profile,
    personnelType: 'civil_servant',
    batchCode: '',
  };
  localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(nextProfile));
  void syncCurrentUserToAnalytics(nextProfile, getLearningState(), documents, videos);
  return nextProfile;
}

export function ensureCivilServantProfile(): UserProfile {
  const existing = getUserProfile();
  if (existing && existing.personnelType === 'civil_servant') {
    return existing;
  }
  const nextProfile: UserProfile = {
    anonymousId:
      existing?.anonymousId ||
      `SAO-${new Date().getFullYear() + 543}-${Math.floor(1000 + Math.random() * 9000)}`,
    personnelType: 'civil_servant',
    batchCode: '',
    unitId: existing?.unitId || '',
    createdAt: existing?.createdAt || new Date().toISOString(),
  };
  localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(nextProfile));
  return nextProfile;
}

export function getFontSizePreference(): FontSizePreference {
  const val = localStorage.getItem(STORAGE_KEYS.FONT_SIZE);
  if (val === 'sm' || val === 'md' || val === 'lg') return val;
  return 'md';
}

export function saveFontSizePreference(size: FontSizePreference): void {
  localStorage.setItem(STORAGE_KEYS.FONT_SIZE, size);
}

export function getMobileNotifOptIn(): boolean {
  return localStorage.getItem(STORAGE_KEYS.NOTIF_OPTIN) === 'true';
}

export function saveMobileNotifOptIn(enabled: boolean): void {
  localStorage.setItem(STORAGE_KEYS.NOTIF_OPTIN, enabled ? 'true' : 'false');
}

const DEFAULT_LEARNING_STATE: UserLearningState = {
  checkedDocIds: [],
  watchedVideoIds: [],
  completedStageIds: [],
  completedMiniGameIds: [],
  readAnnouncementIds: [],
  preTestScore: null,
  preTestTotal: PRE_POST_TEST_QUESTIONS.length,
  postTestScore: null,
  postTestTotal: PRE_POST_TEST_QUESTIONS.length,
  satisfactionRating: null,
  satisfactionComment: '',
  updatedAt: new Date().toISOString(),
};

export function getLearningState(): UserLearningState {
  const saved = safeParse<Partial<UserLearningState>>(
    localStorage.getItem(STORAGE_KEYS.LEARNING),
    {}
  );
  // Filter out removed stage-4 if any old browser state existed
  const validStageIds = QUEST_STAGES.map((s) => s.id);
  const cleanedStages = (saved.completedStageIds || []).filter((id) =>
    validStageIds.includes(id)
  );
  return {
    ...DEFAULT_LEARNING_STATE,
    ...saved,
    completedStageIds: cleanedStages,
    completedMiniGameIds: saved.completedMiniGameIds || [],
    readAnnouncementIds: saved.readAnnouncementIds || [],
    preTestTotal: PRE_POST_TEST_QUESTIONS.length,
    postTestTotal: PRE_POST_TEST_QUESTIONS.length,
  };
}

export function saveLearningState(
  updater: (prev: UserLearningState) => UserLearningState,
  documents?: DocumentItem[],
  videos?: MicroLearningVideo[]
): UserLearningState {
  const prev = getLearningState();
  const next: UserLearningState = {
    ...updater(prev),
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(STORAGE_KEYS.LEARNING, JSON.stringify(next));

  const profile = getUserProfile();
  if (profile) {
    void syncCurrentUserToAnalytics(profile, next, documents, videos);
  }
  return next;
}

export function calculateProgressMetrics(
  learning: UserLearningState,
  personnelType: PersonnelType = 'civil_servant',
  documentsInput: DocumentItem[] = [],
  videosInput: MicroLearningVideo[] = []
) {
  const relevantDocs = documentsInput.filter(
    (d) => d.applicableTo === 'all' || d.applicableTo === personnelType
  );
  const checkedRelevantCount = relevantDocs.filter((d) =>
    learning.checkedDocIds.includes(d.id)
  ).length;
  const docsPct = relevantDocs.length
    ? Math.round((checkedRelevantCount / relevantDocs.length) * 100)
    : 0;

  const watchedRelevantVideosCount = videosInput.filter((v) =>
    learning.watchedVideoIds.includes(v.id)
  ).length;
  const videosPct = videosInput.length
    ? Math.round((watchedRelevantVideosCount / videosInput.length) * 100)
    : 0;

  // Quests includes 3 stages + pre-test + post-test (5 milestones)
  const validStageIds = QUEST_STAGES.map((s) => s.id);
  const completedStagesCount = learning.completedStageIds.filter((id) =>
    validStageIds.includes(id)
  ).length;
  const questMilestonesTotal = QUEST_STAGES.length + 2;
  const questMilestonesDone =
    completedStagesCount +
    (learning.preTestScore !== null ? 1 : 0) +
    (learning.postTestScore !== null ? 1 : 0);
  const questsPct = Math.round((questMilestonesDone / questMilestonesTotal) * 100);

  // Average over active sections so empty CMS docs/videos don't cap overall progress unfairly
  const activeParts: number[] = [questsPct];
  if (relevantDocs.length > 0) activeParts.push(docsPct);
  if (videosInput.length > 0) activeParts.push(videosPct);
  const overallPct = Math.round(
    activeParts.reduce((sum, val) => sum + val, 0) / activeParts.length
  );

  // Badges unlocked
  const unlockedBadgeIds: string[] = [];
  if (relevantDocs.length > 0 && docsPct === 100) unlockedBadgeIds.push('badge-docs-ready');
  QUEST_STAGES.forEach((stage) => {
    if (learning.completedStageIds.includes(stage.id)) {
      unlockedBadgeIds.push(stage.badgeId);
    }
  });
  if (videosInput.length > 0 && watchedRelevantVideosCount >= videosInput.length) {
    unlockedBadgeIds.push('badge-media-master');
  }
  if (learning.completedMiniGameIds.length >= 2) {
    unlockedBadgeIds.push('badge-minigame');
  }
  if (
    learning.preTestScore !== null &&
    learning.postTestScore !== null &&
    learning.satisfactionRating !== null
  ) {
    unlockedBadgeIds.push('badge-graduate');
  }

  // XP calculation
  const docXp = checkedRelevantCount * 20;
  const videoXp = videosInput.reduce(
    (sum, v) => (learning.watchedVideoIds.includes(v.id) ? sum + v.xpReward : sum),
    0
  );
  const stageXp = QUEST_STAGES.reduce(
    (sum, s) => (learning.completedStageIds.includes(s.id) ? sum + s.xpReward : sum),
    0
  );
  const miniGameXp = learning.completedMiniGameIds.length * 75;
  const testXp =
    (learning.preTestScore !== null ? 80 : 0) +
    (learning.postTestScore !== null ? 120 : 0) +
    (learning.satisfactionRating !== null ? 50 : 0);
  const totalXp = docXp + videoXp + stageXp + miniGameXp + testXp;

  return {
    docsPct,
    checkedRelevantCount,
    totalRelevantDocs: relevantDocs.length,
    videosPct,
    watchedVideosCount: watchedRelevantVideosCount,
    totalVideos: videosInput.length,
    questsPct,
    completedStagesCount,
    totalStages: QUEST_STAGES.length,
    completedMiniGamesCount: learning.completedMiniGameIds.length,
    overallPct,
    unlockedBadgeIds,
    totalXp,
  };
}

// =========================================================================
// FIRESTORE REAL-TIME SUBSCRIPTIONS (Cross-Device Live Sync)
// =========================================================================

export function subscribeSettings(onData: (settings: AppSettings) => void): () => void {
  const ref = doc(db, 'settings', 'app');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_APP_SETTINGS);
        return;
      }
      const data = snap.data() as Partial<AppSettings>;
      onData({
        ...DEFAULT_APP_SETTINGS,
        ...data,
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, 'settings/app');
    }
  );
}

export function subscribePositions(onData: (positions: PositionItem[]) => void): () => void {
  const q = query(collection(db, 'positions'), orderBy('orderIndex', 'asc'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const items: PositionItem[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          level: String(data.level || ''),
          orderIndex: Number(data.orderIndex || 0),
        };
      });
      items.sort((a, b) => a.orderIndex - b.orderIndex || a.title.localeCompare(b.title, 'th'));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'positions');
    }
  );
}

export function subscribeUnits(onData: (units: UnitInfo[]) => void): () => void {
  const q = query(collection(db, 'units'), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      const items: UnitInfo[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          shortName: String(data.shortName || ''),
          province: String(data.province || ''),
          region: String(data.region || ''),
          housingStatus: (data.housingStatus as UnitInfo['housingStatus']) || 'none',
          housingDetails: String(data.housingDetails || ''),
          rentAllowanceSummary: String(data.rentAllowanceSummary || ''),
          employeeHousingNote: String(data.employeeHousingNote || ''),
          coordinatorName: String(data.coordinatorName || ''),
          coordinatorRole: String(data.coordinatorRole || ''),
          coordinatorPhone: String(data.coordinatorPhone || ''),
          mapsUrl: String(data.mapsUrl || ''),
          address: String(data.address || ''),
          vacantSlots:
            typeof data.vacantSlots === 'number'
              ? Math.max(0, Math.min(500, Math.floor(data.vacantSlots)))
              : 1,
          orderIndex:
            typeof data.orderIndex === 'number' ? Math.floor(data.orderIndex) : undefined,
        };
      });
      items.sort((a, b) => {
        const ao = typeof a.orderIndex === 'number' ? a.orderIndex : Number.MAX_SAFE_INTEGER;
        const bo = typeof b.orderIndex === 'number' ? b.orderIndex : Number.MAX_SAFE_INTEGER;
        if (ao !== bo) return ao - bo;
        return a.name.localeCompare(b.name, 'th');
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'units');
    }
  );
}

export function subscribeQueue(onData: (queue: QueueEntry[]) => void): () => void {
  const q = query(collection(db, 'queue'), orderBy('orderIndex', 'asc'), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      const items: QueueEntry[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          queueNumber: String(data.queueNumber || ''),
          fullName: String(data.fullName || ''),
          positionId:
            typeof data.positionId === 'string' && data.positionId ? data.positionId : undefined,
          positionTitle:
            typeof data.positionTitle === 'string' && data.positionTitle
              ? data.positionTitle
              : undefined,
          personnelType: (data.personnelType as PersonnelType) || 'civil_servant',
          batchCode: String(data.batchCode || ''),
          unitId: String(data.unitId || ''),
          status: (data.status as QueueStatus) || 'waiting',
          calledAt: typeof data.calledAt === 'string' ? data.calledAt : undefined,
          recallCount: Number(data.recallCount || 0),
          orderIndex: Number(data.orderIndex || 0),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'queue');
    }
  );
}

export function subscribeDocuments(onData: (docs: DocumentItem[]) => void): () => void {
  const q = query(collection(db, 'documents'), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      const items: DocumentItem[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          category: (data.category as DocumentItem['category']) || 'รายงานตัว',
          copiesRequired: String(data.copiesRequired || ''),
          applicableTo: (data.applicableTo as DocumentItem['applicableTo']) || 'all',
          summary: String(data.summary || ''),
          preparationSteps: Array.isArray(data.preparationSteps)
            ? data.preparationSteps.map(String)
            : [],
          sampleNote: String(data.sampleNote || ''),
          commonMistake: String(data.commonMistake || ''),
          driveUrl: typeof data.driveUrl === 'string' && data.driveUrl ? data.driveUrl : undefined,
          driveLabel:
            typeof data.driveLabel === 'string' && data.driveLabel ? data.driveLabel : undefined,
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'documents');
    }
  );
}

export function subscribeVideos(onData: (videos: MicroLearningVideo[]) => void): () => void {
  const q = query(collection(db, 'videos'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items: MicroLearningVideo[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          category: String(data.category || ''),
          duration: String(data.duration || ''),
          youtubeId: String(data.youtubeId || ''),
          videoUrl: typeof data.videoUrl === 'string' && data.videoUrl ? data.videoUrl : undefined,
          summary: String(data.summary || ''),
          keyTakeaways: Array.isArray(data.keyTakeaways) ? data.keyTakeaways.map(String) : [],
          xpReward: Number(data.xpReward || 75),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'videos');
    }
  );
}

export function subscribeSystemGuides(onData: (guides: SystemGuide[]) => void): () => void {
  const q = query(collection(db, 'guides'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items: SystemGuide[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          systemName: String(data.systemName || ''),
          shortTag: String(data.shortTag || ''),
          overview: String(data.overview || ''),
          loginFormat: String(data.loginFormat || ''),
          steps: Array.isArray(data.steps) ? data.steps.map(String) : [],
          troubleshooting: String(data.troubleshooting || ''),
          supportContact: String(data.supportContact || ''),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'guides');
    }
  );
}

export function subscribeFaqs(onData: (faqs: FaqItem[]) => void): () => void {
  const q = query(collection(db, 'faqs'), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      const items: FaqItem[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          category: (data.category as FaqItem['category']) || 'รายงานตัว',
          question: String(data.question || ''),
          answer: String(data.answer || ''),
          applicableTo: (data.applicableTo as FaqItem['applicableTo']) || 'all',
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'faqs');
    }
  );
}

export function subscribeAnnouncements(
  onData: (announcements: AnnouncementItem[]) => void
): () => void {
  const q = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const items: AnnouncementItem[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          body: String(data.body || ''),
          priority: (data.priority as AnnouncementItem['priority']) || 'general',
          notifyMobile: Boolean(data.notifyMobile),
          showImageOnHome: Boolean(data.showImageOnHome),
          imageDataUrl:
            typeof data.imageDataUrl === 'string' && data.imageDataUrl
              ? data.imageDataUrl
              : undefined,
          linkUrl: typeof data.linkUrl === 'string' && data.linkUrl ? data.linkUrl : undefined,
          pushNonce: Number(data.pushNonce || 0),
          createdAt: toIsoString(data.createdAt),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'announcements');
    }
  );
}

export function subscribeAnalytics(onData: (records: AnalyticsRecord[]) => void): () => void {
  const q = query(collection(db, 'analytics'), limit(500));
  return onSnapshot(
    q,
    (snap) => {
      const items: AnalyticsRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          anonymousId: String(data.anonymousId || d.id),
          personnelType: (data.personnelType as PersonnelType) || 'civil_servant',
          batchCode: String(data.batchCode || ''),
          preTestScore:
            typeof data.preTestScore === 'number' ? data.preTestScore : null,
          postTestScore:
            typeof data.postTestScore === 'number' ? data.postTestScore : null,
          totalQuestions: Number(data.totalQuestions || PRE_POST_TEST_QUESTIONS.length),
          completedStageIds: Array.isArray(data.completedStageIds)
            ? data.completedStageIds.map(String)
            : [],
          docsCompletionPct: Number(data.docsCompletionPct || 0),
          videosCompletionPct: Number(data.videosCompletionPct || 0),
          satisfactionRating:
            typeof data.satisfactionRating === 'number' ? data.satisfactionRating : null,
          updatedAt: toIsoString(data.updatedAt),
        };
      });
      items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'analytics');
    }
  );
}

// =========================================================================
// FIRESTORE WRITE MUTATIONS (Validated against firebase-blueprint.json)
// =========================================================================

export async function saveAppSettings(settings: AppSettings): Promise<void> {
  const path = 'settings/app';
  try {
    const cleanedPin = /^\d{4}$/.test(settings.adminPin || '') ? settings.adminPin : '5555';
    await setDoc(doc(db, 'settings', 'app'), {
      appName: trimMax(settings.appName, 100) || 'SAO Friends',
      welcomeHeadline: trimMax(settings.welcomeHeadline, 200) || 'ยินดีต้อนรับข้าราชการบรรจุใหม่ สตง.',
      welcomeSubtitle: trimMax(settings.welcomeSubtitle, 500),
      organizationCredit:
        trimMax(settings.organizationCredit, 250) ||
        'จัดทำโดย สำนักบริหารทรัพยากรบุคคล สำนักงานการตรวจเงินแผ่นดิน',
      defaultBatchCode: trimMax(settings.defaultBatchCode, 100),
      adminPin: cleanedPin,
      enableMiniGames: Boolean(settings.enableMiniGames),
      enableMobileNotifications: Boolean(settings.enableMobileNotifications),
      enableTvSoundByDefault: Boolean(settings.enableTvSoundByDefault),
      tvDisplayMode: settings.tvDisplayMode === 'loop' ? 'loop' : 'live',
      tvFooterNotice: trimMax(settings.tvFooterNotice, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertPosition(item: PositionItem): Promise<void> {
  const id = sanitizeId(item.id, 'pos');
  const path = `positions/${id}`;
  try {
    await setDoc(doc(db, 'positions', id), {
      id,
      title: trimMax(item.title, 200),
      level: trimMax(item.level, 100),
      orderIndex: Math.max(0, Math.min(1000000, Math.floor(item.orderIndex || 0))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function bulkAddPositions(
  rows: { title: string; level?: string }[],
  currentPositions: PositionItem[]
): Promise<number> {
  const cleaned = rows
    .map((r) => ({ title: trimMax(r.title, 200), level: trimMax(r.level, 100) }))
    .filter((r) => r.title.length > 0);
  if (cleaned.length === 0) return 0;

  const maxOrder = currentPositions.reduce((max, item) => Math.max(max, item.orderIndex || 0), 0);
  const path = 'positions/batch-add';
  try {
    const batch = writeBatch(db);
    const baseTs = Date.now();
    cleaned.forEach((row, idx) => {
      const id = sanitizeId(`pos-${baseTs}-${idx + 1}`, 'pos');
      batch.set(doc(db, 'positions', id), {
        id,
        title: row.title,
        level: row.level,
        orderIndex: maxOrder + idx + 1,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
    return cleaned.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return 0;
  }
}

export async function reorderPositions(orderedPositions: PositionItem[]): Promise<void> {
  if (orderedPositions.length === 0) return;
  const path = 'positions/batch-reorder';
  try {
    const batch = writeBatch(db);
    orderedPositions.forEach((item, idx) => {
      const nextOrder = idx + 1;
      if (item.orderIndex !== nextOrder) {
        batch.set(doc(db, 'positions', item.id), {
          id: item.id,
          title: trimMax(item.title, 200),
          level: trimMax(item.level, 100),
          orderIndex: nextOrder,
          updatedAt: serverTimestamp(),
        });
      }
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePosition(positionId: string): Promise<void> {
  const path = `positions/${positionId}`;
  try {
    await deleteDoc(doc(db, 'positions', positionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function buildUnitDocPayload(unit: UnitInfo, id: string) {
  const payload: Record<string, unknown> = {
    id,
    name: trimMax(unit.name, 250),
    shortName: trimMax(unit.shortName, 120) || trimMax(unit.name, 120),
    province: trimMax(unit.province, 100),
    region: trimMax(unit.region, 100),
    housingStatus: unit.housingStatus,
    housingDetails: trimMax(unit.housingDetails, 2000),
    rentAllowanceSummary: trimMax(unit.rentAllowanceSummary, 2000),
    employeeHousingNote: trimMax(unit.employeeHousingNote, 2000),
    coordinatorName: trimMax(unit.coordinatorName, 200),
    coordinatorRole: trimMax(unit.coordinatorRole, 200),
    coordinatorPhone: trimMax(unit.coordinatorPhone, 80),
    mapsUrl: trimMax(unit.mapsUrl, 600),
    address: trimMax(unit.address, 500),
    vacantSlots:
      typeof unit.vacantSlots === 'number'
        ? Math.max(0, Math.min(500, Math.floor(unit.vacantSlots)))
        : 1,
    updatedAt: serverTimestamp(),
  };
  if (typeof unit.orderIndex === 'number' && Number.isFinite(unit.orderIndex)) {
    payload.orderIndex = Math.max(0, Math.min(1000000, Math.floor(unit.orderIndex)));
  }
  return payload;
}

export async function upsertUnit(unit: UnitInfo): Promise<void> {
  const id = sanitizeId(unit.id, 'unit');
  const path = `units/${id}`;
  try {
    await setDoc(doc(db, 'units', id), buildUnitDocPayload(unit, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function bulkAddUnits(
  rows: { name: string; shortName?: string; province?: string; vacantSlots?: number }[],
  currentUnits: UnitInfo[]
): Promise<number> {
  const cleaned = rows
    .map((r) => ({
      name: trimMax(r.name, 250),
      shortName: trimMax(r.shortName, 120),
      province: trimMax(r.province, 100),
      vacantSlots:
        typeof r.vacantSlots === 'number' && Number.isFinite(r.vacantSlots)
          ? Math.max(0, Math.min(500, Math.floor(r.vacantSlots)))
          : 1,
    }))
    .filter((r) => r.name.length > 0);
  if (cleaned.length === 0) return 0;

  const maxOrder = currentUnits.reduce(
    (max, item, idx) => Math.max(max, typeof item.orderIndex === 'number' ? item.orderIndex : idx + 1),
    0
  );
  const path = 'units/batch-add';
  try {
    const batch = writeBatch(db);
    const baseTs = Date.now();
    cleaned.forEach((row, idx) => {
      const id = sanitizeId(`unit-${baseTs}-${idx + 1}`, 'unit');
      const unitObj: UnitInfo = {
        id,
        name: row.name,
        shortName: row.shortName || row.name,
        province: row.province,
        region: 'ส่วนกลาง',
        housingStatus: 'none',
        housingDetails: '',
        rentAllowanceSummary: '',
        employeeHousingNote: '',
        coordinatorName: '',
        coordinatorRole: '',
        coordinatorPhone: '',
        mapsUrl: '',
        address: '',
        vacantSlots: row.vacantSlots,
        orderIndex: maxOrder + idx + 1,
      };
      batch.set(doc(db, 'units', id), buildUnitDocPayload(unitObj, id));
    });
    await batch.commit();
    return cleaned.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return 0;
  }
}

export async function reorderUnits(orderedUnits: UnitInfo[]): Promise<void> {
  if (orderedUnits.length === 0) return;
  const path = 'units/batch-reorder';
  try {
    const batch = writeBatch(db);
    orderedUnits.forEach((unit, idx) => {
      const nextOrder = idx + 1;
      if (unit.orderIndex !== nextOrder) {
        batch.set(
          doc(db, 'units', unit.id),
          buildUnitDocPayload({ ...unit, orderIndex: nextOrder }, unit.id)
        );
      }
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUnit(unitId: string): Promise<void> {
  const path = `units/${unitId}`;
  try {
    await deleteDoc(doc(db, 'units', unitId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function buildQueueDocPayload(entry: QueueEntry) {
  const payload: Record<string, unknown> = {
    id: entry.id,
    queueNumber: trimMax(entry.queueNumber, 32),
    fullName: trimMax(entry.fullName, 200),
    personnelType: entry.personnelType,
    batchCode: trimMax(entry.batchCode, 100),
    unitId: trimMax(entry.unitId, 128),
    status: entry.status,
    recallCount: Math.max(0, Math.min(999, Math.floor(entry.recallCount || 0))),
    orderIndex: Math.max(0, Math.min(1000000, Math.floor(entry.orderIndex || 0))),
    updatedAt: serverTimestamp(),
  };
  if (entry.positionId?.trim()) {
    payload.positionId = trimMax(entry.positionId, 128);
  }
  if (entry.positionTitle?.trim()) {
    payload.positionTitle = trimMax(entry.positionTitle, 200);
  }
  if (entry.calledAt) {
    payload.calledAt = trimMax(entry.calledAt, 40);
  }
  return payload;
}

export async function addQueueEntry(
  entry: Omit<QueueEntry, 'id' | 'queueNumber' | 'status' | 'recallCount' | 'orderIndex'>,
  currentQueue: QueueEntry[]
): Promise<void> {
  const maxOrder = currentQueue.reduce((max, item) => Math.max(max, item.orderIndex || 0), 0);
  const nextOrder = maxOrder + 1;
  const id = sanitizeId(`q-${Date.now()}`, 'q');
  const queueNumber = `A${String(nextOrder).padStart(3, '0')}`;
  const path = `queue/${id}`;
  try {
    const newEntry: QueueEntry = {
      ...entry,
      id,
      queueNumber,
      status: 'waiting',
      recallCount: 0,
      orderIndex: nextOrder,
    };
    await setDoc(doc(db, 'queue', id), buildQueueDocPayload(newEntry));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function bulkAddQueueEntries(
  rows: { fullName: string; positionId?: string; positionTitle?: string; unitId?: string }[],
  currentQueue: QueueEntry[]
): Promise<number> {
  const cleaned = rows
    .map((r) => ({
      fullName: trimMax(r.fullName, 200),
      positionId: trimMax(r.positionId, 128),
      positionTitle: trimMax(r.positionTitle, 200),
      unitId: trimMax(r.unitId, 128),
    }))
    .filter((r) => r.fullName.length > 0);
  if (cleaned.length === 0) return 0;

  const maxOrder = currentQueue.reduce((max, item) => Math.max(max, item.orderIndex || 0), 0);
  const path = 'queue/batch-add';
  try {
    const batch = writeBatch(db);
    const baseTs = Date.now();
    cleaned.forEach((row, idx) => {
      const nextOrder = maxOrder + idx + 1;
      const id = sanitizeId(`q-${baseTs}-${idx + 1}`, 'q');
      const queueNumber = `A${String(nextOrder).padStart(3, '0')}`;
      const newEntry: QueueEntry = {
        id,
        queueNumber,
        fullName: row.fullName,
        positionId: row.positionId || undefined,
        positionTitle: row.positionTitle || undefined,
        personnelType: 'civil_servant',
        batchCode: '',
        unitId: row.unitId || '',
        status: 'waiting',
        recallCount: 0,
        orderIndex: nextOrder,
      };
      batch.set(doc(db, 'queue', id), buildQueueDocPayload(newEntry));
    });
    await batch.commit();
    return cleaned.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return 0;
  }
}

export async function updateQueueEntryFields(
  queueId: string,
  patch: Partial<Pick<QueueEntry, 'fullName' | 'positionId' | 'positionTitle' | 'unitId'>>,
  currentQueue: QueueEntry[]
): Promise<void> {
  const target = currentQueue.find((q) => q.id === queueId);
  if (!target) return;

  const nextFullName =
    patch.fullName !== undefined ? trimMax(patch.fullName, 200) || target.fullName : target.fullName;
  const nextPositionId =
    patch.positionId !== undefined ? trimMax(patch.positionId, 128) || undefined : target.positionId;
  const nextPositionTitle =
    patch.positionTitle !== undefined
      ? trimMax(patch.positionTitle, 200) || undefined
      : target.positionTitle;
  const nextUnitId = patch.unitId !== undefined ? trimMax(patch.unitId, 128) : target.unitId;

  if (
    nextFullName === target.fullName &&
    (nextPositionId || '') === (target.positionId || '') &&
    (nextPositionTitle || '') === (target.positionTitle || '') &&
    nextUnitId === target.unitId
  ) {
    return;
  }

  const path = `queue/${queueId}`;
  try {
    await setDoc(
      doc(db, 'queue', target.id),
      buildQueueDocPayload({
        ...target,
        fullName: nextFullName,
        positionId: nextPositionId,
        positionTitle: nextPositionTitle,
        unitId: nextUnitId,
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reorderQueueEntries(orderedEntries: QueueEntry[]): Promise<void> {
  if (orderedEntries.length === 0) return;
  const path = 'queue/batch-reorder';
  try {
    const batch = writeBatch(db);
    let dirtyCount = 0;
    orderedEntries.forEach((item, idx) => {
      const nextOrder = idx + 1;
      const nextQueueNumber = `A${String(nextOrder).padStart(3, '0')}`;
      if (item.orderIndex !== nextOrder || item.queueNumber !== nextQueueNumber) {
        dirtyCount++;
        batch.set(
          doc(db, 'queue', item.id),
          buildQueueDocPayload({
            ...item,
            orderIndex: nextOrder,
            queueNumber: nextQueueNumber,
          })
        );
      }
    });
    if (dirtyCount > 0) {
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function callNextQueue(currentQueue: QueueEntry[]): Promise<void> {
  const nextWaiting = currentQueue.find((item) => item.status === 'waiting');
  if (!nextWaiting) return;

  const path = 'queue/batch-call-next';
  try {
    const batch = writeBatch(db);
    const nowTime = formatCurrentTime();
    currentQueue.forEach((item) => {
      if (item.status === 'calling') {
        batch.set(
          doc(db, 'queue', item.id),
          buildQueueDocPayload({ ...item, status: 'completed' })
        );
      }
    });
    batch.set(
      doc(db, 'queue', nextWaiting.id),
      buildQueueDocPayload({
        ...nextWaiting,
        status: 'calling',
        calledAt: nowTime,
      })
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function callSpecificQueue(
  queueId: string,
  currentQueue: QueueEntry[]
): Promise<void> {
  const target = currentQueue.find((q) => q.id === queueId);
  if (!target) return;

  const path = `queue/${queueId}`;
  try {
    const batch = writeBatch(db);
    const nowTime = formatCurrentTime();
    currentQueue.forEach((item) => {
      if (item.id !== queueId && item.status === 'calling') {
        batch.set(
          doc(db, 'queue', item.id),
          buildQueueDocPayload({ ...item, status: 'completed' })
        );
      }
    });
    batch.set(
      doc(db, 'queue', target.id),
      buildQueueDocPayload({
        ...target,
        status: 'calling',
        calledAt: nowTime,
      })
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function recallQueue(queueId: string, currentQueue: QueueEntry[]): Promise<void> {
  const target = currentQueue.find((q) => q.id === queueId);
  if (!target) return;

  const path = `queue/${queueId}`;
  try {
    const batch = writeBatch(db);
    const nowTime = formatCurrentTime();
    currentQueue.forEach((item) => {
      if (item.id !== queueId && item.status === 'calling') {
        batch.set(
          doc(db, 'queue', item.id),
          buildQueueDocPayload({ ...item, status: 'completed' })
        );
      }
    });
    batch.set(
      doc(db, 'queue', target.id),
      buildQueueDocPayload({
        ...target,
        status: 'calling',
        calledAt: nowTime,
        recallCount: (target.recallCount || 0) + 1,
      })
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateQueueStatus(
  queueId: string,
  status: QueueStatus,
  currentQueue: QueueEntry[]
): Promise<void> {
  const target = currentQueue.find((q) => q.id === queueId);
  if (!target) return;

  const path = `queue/${queueId}`;
  try {
    const batch = writeBatch(db);
    if (status === 'calling') {
      currentQueue.forEach((item) => {
        if (item.id !== queueId && item.status === 'calling') {
          batch.set(
            doc(db, 'queue', item.id),
            buildQueueDocPayload({ ...item, status: 'completed' })
          );
        }
      });
    }
    batch.set(
      doc(db, 'queue', target.id),
      buildQueueDocPayload({
        ...target,
        status,
        calledAt: status === 'calling' ? formatCurrentTime() : target.calledAt,
      })
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateQueueUnit(
  queueId: string,
  unitId: string,
  currentQueue: QueueEntry[]
): Promise<void> {
  const target = currentQueue.find((q) => q.id === queueId);
  if (!target) return;
  const path = `queue/${queueId}`;
  try {
    await setDoc(doc(db, 'queue', target.id), buildQueueDocPayload({ ...target, unitId }));
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteQueueEntry(queueId: string): Promise<void> {
  const path = `queue/${queueId}`;
  try {
    await deleteDoc(doc(db, 'queue', queueId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertDocument(item: DocumentItem): Promise<void> {
  const id = sanitizeId(item.id, 'doc');
  const path = `documents/${id}`;
  try {
    const payload: Record<string, unknown> = {
      id,
      title: trimMax(item.title, 250),
      category: item.category,
      copiesRequired: trimMax(item.copiesRequired, 150),
      applicableTo: item.applicableTo,
      summary: trimMax(item.summary, 1000),
      preparationSteps: (item.preparationSteps || [])
        .map((s) => trimMax(s, 400))
        .filter(Boolean)
        .slice(0, 20),
      sampleNote: trimMax(item.sampleNote, 1000),
      commonMistake: trimMax(item.commonMistake, 1000),
      updatedAt: serverTimestamp(),
    };
    if (item.driveUrl?.trim()) payload.driveUrl = trimMax(item.driveUrl, 600);
    if (item.driveLabel?.trim()) payload.driveLabel = trimMax(item.driveLabel, 200);
    await setDoc(doc(db, 'documents', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDocument(docId: string): Promise<void> {
  const path = `documents/${docId}`;
  try {
    await deleteDoc(doc(db, 'documents', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertVideo(video: MicroLearningVideo): Promise<void> {
  const id = sanitizeId(video.id, 'vid');
  const path = `videos/${id}`;
  try {
    const payload: Record<string, unknown> = {
      id,
      title: trimMax(video.title, 250),
      category: trimMax(video.category, 100),
      duration: trimMax(video.duration, 40),
      youtubeId: trimMax(video.youtubeId, 100),
      summary: trimMax(video.summary, 1500),
      keyTakeaways: (video.keyTakeaways || [])
        .map((s) => trimMax(s, 400))
        .filter(Boolean)
        .slice(0, 20),
      xpReward: Math.max(0, Math.min(1000, Math.floor(video.xpReward || 75))),
      updatedAt: serverTimestamp(),
    };
    if (video.videoUrl?.trim()) payload.videoUrl = trimMax(video.videoUrl, 600);
    await setDoc(doc(db, 'videos', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteVideo(videoId: string): Promise<void> {
  const path = `videos/${videoId}`;
  try {
    await deleteDoc(doc(db, 'videos', videoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertSystemGuide(guide: SystemGuide): Promise<void> {
  const id = sanitizeId(guide.id, 'guide');
  const path = `guides/${id}`;
  try {
    await setDoc(doc(db, 'guides', id), {
      id,
      systemName: trimMax(guide.systemName, 250),
      shortTag: trimMax(guide.shortTag, 100),
      overview: trimMax(guide.overview, 1500),
      loginFormat: trimMax(guide.loginFormat, 500),
      steps: (guide.steps || [])
        .map((s) => trimMax(s, 400))
        .filter(Boolean)
        .slice(0, 25),
      troubleshooting: trimMax(guide.troubleshooting, 1000),
      supportContact: trimMax(guide.supportContact, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSystemGuide(guideId: string): Promise<void> {
  const path = `guides/${guideId}`;
  try {
    await deleteDoc(doc(db, 'guides', guideId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertFaq(faq: FaqItem): Promise<void> {
  const id = sanitizeId(faq.id, 'faq');
  const path = `faqs/${id}`;
  try {
    await setDoc(doc(db, 'faqs', id), {
      id,
      category: faq.category,
      question: trimMax(faq.question, 400),
      answer: trimMax(faq.answer, 3000),
      applicableTo: faq.applicableTo,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteFaq(faqId: string): Promise<void> {
  const path = `faqs/${faqId}`;
  try {
    await deleteDoc(doc(db, 'faqs', faqId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertAnnouncement(
  item: AnnouncementItem,
  triggerPushIfEnabled = true
): Promise<void> {
  const id = sanitizeId(item.id, 'ann');
  const path = `announcements/${id}`;
  try {
    const nextNonce =
      triggerPushIfEnabled && item.notifyMobile
        ? (item.pushNonce || 0) + 1
        : item.pushNonce || 0;

    const payload: Record<string, unknown> = {
      id,
      title: trimMax(item.title, 250),
      body: trimMax(item.body, 3000),
      priority: item.priority,
      notifyMobile: Boolean(item.notifyMobile),
      showImageOnHome: Boolean(item.showImageOnHome),
      pushNonce: Math.min(100000, Math.max(0, nextNonce)),
      createdAt: trimMax(item.createdAt || new Date().toISOString(), 40),
      updatedAt: serverTimestamp(),
    };
    if (item.imageDataUrl && item.imageDataUrl.length <= 450000) {
      payload.imageDataUrl = item.imageDataUrl;
    }
    if (item.linkUrl?.trim()) {
      payload.linkUrl = trimMax(item.linkUrl, 600);
    }
    await setDoc(doc(db, 'announcements', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resendAnnouncementPush(item: AnnouncementItem): Promise<void> {
  await upsertAnnouncement({ ...item, notifyMobile: true }, true);
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const path = `announcements/${id}`;
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Research & Anonymized Learning Analytics ---

export function computeMeanAndSd(values: number[]): { mean: number; sd: number } {
  if (values.length === 0) return { mean: 0, sd: 0 };
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  if (values.length === 1) return { mean, sd: 0 };
  const variance =
    values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / (values.length - 1);
  return { mean, sd: Math.sqrt(variance) };
}

export async function syncCurrentUserToAnalytics(
  profile: UserProfile,
  learning: UserLearningState,
  documents: DocumentItem[] = [],
  videos: MicroLearningVideo[] = []
): Promise<void> {
  const recordId = sanitizeId(`user-${profile.anonymousId}`, 'user');
  const metrics = calculateProgressMetrics(learning, profile.personnelType, documents, videos);
  const path = `analytics/${recordId}`;

  try {
    const payload: Record<string, unknown> = {
      id: recordId,
      anonymousId: sanitizeId(profile.anonymousId, 'SAO'),
      personnelType: profile.personnelType,
      batchCode: trimMax(profile.batchCode, 100),
      totalQuestions: PRE_POST_TEST_QUESTIONS.length,
      completedStageIds: learning.completedStageIds.slice(0, 10),
      docsCompletionPct: Math.max(0, Math.min(100, Math.round(metrics.docsPct))),
      videosCompletionPct: Math.max(0, Math.min(100, Math.round(metrics.videosPct))),
      updatedAt: serverTimestamp(),
    };
    if (learning.preTestScore !== null) {
      payload.preTestScore = Math.max(0, Math.min(50, Math.floor(learning.preTestScore)));
    }
    if (learning.postTestScore !== null) {
      payload.postTestScore = Math.max(0, Math.min(50, Math.floor(learning.postTestScore)));
    }
    if (learning.satisfactionRating !== null) {
      payload.satisfactionRating = Math.max(
        1,
        Math.min(5, Math.floor(learning.satisfactionRating))
      );
    }

    await setDoc(doc(db, 'analytics', recordId), payload);
  } catch (error) {
    // Log structured error without crashing learner's offline UX
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Handled gracefully
    }
  }
}

export function exportAnalyticsToCsv(records: AnalyticsRecord[]): string {
  const headers = [
    'Anonymous_ID',
    'Personnel_Type',
    'Batch_Code',
    'PreTest_Score',
    'PostTest_Score',
    'Total_Questions',
    'Score_Gain',
    'Stage1_Passed',
    'Stage2_Passed',
    'Stage3_Passed',
    'Docs_Completion_Pct',
    'Videos_Completion_Pct',
    'Satisfaction_Rating_5',
    'Updated_At',
  ];

  const rows = records.map((r) => {
    const gain =
      r.preTestScore !== null && r.postTestScore !== null
        ? r.postTestScore - r.preTestScore
        : '';
    return [
      r.anonymousId,
      r.personnelType === 'civil_servant' ? 'ข้าราชการบรรจุใหม่' : 'ลูกจ้างใหม่',
      `"${(r.batchCode || '').replace(/"/g, '""')}"`,
      r.preTestScore ?? '',
      r.postTestScore ?? '',
      r.totalQuestions,
      gain,
      r.completedStageIds.includes('stage-1') ? 1 : 0,
      r.completedStageIds.includes('stage-2') ? 1 : 0,
      r.completedStageIds.includes('stage-3') ? 1 : 0,
      r.docsCompletionPct,
      r.videosCompletionPct,
      r.satisfactionRating ?? '',
      r.updatedAt,
    ].join(',');
  });

  return '\uFEFF' + [headers.join(','), ...rows].join('\n');
}

// --- Full Cloud CMS Backup / Restore & Clear All ---

export function exportFullCmsBackupJson(data: {
  settings: AppSettings;
  positions?: PositionItem[];
  units: UnitInfo[];
  documents: DocumentItem[];
  videos: MicroLearningVideo[];
  guides: SystemGuide[];
  faqs: FaqItem[];
  announcements: AnnouncementItem[];
  queue: QueueEntry[];
}): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      version: 4,
      ...data,
    },
    null,
    2
  );
}

export async function importFullCmsBackupJson(
  rawJson: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'รูปแบบไฟล์ JSON ไม่ถูกต้อง' };
    }
    if (parsed.settings) {
      await saveAppSettings({ ...DEFAULT_APP_SETTINGS, ...parsed.settings });
    }
    if (Array.isArray(parsed.positions)) {
      for (const p of parsed.positions) await upsertPosition(p);
    }
    if (Array.isArray(parsed.units)) {
      for (const u of parsed.units) await upsertUnit(u);
    }
    if (Array.isArray(parsed.documents)) {
      for (const d of parsed.documents) await upsertDocument(d);
    }
    if (Array.isArray(parsed.videos)) {
      for (const v of parsed.videos) await upsertVideo(v);
    }
    if (Array.isArray(parsed.guides)) {
      for (const g of parsed.guides) await upsertSystemGuide(g);
    }
    if (Array.isArray(parsed.faqs)) {
      for (const f of parsed.faqs) await upsertFaq(f);
    }
    if (Array.isArray(parsed.announcements)) {
      for (const a of parsed.announcements) await upsertAnnouncement(a, false);
    }
    if (Array.isArray(parsed.queue)) {
      const batch = writeBatch(db);
      parsed.queue.forEach((qItem: QueueEntry, idx: number) => {
        const id = sanitizeId(qItem.id || `q-${idx + 1}`, 'q');
        batch.set(
          doc(db, 'queue', id),
          buildQueueDocPayload({
            ...qItem,
            id,
            orderIndex: typeof qItem.orderIndex === 'number' ? qItem.orderIndex : idx + 1,
          })
        );
      });
      await batch.commit();
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'ไม่สามารถนำเข้าไฟล์ JSON ได้ กรุณาตรวจสอบสิทธิ์ผู้ดูแลระบบ',
    };
  }
}

export type DeletableCmsCollection =
  | 'positions'
  | 'units'
  | 'queue'
  | 'documents'
  | 'videos'
  | 'guides'
  | 'faqs'
  | 'announcements'
  | 'analytics';

export async function bulkDeleteCollectionDocs(
  collectionName: DeletableCmsCollection,
  ids: string[]
): Promise<number> {
  const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
  if (uniqueIds.length === 0) return 0;

  const path = `${collectionName}/batch-delete`;
  try {
    const chunkSize = 400;
    for (let i = 0; i < uniqueIds.length; i += chunkSize) {
      const slice = uniqueIds.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      slice.forEach((id) => {
        batch.delete(doc(db, collectionName, id));
      });
      await batch.commit();
    }
    return uniqueIds.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    return 0;
  }
}

export async function clearCollectionDocs(
  collectionName: DeletableCmsCollection
): Promise<number> {
  const path = `${collectionName}/clear-all`;
  try {
    let totalDeleted = 0;
    // Loop in batches of 400 in case a collection has > 400 docs
    while (true) {
      const snap = await getDocs(query(collection(db, collectionName), limit(400)));
      if (snap.empty) break;
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
      totalDeleted += snap.size;
      if (snap.size < 400) break;
    }
    return totalDeleted;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    return 0;
  }
}

export async function clearAllCmsData(): Promise<void> {
  const collectionNames: DeletableCmsCollection[] = [
    'positions',
    'units',
    'queue',
    'documents',
    'videos',
    'guides',
    'faqs',
    'announcements',
    'analytics',
  ];

  for (const colName of collectionNames) {
    await clearCollectionDocs(colName);
  }
  await saveAppSettings(DEFAULT_APP_SETTINGS);
}
