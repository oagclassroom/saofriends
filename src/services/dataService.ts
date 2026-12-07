import {
  CHECKLIST_DOCUMENTS,
  DEFAULT_APP_SETTINGS,
  FAQ_ITEMS,
  INITIAL_ANALYTICS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_QUEUE,
  INITIAL_UNITS,
  MICRO_LEARNING_VIDEOS,
  PRE_POST_TEST_QUESTIONS,
  QUEST_STAGES,
  SYSTEM_GUIDES,
} from '../data/mockData';
import {
  AnalyticsRecord,
  AnnouncementItem,
  AppSettings,
  DocumentItem,
  FaqItem,
  FontSizePreference,
  MicroLearningVideo,
  QueueEntry,
  QueueStatus,
  SyncMessage,
  SystemGuide,
  UnitInfo,
  UserLearningState,
  UserProfile,
} from '../types/sao';

/**
 * Full Modular Data Service Layer for SAO Friends
 * Supports complete CMS management across every section with real-time BroadcastChannel sync.
 * Cleanly structured so storage can be connected to Google Apps Script / Google Sheets later.
 */

const STORAGE_KEYS = {
  PROFILE: 'sao_friends_profile_v1',
  LEARNING: 'sao_friends_learning_v1',
  FONT_SIZE: 'sao_friends_font_size_v1',
  UNITS: 'sao_friends_units_v1',
  QUEUE: 'sao_friends_queue_v1',
  ANALYTICS: 'sao_friends_analytics_v1',
  DOCUMENTS: 'sao_friends_documents_v2',
  VIDEOS: 'sao_friends_videos_v2',
  GUIDES: 'sao_friends_guides_v2',
  FAQS: 'sao_friends_faqs_v2',
  ANNOUNCEMENTS: 'sao_friends_announcements_v2',
  SETTINGS: 'sao_friends_settings_v2',
  NOTIF_OPTIN: 'sao_friends_notif_optin_v1',
} as const;

export const SYNC_CHANNEL_NAME = 'sao_friends_sync';

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function broadcast(message: SyncMessage): void {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return;
  try {
    const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
    channel.postMessage(message);
    channel.close();
  } catch {
    // Ignore BroadcastChannel errors in restricted environments
  }
}

export function subscribeToSync(onMessage: (message: SyncMessage) => void): () => void {
  let channel: BroadcastChannel | null = null;
  if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
    try {
      channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.onmessage = (event: MessageEvent<SyncMessage>) => {
        if (event.data && typeof event.data === 'object') {
          onMessage(event.data);
        }
      };
    } catch {
      channel = null;
    }
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEYS.QUEUE) {
      onMessage({ type: 'QUEUE_UPDATED', payload: {} });
    } else if (event.key === STORAGE_KEYS.UNITS) {
      onMessage({ type: 'UNITS_UPDATED' });
    } else if (event.key === STORAGE_KEYS.ANALYTICS) {
      onMessage({ type: 'ANALYTICS_UPDATED' });
    } else if (event.key === STORAGE_KEYS.DOCUMENTS) {
      onMessage({ type: 'CMS_UPDATED', payload: { entity: 'documents' } });
    } else if (event.key === STORAGE_KEYS.VIDEOS) {
      onMessage({ type: 'CMS_UPDATED', payload: { entity: 'videos' } });
    } else if (event.key === STORAGE_KEYS.GUIDES) {
      onMessage({ type: 'CMS_UPDATED', payload: { entity: 'guides' } });
    } else if (event.key === STORAGE_KEYS.FAQS) {
      onMessage({ type: 'CMS_UPDATED', payload: { entity: 'faqs' } });
    } else if (event.key === STORAGE_KEYS.SETTINGS) {
      onMessage({ type: 'CMS_UPDATED', payload: { entity: 'settings' } });
    } else if (event.key === STORAGE_KEYS.ANNOUNCEMENTS) {
      onMessage({ type: 'ANNOUNCEMENTS_UPDATED' });
    }
  };

  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener('storage', handleStorage);
    if (channel) {
      channel.close();
    }
  };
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

  // Match Google Drive File URL: /file/d/<FILE_ID>/...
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

  // Match Google Drive open?id=<FILE_ID> or uc?id=<FILE_ID>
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

  // Match Google Docs / Sheets / Slides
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

  // Fallback for direct PDF or generic URL (uses Google Docs Viewer or direct iframe)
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
      embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0',
      provider: 'youtube',
      youtubeId: 'dQw4w9WgXcQ',
    };
  }

  // Google Drive video URL
  const driveMatch = input.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch?.[1]) {
    return {
      embedUrl: `https://drive.google.com/file/d/${driveMatch[1]}/preview`,
      provider: 'gdrive',
      youtubeId: null,
    };
  }

  // YouTube full URLs (watch?v=, youtu.be/, shorts/, embed/)
  const ytPatterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const regex of ytPatterns) {
    const match = input.match(regex);
    if (match?.[1]) {
      return {
        embedUrl: `https://www.youtube.com/embed/${match[1]}?rel=0`,
        provider: 'youtube',
        youtubeId: match[1],
      };
    }
  }

  // Plain 11-char YouTube ID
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

