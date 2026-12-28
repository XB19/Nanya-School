import { Tabs } from 'expo-router/js-tabs';
import { BookOpen, ClipboardList, GraduationCap, House, Menu, Users, Wallet, type LucideIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUser } from '../../lib/auth';
import { C, F } from '../../theme';

const TABS: [string, string, LucideIcon, 'STUDENT' | 'PARENT' | null][] = [
  ['index', 'Accueil', House, null], ['enfants', 'Enfants', Users, 'PARENT'], ['cours', 'Cours', BookOpen, null],
  ['evaluations', 'Évaluations', ClipboardList, 'STUDENT'], ['notes', 'Notes', GraduationCap, 'STUDENT'], ['frais', 'Scolarité', Wallet, 'PARENT'],
  ['plus', 'Plus', Menu, null],
];

export default function TabsLayout() {
  const { role } = useUser();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarActiveTintColor: C.primary, tabBarInactiveTintColor: C.muted, tabBarHideOnKeyboard: true,
      tabBarLabelStyle: { fontFamily: F.semi, fontSize: 11, lineHeight: 15 }, tabBarStyle: { height: 60 + bottom, paddingTop: 4, backgroundColor: C.panel, borderTopColor: C.border },
    }}>
      {TABS.map(([name, title, Icon, only]) => (
        <Tabs.Screen key={name} name={name} options={{ title, href: only && only !== role ? null : undefined, tabBarIcon: ({ color }) => <Icon size={22} color={color as string} /> }} />
      ))}
    </Tabs>
  );
}
