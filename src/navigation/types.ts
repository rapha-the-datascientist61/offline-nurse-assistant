import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type RootStackParamList = {
  Home: undefined;
  Patients: undefined;
  PatientDetail: { id: string };
  PatientForm: { mode: 'create' } | { mode: 'edit'; id: string };

  VisitDetail: { id: string };
  VisitForm:
    | { mode: 'create'; patientId: string }
    | { mode: 'edit'; id: string };
  VitalsForm:
    | { mode: 'create'; visitId: string }
    | { mode: 'edit'; id: string };

  Reports: { date?: string } | undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
