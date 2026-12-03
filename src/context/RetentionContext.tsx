import React, { createContext, useContext, useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Customer,
  IntegrationService,
  OrganizationSettings,
  ActionType,
  RetentionActionRecord,
  UserProfile,
  OrganizationProfile,
  TeamMember,
  RiskLevel,
} from '../types/retention';
import { DEFAULT_INTEGRATIONS_CATALOG } from '../data/integrationsCatalog';
import { clearDatasetForOrg, loadDatasetForOrg, saveDatasetForOrg } from '../utils/datasetStorage';
import {
  ChurnModelState,
  extractFeaturesFromInputs,
  predictChurnFromFeatures,
  predictCustomerChurn,
  trainChurnModelOnDataset,
} from '../utils/churnModel';
import { deriveRecommendedAction } from '../utils/recommendedAction';

const CHURN_MODEL_STORAGE_KEY = 'retainai_churn_model_v1';
const CHURN_MODEL_DELETED_MARKER = '__DELETED__';
const USERS_STORAGE_KEY = 'retainai_registered_users_v1';
const INTEGRATIONS_STORAGE_KEY = 'retainai_integrations_v1';

export type NavigationTab =
  | 'action-center'
  | 'customers'
  | 'customer-360'
  | 'risk-center'
  | 'ai-actions'
  | 'action-execution'
  | 'impact'
  | 'integrations'
  | 'settings';

export type RiskSubView = 'queue' | 'ml-model';
export type Customer360SubTab = 'overview' | 'usage-risk' | 'support-timeline' | 'past-actions';
export type ActiveModalType =
  | 'none'
  | 'onboarding'
  | 'add-customer'
  | 'edit-customer'
  | 'execution'
  | 'org-setup'
  | 'auth';

interface NavHistorySnapshot {
  retainai: true;
  tab: NavigationTab;
  customerId: string;
  riskSubView: RiskSubView;
  customer360SubTab: Customer360SubTab;
  modal: ActiveModalType;
  orgSetupStage: 'org' | 'csv';
  authMode: 'signin' | 'register' | 'forgot-password';
}

const VALID_TABS: NavigationTab[] = [
  'action-center',
  'customers',
  'customer-360',
  'risk-center',
  'ai-actions',
  'action-execution',
  'impact',
  'integrations',
  'settings',
];

const TAB_DISPLAY_LABELS: Record<NavigationTab, string> = {
  'action-center': 'Action Center',
  customers: 'Customers',
  'customer-360': 'Customer 360',
  'risk-center': 'Risk Center',
  'ai-actions': 'AI Next Best Action',
  'action-execution': 'Action Execution',
  impact: 'Impact Dashboard',
  integrations: 'Integrations',
  settings: 'Settings',
};

function buildHashFromSnapshot(snap: NavHistorySnapshot): string {
  const params = new URLSearchParams();
  params.set('view', snap.tab);
  if (snap.customerId && (snap.tab === 'customer-360' || snap.tab === 'ai-actions' || snap.tab === 'action-execution')) {
    params.set('customer', snap.customerId);
  }
  if (snap.tab === 'risk-center' && snap.riskSubView !== 'queue') {
    params.set('sub', snap.riskSubView);
  }
  if (snap.tab === 'customer-360' && snap.customer360SubTab !== 'overview') {
    params.set('sub', snap.customer360SubTab);
  }
  if (snap.modal !== 'none') {
    params.set('modal', snap.modal);
  }
  return `#${params.toString()}`;
}

