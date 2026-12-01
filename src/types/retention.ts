export type RiskLevel = 'healthy' | 'monitor' | 'at-risk' | 'critical';

export type ActionType = 'personal-outreach' | 'support-intervention' | 'retention-offer' | 'automated-campaign' | 'executive-sponsor-call';

export interface SupportTicket {
  id: string;
  title: string;
  severity: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in-progress' | 'resolved';
  createdAt: string;
  assignedTo?: string;
}

export interface TimelineEvent {
  id: string;
  date: string;
  type: 'usage-drop' | 'ticket-created' | 'action-taken' | 'contract-change' | 'login' | 'billing';
  title: string;
  description: string;
  author?: string;
}

export interface RetentionActionRecord {
  id: string;
  actionType: ActionType;
  title: string;
  date: string;
  executedBy: string;
  outcome: 'saved' | 'pending' | 'in-progress' | 'churned' | 'no-response';
  notes: string;
  revenueImpact?: number;
}

export interface CustomerUsageMetrics {
  weeklyActiveUsers: number;
  wauChangePercent: number; // e.g. -64
  daysInactive: number;
  coreFeatureAdoptionPercent: number;
  licenseUtilizationPercent: number;
  monthlyLogins: number;
  previousMonthLogins: number;
}

export interface CustomerSubscription {
  planName: string;
  arr: number; // in USD or equivalent
  currency: string;
  billingCycle: 'monthly' | 'annual' | 'multi-year';
  status: 'active' | 'in-renewal' | 'past-due' | 'at-risk';
  renewalDate: string;
  startDate: string;
  seatsTotal: number;
  seatsAssigned: number;
}

export interface Customer {
  id: string;
  name: string;
  company: string;
  logoText: string;
  contactEmail: string;
  contactRole: string;
  industry: string;
  companySize: string;
  riskLevel: RiskLevel;
  churnProbability: number; // 0 to 100
  customerValue: number; // ARR
  revenueAtRisk: number;
  lastActivityDate: string;
  primaryRiskReasons: string[];
  aiSummary: string;
  recommendedAction: {
    type: ActionType;
    title: string;
    rationale: string;
    expectedImpact: string;
    successProbability: number; // e.g. 78%
  };
  usage: CustomerUsageMetrics;
  subscription: CustomerSubscription;
  supportTickets: SupportTicket[];
  timeline: TimelineEvent[];
  pastActions: RetentionActionRecord[];
  isArchived?: boolean;
}

export interface Campaign {
  id: string;
  name: string;
  segmentName: string;
  targetCount: number;
  actionType: ActionType;
  status: 'active' | 'completed' | 'draft';
  startDate: string;
  openRate: number;
  responseRate: number;
  savedRate: number;
  revenuePreserved: number;
}

export interface ExperimentVariant {
  id: string;
  name: string;
  type: string;
  customerCount: number;
  actionsExecuted: number;
  responseRate: number;
  retentionRate: number;
  revenueSaved: number;
  isControl?: boolean;
}

export interface Experiment {
  id: string;
  name: string;
  hypothesis: string;
  status: 'running' | 'completed' | 'concluded';
  targetAudience: string;
  startDate: string;
  endDate?: string;
  variants: ExperimentVariant[];
  winningVariantId?: string;
  conclusionTakeaway: string;
  cohort?: string;
  winner?: string;
  variantA?: ExperimentVariant;
  variantB?: ExperimentVariant;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  department?: string;
  avatar?: string;
  organizationId: string;
  organizationName: string;
  phone?: string;
  twoFactorEnabled?: boolean;
  joinedDate?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: 'CS Director' | 'Retention Manager' | 'Customer Success Manager' | 'Executive Sponsor' | 'Account Executive' | 'Admin';
  status: 'active' | 'invited' | 'pending';
  joinedDate: string;
  avatarText?: string;
}

export interface OrganizationProfile {
  id: string;
  name: string;
  slug: string;
  domain: string;
  industry: string;
  companySize: string;
  retentionGoal: string; // e.g. "115% NRR"
  targetNrrPercent: number; // e.g. 115
  currency: string;
  timezone: string;
  riskThresholdCritical: number;
  riskThresholdAtRisk: number;
  criticalRiskThreshold?: number;
  atRiskThreshold?: number;
  slaHoursCritical: number;
  autoAiAnalysis: boolean;
  slackAlertsEnabled: boolean;
  emailAlertsEnabled: boolean;
  planTier: 'starter' | 'growth' | 'enterprise';
  membersCount: number;
  createdAt: string;
  monitoredTriggers: string[];
  connectedIntegrationsCount: number;
  teamMembers: TeamMember[];
}

export interface OrganizationSettings {
  name: string;
  industry: string;
  companySize: string;
  retentionGoal: string;
  riskThresholdCritical: number; // e.g. 80%
  riskThresholdAtRisk: number; // e.g. 50%
  criticalRiskThreshold?: number;
  atRiskThreshold?: number;
  slaHoursCritical: number; // e.g. 24
  autoAiAnalysis: boolean;
  slackAlertsEnabled?: boolean;
  emailAlertsEnabled?: boolean;
  currency: string;
}

export interface IntegrationService {
  id: string;
  name: string;
  category: 'crm' | 'billing' | 'support' | 'analytics' | 'communication';
  description: string;
  status: 'connected' | 'syncing' | 'available';
  connected?: boolean;
  lastSync?: string;
  recordsSynced?: number;
  badge?: string;
}
