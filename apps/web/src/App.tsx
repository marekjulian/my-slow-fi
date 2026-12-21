import {
  IonApp,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonMenu,
  IonMenuToggle,
  IonRouterOutlet,
  IonSplitPane,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { IonReactHashRouter } from '@ionic/react-router';
import { cloudUploadOutline, homeOutline, trendingUpOutline, walletOutline } from 'ionicons/icons';
import { Navigate, Route, useLocation } from 'react-router-dom';
import { AccountsPage } from './pages/AccountsPage';
import { DashboardPage } from './pages/DashboardPage';
import { FiPlanPage } from './pages/FiPlanPage';
import { ImportsPage } from './pages/ImportsPage';

const PAGES = [
  { path: '/dashboard', title: 'Dashboard', icon: homeOutline },
  { path: '/accounts', title: 'Accounts', icon: walletOutline },
  { path: '/imports', title: 'Imports', icon: cloudUploadOutline },
  { path: '/fi-plan', title: 'FI plan', icon: trendingUpOutline },
] as const;

const Menu = () => {
  const location = useLocation();
  return (
    <IonMenu contentId="main" type="overlay">
      <IonHeader>
        <IonToolbar>
          <IonTitle>my-slow-fi</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonList>
          {PAGES.map((p) => (
            <IonMenuToggle key={p.path} autoHide={false}>
              <IonItem
                routerLink={p.path}
                routerDirection="root"
                detail={false}
                color={location.pathname === p.path ? 'light' : undefined}
              >
                <IonIcon slot="start" icon={p.icon} aria-hidden="true" />
                <IonLabel>{p.title}</IonLabel>
              </IonItem>
            </IonMenuToggle>
          ))}
        </IonList>
      </IonContent>
    </IonMenu>
  );
};

/** HashRouter so the same build works from file:// / app:// in Electron. */
export const App = () => (
  <IonApp>
    <IonReactHashRouter>
      <IonSplitPane contentId="main" when="md">
        <Menu />
        <IonRouterOutlet id="main">
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/accounts" element={<AccountsPage />} />
          <Route path="/imports" element={<ImportsPage />} />
          <Route path="/fi-plan" element={<FiPlanPage />} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
        </IonRouterOutlet>
      </IonSplitPane>
    </IonReactHashRouter>
  </IonApp>
);
