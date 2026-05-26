import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HomeScreen } from '../screens/HomeScreen';
import { PatientListScreen } from '../screens/PatientListScreen';
import { PatientDetailScreen } from '../screens/PatientDetailScreen';
import { PatientFormScreen } from '../screens/PatientFormScreen';
import { VisitDetailScreen } from '../screens/VisitDetailScreen';
import { VisitFormScreen } from '../screens/VisitFormScreen';
import { VitalsFormScreen } from '../screens/VitalsFormScreen';
import { ReportsScreen } from '../screens/ReportsScreen';
import { SyncBadge } from '../components';
import { colors } from '../theme';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.textInverse,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: colors.background },
        headerRight: () => <SyncBadge />,
      }}
    >
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: 'Offline Nurse Assistant' }}
      />
      <Stack.Screen
        name="Patients"
        component={PatientListScreen}
        options={{ title: 'Patients' }}
      />
      <Stack.Screen
        name="PatientDetail"
        component={PatientDetailScreen}
        options={{ title: 'Patient details' }}
      />
      <Stack.Screen
        name="PatientForm"
        component={PatientFormScreen}
        options={{ title: 'Patient' }}
      />
      <Stack.Screen
        name="VisitDetail"
        component={VisitDetailScreen}
        options={{ title: 'Visit details' }}
      />
      <Stack.Screen
        name="VisitForm"
        component={VisitFormScreen}
        options={{ title: 'Visit' }}
      />
      <Stack.Screen
        name="VitalsForm"
        component={VitalsFormScreen}
        options={{ title: 'Vitals' }}
      />
      <Stack.Screen
        name="Reports"
        component={ReportsScreen}
        options={{ title: 'Daily summary' }}
      />
    </Stack.Navigator>
  );
}