// --- App Settings ---

export function getAppSettings(): AppSettings {
  const stored = safeParse<Partial<AppSettings>>(
    localStorage.getItem(STORAGE_KEYS.SETTINGS),
    {}
  );
  return {
    ...DEFAULT_APP_SETTINGS,
    ...stored,
  };
}

export function saveAppSettings(settings: AppSettings): AppSettings {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  broadcast({ type: 'CMS_UPDATED', payload: { entity: 'settings' } });
  return settings;
}

// --- User Profile (PDPA-Safe) ---

export function getUserProfile(): UserProfile | null {
  return safeParse<UserProfile | null>(localStorage.getItem(STORAGE_KEYS.PROFILE), null);
}

export function saveUserProfile(
  profile: Omit<UserProfile, 'anonymousId' | 'createdAt'>
): UserProfile {
  const existing = getUserProfile();
  const nextProfile: UserProfile = {
    anonymousId:
      existing?.anonymousId ||
      `SAO-${new Date().getFullYear() + 543}-${Math.floor(100 + Math.random() * 900)}`,
    createdAt: existing?.createdAt || new Date().toISOString(),
    ...profile,
  };
  localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(nextProfile));
  syncCurrentUserToAnalytics(nextProfile, getLearningState());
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

// --- CMS: Documents (with Google Drive links) ---

export function getDocuments(): DocumentItem[] {
  const stored = safeParse<DocumentItem[] | null>(
    localStorage.getItem(STORAGE_KEYS.DOCUMENTS),
    null
  );
  if (!stored || stored.length === 0) {
    localStorage.setItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(CHECKLIST_DOCUMENTS));
    return CHECKLIST_DOCUMENTS;
  }
  return stored;
}

export function upsertDocument(doc: DocumentItem): DocumentItem[] {
  const list = getDocuments();
  const exists = list.some((item) => item.id === doc.id);
  const next = exists ? list.map((item) => (item.id === doc.id ? doc : item)) : [...list, doc];
  localStorage.setItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(next));
  broadcast({ type: 'CMS_UPDATED', payload: { entity: 'documents' } });
  return next;
}

export function deleteDocument(docId: string): DocumentItem[] {
  const next = getDocuments().filter((item) => item.id !== docId);
  localStorage.setItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(next));
  broadcast({ type: 'CMS_UPDATED', payload: { entity: 'documents' } });
  return next;
}

// --- CMS: Micro-learning Videos ---

export function getVideos(): MicroLearningVideo[] {
  const stored = safeParse<MicroLearningVideo[] | null>(
    localStorage.getItem(STORAGE_KEYS.VIDEOS),
    null
  );
  if (!stored || stored.length === 0) {
    localStorage.setItem(STORAGE_KEYS.VIDEOS, JSON.stringify(MICRO_LEARNING_VIDEOS));
    return MICRO_LEARNING_VIDEOS;
  }
  return stored;
}

