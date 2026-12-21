import { IonIcon, IonItem, IonLabel, IonNote } from '@ionic/react';
import type { AppError } from '@my-slow-fi/shared';
import { alertCircleOutline, constructOutline } from 'ionicons/icons';

/** Renders an AppError from a Result. NOT_IMPLEMENTED reads as "coming soon", not as a failure. */
export const ErrorNotice = ({ error }: { error: AppError }) => {
  const pending = error.code === 'NOT_IMPLEMENTED';
  return (
    <IonItem lines="none" color={pending ? undefined : 'danger'}>
      <IonIcon
        slot="start"
        icon={pending ? constructOutline : alertCircleOutline}
        aria-hidden="true"
      />
      <IonLabel className="ion-text-wrap">
        {error.message}
        <IonNote color={pending ? 'medium' : undefined}> ({error.code})</IonNote>
      </IonLabel>
    </IonItem>
  );
};
