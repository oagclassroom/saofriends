export type PersonnelType = 'civil_servant' | 'employee';

export type FontSizePreference = 'sm' | 'md' | 'lg';

export type HousingStatus = 'available' | 'limited' | 'none';

export type QueueStatus = 'waiting' | 'calling' | 'completed';

export type MainTabId = 'home' | 'checklist' | 'units' | 'learn';

export type LearnSubTabId = 'quest' | 'minigame' | 'media' | 'faq';

export type AnnouncementPriority = 'urgent' | 'schedule' | 'general';

export interface UserProfile {
  anonymousId: string;
  personnelType: PersonnelType;
  batchCode: string;
  unitId: string;
  createdAt: string;
}

export interface DocumentItem {
  id: string;
  title: string;
  category: 'รายงานตัว' | 'ตรวจประวัติ' | 'สิทธิสวัสดิการ';
  copiesRequired: string;
  applicableTo: 'all' | PersonnelType;
  summary: string;
  preparationSteps: string[];
  sampleNote: string;
  commonMistake: string;
  driveUrl?: string;
  driveLabel?: string;
}

export interface UnitInfo {
  id: string;
  name: string;
  shortName: string;
  province: string;
  region: string;
  housingStatus: HousingStatus;
  housingDetails: string;
  rentAllowanceSummary: string;
  employeeHousingNote: string;
  coordinatorName: string;
  coordinatorRole: string;
  coordinatorPhone: string;
  mapsUrl: string;
  address: string;
}

export interface QueueEntry {
  id: string;
  queueNumber: string;
  fullName: string;
  personnelType: PersonnelType;
  batchCode: string;
  unitId: string;
  status: QueueStatus;
  calledAt?: string;
  recallCount: number;
}

export interface QuizQuestion {
  id: string;
  domain: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  referenceRule: string;
}

export interface QuestScenarioOption {
  id: string;
  label: string;
  isCorrect: boolean;
  feedback: string;
}

export interface QuestStage {
  id: string;
  stageNumber: number;
  title: string;
  subtitle: string;
  storyIntro: string;
  xpReward: number;
  badgeId: string;
  badgeTitle: string;
  summaryCards: {
    heading: string;
    points: string[];
  }[];
  scenario: {
    context: string;
    question: string;
    options: QuestScenarioOption[];
    referenceRule: string;
  };
}

export interface MicroLearningVideo {
  id: string;
  title: string;
  category: string;
  duration: string;
  youtubeId: string;
  videoUrl?: string;
  summary: string;
  keyTakeaways: string[];
  xpReward: number;
}

export interface SystemGuide {
  id: string;
  systemName: string;
  shortTag: string;
  overview: string;
  loginFormat: string;
  steps: string[];
  troubleshooting: string;
  supportContact: string;
}

export interface FaqItem {
  id: string;
  category: 'รายงานตัว' | 'บ้านพักและสิทธิประโยชน์' | 'ระบบสารสนเทศ' | 'ทดลองปฏิบัติงาน';
  question: string;
  answer: string;
  applicableTo: 'all' | PersonnelType;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  priority: AnnouncementPriority;
  notifyMobile: boolean;
  linkUrl?: string;
  createdAt: string;
}

export interface AppSettings {
  appName: string;
  welcomeHeadline: string;
  welcomeSubtitle: string;
  organizationCredit: string;
  defaultBatchCode: string;
  adminPin: string;
  enableMiniGames: boolean;
  enableMobileNotifications: boolean;
  enableTvSoundByDefault: boolean;
  tvFooterNotice: string;
}

export interface MiniGameDocCard {
  id: string;
  title: string;
  detail: string;
  isValid: boolean;
  explanation: string;
}

export interface MiniGameIntegrityCard {
  id: string;
  situation: string;
  isAllowed: boolean;
  explanation: string;
  ruleRef: string;
}

export interface UserLearningState {
  checkedDocIds: string[];
  watchedVideoIds: string[];
  completedStageIds: string[];
  completedMiniGameIds: string[];
  readAnnouncementIds: string[];
  preTestScore: number | null;
  preTestTotal: number;
  postTestScore: number | null;
  postTestTotal: number;
  satisfactionRating: number | null;
  satisfactionComment: string;
  updatedAt: string;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  criteria: string;
  xpBonus: number;
  pixelArtKey: 'docs' | 'stage1' | 'stage2' | 'stage3' | 'stage4' | 'media' | 'minigame' | 'graduate';
}

export interface AnalyticsRecord {
  id: string;
  anonymousId: string;
  personnelType: PersonnelType;
  batchCode: string;
  preTestScore: number | null;
  postTestScore: number | null;
  totalQuestions: number;
  completedStageIds: string[];
  docsCompletionPct: number;
  videosCompletionPct: number;
  satisfactionRating: number | null;
  updatedAt: string;
}

export type SyncMessage =
  | { type: 'QUEUE_UPDATED'; payload: { recalledQueueId?: string; calledQueueId?: string } }
  | { type: 'UNITS_UPDATED' }
  | { type: 'ANALYTICS_UPDATED' }
  | { type: 'CMS_UPDATED'; payload: { entity: 'documents' | 'videos' | 'guides' | 'faqs' | 'settings' } }
  | { type: 'ANNOUNCEMENT_POSTED'; payload: { announcement: AnnouncementItem } }
  | { type: 'ANNOUNCEMENTS_UPDATED' };