export function upsertVideo(video: MicroLearningVideo): MicroLearningVideo[] {
  const list = getVideos();
  const exists = list.some((item) => item.id === video.id);
  const next = exists
    ? list.map((item) => (item.id === video.id ? video : item))
    : [...list, video];
  localStorage.setItem(STORAGE_KEYS.VIDEOS, JSON.stringify(next));
  broadcast({ type: 'CMS_UPDATED', payload: { entity: 'videos' } });
  return next;
}

export function deleteVideo(videoId: string): MicroLearningVideo[] {
  const next = getVideos().filter((item) => item.id !== videoId);
  localStorage.setItem(STORAGE_KEYS.VIDEOS, JSON.stringify(next));
  broadcast({ type: 'CMS_UPDATED', payload: { entity: 'videos' } });
  return next;
}

// --- CMS: System Guides ---

export function getSystemGuides(): SystemGuide[] {
  const stored = safeParse<SystemGuide[] | null>(
    localStorage.getItem(STORAGE_KEYS.GUIDES),
    null
  );
  if (!stored || stored.length === 0) {
    localStorage.setItem(STORAGE_KEYS.GUIDES, JSON.stringify(SYSTEM_GUIDES));
    return SYSTEM_GUIDES;
  }
  return stored;
}

export function upsertSystemGuide(guide: SystemGuide): SystemGuide[] {
  const list = getSystemGuides();
  const exists = list.some((item) => item.id === guide.id);
  const next = exists
    ? list.map((item) => (item.id === guide.id ? guide : item))
    : [...list, guide];
  localStorage.setItem(STORAGE_KEYS.GUIDES, JSON.stringify(next));
  broadcast({ type: 'CMS_UPDATED', payload: { entity: 'guides' } });
  return next;
}

export function deleteSystemGuide(guideId: string): SystemGuide[] {
  const next = getSystemGuides().filter((item) => item.id !== guideId);
  localStorage.setItem(STORAGE_KEYS.GUIDES, JSON.stringify(next));
  broadcast({ type: 'CMS_UPDATED', payload: { entity: 'guides' } });
  return next;
}

// --- CMS: FAQs ---

export function getFaqs(): FaqItem[] {
  const stored = safeParse<FaqItem[] | null>(localStorage.getItem(STORAGE_KEYS.FAQS), null);
  if (!stored || stored.length === 0) {
    localStorage.setItem(STORAGE_KEYS.FAQS, JSON.stringify(FAQ_ITEMS));
    return FAQ_ITEMS;
  }
  return stored;
}

export function upsertFaq(faq: FaqItem): FaqItem[] {
  const list = getFaqs();
  const exists = list.some((item) => item.id === faq.id);
  const next = exists ? list.map((item) => (item.id === faq.id ? faq : item)) : [...list, faq];
  localStorage.setItem(STORAGE_KEYS.FAQS, JSON.stringify(next));
  broadcast({ type: 'CMS_UPDATED', payload: { entity: 'faqs' } });
  return next;
}

export function deleteFaq(faqId: string): FaqItem[] {
  const next = getFaqs().filter((item) => item.id !== faqId);
  localStorage.setItem(STORAGE_KEYS.FAQS, JSON.stringify(next));
  broadcast({ type: 'CMS_UPDATED', payload: { entity: 'faqs' } });
  return next;
}

// --- CMS: Announcements & Mobile Push Notifications ---

export function getAnnouncements(): AnnouncementItem[] {
  const stored = safeParse<AnnouncementItem[] | null>(
    localStorage.getItem(STORAGE_KEYS.ANNOUNCEMENTS),
    null
  );
  if (!stored || stored.length === 0) {
    localStorage.setItem(STORAGE_KEYS.ANNOUNCEMENTS, JSON.stringify(INITIAL_ANNOUNCEMENTS));
    return INITIAL_ANNOUNCEMENTS;
  }
  return stored;
}