function parseInitialHash(): {
  tab?: NavigationTab;
  customerId?: string;
  riskSubView?: RiskSubView;
  customer360SubTab?: Customer360SubTab;
} {
  try {
    const raw = window.location.hash.replace(/^#/, '');
    if (!raw) return {};
    const params = new URLSearchParams(raw);
    const view = params.get('view') as NavigationTab | null;
    const customer = params.get('customer') || undefined;
    const sub = params.get('sub');
    const result: {
      tab?: NavigationTab;
      customerId?: string;
      riskSubView?: RiskSubView;
      customer360SubTab?: Customer360SubTab;
    } = {};
    if (view && VALID_TABS.includes(view)) {
      result.tab = view;
    }
    if (customer) {
      result.customerId = customer;
    }
    if (view === 'risk-center' && (sub === 'queue' || sub === 'ml-model')) {
      result.riskSubView = sub;
    }
    if (
      view === 'customer-360' &&
      (sub === 'overview' || sub === 'usage-risk' || sub === 'support-timeline' || sub === 'past-actions')
    ) {
      result.customer360SubTab = sub;
    }
    return result;
  } catch {
    return {};
  }
}

export interface ToastAlert {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

export interface ExecutionModalState {
  isOpen: boolean;
  customer: Customer | null;
  initialActionType: ActionType;
}

export interface NewCustomerInput {
  name: string;
  company: string;
  contactEmail: string;
  contactRole?: string;
  industry: string;
  planName: string;
  arr: number;
  daysInactive: number;
  openTickets: number;
  wauChangePercent?: number;
  coreFeatureAdoptionPercent?: number;
  licenseUtilizationPercent?: number;
}

const EMPTY_USER: UserProfile = {
  id: '',
  name: '',
  email: '',
  role: 'Customer Success Lead',
  organizationId: '',
  organizationName: '',
};

const FALLBACK_ORGANIZATION: OrganizationProfile = {
  id: 'org-default',
  name: 'Workspace',
  slug: 'workspace',
  domain: '',
  industry: 'B2B SaaS & Cloud Infrastructure',
  companySize: '50-200 employees',
  retentionGoal: 'Reduce churn and protect recurring revenue',
  targetNrrPercent: 115,
  currency: '$',
  timezone: 'UTC',
  riskThresholdCritical: 80,
  riskThresholdAtRisk: 50,
  criticalRiskThreshold: 80,
  atRiskThreshold: 50,
  slaHoursCritical: 24,
  autoAiAnalysis: true,
  slackAlertsEnabled: false,
  emailAlertsEnabled: false,
  planTier: 'growth',
  membersCount: 1,
  createdAt: new Date().toISOString().split('T')[0],
  monitoredTriggers: [],
  connectedIntegrationsCount: 0,
  teamMembers: [],
};

export interface RetentionContextType {
  currentTab: NavigationTab;
  setCurrentTab: (tab: NavigationTab) => void;
  riskSubView: RiskSubView;
  setRiskSubView: (sub: RiskSubView) => void;
  customer360SubTab: Customer360SubTab;
  setCustomer360SubTab: (sub: Customer360SubTab) => void;
  orgSetupGateStage: 'org' | 'csv';
  setOrgSetupGateStage: (stage: 'org' | 'csv') => void;
  authGateMode: 'signin' | 'register' | 'forgot-password';
  setAuthGateMode: (mode: 'signin' | 'register' | 'forgot-password') => void;
  canGoBack: boolean;
  previousTabLabel: string | null;
  goBack: () => void;
  selectedCustomerId: string;
  setSelectedCustomerId: (id: string) => void;
  selectedCustomer: Customer | undefined;
  customers: Customer[];
  churnModel: ChurnModelState | null;
  retrainChurnModel: () => void;
  deleteChurnModel: () => void;
  deleteDataset: () => void;
  addCustomer: (input: NewCustomerInput) => Customer;
  deleteCustomer: (customerId: string) => void;
  isEditCustomerOpen: boolean;
  editingCustomer: Customer | null;
  openEditCustomer: (customer: Customer) => void;
  closeEditCustomer: () => void;
  updateCustomer: (customerId: string, input: NewCustomerInput) => void;
  customerToDelete: Customer | null;
  promptDeleteCustomer: (customer: Customer) => void;
  cancelDeleteCustomer: () => void;
  confirmDeleteCustomer: () => void;
  isAddCustomerOpen: boolean;
  openAddCustomer: () => void;
  closeAddCustomer: () => void;
  integrations: IntegrationService[];
  toggleIntegration: (id: string) => void;
  orgSettings: OrganizationSettings;
  setOrgSettings: React.Dispatch<React.SetStateAction<OrganizationSettings>>;
  updateOrgSettings: (settings: Partial<OrganizationSettings>) => void;

  // Step-by-step onboarding & flow state
  hasCompletedOrgSetup: boolean;
  setHasCompletedOrgSetup: (done: boolean) => void;
  reopenOrgSetupFlow: () => void;
  restartStepByStepFlow: () => void;

  // Execution modal & dedicated step
  executionModal: ExecutionModalState;
  openExecutionModal: (customer: Customer, actionType?: ActionType) => void;
  openExecutionStep: (customer: Customer, actionType?: ActionType) => void;
  closeExecutionModal: () => void;
  executeRetentionAction: (
    customerId: string,
    action: {
      actionType: ActionType;
      title: string;
      notes: string;
      outcome: 'saved' | 'in-progress' | 'pending';
      revenueSaved?: number;
    }
  ) => void;
  updateActionOutcome: (
    customerId: string,
    actionId: string,
    outcome: RetentionActionRecord['outcome']
  ) => void;

  // Onboarding / Import
  isOnboardingOpen: boolean;
  openOnboarding: () => void;
  closeOnboarding: () => void;
  importCustomers: (importedList: Customer[], replace?: boolean) => void;
  importCsvCustomers: (rows: any[], replace?: boolean) => void;

  // Auth & User Management
  isAuthenticated: boolean;
  currentUser: UserProfile & { organization?: string };
  isAuthModalOpen: boolean;
  authModalMode: 'signin' | 'register' | 'forgot-password';
  openAuthModal: (mode?: 'signin' | 'register' | 'forgot-password') => void;
  closeAuthModal: () => void;
  login: (email: string, password?: string) => boolean;
  register: (name: string, email: string, password?: string, companyName?: string) => void;
  logout: () => void;
  updateUserProfile: (updates: Partial<UserProfile>) => void;

  // Organization & Workspace Setup
  organizations: OrganizationProfile[];
  currentOrganization: OrganizationProfile;
  isOrgSetupOpen: boolean;
  orgSetupMode: 'create' | 'edit';
  openOrgSetup: (mode?: 'create' | 'edit') => void;
  closeOrgSetup: () => void;
  switchOrganization: (orgId: string) => void;
  saveOrganizationSetup: (
    setupData: Partial<OrganizationProfile>,
    andSwitch?: boolean,
    completeGate?: boolean
  ) => void;
  inviteTeamMember: (member: { name: string; email: string; role: TeamMember['role'] }) => void;
  removeTeamMember: (memberId: string) => void;

  // Notifications
  notifications: Array<{
    id: string;
    customerId?: string;
    title: string;
    time: string;
    unread: boolean;
    level: 'critical' | 'warning' | 'info';
  }>;
  markAllNotificationsRead: () => void;
  isNotificationsOpen: boolean;
  setIsNotificationsOpen: (open: boolean) => void;

  // Toasts
  toast: ToastAlert | null;
  showToast: (
    title: string,
    message: string,
    type?: 'success' | 'info' | 'warning' | 'error'
  ) => void;
  clearToast: () => void;

  // Quick navigation helpers
  viewCustomer360: (customerId: string) => void;
  viewAiActionsForCustomer: (customerId: string) => void;
}

const RetentionContext = createContext<RetentionContextType | undefined>(undefined);

export const RetentionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialHash = useMemo(() => parseInitialHash(), []);

  const [currentTab, setCurrentTabState] = useState<NavigationTab>(() => {
    if (initialHash.tab) return initialHash.tab;
    try {
      const saved = localStorage.getItem('retainai_active_tab_v1');
      if (saved === 'campaigns-experiments' || saved === 'campaigns' || saved === 'experiments') {
        return 'action-center';
      }
      if (saved && VALID_TABS.includes(saved as NavigationTab)) return saved as NavigationTab;
    } catch {
      // ignore
    }
    return 'action-center';
  });

  const [riskSubView, setRiskSubViewState] = useState<RiskSubView>(
    () => initialHash.riskSubView || 'queue'
  );
  const [customer360SubTab, setCustomer360SubTabState] = useState<Customer360SubTab>(
    () => initialHash.customer360SubTab || 'overview'
  );
  const [orgSetupGateStage, setOrgSetupGateStageState] = useState<'org' | 'csv'>('org');
  const [authGateMode, setAuthGateModeState] = useState<'signin' | 'register' | 'forgot-password'>('signin');

  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(
    () => initialHash.customerId || ''
  );
  const [customers, setCustomers] = useState<Customer[]>([]);

  const [churnModel, setChurnModel] = useState<ChurnModelState | null>(() => {
    try {
      const saved = localStorage.getItem(CHURN_MODEL_STORAGE_KEY);
      if (!saved || saved === CHURN_MODEL_DELETED_MARKER) return null;
      const parsed = JSON.parse(saved) as ChurnModelState;
      if (parsed && parsed.trainingSource === 'Trained on Workspace Dataset') {
        return parsed;
      }
    } catch {
      // ignore
    }
    return null;
  });

  const [integrations, setIntegrations] = useState<IntegrationService[]>(() => {
    try {
      const saved = localStorage.getItem(INTEGRATIONS_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as IntegrationService[];
    } catch {
      // ignore
    }
    return DEFAULT_INTEGRATIONS_CATALOG;
  });

  const [organizations, setOrganizations] = useState<OrganizationProfile[]>(() => {
    try {
      const saved = localStorage.getItem('retention_orgs');
      if (saved) {
        const parsed = JSON.parse(saved) as OrganizationProfile[];
        if (Array.isArray(parsed)) {
          return parsed.filter((o) => o.id !== 'org-acme' && o.id !== 'org-nova' && o.id !== 'org-datapulse');
        }
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [currentOrgId, setCurrentOrgId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('retention_active_org_id');
      if (saved && saved !== 'org-acme' && saved !== 'org-nova' && saved !== 'org-datapulse') {
        return saved;
      }
    } catch {
      // ignore
    }
    return '';
  });

  const currentOrganization =
    organizations.find((o) => o.id === currentOrgId) || organizations[0] || FALLBACK_ORGANIZATION;

  const [orgSettings, setOrgSettings] = useState<OrganizationSettings>(() => ({
    name: currentOrganization.name,
    industry: currentOrganization.industry,
    companySize: currentOrganization.companySize,
    retentionGoal: currentOrganization.retentionGoal,
    riskThresholdCritical: currentOrganization.riskThresholdCritical,
    riskThresholdAtRisk: currentOrganization.riskThresholdAtRisk,
    criticalRiskThreshold: currentOrganization.riskThresholdCritical,
    atRiskThreshold: currentOrganization.riskThresholdAtRisk,
    slaHoursCritical: currentOrganization.slaHoursCritical,
    autoAiAnalysis: currentOrganization.autoAiAnalysis,
    slackAlertsEnabled: currentOrganization.slackAlertsEnabled,
    emailAlertsEnabled: currentOrganization.emailAlertsEnabled,
    currency: currentOrganization.currency,
  }));

  useEffect(() => {
    setOrgSettings({
      name: currentOrganization.name,
      industry: currentOrganization.industry,
      companySize: currentOrganization.companySize,
      retentionGoal: currentOrganization.retentionGoal,
      riskThresholdCritical: currentOrganization.riskThresholdCritical,
      riskThresholdAtRisk: currentOrganization.riskThresholdAtRisk,
      criticalRiskThreshold: currentOrganization.riskThresholdCritical,
      atRiskThreshold: currentOrganization.riskThresholdAtRisk,
      slaHoursCritical: currentOrganization.slaHoursCritical,
      autoAiAnalysis: currentOrganization.autoAiAnalysis,
      slackAlertsEnabled: currentOrganization.slackAlertsEnabled,
      emailAlertsEnabled: currentOrganization.emailAlertsEnabled,
      currency: currentOrganization.currency,
    });
    if (currentOrganization.id && currentOrganization.id !== 'org-default') {
      try {
        localStorage.setItem('retention_active_org_id', currentOrganization.id);
      } catch {
        // ignore
      }
    }
  }, [currentOrganization]);

  useEffect(() => {
    try {
      localStorage.setItem('retention_orgs', JSON.stringify(organizations));
    } catch {
      // ignore
    }
  }, [organizations]);

  useEffect(() => {
    try {
      localStorage.setItem(INTEGRATIONS_STORAGE_KEY, JSON.stringify(integrations));
    } catch {
      // ignore
    }
  }, [integrations]);

  const [registeredUsers, setRegisteredUsers] = useState<UserProfile[]>(() => {
    try {
      const saved = localStorage.getItem(USERS_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as UserProfile[];
    } catch {
      // ignore
    }
    return [];
  });

  const [currentUser, setCurrentUser] = useState<UserProfile & { organization?: string }>(() => {
    try {
      const saved = localStorage.getItem('retention_current_user');
      if (saved) {
        const parsed = JSON.parse(saved) as UserProfile;
        if (parsed && parsed.email && parsed.id && !parsed.id.startsWith('user-elena')) {
          return { ...parsed, organization: parsed.organizationName };
        }
      }
    } catch {
      // ignore
    }
    return { ...EMPTY_USER, organization: '' };
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('retainai_step_auth_v2');
      const savedUser = localStorage.getItem('retention_current_user');
      if (saved === 'true' && savedUser) {
        const parsed = JSON.parse(savedUser) as UserProfile;
        return Boolean(parsed && parsed.email && !parsed.id?.startsWith('user-elena'));
      }
    } catch {
      // ignore
    }
    return false;
  });

  const [hasCompletedOrgSetup, setHasCompletedOrgSetup] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('retainai_step_org_setup_v2');
      if (saved !== null) return saved === 'true';
    } catch {
      // ignore
    }
    return false;
  });

  useEffect(() => {
    try {
      localStorage.setItem('retainai_step_auth_v2', String(isAuthenticated));
      localStorage.setItem('retainai_step_org_setup_v2', String(hasCompletedOrgSetup));
      localStorage.setItem('retention_current_user', JSON.stringify(currentUser));
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(registeredUsers));
      localStorage.setItem('retainai_active_tab_v1', currentTab);
      if (churnModel === null) {
        localStorage.setItem(CHURN_MODEL_STORAGE_KEY, CHURN_MODEL_DELETED_MARKER);
      } else {
        localStorage.setItem(CHURN_MODEL_STORAGE_KEY, JSON.stringify(churnModel));
      }
    } catch {
      // ignore
    }
  }, [isAuthenticated, hasCompletedOrgSetup, currentUser, registeredUsers, currentTab, churnModel]);

  // Hydrate persisted dataset for active organization on mount or org switch
  useEffect(() => {
    let active = true;
    const orgIdToLoad = currentOrgId || currentOrganization.id;
    if (!orgIdToLoad || orgIdToLoad === 'org-default') {
      setCustomers([]);
      setSelectedCustomerId('');
      return () => {
        active = false;
      };
    }

    loadDatasetForOrg(orgIdToLoad).then((savedDataset) => {
      if (!active) return;
      if (savedDataset && savedDataset.length > 0) {
        const currency = currentOrganization.currency || '$';
        const criticalCutoff = currentOrganization.riskThresholdCritical || 80;
        const atRiskCutoff = currentOrganization.riskThresholdAtRisk || 50;
        const enriched = savedDataset.map((c) => {
          const pred = predictCustomerChurn(c, churnModel, criticalCutoff, atRiskCutoff);
          const topDriver = pred.contributions.find(
            (item) => item.direction === 'increases-risk'
          )?.key;
          const openTickets =
            c.supportTickets?.filter((t) => t.status !== 'resolved').length ?? 0;
          return {
            ...c,
            recommendedAction: deriveRecommendedAction({
              name: c.name,
              company: c.company,
              planName: c.subscription?.planName || 'Growth',
              arr: c.customerValue,
              currency,
              daysInactive: c.usage?.daysInactive ?? 0,
              openTickets,
              wauChangePercent: c.usage?.wauChangePercent ?? 0,
              coreFeatureAdoptionPercent: c.usage?.coreFeatureAdoptionPercent ?? 60,
              licenseUtilizationPercent: c.usage?.licenseUtilizationPercent ?? 65,
              churnProbability: c.churnProbability,
              riskLevel: c.riskLevel,
              topDriver,
            }),
          };
        });
        setCustomers(enriched);
        setSelectedCustomerId((prev) =>
          enriched.some((c) => c.id === prev) ? prev : enriched[0].id
        );
      } else {
        setCustomers([]);
        setSelectedCustomerId('');
      }
    });
    return () => {
      active = false;
    };
  }, [currentOrgId, currentOrganization.id]);

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'register' | 'forgot-password'>('signin');

  const [isOrgSetupOpen, setIsOrgSetupOpen] = useState(false);
  const [orgSetupMode, setOrgSetupMode] = useState<'create' | 'edit'>('create');

  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
  const [isEditCustomerOpen, setIsEditCustomerOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);

  const [executionModal, setExecutionModal] = useState<ExecutionModalState>({
    isOpen: false,
    customer: null,
    initialActionType: 'personal-outreach',
  });

  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [toast, setToast] = useState<ToastAlert | null>(null);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);

  // Unified Browser History & In-App Back Stack
  const [navBackStack, setNavBackStack] = useState<NavHistorySnapshot[]>([]);

  const getCurrentActiveModal = (): ActiveModalType => {
    if (isOnboardingOpen) return 'onboarding';
    if (isAddCustomerOpen) return 'add-customer';
    if (isEditCustomerOpen) return 'edit-customer';
    if (executionModal.isOpen) return 'execution';
    if (isOrgSetupOpen) return 'org-setup';
    if (isAuthModalOpen) return 'auth';
    return 'none';
  };

  const currentSnapshotRef = useRef<NavHistorySnapshot>({
    retainai: true,
    tab: currentTab,
    customerId: selectedCustomerId,
    riskSubView,
    customer360SubTab,
    modal: 'none',
    orgSetupStage: orgSetupGateStage,
    authMode: authGateMode,
  });

  currentSnapshotRef.current = {
    retainai: true,
    tab: currentTab,
    customerId: selectedCustomerId,
    riskSubView,
    customer360SubTab,
    modal: getCurrentActiveModal(),
    orgSetupStage: orgSetupGateStage,
    authMode: authGateMode,
  };

  const lastPushedRef = useRef<NavHistorySnapshot>(currentSnapshotRef.current);

  const snapshotsEqual = (a: NavHistorySnapshot, b: NavHistorySnapshot) =>
    a.tab === b.tab &&
    a.customerId === b.customerId &&
    a.riskSubView === b.riskSubView &&
    a.customer360SubTab === b.customer360SubTab &&
    a.modal === b.modal &&
    a.orgSetupStage === b.orgSetupStage &&
    a.authMode === b.authMode;

  const pushHistorySnapshot = useCallback((partial: Partial<NavHistorySnapshot>) => {
    const prev = currentSnapshotRef.current;
    const next: NavHistorySnapshot = {
      ...prev,
      ...partial,
      retainai: true,
    };
    if (snapshotsEqual(prev, next) && snapshotsEqual(lastPushedRef.current, next)) {
      return;
    }
    try {
      window.history.pushState(next, '', buildHashFromSnapshot(next));
    } catch {
      // ignore if history API restricted
    }
    lastPushedRef.current = next;
    currentSnapshotRef.current = next;
    if (
      next.modal === 'none' &&
      (prev.tab !== next.tab ||
        prev.customerId !== next.customerId ||
        prev.riskSubView !== next.riskSubView ||
        prev.customer360SubTab !== next.customer360SubTab ||
        prev.orgSetupStage !== next.orgSetupStage ||
        prev.authMode !== next.authMode)
    ) {
      setNavBackStack((stack) => [...stack.slice(-29), { ...prev, modal: 'none' }]);
    }
  }, []);

  const replaceHistorySnapshot = useCallback((partial: Partial<NavHistorySnapshot>) => {
    const next: NavHistorySnapshot = {
      ...currentSnapshotRef.current,
      ...partial,
      retainai: true,
    };
    try {
      window.history.replaceState(next, '', buildHashFromSnapshot(next));
    } catch {
      // ignore
    }
    lastPushedRef.current = next;
    currentSnapshotRef.current = next;
  }, []);

  useEffect(() => {
    const initialSnap = currentSnapshotRef.current;
    try {
      window.history.replaceState(initialSnap, '', buildHashFromSnapshot(initialSnap));
    } catch {
      // ignore
    }
    lastPushedRef.current = initialSnap;

    const handlePopState = (event: PopStateEvent) => {
      const state = event.state as NavHistorySnapshot | null;
      if (!state || !state.retainai) {
        return;
      }

      setCurrentTabState(state.tab || 'action-center');
      if (state.customerId) {
        setSelectedCustomerId(state.customerId);
      }
      setRiskSubViewState(state.riskSubView || 'queue');
      setCustomer360SubTabState(state.customer360SubTab || 'overview');
      setOrgSetupGateStageState(state.orgSetupStage || 'org');
      setAuthGateModeState(state.authMode || 'signin');

      setIsOnboardingOpen(state.modal === 'onboarding');
      setIsAddCustomerOpen(state.modal === 'add-customer');
      setIsEditCustomerOpen(state.modal === 'edit-customer');
      setIsOrgSetupOpen(state.modal === 'org-setup');
      setIsAuthModalOpen(state.modal === 'auth');
      if (state.modal !== 'execution') {
        setExecutionModal((prev) => (prev.isOpen ? { ...prev, isOpen: false } : prev));
      }
      setIsNotificationsOpen(false);

      const wasModalOpen = currentSnapshotRef.current.modal !== 'none';
      lastPushedRef.current = state;
      currentSnapshotRef.current = state;
      if (!wasModalOpen) {
        setNavBackStack((stack) => (stack.length > 0 ? stack.slice(0, -1) : stack));
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const setCurrentTab = useCallback(
    (tab: NavigationTab) => {
      pushHistorySnapshot({
        tab,
        modal: 'none',
        ...(tab === 'customer-360' ? {} : { customer360SubTab: 'overview' }),
      });
      setCurrentTabState(tab);
      setIsNotificationsOpen(false);
    },
    [pushHistorySnapshot]
  );

  const setRiskSubView = useCallback(
    (sub: RiskSubView) => {
      pushHistorySnapshot({ tab: 'risk-center', riskSubView: sub, modal: 'none' });
      setRiskSubViewState(sub);
    },
    [pushHistorySnapshot]
  );

  const setCustomer360SubTab = useCallback(
    (sub: Customer360SubTab) => {
      pushHistorySnapshot({ tab: 'customer-360', customer360SubTab: sub, modal: 'none' });
      setCustomer360SubTabState(sub);
    },
    [pushHistorySnapshot]
  );

  const setOrgSetupGateStage = useCallback(
    (stage: 'org' | 'csv') => {
      pushHistorySnapshot({ orgSetupStage: stage, modal: 'none' });
      setOrgSetupGateStageState(stage);
    },
    [pushHistorySnapshot]
  );

  const setAuthGateMode = useCallback(
    (mode: 'signin' | 'register' | 'forgot-password') => {
      pushHistorySnapshot({ authMode: mode, modal: 'none' });
      setAuthGateModeState(mode);
    },
    [pushHistorySnapshot]
  );

  const goBack = useCallback(() => {
    if (navBackStack.length > 0) {
      const target = navBackStack[navBackStack.length - 1];
      if (window.history.state?.retainai) {
        window.history.back();
        return;
      }
      setCurrentTabState(target.tab);
      if (target.customerId) setSelectedCustomerId(target.customerId);
      setRiskSubViewState(target.riskSubView);
      setCustomer360SubTabState(target.customer360SubTab);
      setOrgSetupGateStageState(target.orgSetupStage);
      setAuthGateModeState(target.authMode);
      setNavBackStack((stack) => stack.slice(0, -1));
      return;
    }
    if (currentTab === 'customer-360') {
      setCurrentTab('customers');
    } else if (currentTab !== 'action-center') {
      setCurrentTab('action-center');
    }
  }, [navBackStack, currentTab, setCurrentTab]);

  const canGoBack = navBackStack.length > 0 || currentTab === 'customer-360';
  const previousTabLabel = useMemo(() => {
    if (navBackStack.length > 0) {
      const prev = navBackStack[navBackStack.length - 1];
      if (prev.tab === 'risk-center' && prev.riskSubView === 'ml-model') {
        return 'ML Churn Model';
      }
      return TAB_DISPLAY_LABELS[prev.tab] || 'Previous';
    }
    if (currentTab === 'customer-360') return 'Customers';
    return null;
  }, [navBackStack, currentTab]);

  const notifications = useMemo(() => {
    return customers
      .filter((c) => c.riskLevel === 'critical' || c.riskLevel === 'at-risk')
      .sort((a, b) => b.churnProbability - a.churnProbability)
      .slice(0, 6)
      .map((c) => {
        const id = `notif-${c.id}`;
        return {
          id,
          customerId: c.id,
          title: `${c.riskLevel === 'critical' ? 'Critical' : 'At-Risk'} Alert: ${c.name} (${c.company}) at ${c.churnProbability}% churn risk`,
          time: c.lastActivityDate || 'Active',
          unread: !readNotificationIds.includes(id),
          level: (c.riskLevel === 'critical' ? 'critical' : 'warning') as 'critical' | 'warning',
        };
      });
  }, [customers, readNotificationIds]);

  const showToast = (
    title: string,
    message: string,
    type: 'success' | 'info' | 'warning' | 'error' = 'success'
  ) => {
    setToast({ id: Date.now().toString(), title, message, type });
  };

  const clearToast = () => setToast(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId) || customers[0];

  const openExecutionModal = (customer: Customer, actionType?: ActionType) => {
    setSelectedCustomerId(customer.id);
    setExecutionModal({
      isOpen: true,
      customer,
      initialActionType: actionType || customer.recommendedAction.type,
    });
    pushHistorySnapshot({ customerId: customer.id, modal: 'execution' });
  };

  const openExecutionStep = (customer: Customer, actionType?: ActionType) => {
    setSelectedCustomerId(customer.id);
    setExecutionModal({
      isOpen: false,
      customer,
      initialActionType: actionType || customer.recommendedAction.type,
    });
    pushHistorySnapshot({
      tab: 'action-execution',
      customerId: customer.id,
      modal: 'none',
    });
    setCurrentTabState('action-execution');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeExecutionModal = () => {
    setExecutionModal({
      isOpen: false,
      customer: null,
      initialActionType: 'personal-outreach',
    });
    if (window.history.state?.modal === 'execution') {
      window.history.back();
    }
  };

  const executeRetentionAction = (
    customerId: string,
    action: {
      actionType: ActionType;
      title: string;
      notes: string;
      outcome: 'saved' | 'in-progress' | 'pending';
      revenueSaved?: number;
    }
  ) => {
    const actorName = currentUser.name || 'Account Owner';
    setCustomers((prev) => {
      const nextList: Customer[] = prev.map((c) => {
        if (c.id !== customerId) return c;

        const newPastAction = {
          id: `act-${Date.now()}`,
          actionType: action.actionType,
          title: action.title,
          date: 'Just now',
          executedBy: actorName,
          outcome: action.outcome,
          notes: action.notes,
          revenueImpact: action.revenueSaved,
        };

        const updatedRisk = Math.max(15, c.churnProbability - 35);
        const criticalCutoff = orgSettings.riskThresholdCritical || 80;
        const atRiskCutoff = orgSettings.riskThresholdAtRisk || 50;
        const updatedRiskLevel: RiskLevel =
          updatedRisk >= criticalCutoff
            ? 'critical'
            : updatedRisk >= atRiskCutoff
            ? 'at-risk'
            : updatedRisk >= 30
            ? 'monitor'
            : 'healthy';

        const newTimelineEvent = {
          id: `tl-${Date.now()}`,
          date: 'Today',
          type: 'action-taken' as const,
          title: `Intervention Executed: ${action.title}`,
          description: `${action.notes} (Executed by ${actorName})`,
          author: actorName,
        };

        const nextRecommendedAction = deriveRecommendedAction({
          name: c.name,
          company: c.company,
          planName: c.subscription?.planName || 'Growth',
          arr: c.customerValue,
          currency: orgSettings.currency || '$',
          daysInactive: c.usage?.daysInactive ?? 0,
          openTickets: c.supportTickets?.filter((t) => t.status !== 'resolved').length ?? 0,
          wauChangePercent: c.usage?.wauChangePercent ?? 0,
          coreFeatureAdoptionPercent: c.usage?.coreFeatureAdoptionPercent ?? 60,
          licenseUtilizationPercent: c.usage?.licenseUtilizationPercent ?? 65,
          churnProbability: updatedRisk,
          riskLevel: updatedRiskLevel,
        });

        return {
          ...c,
          churnProbability: updatedRisk,
          riskLevel: updatedRiskLevel,
          revenueAtRisk:
            updatedRiskLevel === 'healthy' ? 0 : Math.round(c.customerValue * (updatedRisk / 100)),
          recommendedAction: nextRecommendedAction,
          pastActions: [newPastAction, ...c.pastActions],
          timeline: [newTimelineEvent, ...c.timeline],
        };
      });
      void saveDatasetForOrg(currentOrganization.id, nextList);
      return nextList;
    });

    setExecutionModal({
      isOpen: false,
      customer: null,
      initialActionType: 'personal-outreach',
    });
    replaceHistorySnapshot({ modal: 'none' });
    showToast(
      'Intervention Logged',
      `Retention action executed for ${executionModal.customer?.company || 'customer'}. Customer risk profile updated.`,
      'success'
    );
  };

  const updateActionOutcome = (
    customerId: string,
    actionId: string,
    outcome: RetentionActionRecord['outcome']
  ) => {
    setCustomers((prev) => {
      const nextList: Customer[] = prev.map((c) => {
        if (c.id !== customerId) return c;
        const updatedActions = c.pastActions.map((act) => {
          if (act.id !== actionId) return act;
          return {
            ...act,
            outcome,
            revenueImpact:
              outcome === 'saved'
                ? act.revenueImpact && act.revenueImpact > 0
                  ? act.revenueImpact
                  : c.customerValue
                : outcome === 'churned'
                ? 0
                : act.revenueImpact,
          };
        });

        const nextProb =
          outcome === 'saved'
            ? Math.min(c.churnProbability, 18)
            : outcome === 'churned'
            ? Math.max(c.churnProbability, 92)
            : c.churnProbability;
        const nextLevel: Customer['riskLevel'] =
          outcome === 'saved' ? 'healthy' : outcome === 'churned' ? 'critical' : c.riskLevel;

        return {
          ...c,
          churnProbability: nextProb,
          riskLevel: nextLevel,
          revenueAtRisk: nextLevel === 'healthy' ? 0 : Math.round(c.customerValue * (nextProb / 100)),
          pastActions: updatedActions,
        };
      });
      void saveDatasetForOrg(currentOrganization.id, nextList);
      return nextList;
    });
    showToast('Outcome Updated', `Action marked as ${outcome}. Impact metrics refreshed.`, 'success');
  };

  const retrainChurnModel = () => {
    if (customers.length < 4) {
      showToast(
        'Dataset Too Small',
        'At least 4 customer accounts are required to train the Logistic Regression model.',
        'warning'
      );
      return;
    }

    const criticalCutoff = orgSettings.riskThresholdCritical || 80;
    const atRiskCutoff = orgSettings.riskThresholdAtRisk || 50;
    const trained = trainChurnModelOnDataset(customers, atRiskCutoff);
    if (!trained) return;

    setChurnModel(trained);

    setCustomers((prev) => {
      const currency = orgSettings.currency || '$';
      const rescored: Customer[] = prev.map((c) => {
        const prediction = predictCustomerChurn(c, trained, criticalCutoff, atRiskCutoff);
        const topDriver = prediction.contributions.find(
          (item) => item.direction === 'increases-risk'
        )?.key;
        const openTickets =
          c.supportTickets?.filter((t) => t.status !== 'resolved').length ?? 0;
        const updatedAction = deriveRecommendedAction({
          name: c.name,
          company: c.company,
          planName: c.subscription?.planName || 'Growth',
          arr: c.customerValue,
          currency,
          daysInactive: c.usage?.daysInactive ?? 0,
          openTickets,
          wauChangePercent: c.usage?.wauChangePercent ?? 0,
          coreFeatureAdoptionPercent: c.usage?.coreFeatureAdoptionPercent ?? 60,
          licenseUtilizationPercent: c.usage?.licenseUtilizationPercent ?? 65,
          churnProbability: prediction.probability,
          riskLevel: prediction.riskLevel,
          topDriver,
        });
        return {
          ...c,
          churnProbability: prediction.probability,
          riskLevel: prediction.riskLevel,
          revenueAtRisk:
            prediction.riskLevel === 'healthy'
              ? 0
              : Math.round(c.customerValue * (prediction.probability / 100)),
          recommendedAction: updatedAction,
        };
      });
      void saveDatasetForOrg(currentOrganization.id, rescored);
      return rescored;
    });

    showToast(
      'ML Model Trained',
      `Logistic Regression trained on ${trained.metrics.sampleCount.toLocaleString()} accounts (Accuracy: ${trained.metrics.accuracy}%, AUC: ${trained.metrics.rocAuc}).`,
      'success'
    );
  };

  const deleteChurnModel = () => {
    setChurnModel(null);
    showToast(
      'ML Model Deleted',
      'Trained churn prediction model removed. You can retrain a new model on your dataset anytime.',
      'info'
    );
  };

  const deleteDataset = () => {
    void clearDatasetForOrg(currentOrganization.id);
    setCustomers([]);
    setSelectedCustomerId('');
    setChurnModel(null);
    showToast(
      'Dataset Deleted',
      'All customer records have been cleared from this workspace.',
      'info'
    );
  };

  const addCustomer = (input: NewCustomerInput): Customer => {
    const criticalCutoff = orgSettings.riskThresholdCritical || 80;
    const atRiskCutoff = orgSettings.riskThresholdAtRisk || 50;
    const wauChangePercent =
      input.wauChangePercent ??
      (input.daysInactive > 14 ? -Math.min(72, Math.round(input.daysInactive * 1.4)) : 6);
    const coreFeatureAdoptionPercent =
      input.coreFeatureAdoptionPercent ?? Math.max(18, 88 - input.daysInactive);
    const licenseUtilizationPercent =
      input.licenseUtilizationPercent ?? Math.max(22, 90 - input.daysInactive);

    const features = extractFeaturesFromInputs({
      daysInactive: input.daysInactive,
      openTickets: input.openTickets,
      wauChangePercent,
      coreFeatureAdoptionPercent,
      licenseUtilizationPercent,
      arr: input.arr,
    });
    const prediction = predictChurnFromFeatures(features, churnModel, criticalCutoff, atRiskCutoff);
    const score = prediction.probability;
    const riskLevel = prediction.riskLevel;

    const drivers = prediction.contributions
      .filter((c) => c.direction === 'increases-risk')
      .slice(0, 2)
      .map((c) => `${c.label}: ${c.rawValue} (+${c.impactPercent}% weight)`);

    const reasons: string[] = [];
    if (input.daysInactive >= 14) {
      reasons.push(`Inactive for ${input.daysInactive} days across core workflows`);
    }
    if (input.openTickets > 0) {
      reasons.push(`${input.openTickets} open support ticket${input.openTickets > 1 ? 's' : ''}`);
    }
    if (reasons.length === 0 && drivers.length > 0 && score >= atRiskCutoff) {
      reasons.push(...drivers);
    }
    if (reasons.length === 0) {
      reasons.push(
        score >= atRiskCutoff
          ? 'Elevated churn risk signal detected from behavioral metrics'
          : 'Steady usage and healthy account engagement'
      );
    }

    const topDriver = prediction.contributions.find(
      (c) => c.direction === 'increases-risk'
    )?.key;

    const recommendedAction = deriveRecommendedAction({
      name: input.name.trim(),
      company: input.company.trim(),
      planName: input.planName || 'Growth',
      arr: input.arr,
      currency: orgSettings.currency || '$',
      daysInactive: input.daysInactive,
      openTickets: input.openTickets,
      wauChangePercent,
      coreFeatureAdoptionPercent,
      licenseUtilizationPercent,
      churnProbability: score,
      riskLevel,
      topDriver,
    });

    const initials =
      input.name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((s) => s[0].toUpperCase())
        .join('') || 'CU';

    const now = Date.now();
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);

    const newCustomer: Customer = {
      id: `cust-${now}`,
      name: input.name.trim(),
      company: input.company.trim(),
      logoText: initials,
      contactEmail: input.contactEmail.trim(),
      contactRole: input.contactRole?.trim() || 'Primary Contact',
      industry: input.industry || 'B2B SaaS',
      companySize: '50-200 employees',
      riskLevel,
      churnProbability: score,
      customerValue: input.arr,
      revenueAtRisk: riskLevel === 'healthy' ? 0 : Math.round(input.arr * (score / 100)),
      lastActivityDate: input.daysInactive === 0 ? 'Today' : `${input.daysInactive} days ago`,
      primaryRiskReasons: reasons,
      aiSummary: `${input.company} scored ${score}% churn risk with ${input.daysInactive} days inactive and ${input.openTickets} open tickets.`,
      recommendedAction,
      usage: {
        weeklyActiveUsers: Math.max(2, 24 - Math.floor(input.daysInactive / 2)),
        wauChangePercent,
        daysInactive: input.daysInactive,
        coreFeatureAdoptionPercent,
        licenseUtilizationPercent,
        monthlyLogins: Math.max(4, 95 - input.daysInactive * 2),
        previousMonthLogins: 92,
      },
      subscription: {
        planName: input.planName || 'Growth',
        arr: input.arr,
        currency: orgSettings.currency || '$',
        billingCycle: 'annual',
        status: riskLevel === 'critical' ? 'at-risk' : 'active',
        renewalDate: nextYear.toISOString().split('T')[0],
        startDate: new Date().toISOString().split('T')[0],
        seatsTotal: 25,
        seatsAssigned: Math.max(4, Math.round((licenseUtilizationPercent / 100) * 25)),
      },
      supportTickets: Array.from({ length: Math.min(input.openTickets, 3) }).map((_, tIdx) => ({
        id: `TKT-${(now % 10000) + tIdx}`,
        title: `Open support issue #${tIdx + 1}`,
        severity: riskLevel === 'critical' ? 'urgent' : 'medium',
        status: 'open',
        createdAt: `${Math.max(1, input.daysInactive - 1)} days ago`,
      })),
      timeline: [
        {
          id: `tl-${now}`,
          date: 'Today',
          type: 'contract-change',
          title: 'Customer Added',
          description: `Account ${input.company} added and scored at ${score}% churn risk.`,
        },
      ],
      pastActions: [],
    };

    setCustomers((prev) => {
      const nextList = [newCustomer, ...prev];
      void saveDatasetForOrg(currentOrganization.id, nextList);
      return nextList;
    });
    setSelectedCustomerId(newCustomer.id);
    setIsAddCustomerOpen(false);
    replaceHistorySnapshot({ modal: 'none', customerId: newCustomer.id });
    showToast(
      'Customer Added',
      `${newCustomer.name} (${newCustomer.company}) added with ${newCustomer.churnProbability}% churn risk.`,
      'success'
    );
    return newCustomer;
  };

  const deleteCustomer = (customerId: string) => {
    setCustomers((prev) => {
      const nextList = prev.filter((c) => c.id !== customerId);
      void saveDatasetForOrg(currentOrganization.id, nextList);
      if (selectedCustomerId === customerId) {
        setSelectedCustomerId(nextList[0]?.id || '');
      }
      return nextList;
    });
    showToast('Customer Removed', 'Customer record removed from workspace.', 'info');
  };

  const openEditCustomer = (customer: Customer) => {
    setEditingCustomer(customer);
    setIsEditCustomerOpen(true);
    pushHistorySnapshot({ modal: 'edit-customer' });
  };

  const closeEditCustomer = () => {
    setIsEditCustomerOpen(false);
    setEditingCustomer(null);
    if (window.history.state?.modal === 'edit-customer') {
      window.history.back();
    }
  };

  const updateCustomer = (customerId: string, input: NewCustomerInput) => {
    const criticalCutoff = orgSettings.riskThresholdCritical || 80;
    const atRiskCutoff = orgSettings.riskThresholdAtRisk || 50;
    const wauChangePercent =
      input.wauChangePercent ??
      (input.daysInactive > 14 ? -Math.min(72, Math.round(input.daysInactive * 1.4)) : 6);
    const coreFeatureAdoptionPercent =
      input.coreFeatureAdoptionPercent ?? Math.max(18, 88 - input.daysInactive);
    const licenseUtilizationPercent =
      input.licenseUtilizationPercent ?? Math.max(22, 90 - input.daysInactive);

    const features = extractFeaturesFromInputs({
      daysInactive: input.daysInactive,
      openTickets: input.openTickets,
      wauChangePercent,
      coreFeatureAdoptionPercent,
      licenseUtilizationPercent,
      arr: input.arr,
    });
    const prediction = predictChurnFromFeatures(features, churnModel, criticalCutoff, atRiskCutoff);
    const score = prediction.probability;
    const riskLevel = prediction.riskLevel;

    const drivers = prediction.contributions
      .filter((c) => c.direction === 'increases-risk')
      .slice(0, 2)
      .map((c) => `${c.label}: ${c.rawValue} (+${c.impactPercent}% weight)`);

    const reasons: string[] = [];
    if (input.daysInactive >= 14) {
      reasons.push(`Inactive for ${input.daysInactive} days across core workflows`);
    }
    if (input.openTickets > 0) {
      reasons.push(`${input.openTickets} open support ticket${input.openTickets > 1 ? 's' : ''}`);
    }
    if (reasons.length === 0 && drivers.length > 0 && score >= atRiskCutoff) {
      reasons.push(...drivers);
    }
    if (reasons.length === 0) {
      reasons.push(
        score >= atRiskCutoff
          ? 'Elevated churn risk signal detected from behavioral metrics'
          : 'Steady usage and healthy account engagement'
      );
    }

    const topDriver = prediction.contributions.find(
      (c) => c.direction === 'increases-risk'
    )?.key;

    const recommendedAction = deriveRecommendedAction({
      name: input.name.trim(),
      company: input.company.trim(),
      planName: input.planName || 'Growth',
      arr: input.arr,
      currency: orgSettings.currency || '$',
      daysInactive: input.daysInactive,
      openTickets: input.openTickets,
      wauChangePercent,
      coreFeatureAdoptionPercent,
      licenseUtilizationPercent,
      churnProbability: score,
      riskLevel,
      topDriver,
    });

    setCustomers((prev) => {
      const nextList = prev.map((c) => {
        if (c.id !== customerId) return c;
        return {
          ...c,
          name: input.name.trim(),
          company: input.company.trim(),
          contactEmail: input.contactEmail.trim(),
          industry: input.industry || c.industry,
          riskLevel,
          churnProbability: score,
          customerValue: input.arr,
          revenueAtRisk: riskLevel === 'healthy' ? 0 : Math.round(input.arr * (score / 100)),
          primaryRiskReasons: reasons,
          aiSummary: `${input.company} scored ${score}% churn risk with ${input.daysInactive} days inactive and ${input.openTickets} open tickets.`,
          recommendedAction,
          usage: {
            ...c.usage,
            daysInactive: input.daysInactive,
            wauChangePercent,
            coreFeatureAdoptionPercent,
            licenseUtilizationPercent,
          },
          subscription: {
            ...c.subscription,
            planName: input.planName || c.subscription.planName,
            arr: input.arr,
          },
        };
      });
      void saveDatasetForOrg(currentOrganization.id, nextList);
      return nextList;
    });

    setIsEditCustomerOpen(false);
    setEditingCustomer(null);
    replaceHistorySnapshot({ modal: 'none' });
    showToast('Customer Updated', `${input.name} (${input.company}) updated and re-scored.`, 'success');
  };

  const promptDeleteCustomer = (customer: Customer) => {
    setCustomerToDelete(customer);
  };

  const cancelDeleteCustomer = () => {
    setCustomerToDelete(null);
  };

  const confirmDeleteCustomer = () => {
    if (!customerToDelete) return;
    const cid = customerToDelete.id;
    setCustomers((prev) => {
      const nextList = prev.filter((c) => c.id !== cid);
      void saveDatasetForOrg(currentOrganization.id, nextList);
      if (selectedCustomerId === cid) {
        setSelectedCustomerId(nextList[0]?.id || '');
      }
      return nextList;
    });
    setCustomerToDelete(null);
    showToast('Customer Removed', 'Customer record removed from workspace.', 'info');
  };

  const viewCustomer360 = (customerId: string) => {
    setSelectedCustomerId(customerId);
    setCustomer360SubTabState('overview');
    pushHistorySnapshot({
      tab: 'customer-360',
      customerId,
      customer360SubTab: 'overview',
      modal: 'none',
    });
    setCurrentTabState('customer-360');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const viewAiActionsForCustomer = (customerId: string) => {
    setSelectedCustomerId(customerId);
    pushHistorySnapshot({
      tab: 'ai-actions',
      customerId,
      modal: 'none',
    });
    setCurrentTabState('ai-actions');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const maybeTrainAfterImport = (dataset: Customer[]) => {
    if (dataset.length < 4) return;
    const atRiskCutoff = orgSettings.riskThresholdAtRisk || 50;
    const trained = trainChurnModelOnDataset(dataset, atRiskCutoff);
    if (trained) {
      setChurnModel(trained);
    }
  };

  const importCustomers = (importedList: Customer[], replace = false) => {
    if (importedList.length > 0) {
      if (replace) {
        setCustomers(importedList);
        setSelectedCustomerId(importedList[0].id);
        void saveDatasetForOrg(currentOrganization.id, importedList);
        maybeTrainAfterImport(importedList);
      } else {
        setCustomers((prev) => {
          const nextList = [...importedList, ...prev];
          void saveDatasetForOrg(currentOrganization.id, nextList);
          maybeTrainAfterImport(nextList);
          return nextList;
        });
        setSelectedCustomerId(importedList[0].id);
      }
    }
    setIsOnboardingOpen(false);
    replaceHistorySnapshot({ modal: 'none' });
    showToast(
      'Customers Imported',
      `Successfully loaded and scored ${importedList.length.toLocaleString()} customer records.`,
      'success'
    );
  };

  const toggleIntegration = (id: string) => {
    setIntegrations((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const nextStatus = item.status === 'connected' ? 'available' : 'connected';
          return {
            ...item,
            status: nextStatus,
            connected: nextStatus === 'connected',
            lastSync: nextStatus === 'connected' ? 'Just now' : undefined,
          };
        }
        return item;
      })
    );
    showToast('Integration Updated', 'Connector status updated.', 'info');
  };

  const importCsvCustomers = (rows: any[], replace = false) => {
    const criticalCutoff = orgSettings.riskThresholdCritical || 80;
    const atRiskCutoff = orgSettings.riskThresholdAtRisk || 50;
    const newItems: Customer[] = rows.map((r, i) => {
      const arrNum =
        typeof r.arr === 'number'
          ? r.arr
          : parseInt(String(r.arr || '').replace(/[^0-9]/g, ''), 10) || 24000;
      const name = r.name || `Customer ${i + 1}`;
      const company = r.company || name;
      const daysInactive = r.daysInactive ?? 7;
      const openTickets = r.openTickets ?? 0;
      const features = extractFeaturesFromInputs({
        daysInactive,
        openTickets,
        wauChangePercent: daysInactive > 14 ? -28 : 4,
        coreFeatureAdoptionPercent: Math.max(20, 86 - daysInactive),
        licenseUtilizationPercent: Math.max(25, 88 - daysInactive),
        arr: arrNum,
      });
      const ml = predictChurnFromFeatures(features, churnModel, criticalCutoff, atRiskCutoff);
      const score = r.churnProbability ?? ml.probability;
      const riskLevel: RiskLevel =
        score >= criticalCutoff
          ? 'critical'
          : score >= atRiskCutoff
          ? 'at-risk'
          : score >= 30
          ? 'monitor'
          : 'healthy';
      const nextYear = new Date();
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      const wauChange = daysInactive > 14 ? -28 : 4;
      const featureAdoption = Math.max(20, 86 - daysInactive);
      const seatUtilization = Math.max(25, 88 - daysInactive);
      const topDriver = ml.contributions.find(
        (x) => x.direction === 'increases-risk'
      )?.key;
      const recommendedAction = deriveRecommendedAction({
        name,
        company,
        planName: r.planName || 'Growth',
        arr: arrNum,
        currency: orgSettings.currency || '$',
        daysInactive,
        openTickets,
        wauChangePercent: wauChange,
        coreFeatureAdoptionPercent: featureAdoption,
        licenseUtilizationPercent: seatUtilization,
        churnProbability: score,
        riskLevel,
        topDriver,
      });

      return {
        id: `cust-imported-${Date.now()}-${i}`,
        name,
        company,
        logoText: name.substring(0, 2).toUpperCase(),
        industry: r.industry || 'B2B Software',
        companySize: '50-250 employees',
        contactEmail: r.email || `contact@${company.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
        contactRole: 'Primary Contact',
        churnProbability: score,
        riskLevel,
        customerValue: arrNum,
        revenueAtRisk: riskLevel === 'healthy' ? 0 : Math.round(arrNum * (score / 100)),
        lastActivityDate: r.lastActive || `${daysInactive} days ago`,
        primaryRiskReasons: ml.contributions
          .filter((x) => x.direction === 'increases-risk')
          .slice(0, 2)
          .map((x) => `${x.label}: ${x.rawValue}`),
        aiSummary: `${company} scored ${score}% churn risk based on usage and ticket metrics.`,
        recommendedAction,
        usage: {
          weeklyActiveUsers: Math.max(2, 20 - Math.floor(daysInactive / 2)),
          wauChangePercent: daysInactive > 14 ? -28 : 4,
          monthlyLogins: Math.max(4, 90 - daysInactive * 2),
          previousMonthLogins: 90,
          coreFeatureAdoptionPercent: Math.max(20, 86 - daysInactive),
          licenseUtilizationPercent: Math.max(25, 88 - daysInactive),
          daysInactive,
        },
        subscription: {
          planName: r.planName || 'Growth',
          arr: arrNum,
          currency: orgSettings.currency || '$',
          billingCycle: 'annual' as const,
          renewalDate: nextYear.toISOString().split('T')[0],
          startDate: new Date().toISOString().split('T')[0],
          status: 'active' as const,
          seatsTotal: 25,
          seatsAssigned: 14,
        },
        supportTickets: [],
        timeline: [
          {
            id: `tl-imp-${Date.now()}-${i}`,
            date: 'Today',
            type: 'contract-change' as const,
            title: 'Imported via CSV',
            description: 'Customer record imported and scored.',
          },
        ],
        pastActions: [],
      };
    });

    if (replace && newItems.length > 0) {
      setCustomers(newItems);
      setSelectedCustomerId(newItems[0].id);
      void saveDatasetForOrg(currentOrganization.id, newItems);
      maybeTrainAfterImport(newItems);
    } else if (newItems.length > 0) {
      setCustomers((prev) => {
        const nextList = [...newItems, ...prev];
        void saveDatasetForOrg(currentOrganization.id, nextList);
        maybeTrainAfterImport(nextList);
        return nextList;
      });
      setSelectedCustomerId(newItems[0].id);
    }
  };

  const markAllNotificationsRead = () => {
    setReadNotificationIds(notifications.map((n) => n.id));
  };

  const openAuthModal = (mode: 'signin' | 'register' | 'forgot-password' = 'signin') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
    pushHistorySnapshot({ modal: 'auth' });
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    if (window.history.state?.modal === 'auth') {
      window.history.back();
    }
  };

  const login = (email: string, _password?: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const existingUser = registeredUsers.find((u) => u.email.toLowerCase() === cleanEmail);

    if (existingUser) {
      setCurrentUser({
        ...existingUser,
        organization: existingUser.organizationName,
      });
      const matchedOrg = organizations.find((o) => o.id === existingUser.organizationId) || organizations[0];
      if (matchedOrg) {
        setCurrentOrgId(matchedOrg.id);
      }
    } else {
      const localPart = cleanEmail.split('@')[0] || 'User';
      const formattedName =
        localPart
          .replace(/[._-]+/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase())
          .trim() || 'Workspace Owner';

      let targetOrg = organizations[0];
      if (!targetOrg) {
        const domainPart = cleanEmail.split('@')[1]?.split('.')[0] || 'Workspace';
        const orgName =
          domainPart.toLowerCase() === 'gmail' ||
          domainPart.toLowerCase() === 'outlook' ||
          domainPart.toLowerCase() === 'yahoo'
            ? `${formattedName}'s Workspace`
            : `${domainPart.charAt(0).toUpperCase() + domainPart.slice(1)} Workspace`;
        const newOrgId = `org-${Date.now()}`;
        targetOrg = {
          ...FALLBACK_ORGANIZATION,
          id: newOrgId,
          name: orgName,
          slug: orgName.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 24),
          domain: cleanEmail.split('@')[1] || '',
          createdAt: new Date().toISOString().split('T')[0],
          teamMembers: [
            {
              id: `tm-${Date.now()}`,
              name: formattedName,
              email: cleanEmail,
              role: 'CS Director',
              status: 'active',
              joinedDate: 'Today',
              avatarText: formattedName.substring(0, 2).toUpperCase(),
            },
          ],
        };
        setOrganizations((prev) => [targetOrg, ...prev]);
      }

      setCurrentOrgId(targetOrg.id);
      const newUser: UserProfile = {
        id: `user-${Date.now()}`,
        name: formattedName,
        email: cleanEmail,
        role: 'Customer Success Lead',
        department: 'Customer Success',
        organizationId: targetOrg.id,
        organizationName: targetOrg.name,
        avatar: formattedName.substring(0, 2).toUpperCase(),
        joinedDate: 'Today',
        twoFactorEnabled: false,
      };
      setCurrentUser({ ...newUser, organization: targetOrg.name });
      setRegisteredUsers((prev) => [newUser, ...prev]);
    }

    setIsAuthenticated(true);
    setHasCompletedOrgSetup(true);
    setCurrentTabState('action-center');
    setIsAuthModalOpen(false);
    setNavBackStack([]);
    replaceHistorySnapshot({ tab: 'action-center', modal: 'none' });
    showToast('Signed in successfully', `Welcome back, ${cleanEmail}.`, 'success');
    return true;
  };

  const register = (name: string, email: string, _password?: string, companyName?: string) => {
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const orgName = companyName?.trim() || `${cleanName}'s Organization`;
    const newOrgId = `org-${Date.now()}`;
    const newOrgSlug = orgName.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 24);

    const newOrg: OrganizationProfile = {
      id: newOrgId,
      name: orgName,
      slug: newOrgSlug,
      domain: cleanEmail.split('@')[1] || '',
      industry: 'B2B SaaS & Cloud Infrastructure',
      companySize: '50-200 employees',
      retentionGoal: 'Reduce churn and protect recurring revenue',
      targetNrrPercent: 115,
      currency: '$',
      timezone: 'UTC',
      riskThresholdCritical: 80,
      riskThresholdAtRisk: 50,
      criticalRiskThreshold: 80,
      atRiskThreshold: 50,
      slaHoursCritical: 24,
      autoAiAnalysis: true,
      slackAlertsEnabled: false,
      emailAlertsEnabled: false,
      planTier: 'growth',
      membersCount: 1,
      createdAt: new Date().toISOString().split('T')[0],
      monitoredTriggers: [],
      connectedIntegrationsCount: 0,
      teamMembers: [
        {
          id: `tm-${Date.now()}`,
          name: cleanName,
          email: cleanEmail,
          role: 'CS Director',
          status: 'active',
          joinedDate: 'Today',
          avatarText: cleanName.substring(0, 2).toUpperCase(),
        },
      ],
    };

    const newUser: UserProfile = {
      id: `user-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      role: 'Customer Success Lead',
      department: 'Customer Success',
      organizationId: newOrgId,
      organizationName: orgName,
      avatar: cleanName.substring(0, 2).toUpperCase(),
      joinedDate: 'Today',
      twoFactorEnabled: false,
    };

    setOrganizations((prev) => [newOrg, ...prev]);
    setCurrentOrgId(newOrgId);
    setRegisteredUsers((prev) => [newUser, ...prev.filter((u) => u.email.toLowerCase() !== cleanEmail.toLowerCase())]);
    setCurrentUser({ ...newUser, organization: orgName });
    setCustomers([]);
    setSelectedCustomerId('');
    setChurnModel(null);
    setIsAuthenticated(true);
    setHasCompletedOrgSetup(false);
    setOrgSetupGateStageState('org');
    setIsAuthModalOpen(false);
    setOrgSetupMode('edit');
    setNavBackStack([]);
    replaceHistorySnapshot({ tab: 'action-center', orgSetupStage: 'org', modal: 'none' });

    showToast('Account Created', `Workspace initialized for ${orgName}.`, 'success');
  };

  const logout = () => {
    setIsAuthenticated(false);
    setHasCompletedOrgSetup(false);
    setCurrentTabState('action-center');
    setAuthGateModeState('signin');
    setNavBackStack([]);
    replaceHistorySnapshot({ tab: 'action-center', authMode: 'signin', modal: 'none' });
    showToast('Signed Out', 'You have been signed out of your workspace.', 'info');
  };

  const reopenOrgSetupFlow = () => {
    setOrgSetupMode('edit');
    setOrgSetupGateStageState('org');
    setHasCompletedOrgSetup(false);
  };

  const restartStepByStepFlow = () => {
    setIsAuthenticated(false);
    setHasCompletedOrgSetup(false);
    setCurrentTabState('action-center');
    setNavBackStack([]);
  };

  const updateUserProfile = (updates: Partial<UserProfile>) => {
    setCurrentUser((prev) => {
      const updated = { ...prev, ...updates };
      if (updates.organizationName) {
        updated.organization = updates.organizationName;
      }
      return updated;
    });
    showToast('Profile Updated', 'Your profile details have been saved.', 'success');
  };

  const openOrgSetup = (mode: 'create' | 'edit' = 'create') => {
    setOrgSetupMode(mode);
    setIsOrgSetupOpen(true);
    pushHistorySnapshot({ modal: 'org-setup' });
  };

  const closeOrgSetup = () => {
    setIsOrgSetupOpen(false);
    if (window.history.state?.modal === 'org-setup') {
      window.history.back();
    }
  };

  const switchOrganization = (orgId: string) => {
    const targetOrg = organizations.find((o) => o.id === orgId);
    if (targetOrg) {
      setCurrentOrgId(targetOrg.id);
      setCurrentUser((prev) => ({
        ...prev,
        organizationId: targetOrg.id,
        organizationName: targetOrg.name,
        organization: targetOrg.name,
      }));
      showToast('Workspace Switched', `Active workspace set to ${targetOrg.name}`, 'info');
    }
  };

  const saveOrganizationSetup = (
    setupData: Partial<OrganizationProfile>,
    andSwitch = true,
    completeGate = true
  ) => {
    if (orgSetupMode === 'create' || !setupData.id || setupData.id === 'org-default') {
      const newId = `org-${Date.now()}`;
      const newSlug = (setupData.name || 'Workspace')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .slice(0, 24);

      const createdOrg: OrganizationProfile = {
        ...FALLBACK_ORGANIZATION,
        id: newId,
        name: setupData.name || 'New Organization',
        slug: setupData.slug || newSlug,
        domain: setupData.domain || '',
        industry: setupData.industry || 'B2B SaaS',
        companySize: setupData.companySize || '50-200 employees',
        retentionGoal: setupData.retentionGoal || 'Reduce churn and protect recurring revenue',
        targetNrrPercent: setupData.targetNrrPercent || 115,
        currency: setupData.currency || '$',
        riskThresholdCritical: setupData.riskThresholdCritical || 80,
        riskThresholdAtRisk: setupData.riskThresholdAtRisk || 50,
        criticalRiskThreshold: setupData.riskThresholdCritical || 80,
        atRiskThreshold: setupData.riskThresholdAtRisk || 50,
        membersCount: setupData.teamMembers?.length || 1,
        createdAt: new Date().toISOString().split('T')[0],
        teamMembers: setupData.teamMembers || (currentUser.email ? [
          {
            id: `tm-${Date.now()}`,
            name: currentUser.name,
            email: currentUser.email,
            role: 'CS Director',
            status: 'active',
            joinedDate: 'Today',
            avatarText: currentUser.avatar || 'OW',
          },
        ] : []),
      };

      setOrganizations((prev) => [createdOrg, ...prev]);
      if (andSwitch) {
        setCurrentOrgId(createdOrg.id);
        setCurrentUser((prev) => ({
          ...prev,
          organizationId: createdOrg.id,
          organizationName: createdOrg.name,
          organization: createdOrg.name,
        }));
      }
      showToast('Organization Created', `${createdOrg.name} has been configured.`, 'success');
    } else {
      const targetId = setupData.id || currentOrganization.id;
      setOrganizations((prev) =>
        prev.map((org) => {
          if (org.id === targetId) {
            const updated = { ...org, ...setupData };
            if (setupData.riskThresholdCritical !== undefined) {
              updated.criticalRiskThreshold = setupData.riskThresholdCritical;
            }
            if (setupData.riskThresholdAtRisk !== undefined) {
              updated.atRiskThreshold = setupData.riskThresholdAtRisk;
            }
            return updated;
          }
          return org;
        })
      );
      if (targetId === currentOrgId) {
        setCurrentUser((prev) => ({
          ...prev,
          organizationName: setupData.name || prev.organizationName,
          organization: setupData.name || prev.organization,
        }));
      }
      showToast('Organization Updated', 'Workspace settings saved.', 'success');
    }

    setIsOrgSetupOpen(false);
    replaceHistorySnapshot({ modal: 'none' });
    if (completeGate && !hasCompletedOrgSetup) {
      setHasCompletedOrgSetup(true);
      setCurrentTabState('action-center');
      setNavBackStack([]);
      replaceHistorySnapshot({ tab: 'action-center', modal: 'none' });
    }
  };

  const inviteTeamMember = (member: { name: string; email: string; role: TeamMember['role'] }) => {
    const newMember: TeamMember = {
      id: `tm-${Date.now()}`,
      name: member.name,
      email: member.email,
      role: member.role,
      status: 'invited',
      joinedDate: 'Just now',
      avatarText: member.name.substring(0, 2).toUpperCase(),
    };

    setOrganizations((prev) =>
      prev.map((org) => {
        if (org.id === currentOrganization.id) {
          const updatedMembers = [...(org.teamMembers || []), newMember];
          return {
            ...org,
            teamMembers: updatedMembers,
            membersCount: updatedMembers.length,
          };
        }
        return org;
      })
    );

    showToast('Invitation Sent', `Invitation recorded for ${member.email}.`, 'success');
  };

  const removeTeamMember = (memberId: string) => {
    setOrganizations((prev) =>
      prev.map((org) => {
        if (org.id === currentOrganization.id) {
          const updatedMembers = (org.teamMembers || []).filter((m) => m.id !== memberId);
          return {
            ...org,
            teamMembers: updatedMembers,
            membersCount: updatedMembers.length,
          };
        }
        return org;
      })
    );
    showToast('Team Member Removed', 'Access removed.', 'info');
  };

  const updateOrgSettings = (newSettings: Partial<OrganizationSettings>) => {
    const nextCritical =
      newSettings.riskThresholdCritical ??
      newSettings.criticalRiskThreshold ??
      orgSettings.riskThresholdCritical ??
      80;
    const nextAtRisk =
      newSettings.riskThresholdAtRisk ??
      newSettings.atRiskThreshold ??
      orgSettings.riskThresholdAtRisk ??
      50;

    setOrgSettings((prev) => ({ ...prev, ...newSettings }));
    setOrganizations((prev) =>
      prev.map((org) => {
        if (org.id === currentOrganization.id) {
          return {
            ...org,
            name: newSettings.name ?? org.name,
            industry: newSettings.industry ?? org.industry,
            currency: newSettings.currency ?? org.currency,
            riskThresholdCritical: nextCritical,
            riskThresholdAtRisk: nextAtRisk,
            criticalRiskThreshold: nextCritical,
            atRiskThreshold: nextAtRisk,
            slackAlertsEnabled: newSettings.slackAlertsEnabled ?? org.slackAlertsEnabled,
            emailAlertsEnabled: newSettings.emailAlertsEnabled ?? org.emailAlertsEnabled,
          };
        }
        return org;
      })
    );

    if (
      (newSettings.riskThresholdCritical !== undefined ||
        newSettings.riskThresholdAtRisk !== undefined ||
        newSettings.criticalRiskThreshold !== undefined ||
        newSettings.atRiskThreshold !== undefined) &&
      customers.length > 0
    ) {
      const nextCurrency = newSettings.currency ?? orgSettings.currency ?? '$';
      setCustomers((prev) => {
        const reclassified = prev.map((c) => {
          const prob = c.churnProbability;
          const riskLevel: Customer['riskLevel'] =
            prob >= nextCritical
              ? 'critical'
              : prob >= nextAtRisk
              ? 'at-risk'
              : prob >= 30
              ? 'monitor'
              : 'healthy';
          const openTickets =
            c.supportTickets?.filter((t) => t.status !== 'resolved').length ?? 0;
          const updatedAction = deriveRecommendedAction({
            name: c.name,
            company: c.company,
            planName: c.subscription?.planName || 'Growth',
            arr: c.customerValue,
            currency: nextCurrency,
            daysInactive: c.usage?.daysInactive ?? 0,
            openTickets,
            wauChangePercent: c.usage?.wauChangePercent ?? 0,
            coreFeatureAdoptionPercent: c.usage?.coreFeatureAdoptionPercent ?? 60,
            licenseUtilizationPercent: c.usage?.licenseUtilizationPercent ?? 65,
            churnProbability: prob,
            riskLevel,
          });
          return {
            ...c,
            riskLevel,
            revenueAtRisk:
              riskLevel === 'healthy' ? 0 : Math.round(c.customerValue * (prob / 100)),
            recommendedAction: updatedAction,
          };
        });
        void saveDatasetForOrg(currentOrganization.id, reclassified);
        return reclassified;
      });
    }

    showToast('Settings Updated', 'Workspace settings saved successfully.', 'success');
  };

  return (
    <RetentionContext.Provider
      value={{
        currentTab,
        setCurrentTab,
        riskSubView,
        setRiskSubView,
        customer360SubTab,
        setCustomer360SubTab,
        orgSetupGateStage,
        setOrgSetupGateStage,
        authGateMode,
        setAuthGateMode,
        canGoBack,
        previousTabLabel,
        goBack,
        selectedCustomerId,
        setSelectedCustomerId,
        selectedCustomer,
        customers,
        churnModel,
        retrainChurnModel,
        deleteChurnModel,
        deleteDataset,
        addCustomer,
        deleteCustomer,
        isEditCustomerOpen,
        editingCustomer,
        openEditCustomer,
        closeEditCustomer,
        updateCustomer,
        customerToDelete,
        promptDeleteCustomer,
        cancelDeleteCustomer,
        confirmDeleteCustomer,
        isAddCustomerOpen,
        openAddCustomer: () => {
          setIsAddCustomerOpen(true);
          pushHistorySnapshot({ modal: 'add-customer' });
        },
        closeAddCustomer: () => {
          setIsAddCustomerOpen(false);
          if (window.history.state?.modal === 'add-customer') {
            window.history.back();
          }
        },
        integrations,
        toggleIntegration,
        orgSettings,
        setOrgSettings,
        updateOrgSettings,
        hasCompletedOrgSetup,
        setHasCompletedOrgSetup,
        reopenOrgSetupFlow,
        restartStepByStepFlow,
        executionModal,
        openExecutionModal,
        openExecutionStep,
        closeExecutionModal,
        executeRetentionAction,
        updateActionOutcome,
        isOnboardingOpen,
        openOnboarding: () => {
          setIsOnboardingOpen(true);
          pushHistorySnapshot({ modal: 'onboarding' });
        },
        closeOnboarding: () => {
          setIsOnboardingOpen(false);
          if (window.history.state?.modal === 'onboarding') {
            window.history.back();
          }
        },
        importCustomers,
        importCsvCustomers,
        isAuthenticated,
        currentUser,
        isAuthModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        login,
        register,
        logout,
        updateUserProfile,
        organizations,
        currentOrganization,
        isOrgSetupOpen,
        orgSetupMode,
        openOrgSetup,
        closeOrgSetup,
        switchOrganization,
        saveOrganizationSetup,
        inviteTeamMember,
        removeTeamMember,
        notifications,
        markAllNotificationsRead,
        isNotificationsOpen,
        setIsNotificationsOpen,
        toast,
        showToast,
        clearToast,
        viewCustomer360,
        viewAiActionsForCustomer,
      }}
    >
      {children}
    </RetentionContext.Provider>
  );
};

export const useRetention = () => {
  const context = useContext(RetentionContext);
  if (!context) {
    throw new Error('useRetention must be used within a RetentionProvider');
  }
  return context;
};
