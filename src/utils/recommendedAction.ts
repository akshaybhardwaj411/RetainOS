import { ActionType, Customer, RiskLevel } from '../types/retention';
import { ChurnFeatureVector } from './churnModel';

export interface RecommendedActionInput {
  name: string;
  company: string;
  planName: string;
  arr: number;
  currency: string;
  daysInactive: number;
  openTickets: number;
  wauChangePercent: number;
  coreFeatureAdoptionPercent: number;
  licenseUtilizationPercent: number;
  churnProbability: number;
  riskLevel: RiskLevel;
  topDriver?: keyof ChurnFeatureVector;
}

export function deriveRecommendedAction(input: RecommendedActionInput): Customer['recommendedAction'] {
  const {
    name,
    company,
    planName,
    arr,
    currency,
    daysInactive,
    openTickets,
    wauChangePercent,
    coreFeatureAdoptionPercent,
    licenseUtilizationPercent,
    churnProbability,
    riskLevel,
    topDriver,
  } = input;

  const isEnterprise = /enterprise|scale|vip|platinum/i.test(planName);
  const firstName = name.split(/\s+/)[0] || name || 'champion';

  const calcSuccess = (base: number, penaltyFactor = 0.14) =>
    Math.min(94, Math.max(58, Math.round(base - churnProbability * penaltyFactor)));

  // 1. Healthy accounts get growth / advocacy / enablement actions tailored to their profile
  if (riskLevel === 'healthy') {
    if (openTickets > 0) {
      return {
        type: 'support-intervention',
        title: 'Proactive Ticket Follow-Up',
        rationale: `Healthy account (${churnProbability}% risk) with ${openTickets} open ticket${openTickets > 1 ? 's' : ''} to resolve cleanly.`,
        expectedImpact: 'Preserves high satisfaction and renewal momentum',
        successProbability: 92,
      };
    }

    if (licenseUtilizationPercent >= 78 && coreFeatureAdoptionPercent >= 75) {
      return {
        type: 'personal-outreach',
        title: arr >= 50000 || isEnterprise ? 'Executive QBR & Expansion' : 'QBR & Expansion Outreach',
        rationale: `${licenseUtilizationPercent}% seat utilization and ${coreFeatureAdoptionPercent}% feature adoption indicate expansion readiness.`,
        expectedImpact: 'Estimated +12–20% net expansion potential',
        successProbability: 90,
      };
    }

    if (coreFeatureAdoptionPercent < 75) {
      return {
        type: 'onboarding-workshop',
        title: 'Advanced Feature Enablement',
        rationale: `Healthy usage (${daysInactive}d recency) with room to grow beyond ${coreFeatureAdoptionPercent}% core adoption.`,
        expectedImpact: 'Deepens product stickiness ahead of renewal',
        successProbability: 88,
      };
    }

    if (arr >= 50000 || isEnterprise) {
      return {
        type: 'executive-sponsor-call',
        title: 'Strategic Renewal Alignment',
        rationale: `Key ${currency}${arr.toLocaleString()} account maintaining steady health (${churnProbability}% risk).`,
        expectedImpact: 'Locks in multi-year renewal commitment',
        successProbability: 91,
      };
    }

    return {
      type: 'personal-outreach',
      title: 'Renewal Advocacy Check-In',
      rationale: `Steady engagement at ${churnProbability}% churn risk; maintain momentum with ${firstName}.`,
      expectedImpact: 'Maintains renewal and referral momentum',
      successProbability: 89,
    };
  }

  // 2. Active support blockers take top priority for at-risk / critical / monitor accounts
  if (
    openTickets >= 2 ||
    (openTickets >= 1 && (topDriver === 'openTickets' || riskLevel === 'critical'))
  ) {
    return {
      type: 'support-intervention',
      title:
        openTickets >= 3
          ? 'Urgent Ticket Escalation'
          : arr >= 50000 || isEnterprise
          ? 'Priority Engineering Triage'
          : 'Resolve Open Support Tickets',
      rationale: `${openTickets} unresolved support ticket${openTickets > 1 ? 's' : ''} impacting ${company} (${daysInactive}d inactive).`,
      expectedImpact: 'Estimated 25–35% churn reduction upon ticket closure',
      successProbability: calcSuccess(85, 0.15),
    };
  }

  // 3. High-value critical accounts or severe velocity drops warrant executive sponsor outreach
  if (
    riskLevel === 'critical' &&
    (arr >= 50000 || isEnterprise || wauChangePercent <= -35 || topDriver === 'valueRiskLog')
  ) {
    return {
      type: 'executive-sponsor-call',
      title:
        isEnterprise || arr >= 75000
          ? 'Executive Sponsor Alignment'
          : 'Leadership Recovery Sync',
      rationale: `${currency}${arr.toLocaleString()} ARR at ${churnProbability}% risk with ${wauChangePercent}% weekly usage change.`,
      expectedImpact: 'Estimated 22–32% renewal risk recovery',
      successProbability: calcSuccess(80, 0.14),
    };
  }

  // 4. Seat underutilization or high-risk commercial mismatch fits a targeted retention offer
  if (
    (riskLevel === 'critical' || riskLevel === 'at-risk') &&
    (licenseUtilizationPercent < 55 ||
      topDriver === 'lowUtilization' ||
      (arr >= 30000 && churnProbability >= 66 && openTickets === 0))
  ) {
    return {
      type: 'retention-offer',
      title:
        licenseUtilizationPercent < 55
          ? 'Right-Size Seats & Renewal Offer'
          : 'Targeted Renewal Concession',
      rationale: `${licenseUtilizationPercent}% seat utilization on ${currency}${arr.toLocaleString()} ARR; propose tailored renewal terms.`,
      expectedImpact: 'Protects 75–85% of net recurring revenue',
      successProbability: calcSuccess(82, 0.12),
    };
  }

  // 5. Low feature adoption or sustained inactivity points to enablement or re-engagement
  if (
    coreFeatureAdoptionPercent < 62 ||
    topDriver === 'lowAdoption' ||
    (daysInactive >= 18 && coreFeatureAdoptionPercent < 75)
  ) {
    if (daysInactive >= 22 && coreFeatureAdoptionPercent >= 55) {
      return {
        type: 'personal-outreach',
        title: 'Re-Engagement Check-In Call',
        rationale: `${company} has been inactive for ${daysInactive} days; reconnect with ${firstName} to remove workflow blockers.`,
        expectedImpact: 'Estimated 20–28% reactivation likelihood',
        successProbability: calcSuccess(82, 0.13),
      };
    }

    return {
      type: 'onboarding-workshop',
      title:
        coreFeatureAdoptionPercent < 45
          ? 'Workflow Enablement Workshop'
          : 'Feature Adoption Coaching',
      rationale: `Core feature adoption is ${coreFeatureAdoptionPercent}% (${daysInactive}d inactive); run focused team training.`,
      expectedImpact: 'Estimated 22–30% risk reduction via adoption',
      successProbability: calcSuccess(84, 0.13),
    };
  }

  // 6. Moderate monitor / at-risk accounts with open ticket or usage velocity dip
  if (openTickets >= 1) {
    return {
      type: 'support-intervention',
      title: 'Support & Success Sync',
      rationale: `${openTickets} open ticket with ${churnProbability}% churn risk; coordinate fast resolution.`,
      expectedImpact: 'Prevents escalation into critical risk tier',
      successProbability: calcSuccess(86, 0.12),
    };
  }

  const fallbackType: ActionType =
    riskLevel === 'monitor' && coreFeatureAdoptionPercent < 72
      ? 'onboarding-workshop'
      : 'personal-outreach';

  if (fallbackType === 'onboarding-workshop') {
    return {
      type: 'onboarding-workshop',
      title: 'Guided Feature Refresher',
      rationale: `${churnProbability}% monitor score with ${coreFeatureAdoptionPercent}% feature adoption; schedule a quick refresher.`,
      expectedImpact: 'Lifts team adoption and prevents usage decay',
      successProbability: calcSuccess(86, 0.1),
    };
  }

  return {
    type: 'personal-outreach',
    title:
      wauChangePercent < 0
        ? 'Proactive Usage Check-In'
        : daysInactive >= 10
        ? '1-on-1 Re-Engagement Outreach'
        : 'Direct CSM Health Check',
    rationale: `${daysInactive}d since last activity and ${wauChangePercent}% weekly usage trend; align with ${firstName}.`,
    expectedImpact: 'Estimated 18–26% churn risk reduction',
    successProbability: calcSuccess(85, 0.12),
  };
}
