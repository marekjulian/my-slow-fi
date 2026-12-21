import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonInput,
  IonItem,
  IonList,
} from '@ionic/react';
import {
  formatCents,
  parseMoneyToCents,
  parsePercentToBps,
  type FiPlanSettingsInput,
} from '@my-slow-fi/shared';
import { useState, type FormEvent } from 'react';
import { useFiProjection } from '../api/hooks';
import { ErrorNotice } from '../components/ErrorNotice';
import { Page } from '../components/Page';

type FieldKey =
  | 'startingBalanceCents'
  | 'annualContributionCents'
  | 'annualSpendingCents'
  | 'annualOtherIncomeCents'
  | 'expectedRealReturnBps'
  | 'withdrawalRateBps';

const FIELDS: { key: FieldKey; label: string; unit: 'usd' | 'pct'; initial: string }[] = [
  { key: 'startingBalanceCents', label: 'Invested today ($)', unit: 'usd', initial: '100000' },
  { key: 'annualContributionCents', label: 'Added per year ($)', unit: 'usd', initial: '20000' },
  {
    key: 'annualSpendingCents',
    label: 'Spending per year in retirement ($)',
    unit: 'usd',
    initial: '40000',
  },
  {
    key: 'annualOtherIncomeCents',
    label: 'Part-time income per year ($)',
    unit: 'usd',
    initial: '0',
  },
  { key: 'expectedRealReturnBps', label: 'Real return (%)', unit: 'pct', initial: '5' },
  { key: 'withdrawalRateBps', label: 'Withdrawal rate (%)', unit: 'pct', initial: '4' },
];

export const FiPlanPage = () => {
  const projection = useFiProjection();
  const [values, setValues] = useState<Record<FieldKey, string>>(
    () => Object.fromEntries(FIELDS.map((f) => [f.key, f.initial])) as Record<FieldKey, string>,
  );
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({});

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errors: Partial<Record<FieldKey, string>> = {};
    const settings: Partial<Record<FieldKey, number>> = {};
    for (const f of FIELDS) {
      const parsed = (f.unit === 'usd' ? parseMoneyToCents : parsePercentToBps)(values[f.key]);
      if (parsed.ok) settings[f.key] = parsed.value;
      else errors[f.key] = parsed.error;
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length === 0) projection.mutate(settings as FiPlanSettingsInput);
  };

  const result = projection.data;

  return (
    <Page title="FI plan">
      <form onSubmit={submit}>
        <IonList>
          {FIELDS.map((f) => (
            <IonItem key={f.key}>
              <IonInput
                label={f.label}
                labelPlacement="stacked"
                inputmode="decimal"
                value={values[f.key]}
                errorText={fieldErrors[f.key]}
                className={fieldErrors[f.key] ? 'ion-invalid ion-touched' : undefined}
                onIonInput={(e) =>
                  setValues((v) => ({ ...v, [f.key]: String(e.detail.value ?? '') }))
                }
              />
            </IonItem>
          ))}
        </IonList>
        <IonButton type="submit" disabled={projection.isPending}>
          Project
        </IonButton>
      </form>

      {result && !result.ok && <ErrorNotice error={result.error} />}
      {result?.ok && (
        <IonCard>
          <IonCardHeader>
            <IonCardTitle>
              {result.value.yearsToFi === null
                ? 'FI not reached within the projection horizon'
                : `FI in ${result.value.yearsToFi} years`}
            </IonCardTitle>
          </IonCardHeader>
          <IonCardContent>
            <p>FI number: {formatCents(result.value.fiNumberCents)} (today’s dollars)</p>
            <table className="data">
              <thead>
                <tr>
                  <th>Year</th>
                  <th className="num">Growth</th>
                  <th className="num">Added</th>
                  <th className="num">Balance</th>
                </tr>
              </thead>
              <tbody>
                {result.value.points.map((p) => (
                  <tr key={p.year}>
                    <td>{p.year}</td>
                    <td className="num">{formatCents(p.growthCents)}</td>
                    <td className="num">{formatCents(p.contributionsCents)}</td>
                    <td className="num">{formatCents(p.balanceCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </IonCardContent>
        </IonCard>
      )}
    </Page>
  );
};