export function upsertAnnouncement(
  item: AnnouncementItem,
  triggerPushIfEnabled = true
): AnnouncementItem[] {
  const list = getAnnouncements();
  const exists = list.some((a) => a.id === item.id);
  const next = exists
    ? list.map((a) => (a.id === item.id ? item : a))
    : [item, ...list];
  localStorage.setItem(STORAGE_KEYS.ANNOUNCEMENTS, JSON.stringify(next));
  if (triggerPushIfEnabled && item.notifyMobile) {
    broadcast({ type: 'ANNOUNCEMENT_POSTED', payload: { announcement: item } });
  } else {
    broadcast({ type: 'ANNOUNCEMENTS_UPDATED' });
  }
  return next;
}

export function resendAnnouncementPush(item: AnnouncementItem): void {
  broadcast({ type: 'ANNOUNCEMENT_POSTED', payload: { announcement: item } });
}

export function deleteAnnouncement(id: string): AnnouncementItem[] {
  const next = getAnnouncements().filter((a) => a.id !== id);
  localStorage.setItem(STORAGE_KEYS.ANNOUNCEMENTS, JSON.stringify(next));
  broadcast({ type: 'ANNOUNCEMENTS_UPDATED' });
  return next;
}

// --- User Learning & Progress State ---

const DEFAULT_LEARNING_STATE: UserLearningState = {
  checkedDocIds: [],
  watchedVideoIds: [],
  completedStageIds: [],
  completedMiniGameIds: [],
  readAnnouncementIds: ['ann-3'],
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
  return {
    ...DEFAULT_LEARNING_STATE,
    ...saved,
    completedMiniGameIds: saved.completedMiniGameIds || [],
    readAnnouncementIds: saved.readAnnouncementIds || ['ann-3'],
  };
}

