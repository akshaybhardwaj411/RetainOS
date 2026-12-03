import { IntegrationService } from '../types/retention';

export const DEFAULT_INTEGRATIONS_CATALOG: IntegrationService[] = [
  {
    id: 'int-salesforce',
    name: 'Salesforce CRM',
    category: 'crm',
    description: 'Sync account health scores, opportunity status, and renewal dates.',
    status: 'available',
    badge: 'CRM',
  },
  {
    id: 'int-stripe',
    name: 'Stripe Billing',
    category: 'billing',
    description: 'Ingest invoice failures, card expirations, and subscription MRR events.',
    status: 'available',
    badge: 'Billing',
  },
  {
    id: 'int-zendesk',
    name: 'Zendesk Support',
    category: 'support',
    description: 'Track open support tickets, SLA breaches, and ticket volume changes.',
    status: 'available',
    badge: 'Support',
  },
  {
    id: 'int-segment',
    name: 'Segment / Telemetry',
    category: 'analytics',
    description: 'Capture weekly active users, feature adoption, and login frequency.',
    status: 'available',
    badge: 'Analytics',
  },
  {
    id: 'int-hubspot',
    name: 'HubSpot CRM',
    category: 'crm',
    description: 'Sync contact engagement history and lifecycle stages.',
    status: 'available',
    badge: 'CRM',
  },
  {
    id: 'int-slack',
    name: 'Slack Alerts',
    category: 'communication',
    description: 'Send churn risk alerts and intervention updates to your team channel.',
    status: 'available',
    badge: 'Alerts',
  },
];
