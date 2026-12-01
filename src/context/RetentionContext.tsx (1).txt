import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  Customer,
  Campaign,
  Experiment,
  IntegrationService,
  OrganizationSettings,
  ActionType,
  UserProfile,
  OrganizationProfile,
  TeamMember,
} from '../types/retention';
import {
  INITIAL_CUSTOMERS,
  INITIAL_CAMPAIGNS,
  INITIAL_EXPERIMENTS,
  INITIAL_INTEGRATIONS,
  INITIAL_ORG_SETTINGS,
  INITIAL_DEMO_USERS,
  INITIAL_ORGANIZATIONS,
} from '../data/mockData';

export type NavigationTab =
  | 'action-center'
  | 'customers'
  | 'customer-360'
  | 'risk-center'
  | 'ai-actions'
  | 'campaigns'
  | 'experiments'
  | 'impact'
  | 'integrations'
  | 'settings';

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

export interface RetentionContextType {
  currentTab: NavigationTab;
  setCurrentTab: (tab: NavigationTab) => void;
  selectedCustomerId: string;
  setSelectedCustomerId: (id: string) => void;
  selectedCustomer: Customer | undefined;
  customers: Customer[];
  campaigns: Campaign[];
  experiments: Experiment[];
  integrations: IntegrationService[];
  toggleIntegration: (id: string) => void;
  orgSettings: OrganizationSettings;
  setOrgSettings: React.Dispatch<React.SetStateAction<OrganizationSettings>>;
  updateOrgSettings: (settings: Partial<OrganizationSettings>) => void;
  
  // Execution modal
  executionModal: ExecutionModalState;
  openExecutionModal: (customer: Customer, actionType?: ActionType) => void;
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

  // Onboarding / Import
  isOnboardingOpen: boolean;
  openOnboarding: () => void;
  closeOnboarding: () => void;
  importCustomers: (importedList: Customer[]) => void;
  importCsvCustomers: (rows: any[]) => void;

  // Auth & User Management
  isAuthenticated: boolean;
  currentUser: UserProfile & { organization?: string };
  demoUsers: UserProfile[];
  isAuthModalOpen: boolean;
  authModalMode: 'signin' | 'register' | 'personas' | 'forgot-password';
  openAuthModal: (mode?: 'signin' | 'register' | 'personas' | 'forgot-password') => void;
  closeAuthModal: () => void;
  login: (email: string, password?: string) => boolean;
  register: (name: string, email: string, password?: string, companyName?: string) => void;
  logout: () => void;
  switchDemoUser: (userId: string) => void;
  updateUserProfile: (updates: Partial<UserProfile>) => void;

  // Organization & Workspace Setup
  organizations: OrganizationProfile[];
  currentOrganization: OrganizationProfile;
  isOrgSetupOpen: boolean;
  orgSetupMode: 'create' | 'edit';
  openOrgSetup: (mode?: 'create' | 'edit') => void;
  closeOrgSetup: () => void;
  switchOrganization: (orgId: string) => void;
  saveOrganizationSetup: (setupData: Partial<OrganizationProfile>, andSwitch?: boolean) => void;
  inviteTeamMember: (member: { name: string; email: string; role: TeamMember['role'] }) => void;
  removeTeamMember: (memberId: string) => void;

  // Notifications
  notifications: Array<{ id: string; customerId?: string; title: string; time: string; unread: boolean; level: 'critical' | 'warning' | 'info' }>;
  markAllNotificationsRead: () => void;
  isNotificationsOpen: boolean;
  setIsNotificationsOpen: (open: boolean) => void;