export function saveLearningState(
  updater: (prev: UserLearningState) => UserLearningState
): UserLearningState {
  const prev = getLearningState();
  const next: UserLearningState = {
    ...updater(prev),
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(STORAGE_KEYS.LEARNING, JSON.stringify(next));

  const profile = getUserProfile();
  if (profile) {
    syncCurrentUserToAnalytics(profile, next);
  }
  return next;
}

export function calculateProgressMetrics(
  learning: UserLearningState,
  personnelType: 'civil_servant' | 'employee' = 'civil_servant',
  documentsInput?: DocumentItem[],
  videosInput?: MicroLearningVideo[]
) {
  const allDocs = documentsInput || getDocuments();
  const allVideos = videosInput || getVideos();

  const relevantDocs = allDocs.filter(
    (doc) => doc.applicableTo === 'all' || doc.applicableTo === personnelType
  );
  const checkedRelevantCount = relevantDocs.filter((doc) =>
    learning.checkedDocIds.includes(doc.id)
  ).length;
  const docsPct = relevantDocs.length
    ? Math.round((checkedRelevantCount / relevantDocs.length) * 100)
    : 0;

  const watchedRelevantVideosCount = allVideos.filter((v) =>
    learning.watchedVideoIds.includes(v.id)
  ).length;
  const videosPct = allVideos.length
    ? Math.round((watchedRelevantVideosCount / allVideos.length) * 100)
    : 0;

  // Learning quests includes 4 stages + pre-test + post-test (6 milestones)
  const questMilestonesTotal = QUEST_STAGES.length + 2;
  const questMilestonesDone =
    learning.completedStageIds.length +
    (learning.preTestScore !== null ? 1 : 0) +
    (learning.postTestScore !== null ? 1 : 0);
  const questsPct = Math.round((questMilestonesDone / questMilestonesTotal) * 100);

  const overallPct = Math.round((docsPct + videosPct + questsPct) / 3);

  // Badges unlocked
  const unlockedBadgeIds: string[] = [];
  if (relevantDocs.length > 0 && docsPct === 100) unlockedBadgeIds.push('badge-docs-ready');
  QUEST_STAGES.forEach((stage) => {
    if (learning.completedStageIds.includes(stage.id)) {
      unlockedBadgeIds.push(stage.badgeId);
    }
  });
  if (allVideos.length > 0 && watchedRelevantVideosCount >= allVideos.length) {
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
  const videoXp = allVideos.reduce(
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
    totalVideos: allVideos.length,
    questsPct,
    completedStagesCount: learning.completedStageIds.length,
    totalStages: QUEST_STAGES.length,
    completedMiniGamesCount: learning.completedMiniGameIds.length,
    overallPct,
    unlockedBadgeIds,
    totalXp,
  };
}

// --- Units & Housing ---

export function getUnits(): UnitInfo[] {
  const stored = safeParse<UnitInfo[] | null>(localStorage.getItem(STORAGE_KEYS.UNITS), null);
  if (!stored || stored.length === 0) {
    localStorage.setItem(STORAGE_KEYS.UNITS, JSON.stringify(INITIAL_UNITS));
    return INITIAL_UNITS;
  }
  return stored;
}

export function saveUnits(units: UnitInfo[]): UnitInfo[] {
  localStorage.setItem(STORAGE_KEYS.UNITS, JSON.stringify(units));
  broadcast({ type: 'UNITS_UPDATED' });
  return units;
}

export function upsertUnit(unit: UnitInfo): UnitInfo[] {
  const units = getUnits();
  const idx = units.findIndex((u) => u.id === unit.id);
  const next = idx >= 0 ? units.map((u) => (u.id === unit.id ? unit : u)) : [...units, unit];
  return saveUnits(next);
}

export function deleteUnit(unitId: string): UnitInfo[] {
  const units = getUnits().filter((u) => u.id !== unitId);
  return saveUnits(units);
}

// --- Queue Management (Synced with /tv and /admin) ---

export function getQueueList(): QueueEntry[] {
  const stored = safeParse<QueueEntry[] | null>(localStorage.getItem(STORAGE_KEYS.QUEUE), null);
  if (!stored || stored.length === 0) {
    localStorage.setItem(STORAGE_KEYS.QUEUE, JSON.stringify(INITIAL_QUEUE));
    return INITIAL_QUEUE;
  }
  return stored;
}

function saveQueueList(
  queue: QueueEntry[],
  payload: { recalledQueueId?: string; calledQueueId?: string } = {}
): QueueEntry[] {
  localStorage.setItem(STORAGE_KEYS.QUEUE, JSON.stringify(queue));
  broadcast({ type: 'QUEUE_UPDATED', payload });
  return queue;
}

function formatCurrentTime(): string {
  const now = new Date();
  return now.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function callNextQueue(): QueueEntry[] {
  const queue = getQueueList();
  const nextWaiting = queue.find((item) => item.status === 'waiting');
  if (!nextWaiting) return queue;

  const updated = queue.map((item) => {
    if (item.status === 'calling') {
      return { ...item, status: 'completed' as QueueStatus };
    }
    if (item.id === nextWaiting.id) {
      return {
        ...item,
        status: 'calling' as QueueStatus,
        calledAt: formatCurrentTime(),
      };
    }
    return item;
  });

  return saveQueueList(updated, { calledQueueId: nextWaiting.id });
}

export function callSpecificQueue(queueId: string): QueueEntry[] {
  const queue = getQueueList();
  const updated = queue.map((item) => {
    if (item.id === queueId) {
      return {
        ...item,
        status: 'calling' as QueueStatus,
        calledAt: formatCurrentTime(),
      };
    }
    if (item.status === 'calling') {
      return { ...item, status: 'completed' as QueueStatus };
    }
    return item;
  });
  return saveQueueList(updated, { calledQueueId: queueId });
}

export function recallQueue(queueId: string): QueueEntry[] {
  const queue = getQueueList();
  const updated = queue.map((item) =>
    item.id === queueId
      ? {
          ...item,
          status: 'calling' as QueueStatus,
          calledAt: formatCurrentTime(),
          recallCount: (item.recallCount || 0) + 1,
        }
      : item.status === 'calling'
        ? { ...item, status: 'completed' as QueueStatus }
        : item
  );
  return saveQueueList(updated, { recalledQueueId: queueId });
}

export function updateQueueStatus(queueId: string, status: QueueStatus): QueueEntry[] {
  const queue = getQueueList();
  const updated = queue.map((item) => {
    if (item.id === queueId) {
      return {
        ...item,
        status,
        calledAt: status === 'calling' ? formatCurrentTime() : item.calledAt,
      };
    }
    if (status === 'calling' && item.status === 'calling') {
      return { ...item, status: 'completed' as QueueStatus };
    }
    return item;
  });
  return saveQueueList(updated, status === 'calling' ? { calledQueueId: queueId } : {});
}

export function updateQueueUnit(queueId: string, unitId: string): QueueEntry[] {
  const queue = getQueueList();
  const updated = queue.map((item) => (item.id === queueId ? { ...item, unitId } : item));
  return saveQueueList(updated);
}

export function addQueueEntry(
  entry: Omit<QueueEntry, 'id' | 'queueNumber' | 'status' | 'recallCount'>
): QueueEntry[] {
  const queue = getQueueList();
  const nextNumber = queue.length + 1;
  const queueNumber = `A${String(nextNumber).padStart(3, '0')}`;
  const newEntry: QueueEntry = {
    ...entry,
    id: `q-${Date.now()}`,
    queueNumber,
    status: 'waiting',
    recallCount: 0,
  };
  return saveQueueList([...queue, newEntry]);
}

export function deleteQueueEntry(queueId: string): QueueEntry[] {
  const updated = getQueueList().filter((item) => item.id !== queueId);
  return saveQueueList(updated);
}

// --- Research & Learning Analytics ---

export function getAnalyticsRecords(): AnalyticsRecord[] {
  const stored = safeParse<AnalyticsRecord[] | null>(
    localStorage.getItem(STORAGE_KEYS.ANALYTICS),
    null
  );
  if (!stored || stored.length === 0) {
    localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(INITIAL_ANALYTICS));
    return INITIAL_ANALYTICS;
  }
  return stored;
}

export function computeMeanAndSd(values: number[]): { mean: number; sd: number } {
  if (values.length === 0) return { mean: 0, sd: 0 };
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  if (values.length === 1) return { mean, sd: 0 };
  const variance =
    values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / (values.length - 1);
  return { mean, sd: Math.sqrt(variance) };
}

export function syncCurrentUserToAnalytics(
  profile: UserProfile,
  learning: UserLearningState
): void {
  const records = getAnalyticsRecords();
  const metrics = calculateProgressMetrics(learning, profile.personnelType);

  const record: AnalyticsRecord = {
    id: `user-${profile.anonymousId}`,
    anonymousId: profile.anonymousId,
    personnelType: profile.personnelType,
    batchCode: profile.batchCode,
    preTestScore: learning.preTestScore,
    postTestScore: learning.postTestScore,
    totalQuestions: learning.preTestTotal,
    completedStageIds: learning.completedStageIds,
    docsCompletionPct: metrics.docsPct,
    videosCompletionPct: metrics.videosPct,
    satisfactionRating: learning.satisfactionRating,
    updatedAt: new Date().toISOString(),
  };

  const existingIdx = records.findIndex((r) => r.anonymousId === profile.anonymousId);
  const nextRecords =
    existingIdx >= 0
      ? records.map((r, i) => (i === existingIdx ? record : r))
      : [record, ...records];

  localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(nextRecords));
  broadcast({ type: 'ANALYTICS_UPDATED' });
}

export function exportAnalyticsToCsv(): string {
  const records = getAnalyticsRecords();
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
    'Stage4_Passed',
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
      `"${r.batchCode.replace(/"/g, '""')}"`,
      r.preTestScore ?? '',
      r.postTestScore ?? '',
      r.totalQuestions,
      gain,
      r.completedStageIds.includes('stage-1') ? 1 : 0,
      r.completedStageIds.includes('stage-2') ? 1 : 0,
      r.completedStageIds.includes('stage-3') ? 1 : 0,
      r.completedStageIds.includes('stage-4') ? 1 : 0,
      r.docsCompletionPct,
      r.videosCompletionPct,
      r.satisfactionRating ?? '',
      r.updatedAt,
    ].join(',');
  });

  return '\uFEFF' + [headers.join(','), ...rows].join('\n');
}

