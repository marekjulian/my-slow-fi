import {
  IonBadge,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonItem,
  IonLabel,
  IonList,
} from '@ionic/react';
import { formatCents } from '@my-slow-fi/shared';
import { useHealth, useNetWorth } from '../api/hooks';
import { ErrorNotice } from '../components/ErrorNotice';
import { Loading } from '../components/Loading';
import { Page } from '../components/Page';

const NetWorthCard = () => {
  const { data } = useNetWorth();
  return (
    <IonCard>
      <IonCardHeader>
        <IonCardTitle>Net worth</IonCardTitle>
      </IonCardHeader>
      <IonCardContent>
        {!data ? (
          <Loading />
        ) : !data.ok ? (
          <ErrorNotice error={data.error} />
        ) : (
          <IonList>
            <IonItem>
              <IonLabel>Assets</IonLabel>
              <span className="num">{formatCents(data.value.assetsCents)}</span>
            </IonItem>
            <IonItem>
              <IonLabel>Debts</IonLabel>
              <span className="num">{formatCents(data.value.debtsCents)}</span>
            </IonItem>
            <IonItem>
              <IonLabel>
                <strong>Net worth</strong>
              </IonLabel>
              <strong className="num">{formatCents(data.value.netWorthCents)}</strong>
            </IonItem>
          </IonList>
        )}
      </IonCardContent>
    </IonCard>
  );
};

const HealthCard = () => {
  const { data } = useHealth();
  return (
    <IonCard>
      <IonCardHeader>
        <IonCardTitle>Services</IonCardTitle>
      </IonCardHeader>
      <IonCardContent>
        {!data ? (
          <Loading />
        ) : !data.ok ? (
          <ErrorNotice error={data.error} />
        ) : (
          <IonList>
            {(['postgres', 'mongo'] as const).map((name) => {
              const check = data.value.checks[name];
              return (
                <IonItem key={name}>
                  <IonLabel className="ion-text-wrap">
                    {name}
                    {check.message && <p>{check.message}</p>}
                  </IonLabel>
                  <IonBadge color={check.status === 'up' ? 'success' : 'danger'}>
                    {check.status}
                  </IonBadge>
                </IonItem>
              );
            })}
          </IonList>
        )}
      </IonCardContent>
    </IonCard>
  );
};

export const DashboardPage = () => (
  <Page title="Dashboard">
    <NetWorthCard />
    <HealthCard />
  </Page>
);