  // Toasts
  toast: ToastAlert | null;
  showToast: (title: string, message: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  clearToast: () => void;

  // Quick navigation helpers
  viewCustomer360: (customerId: string) => void;
  viewAiActionsForCustomer: (customerId: string) => void;
}

const RetentionContext = createContext<RetentionContextType | undefined>(undefined);

export const RetentionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentTab, setCurrentTab] = useState<NavigationTab>('action-center');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('cust-01');
  const [customers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [campaigns, setCampaigns] = useState<Campaign[]>(INITIAL_CAMPAIGNS);
  const [experiments] = useState<Experiment[]>(INITIAL_EXPERIMENTS);
  const [integrations, setIntegrations] = useState<IntegrationService[]>(INITIAL_INTEGRATIONS);
  // Organizations
  const [organizations, setOrganizations] = useState<OrganizationProfile[]>(() => {
    try {
      const saved = localStorage.getItem('retention_orgs');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      // ignore
    }
    return INITIAL_ORGANIZATIONS;
  });

  const [currentOrgId, setCurrentOrgId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('retention_active_org_id');
      if (saved) return saved;
    } catch (e) {
      // ignore
    }
    return 'org-acme';
  });

  const currentOrganization = organizations.find((o) => o.id === currentOrgId) || organizations[0];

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

  // Sync orgSettings when current organization changes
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
    try {
      localStorage.setItem('retention_active_org_id', currentOrganization.id);
    } catch (e) {
      // ignore
    }
  }, [currentOrganization]);

  // Save organizations to local storage
  useEffect(() => {
    try {
      localStorage.setItem('retention_orgs', JSON.stringify(organizations));
    } catch (e) {
      // ignore
    }
  }, [organizations]);

  // Auth State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('retention_auth_status');
      if (saved !== null) return saved === 'true';
    } catch (e) {
      // ignore
    }
    return true;
  });

  const [demoUsers, setDemoUsers] = useState<UserProfile[]>(INITIAL_DEMO_USERS);

  const [currentUser, setCurrentUser] = useState<UserProfile & { organization?: string }>(() => {
    try {
      const saved = localStorage.getItem('retention_current_user');
      if (saved) {
        const parsed = JSON.parse(saved);
        return { ...parsed, organization: parsed.organizationName };
      }
    } catch (e) {
      // ignore
    }
    const defaultUser = INITIAL_DEMO_USERS[0];
    return { ...defaultUser, organization: defaultUser.organizationName };
  });

  useEffect(() => {
    try {
      localStorage.setItem('retention_auth_status', String(isAuthenticated));
      localStorage.setItem('retention_current_user', JSON.stringify(currentUser));
    } catch (e) {
      // ignore
    }
  }, [isAuthenticated, currentUser]);

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'register' | 'personas' | 'forgot-password'>('signin');

  const [isOrgSetupOpen, setIsOrgSetupOpen] = useState(false);
  const [orgSetupMode, setOrgSetupMode] = useState<'create' | 'edit'>('create');

  const [executionModal, setExecutionModal] = useState<ExecutionModalState>({
    isOpen: false,
    customer: null,
    initialActionType: 'personal-outreach',
  });

  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);

  const [toast, setToast] = useState<ToastAlert | null>(null);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([
    {
      id: 'notif-1',
      customerId: 'cust-01',
      title: 'Critical Churn Alert: Rahul Sharma (Acme Retail) reached 92% risk',
      time: '18m ago',
      unread: true,
      level: 'critical' as const,
    },
    {
      id: 'notif-2',
      customerId: 'cust-02',
      title: 'Champion departure flagged for HyperScale Logistics ($78k ARR)',
      time: '1h ago',
      unread: true,
      level: 'critical' as const,
    },
    {
      id: 'notif-3',
      customerId: 'cust-03',
      title: 'Secondary add-on charge failure for FinVertex Capital',
      time: '3h ago',
      unread: false,
      level: 'warning' as const,
    },
  ]);

  const showToast = (title: string, message: string, type: 'success' | 'info' | 'warning' | 'error' = 'success') => {
    setToast({ id: Date.now().toString(), title, message, type });
  };

  const clearToast = () => setToast(null);

  // Load customer records from the production PostgreSQL API.
  // On a brand-new database, seed it once with the existing demo dataset.
  useEffect(() => {
    let cancelled = false;

    const loadCustomers = async () => {
      try {
        const response = await fetch('/api/customers');
        if (!response.ok) {
          throw new Error(`Customer API returned ${response.status}`);
        }

        const result = await response.json();
        let records: Customer[] = Array.isArray(result.customers) ? result.customers : [];

        if (records.length === 0) {
          const seeded: Customer[] = [];
          for (const customer of INITIAL_CUSTOMERS) {
            const seedResponse = await fetch('/api/customers', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ customer }),
            });
            if (!seedResponse.ok && seedResponse.status !== 409) {
              throw new Error(`Could not save initial customer (${seedResponse.status})`);
            }
            seeded.push(customer);
          }
          records = seeded;
        }

        if (!cancelled) {
          setCustomers(records);
        }
      } catch (error) {
        console.error('Customer database load failed:', error);
        if (!cancelled) {
          showToast(
            'Database Sync Failed',
            'Could not load customers from the database. Check the server connection and try refreshing.',
            'error'
          );
        }
      }
    };

    loadCustomers();
    return () => { cancelled = true; };
  }, []);

  const saveCustomerToDatabase = async (customer: Customer) => {
    const response = await fetch(`/api/customers/${encodeURIComponent(customer.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customer }),
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(result.message || `Customer save failed (${response.status})`);
    }
    return response.json();
  };

  const createCustomerInDatabase = async (customer: Customer) => {
    const response = await fetch('/api/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customer }),
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(result.message || `Customer create failed (${response.status})`);
    }
    return response.json();
  };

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
    setExecutionModal({
      isOpen: true,
      customer,
      initialActionType: actionType || customer.recommendedAction.type,
    });
  };

  const closeExecutionModal = () => {
    setExecutionModal({
      isOpen: false,
      customer: null,
      initialActionType: 'personal-outreach',
    });
  };

  const executeRetentionAction = async (
    customerId: string,
    action: {
      actionType: ActionType;
      title: string;
      notes: string;
      outcome: 'saved' | 'in-progress' | 'pending';
      revenueSaved?: number;
    }
  ) => {
    const existingCustomer = customers.find((customer) => customer.id === customerId);
    if (!existingCustomer) {
      showToast('Customer Not Found', 'The selected customer could not be found.', 'error');
      return;
    }

    const now = Date.now();
    const newPastAction = {
      id: `act-${now}`,
      actionType: action.actionType,
      title: action.title,
      date: 'Just now',
      executedBy: currentUser.name,
      outcome: action.outcome,
      notes: action.notes,
      revenueImpact: action.revenueSaved,
    };
    const updatedRisk = Math.max(15, existingCustomer.churnProbability - 35);
    const updatedRiskLevel = updatedRisk < 30 ? 'healthy' : updatedRisk < 60 ? 'monitor' : 'at-risk';
    const newTimelineEvent = {
      id: `tl-${now}`,
      date: 'Today',
      type: 'action-taken' as const,
      title: `Intervention Executed: ${action.title}`,
      description: `${action.notes} (Executed by ${currentUser.name})`,
      author: currentUser.name,
    };
    const updatedCustomer: Customer = {
      ...existingCustomer,
      churnProbability: updatedRisk,
      riskLevel: updatedRiskLevel,
      pastActions: [newPastAction, ...existingCustomer.pastActions],
      timeline: [newTimelineEvent, ...existingCustomer.timeline],
    };

    try {
      await saveCustomerToDatabase(updatedCustomer);
      setCustomers((prev) => prev.map((customer) => customer.id === customerId ? updatedCustomer : customer));
      closeExecutionModal();
      showToast(
        'Intervention Logged',
        `Retention action saved for ${updatedCustomer.company}. Customer risk profile updated.`,
        'success'
      );
    } catch (error) {
      console.error('Could not persist retention action:', error);
      showToast('Save Failed', 'The intervention could not be saved to the database. No changes were applied.', 'error');
    }
  };

  const viewCustomer360 = (customerId: string) => {
    setSelectedCustomerId(customerId);
    setCurrentTab('customer-360');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const viewAiActionsForCustomer = (customerId: string) => {
    setSelectedCustomerId(customerId);
    setCurrentTab('ai-actions');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const importCustomers = async (importedList: Customer[]) => {
    try {
      for (const customer of importedList) {
        await createCustomerInDatabase(customer);
      }
      setCustomers((prev) => [...importedList, ...prev]);
      setIsOnboardingOpen(false);
      showToast(
        'Data Ingestion Complete',
        `Successfully saved ${importedList.length} customer records to the database.`,
        'success'
      );
    } catch (error) {
      console.error('Customer import failed:', error);
      showToast('Import Failed', 'Some customer records could not be saved. Please check the data and retry.', 'error');
    }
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
            lastSync: nextStatus === 'connected' ? 'Just now' : item.lastSync,
          };
        }
        return item;
      })
    );
    showToast('Integration Status Updated', 'Sync configuration and status updated.', 'info');
  };

  const importCsvCustomers = async (rows: any[]) => {
    const newItems: Customer[] = rows.map((r, i) => {
      const arrNum = parseInt(r.arr.replace(/[^0-9]/g, '')) || 35000;
      return {
        id: `cust-imported-${Date.now()}-${i}`,
        name: r.name,
        company: r.company,
        logoText: r.name.substring(0, 2).toUpperCase(),
        industry: 'B2B Software',
        companySize: '50-250 employees',
        contactEmail: `admin@${r.company.toLowerCase().replace(/\s+/g, '')}.com`,
        contactRole: 'VP Operations',
        churnProbability: 58,
        riskLevel: 'at-risk' as const,
        customerValue: arrNum,
        revenueAtRisk: Math.round(arrNum * 0.7),
        lastActivityDate: r.lastActive || '2 days ago',
        primaryRiskReasons: [
          'Recent drop in core module adoption',
          'Elevated unresolved support tickets',
        ],
        aiSummary: `Telemetry signals indicate a drop in active seats over the last month for ${r.company}. Immediate workflow review recommended.`,
        recommendedAction: {
          type: 'personal-outreach' as ActionType,
          title: 'Direct Personal Outreach',
          rationale: 'Review current workflow friction with primary operations champion.',
          expectedImpact: 'Estimated +24% churn reduction upon resolution.',
          successProbability: 72,
        },
        usage: {
          weeklyActiveUsers: 14,
          wauChangePercent: -22,
          monthlyLogins: 45,
          previousMonthLogins: 75,
          coreFeatureAdoptionPercent: 48,
          licenseUtilizationPercent: 55,
          daysInactive: 12,
        },
        subscription: {
          planName: 'Enterprise Growth',
          arr: arrNum,
          mrr: Math.round(arrNum / 12),
          currency: '$',
          billingCycle: 'annual' as const,
          renewalDate: '2026-12-31',
          startDate: '2025-12-31',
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
            title: 'Account Ingested via CSV',
            description: 'Customer record imported and baseline churn score calculated.',
          },
        ],
        pastActions: [],
      };
    });

    try {
      for (const customer of newItems) {
        await createCustomerInDatabase(customer);
      }
      setCustomers((prev) => [...newItems, ...prev]);
      showToast('CSV Import Complete', `${newItems.length} customers saved permanently.`, 'success');
    } catch (error) {
      console.error('CSV customer import failed:', error);
      showToast('CSV Import Failed', 'Customer records could not be saved to the database.', 'error');
    }
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const openAuthModal = (mode: 'signin' | 'register' | 'personas' | 'forgot-password' = 'signin') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const login = (email: string, _password?: string) => {
    const existingDemo = demoUsers.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );

    if (existingDemo) {
      setCurrentUser({
        ...existingDemo,
        organization: existingDemo.organizationName,
      });
      if (existingDemo.organizationId && existingDemo.organizationId !== currentOrgId) {
        const matchedOrg = organizations.find((o) => o.id === existingDemo.organizationId);
        if (matchedOrg) setCurrentOrgId(matchedOrg.id);
      }
    } else {
      const generatedName = email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      const newUser: UserProfile = {
        id: `user-${Date.now()}`,
        name: generatedName || 'Retention Specialist',
        email,
        role: 'Retention Operations Lead',
        department: 'Customer Success',
        organizationId: currentOrgId,
        organizationName: currentOrganization.name,
        avatar: (generatedName || 'RS').substring(0, 2).toUpperCase(),
        joinedDate: 'Just now',
        twoFactorEnabled: false,
      };
      setCurrentUser({ ...newUser, organization: currentOrganization.name });
      setDemoUsers((prev) => [newUser, ...prev]);
    }

    setIsAuthenticated(true);
    setIsAuthModalOpen(false);
    showToast('Signed in successfully', `Welcome back, ${email}`, 'success');
    return true;
  };

  const register = (name: string, email: string, _password?: string, companyName?: string) => {
    const orgName = companyName?.trim() || `${name}'s Organization`;
    const newOrgId = `org-${Date.now()}`;
    const newOrgSlug = orgName.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 24);

    const newOrg: OrganizationProfile = {
      id: newOrgId,
      name: orgName,
      slug: newOrgSlug,
      domain: email.split('@')[1] || `${newOrgSlug}.io`,
      industry: 'B2B Software & SaaS',
      companySize: '50-200 employees',
      retentionGoal: 'Protect Annual Contracts & achieve >115% Net Retention Rate',
      targetNrrPercent: 115,
      currency: '$',
      timezone: 'America/New_York (EST)',
      riskThresholdCritical: 80,
      riskThresholdAtRisk: 50,
      criticalRiskThreshold: 80,
      atRiskThreshold: 50,
      slaHoursCritical: 24,
      autoAiAnalysis: true,
      slackAlertsEnabled: true,
      emailAlertsEnabled: true,
      planTier: 'growth',
      membersCount: 1,
      createdAt: new Date().toISOString().split('T')[0],
      monitoredTriggers: [
        'Weekly active user engagement drop > 35%',
        'Admin inactivity > 21 days',
        'Support tickets with negative sentiment',
      ],
      connectedIntegrationsCount: 2,
      teamMembers: [
        {
          id: `tm-${Date.now()}`,
          name,
          email,
          role: 'CS Director',
          status: 'active',
          joinedDate: 'Today',
          avatarText: name.substring(0, 2).toUpperCase(),
        },
      ],
    };

    const newUser: UserProfile = {
      id: `user-${Date.now()}`,
      name,
      email,
      role: 'Head of Customer Success',
      department: 'Executive CS Leadership',
      organizationId: newOrgId,
      organizationName: orgName,
      avatar: name.substring(0, 2).toUpperCase(),
      joinedDate: 'Today',
      twoFactorEnabled: false,
    };

    setOrganizations((prev) => [newOrg, ...prev]);
    setCurrentOrgId(newOrgId);
    setDemoUsers((prev) => [newUser, ...prev]);
    setCurrentUser({ ...newUser, organization: orgName });
    setIsAuthenticated(true);
    setIsAuthModalOpen(false);

    showToast('Account & Organization Created', `Welcome to your new workspace: ${orgName}`, 'success');

    // Prompt organization setup modal to configure retention goals & triggers
    setTimeout(() => {
      setOrgSetupMode('edit');
      setIsOrgSetupOpen(true);
    }, 500);
  };

  const logout = () => {
    setIsAuthenticated(false);
    showToast('Logged Out', 'You have been safely signed out of your workspace.', 'info');
  };

  const switchDemoUser = (userId: string) => {
    const targetUser = demoUsers.find((u) => u.id === userId);
    if (targetUser) {
      setCurrentUser({
        ...targetUser,
        organization: targetUser.organizationName,
      });
      if (targetUser.organizationId && targetUser.organizationId !== currentOrgId) {
        const targetOrg = organizations.find((o) => o.id === targetUser.organizationId);
        if (targetOrg) {
          setCurrentOrgId(targetOrg.id);
        }
      }
      setIsAuthenticated(true);
      setIsAuthModalOpen(false);
      showToast('Switched Persona', `Active profile: ${targetUser.name} (${targetUser.role})`, 'info');
    }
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

  // Organization Methods
  const openOrgSetup = (mode: 'create' | 'edit' = 'create') => {
    setOrgSetupMode(mode);
    setIsOrgSetupOpen(true);
  };

  const closeOrgSetup = () => {
    setIsOrgSetupOpen(false);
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

  const saveOrganizationSetup = (setupData: Partial<OrganizationProfile>, andSwitch = true) => {
    if (orgSetupMode === 'create' || !setupData.id) {
      const newId = `org-${Date.now()}`;
      const newSlug = (setupData.name || 'Workspace')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .slice(0, 24);

      const createdOrg: OrganizationProfile = {
        id: newId,
        name: setupData.name || 'New Organization',
        slug: setupData.slug || newSlug,
        domain: setupData.domain || `${newSlug}.com`,
        industry: setupData.industry || 'B2B SaaS',
        companySize: setupData.companySize || '50-200 employees',
        retentionGoal: setupData.retentionGoal || 'Achieve >115% Net Retention Rate',
        targetNrrPercent: setupData.targetNrrPercent || 115,
        currency: setupData.currency || '$',
        timezone: setupData.timezone || 'America/New_York (EST)',
        riskThresholdCritical: setupData.riskThresholdCritical || 80,
        riskThresholdAtRisk: setupData.riskThresholdAtRisk || 50,
        criticalRiskThreshold: setupData.riskThresholdCritical || 80,
        atRiskThreshold: setupData.riskThresholdAtRisk || 50,
        slaHoursCritical: setupData.slaHoursCritical || 24,
        autoAiAnalysis: setupData.autoAiAnalysis ?? true,
        slackAlertsEnabled: setupData.slackAlertsEnabled ?? true,
        emailAlertsEnabled: setupData.emailAlertsEnabled ?? true,
        planTier: setupData.planTier || 'growth',
        membersCount: setupData.teamMembers?.length || 1,
        createdAt: new Date().toISOString().split('T')[0],
        monitoredTriggers: setupData.monitoredTriggers || [
          'Weekly active users drop > 40%',
          'Admin inactivity > 30 days',
        ],
        connectedIntegrationsCount: setupData.connectedIntegrationsCount || 3,
        teamMembers: setupData.teamMembers || [
          {
            id: `tm-${Date.now()}`,
            name: currentUser.name,
            email: currentUser.email,
            role: 'CS Director',
            status: 'active',
            joinedDate: 'Today',
            avatarText: currentUser.avatar || 'ME',
          },
        ],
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
      showToast('Organization Created', `${createdOrg.name} has been configured and launched.`, 'success');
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
      showToast('Organization Updated', 'Workspace parameters and retention rules saved.', 'success');
    }

    setIsOrgSetupOpen(false);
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

    showToast('Invitation Sent', `An invitation has been dispatched to ${member.email}.`, 'success');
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
    showToast('Team Member Removed', 'Access privileges revoked.', 'info');
  };

  const updateOrgSettings = (newSettings: Partial<OrganizationSettings>) => {
    setOrgSettings((prev) => ({ ...prev, ...newSettings }));
    setOrganizations((prev) =>
      prev.map((org) => {
        if (org.id === currentOrganization.id) {
          return {
            ...org,
            name: newSettings.name ?? org.name,
            currency: newSettings.currency ?? org.currency,
            riskThresholdCritical: newSettings.riskThresholdCritical ?? org.riskThresholdCritical,
            riskThresholdAtRisk: newSettings.riskThresholdAtRisk ?? org.riskThresholdAtRisk,
            criticalRiskThreshold: newSettings.criticalRiskThreshold ?? newSettings.riskThresholdCritical ?? org.criticalRiskThreshold,
            atRiskThreshold: newSettings.atRiskThreshold ?? newSettings.riskThresholdAtRisk ?? org.atRiskThreshold,
            slackAlertsEnabled: newSettings.slackAlertsEnabled ?? org.slackAlertsEnabled,
            emailAlertsEnabled: newSettings.emailAlertsEnabled ?? org.emailAlertsEnabled,
          };
        }
        return org;
      })
    );
    showToast('Settings Updated', 'Retention platform configurations saved successfully.', 'success');
  };

  return (
    <RetentionContext.Provider
      value={{
        currentTab,
        setCurrentTab,
        selectedCustomerId,
        setSelectedCustomerId,
        selectedCustomer,
        customers,
        campaigns,
        experiments,
        integrations,
        toggleIntegration,
        orgSettings,
        setOrgSettings,
        updateOrgSettings,
        executionModal,
        openExecutionModal,
        closeExecutionModal,
        executeRetentionAction,
        isOnboardingOpen,
        openOnboarding: () => setIsOnboardingOpen(true),
        closeOnboarding: () => setIsOnboardingOpen(false),
        importCustomers,
        importCsvCustomers,

        // Auth
        isAuthenticated,
        currentUser,
        demoUsers,
        isAuthModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        login,
        register,
        logout,
        switchDemoUser,
        updateUserProfile,

        // Organization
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

        // Notifications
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