// --- Full CMS Backup / Restore & Reset ---

export function exportFullCmsBackupJson(): string {
  const payload = {
    exportedAt: new Date().toISOString(),
    version: 2,
    settings: getAppSettings(),
    units: getUnits(),
    documents: getDocuments(),
    videos: getVideos(),
    guides: getSystemGuides(),
    faqs: getFaqs(),
    announcements: getAnnouncements(),
    queue: getQueueList(),
  };
  return JSON.stringify(payload, null, 2);
}

export function importFullCmsBackupJson(rawJson: string): { ok: boolean; error?: string } {
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'รูปแบบไฟล์ JSON ไม่ถูกต้อง' };
    }
    if (parsed.settings) saveAppSettings({ ...DEFAULT_APP_SETTINGS, ...parsed.settings });
    if (Array.isArray(parsed.units)) saveUnits(parsed.units);
    if (Array.isArray(parsed.documents)) {
      localStorage.setItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(parsed.documents));
      broadcast({ type: 'CMS_UPDATED', payload: { entity: 'documents' } });
    }
    if (Array.isArray(parsed.videos)) {
      localStorage.setItem(STORAGE_KEYS.VIDEOS, JSON.stringify(parsed.videos));
      broadcast({ type: 'CMS_UPDATED', payload: { entity: 'videos' } });
    }
    if (Array.isArray(parsed.guides)) {
      localStorage.setItem(STORAGE_KEYS.GUIDES, JSON.stringify(parsed.guides));
      broadcast({ type: 'CMS_UPDATED', payload: { entity: 'guides' } });
    }
    if (Array.isArray(parsed.faqs)) {
      localStorage.setItem(STORAGE_KEYS.FAQS, JSON.stringify(parsed.faqs));
      broadcast({ type: 'CMS_UPDATED', payload: { entity: 'faqs' } });
    }
    if (Array.isArray(parsed.announcements)) {
      localStorage.setItem(STORAGE_KEYS.ANNOUNCEMENTS, JSON.stringify(parsed.announcements));
      broadcast({ type: 'ANNOUNCEMENTS_UPDATED' });
    }
    if (Array.isArray(parsed.queue)) {
      saveQueueList(parsed.queue);
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'ไม่สามารถอ่านไฟล์ JSON ได้ กรุณาตรวจสอบความถูกต้องของไฟล์' };
  }
}

