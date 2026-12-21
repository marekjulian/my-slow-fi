import { IonItem, IonLabel, IonList, IonNote } from '@ionic/react';
import { useAccounts } from '../api/hooks';
import { ErrorNotice } from '../components/ErrorNotice';
import { Loading } from '../components/Loading';
import { Page } from '../components/Page';

export const AccountsPage = () => {
  const { data } = useAccounts();
  return (
    <Page title="Accounts">
      {!data ? (
        <Loading />
      ) : !data.ok ? (
        <ErrorNotice error={data.error} />
      ) : data.value.length === 0 ? (
        <p>No accounts yet.</p>
      ) : (
        <IonList>
          {data.value.map((a) => (
            <IonItem key={a.id}>
              <IonLabel>
                {a.name}
                {a.institution && <p>{a.institution}</p>}
              </IonLabel>
              <IonNote slot="end">{a.category.replace('_', ' ')}</IonNote>
            </IonItem>
          ))}
        </IonList>
      )}
    </Page>
  );
};
