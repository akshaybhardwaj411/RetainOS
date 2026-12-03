/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { RetentionProvider, useRetention } from './context/RetentionContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { AuthGateView } from './components/onboarding/AuthGateView';
import { OrgSetupGateView } from './components/onboarding/OrgSetupGateView';
import { ActionCenterView } from './components/actionCenter/ActionCenterView';
import { CustomersView } from './components/customers/CustomersView';
import { Customer360View } from './components/customers/Customer360View';
import { RiskCenterView } from './components/riskCenter/RiskCenterView';
import { AiActionsView } from './components/aiActions/AiActionsView';
import { ActionExecutionView } from './components/execution/ActionExecutionView';
import { ImpactView } from './components/impact/ImpactView';
import { IntegrationsView } from './components/integrations/IntegrationsView';
import { SettingsView } from './components/settings/SettingsView';
import { ActionExecutionModal } from './components/execution/ActionExecutionModal';
import { OnboardingModal } from './components/onboarding/OnboardingModal';
import { AuthModal } from './components/auth/AuthModal';
import { OrgSetupModal } from './components/organization/OrgSetupModal';
import { AddCustomerModal } from './components/customers/AddCustomerModal';
import { EditCustomerModal } from './components/customers/EditCustomerModal';
import { DeleteCustomerConfirmModal } from './components/customers/DeleteCustomerConfirmModal';
import { ToastContainer } from './components/common/ToastContainer';

const MainContent: React.FC = () => {
  const { currentTab, isAuthenticated, hasCompletedOrgSetup } = useRetention();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  if (!isAuthenticated) {
    return (
      <>
        <AuthGateView />
        <ToastContainer />
      </>
    );
  }

  if (!hasCompletedOrgSetup) {
    return (
      <>
        <OrgSetupGateView />
        <ToastContainer />
      </>
    );
  }

  const renderActiveView = () => {
    switch (currentTab) {
      case 'action-center':
        return <ActionCenterView />;
      case 'customers':
        return <CustomersView />;
      case 'customer-360':
        return <Customer360View />;
      case 'risk-center':
        return <RiskCenterView />;
      case 'ai-actions':
        return <AiActionsView />;
      case 'action-execution':
        return <ActionExecutionView />;
      case 'impact':
        return <ImpactView />;
      case 'integrations':
        return <IntegrationsView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <ActionCenterView />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row text-slate-800 antialiased selection:bg-blue-100 selection:text-blue-900 font-sans">
      <Sidebar
        mobileOpen={mobileSidebarOpen}
        setMobileOpen={setMobileSidebarOpen}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header setMobileOpen={setMobileSidebarOpen} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {renderActiveView()}
        </main>
      </div>

      <ActionExecutionModal />
      <OnboardingModal />
      <AuthModal />
      <OrgSetupModal />
      <AddCustomerModal />
      <EditCustomerModal />
      <DeleteCustomerConfirmModal />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <RetentionProvider>
      <MainContent />
    </RetentionProvider>
  );
}