export function resetAllCmsToDefault(): void {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_APP_SETTINGS));
  localStorage.setItem(STORAGE_KEYS.UNITS, JSON.stringify(INITIAL_UNITS));
  localStorage.setItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(CHECKLIST_DOCUMENTS));
  localStorage.setItem(STORAGE_KEYS.VIDEOS, JSON.stringify(MICRO_LEARNING_VIDEOS));
  localStorage.setItem(STORAGE_KEYS.GUIDES, JSON.stringify(SYSTEM_GUIDES));
  localStorage.setItem(STORAGE_KEYS.FAQS, JSON.stringify(FAQ_ITEMS));
  localStorage.setItem(STORAGE_KEYS.ANNOUNCEMENTS, JSON.stringify(INITIAL_ANNOUNCEMENTS));
  localStorage.setItem(STORAGE_KEYS.QUEUE, JSON.stringify(INITIAL_QUEUE));
  broadcast({ type: 'UNITS_UPDATED' });
  broadcast({ type: 'QUEUE_UPDATED', payload: {} });
  broadcast({ type: 'ANNOUNCEMENTS_UPDATED' });
  broadcast({ type: 'CMS_UPDATED', payload: { entity: 'settings' } });
  broadcast({ type: 'CMS_UPDATED', payload: { entity: 'documents' } });
  broadcast({ type: 'CMS_UPDATED', payload: { entity: 'videos' } });
  broadcast({ type: 'CMS_UPDATED', payload: { entity: 'guides' } });
  broadcast({ type: 'CMS_UPDATED', payload: { entity: 'faqs' } });
}
