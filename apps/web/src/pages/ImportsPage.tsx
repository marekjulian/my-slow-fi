import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonSelect,
  IonSelectOption,
} from '@ionic/react';
import { PARSER_IDS, type AppError, type ParserId, type PickedFile } from '@my-slow-fi/shared';
import { useState } from 'react';
import { useImportBatches, useImportFiles, useStartImport } from '../api/hooks';
import { ErrorNotice } from '../components/ErrorNotice';
import { Loading } from '../components/Loading';
import { Page } from '../components/Page';
import { getFileSource } from '../platform';

const DataFolderCard = () => {
  const files = useImportFiles();
  const startImport = useStartImport();
  const [parserId, setParserId] = useState<ParserId>('generic-credit-card');
  // Free text until accounts are stored in Postgres; then this becomes an account picker.
  const [accountId, setAccountId] = useState('');
  const result = startImport.data;

  return (
    <IonCard>
      <IonCardHeader>
        <IonCardTitle>Data folder</IonCardTitle>
        <IonCardSubtitle>CSV files the API sees in the synced Google Drive folder</IonCardSubtitle>
      </IonCardHeader>
      <IonCardContent>
        <IonItem>
          <IonSelect
            label="Parser"
            value={parserId}
            onIonChange={(e) => setParserId(e.detail.value as ParserId)}
          >
            {PARSER_IDS.map((id) => (
              <IonSelectOption key={id} value={id}>
                {id}
              </IonSelectOption>
            ))}
          </IonSelect>
        </IonItem>
        <IonItem>
          <IonInput
            label="Account id"
            placeholder="e.g. visa-1234"
            value={accountId}
            onIonInput={(e) => setAccountId(String(e.detail.value ?? ''))}
          />
        </IonItem>

        {result &&
          (result.ok ? (
            <IonItem lines="none" color="success">
              <IonLabel className="ion-text-wrap">
                Imported {result.value.fileName}: {result.value.insertedCount} new,{' '}
                {result.value.duplicateCount} already stored, {result.value.rowErrors.length} bad
                rows
              </IonLabel>
            </IonItem>
          ) : (
            <ErrorNotice error={result.error} />
          ))}

        {!files.data ? (
          <Loading />
        ) : !files.data.ok ? (
          <ErrorNotice error={files.data.error} />
        ) : files.data.value.length === 0 ? (
          <p>No CSV files found.</p>
        ) : (
          <IonList>
            {files.data.value.map((f) => (
              <IonItem key={f.path}>
                <IonLabel>
                  {f.path}
                  <p>
                    {(f.sizeBytes / 1024).toFixed(1)} KB · modified{' '}
                    {new Date(f.modifiedAt).toLocaleString()}
                  </p>
                </IonLabel>
                <IonButton
                  slot="end"
                  disabled={!accountId.trim() || startImport.isPending}
                  onClick={() =>
                    startImport.mutate({ path: f.path, parserId, accountId: accountId.trim() })
                  }
                >
                  Import
                </IonButton>
              </IonItem>
            ))}
          </IonList>
        )}
      </IonCardContent>
    </IonCard>
  );
};

const BatchesCard = () => {
  const { data } = useImportBatches();
  return (
    <IonCard>
      <IonCardHeader>
        <IonCardTitle>Recent imports</IonCardTitle>
      </IonCardHeader>
      <IonCardContent>
        {!data ? (
          <Loading />
        ) : !data.ok ? (
          <ErrorNotice error={data.error} />
        ) : data.value.length === 0 ? (
          <p>Nothing imported yet.</p>
        ) : (
          <IonList>
            {data.value.map((b) => (
              <IonItem key={b.id}>
                <IonLabel>
                  {b.fileName}
                  <p>
                    {b.accountId} · {b.parserId} · {new Date(b.importedAt).toLocaleString()}
                  </p>
                </IonLabel>
                <IonNote slot="end">
                  {b.insertedCount} new / {b.duplicateCount} dup / {b.rowErrors.length} bad
                </IonNote>
              </IonItem>
            ))}
          </IonList>
        )}
      </IonCardContent>
    </IonCard>
  );
};

/** Local preview through the platform FileSource (native dialog in Electron). */
const LocalPreviewCard = () => {
  const [picked, setPicked] = useState<PickedFile[]>([]);
  const [error, setError] = useState<AppError | null>(null);

  const pick = async () => {
    const result = await getFileSource().pickCsvFiles({ multiple: true });
    if (result.ok) {
      setPicked(result.value);
      setError(null);
    } else {
      setError(result.error);
    }
  };

  return (
    <IonCard>
      <IonCardHeader>
        <IonCardTitle>Preview a local CSV</IonCardTitle>
        <IonCardSubtitle>Read on this device only; nothing is uploaded</IonCardSubtitle>
      </IonCardHeader>
      <IonCardContent>
        <IonButton onClick={() => void pick()}>Choose files…</IonButton>
        {error && <ErrorNotice error={error} />}
        <IonList>
          {picked.map((f) => (
            <IonItem key={f.name}>
              <IonLabel className="ion-text-wrap">
                {f.name}
                <p>{f.text.split(/\r?\n/, 1)[0]}</p>
              </IonLabel>
              <IonNote slot="end">{f.text.split(/\r?\n/).filter(Boolean).length - 1} rows</IonNote>
            </IonItem>
          ))}
        </IonList>
      </IonCardContent>
    </IonCard>
  );
};

export const ImportsPage = () => (
  <Page title="Imports">
    <DataFolderCard />
    <BatchesCard />
    <LocalPreviewCard />
  </Page>
);
