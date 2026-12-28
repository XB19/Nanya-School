import { useRouter, type Href } from 'expo-router';
import { Bell } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useUnread } from '../lib/notifications';
import { C, F } from '../theme';
import { OfflineBanner, PageTitle, s } from './ui';

/** Page d'un onglet : bandeau NANYA SCHOOL avec la cloche, puis le contenu. */
export function TabPage({ title, subtitle, children, onRefresh, refreshing = false }: {
  title: string; subtitle?: string; children: ReactNode; onRefresh?: () => void; refreshing?: boolean;
}) {
  const router = useRouter();
  const { count } = useUnread();
  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <View style={[s.header, { paddingHorizontal: 16, gap: 10, minHeight: 58 }]}>
        <Image source={require('../../assets/images/logo.png')} style={{ width: 38, height: 38 }} resizeMode="contain" />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.extra, fontSize: 15, color: C.primary }}>NANYA SCHOOL</Text>
          <Text style={{ fontFamily: F.semi, fontSize: 9.5, color: C.green, letterSpacing: 0.5 }}>NOUS ACCOMPAGNONS</Text>
        </View>
        <Pressable onPress={() => router.push('/notifications' as Href)} style={[s.iconBtn, { backgroundColor: C.soft }]} accessibilityRole="button"
          accessibilityLabel={count ? `Notifications, ${count} non lues` : 'Notifications'}>
          <Bell size={21} color={C.primary} />
          {count > 0 && (
            <View style={{ position: 'absolute', top: -3, right: -3, minWidth: 19, height: 19, borderRadius: 10, paddingHorizontal: 4, backgroundColor: C.danger, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#fff', fontFamily: F.bold, fontSize: 11 }}>{count > 99 ? '99+' : count}</Text>
            </View>
          )}
        </Pressable>
      </View>
      <OfflineBanner />
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: 28 }]} keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[C.primary]} tintColor={C.primary} /> : undefined}>
        <PageTitle title={title} subtitle={subtitle} />
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
