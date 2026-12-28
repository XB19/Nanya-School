import { useRouter, type Href } from 'expo-router';
import { ArrowLeft, Check, ChevronDown, ChevronRight, CircleAlert, CircleCheck, Info, Search, TriangleAlert, X, type LucideIcon } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView,
  StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOnline } from '../lib/api';
import { initials } from '../lib/format';
import { C, F, TONES, type Tone } from '../theme';

/* ------------------------------------------------------------------ Texte */
const VARIANTS = {
  title: { fontFamily: F.extra, fontSize: 26, lineHeight: 33, color: C.text },
  section: { fontFamily: F.semi, fontSize: 18, lineHeight: 24, color: C.text },
  item: { fontFamily: F.semi, fontSize: 15, lineHeight: 21, color: C.text },
  body: { fontFamily: F.regular, fontSize: 15, lineHeight: 23, color: C.text2 },
  strong: { fontFamily: F.bold, fontSize: 15, lineHeight: 22, color: C.text },
  small: { fontFamily: F.regular, fontSize: 13.5, lineHeight: 20, color: C.muted },
  tiny: { fontFamily: F.medium, fontSize: 12, lineHeight: 17, color: C.muted },
  eyebrow: { fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: C.cyanText },
  big: { fontFamily: F.extra, fontSize: 40, lineHeight: 48, color: C.primary },
} satisfies Record<string, TextStyle>;

export function T({ v = 'body', color, style, ...p }: TextProps & { v?: keyof typeof VARIANTS; color?: string }) {
  return <Text {...p} style={[VARIANTS[v], color ? { color } : null, style]} />;
}

/* ------------------------------------------------------------------ Mise en page */
export const Row = ({ children, style, between }: { children: ReactNode; style?: StyleProp<ViewStyle>; between?: boolean }) =>
  <View style={[s.row, between && { justifyContent: 'space-between' }, style]}>{children}</View>;

export function OfflineBanner() {
  if (useOnline()) return null;
  return (
    <View style={s.offline} accessibilityRole="alert">
      <T v="tiny" color={C.warningText}>Hors connexion : voici les dernières données enregistrées.</T>
    </View>
  );
}

/** Écran avec retour, titre et contenu qui défile (tirer vers le bas pour actualiser). */
export function Screen({ title, children, onRefresh, refreshing = false, footer, right, scroll = true, back = true }: {
  title?: string; children: ReactNode; onRefresh?: () => void; refreshing?: boolean; footer?: ReactNode; right?: ReactNode;
  scroll?: boolean; back?: boolean;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <View style={s.header}>
        {back && (
          <Pressable style={s.iconBtn} accessibilityRole="button" accessibilityLabel="Retour" hitSlop={8}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
            <ArrowLeft size={22} color={C.primary} />
          </Pressable>
        )}
        <T v="item" style={{ flex: 1 }} numberOfLines={1}>{title}</T>
        {right}
      </View>
      <OfflineBanner />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        {scroll ? (
          <ScrollView contentContainerStyle={[s.content, { paddingBottom: footer ? 20 : 28 + insets.bottom }]} keyboardShouldPersistTaps="handled"
            refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[C.primary]} tintColor={C.primary} /> : undefined}>
            {children}
          </ScrollView>
        ) : <View style={{ flex: 1 }}>{children}</View>}
        {footer && <View style={[s.footer, { paddingBottom: 12 + insets.bottom }]}>{footer}</View>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Card({ title, action, blue, children, style }: {
  title?: string; action?: ReactNode; blue?: boolean; children?: ReactNode; style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[s.card, blue && s.cardBlue, style]}>
      {title && <Row between style={{ marginBottom: 12 }}><T v="section" style={{ flexShrink: 1 }}>{title}</T>{action}</Row>}
      {children}
    </View>
  );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return <View><T v="title" accessibilityRole="header">{title}</T>{subtitle ? <T color={C.muted} style={{ marginTop: 2 }}>{subtitle}</T> : null}</View>;
}

/* ------------------------------------------------------------------ Boutons */
type Kind = 'primary' | 'outline' | 'ghost' | 'success' | 'danger';
const KINDS: Record<Kind, { bg: string; fg: string; border: string }> = {
  primary: { bg: C.primary, fg: '#fff', border: C.primary }, outline: { bg: '#fff', fg: C.primary, border: C.border },
  ghost: { bg: C.primary50, fg: C.primary, border: C.primary50 }, success: { bg: C.green600, fg: '#fff', border: C.green600 },
  danger: { bg: '#fff', fg: C.danger, border: C.border },
};
export function Button({ label, hint, onPress, icon: Icon, kind = 'primary', small, disabled, busy, style }: {
  label: string; hint?: string; onPress: () => void; icon?: LucideIcon; kind?: Kind; small?: boolean; disabled?: boolean; busy?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const k = KINDS[kind];
  return (
    <Pressable onPress={onPress} disabled={disabled || busy} accessibilityRole="button" accessibilityLabel={hint} accessibilityState={{ disabled: !!(disabled || busy), busy: !!busy }}
      style={({ pressed }) => [s.btn, small && s.btnSm, { backgroundColor: k.bg, borderColor: k.border, opacity: disabled || busy ? 0.55 : pressed ? 0.85 : 1 }, style]}>
      {busy ? <ActivityIndicator size="small" color={k.fg} /> : Icon ? <Icon size={small ? 16 : 18} color={k.fg} /> : null}
      {label !== '' && <Text style={{ fontFamily: F.semi, fontSize: small ? 13.5 : 15, color: k.fg, flexShrink: 1, textAlign: 'center' }}>{label}</Text>}
    </Pressable>
  );
}

export const Link = ({ label, onPress }: { label: string; onPress: () => void }) =>
  <Pressable onPress={onPress} accessibilityRole="link" hitSlop={10}><Text style={{ fontFamily: F.semi, fontSize: 14, color: C.primary }}>{label}</Text></Pressable>;

/* ------------------------------------------------------------------ Petits éléments */
export function Badge({ label, tone = 'info' }: { label: string; tone?: Tone }) {
  return <View style={[s.badge, { backgroundColor: TONES[tone].bg }]}><Text style={{ fontFamily: F.semi, fontSize: 12, color: TONES[tone].fg }}>{label}</Text></View>;
}

export function Notice({ tone = 'info', children, title }: { tone?: Tone; children: ReactNode; title?: string }) {
  const Icon = tone === 'success' ? CircleCheck : tone === 'warning' ? TriangleAlert : tone === 'danger' ? CircleAlert : Info;
  return (
    <View style={[s.notice, { backgroundColor: TONES[tone].bg }]} accessibilityRole={tone === 'danger' ? 'alert' : undefined}>
      <Icon size={18} color={TONES[tone].fg} style={{ marginTop: 2 }} />
      <View style={{ flex: 1 }}>
        {title && <T v="item" color={TONES[tone].fg}>{title}</T>}
        {typeof children === 'string' ? <T v="small" color={TONES[tone].fg}>{children}</T> : children}
      </View>
    </View>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={{ gap: 10 }}>
      <Notice tone="danger">{message}</Notice>
      {onRetry && <Button label="Réessayer" kind="outline" small onPress={onRetry} style={{ alignSelf: 'flex-start' }} />}
    </View>
  );
}

export const Loader = () => <View style={{ padding: 40 }} accessibilityLabel="Chargement"><ActivityIndicator size="large" color={C.primary} /></View>;

export function Empty({ title, children, icon: Icon }: { title: string; children?: ReactNode; icon?: LucideIcon }) {
  return (
    <View style={s.empty}>
      {Icon && <Icon size={30} color={C.muted2} />}
      <T v="item" style={{ textAlign: 'center' }}>{title}</T>
      {typeof children === 'string' ? <T v="small" style={{ textAlign: 'center' }}>{children}</T> : children}
    </View>
  );
}

export function Avatar({ first, last, size = 44 }: { first?: string; last?: string; size?: number }) {
  return (
    <LinearGradient colors={[C.sky, C.primary]} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: F.bold, color: '#fff', fontSize: size * 0.36 }}>{initials(first, last)}</Text>
    </LinearGradient>
  );
}

export function ProgressBar({ value, green }: { value: number; green?: boolean }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <View style={s.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(v) }}>
      <View style={{ width: `${v}%`, height: '100%', borderRadius: 99, backgroundColor: green ? C.green : C.primary }} />
    </View>
  );
}

export function IconTile({ icon: Icon, tone = 'info' }: { icon: LucideIcon; tone?: Tone }) {
  return <View style={[s.tile, { backgroundColor: TONES[tone].bg }]}><Icon size={20} color={TONES[tone].fg} /></View>;
}

export function Stats({ items }: { items: { icon: LucideIcon; value: string | number; label: string; tone?: Tone }[] }) {
  return (
    <View style={s.stats}>
      {items.map((i) => (
        <View key={i.label} style={s.stat}>
          <IconTile icon={i.icon} tone={i.tone} />
          <T v="section" style={{ fontFamily: F.bold, marginTop: 8 }}>{i.value}</T>
          <T v="tiny">{i.label}</T>
        </View>
      ))}
    </View>
  );
}

/** Ligne d'une liste ; cliquable si `to` ou `onPress` est donné. */
export function Item({ left, title, sub, right, to, onPress, first }: {
  left?: ReactNode; title: string; sub?: string; right?: ReactNode; to?: string; onPress?: () => void; first?: boolean;
}) {
  const router = useRouter();
  const press = onPress ?? (to ? () => router.push(to as Href) : undefined);
  const body = (
    <>
      {left}
      <View style={{ flex: 1 }}>
        <T v="item">{title}</T>
        {sub ? <T v="small">{sub}</T> : null}
      </View>
      {right}
      {press && right === undefined && <ChevronRight size={18} color={C.muted2} />}
    </>
  );
  const style = [s.item, first && { borderTopWidth: 0 }];
  return press
    ? <Pressable onPress={press} accessibilityRole="button" style={({ pressed }) => [style, pressed && { opacity: 0.6 }]}>{body}</Pressable>
    : <View style={style}>{body}</View>;
}

/* ------------------------------------------------------------------ Choix et saisie */
export interface Option { value: string; label: string; count?: number }
export function Chips({ options, value, onChange }: { options: Option[]; value: string; onChange: (v: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }} keyboardShouldPersistTaps="handled">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="button" accessibilityState={{ selected: on }}
            style={[s.chip, on && { backgroundColor: C.primary, borderColor: C.primary }]}>
            <Text style={{ fontFamily: F.semi, fontSize: 13.5, color: on ? '#fff' : C.text2 }}>{o.label}{o.count !== undefined ? `  ${o.count}` : ''}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <View style={s.search}>
      <Search size={18} color={C.muted} />
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={C.muted} accessibilityLabel={placeholder}
        autoCorrect={false} style={[s.input, { flex: 1, borderWidth: 0, backgroundColor: 'transparent', paddingHorizontal: 0 }]} />
      {value !== '' && <Pressable onPress={() => onChange('')} hitSlop={12} accessibilityRole="button" accessibilityLabel="Effacer"><X size={18} color={C.muted} /></Pressable>}
    </View>
  );
}

export function Input({ label, error, right, style, ...p }: TextInputProps & { label: string; error?: string; right?: ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <T v="tiny" style={{ fontFamily: F.semi, fontSize: 13 }} color={C.text2}>{label}</T>
      <View>
        <TextInput {...p} accessibilityLabel={label} placeholderTextColor={C.muted2}
          style={[s.input, p.multiline && { height: 110, paddingTop: 12, textAlignVertical: 'top' }, error ? { borderColor: C.danger } : null, right ? { paddingRight: 48 } : null, style]} />
        {right && <View style={{ position: 'absolute', right: 6, top: 5 }}>{right}</View>}
      </View>
      {error && <T v="tiny" color={C.danger}>{error}</T>}
    </View>
  );
}

/** Liste de choix ouverte en bas de l'écran. */
export function Select({ label, value, options, onChange, error, placeholder = 'Choisir…' }: {
  label: string; value: string; options: Option[]; onChange: (v: string) => void; error?: string; placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const current = options.find((o) => o.value === value);
  return (
    <View style={{ gap: 6 }}>
      <T v="tiny" style={{ fontFamily: F.semi, fontSize: 13 }} color={C.text2}>{label}</T>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${label} : ${current?.label ?? placeholder}`}
        style={[s.input, s.row, { justifyContent: 'space-between' }, error ? { borderColor: C.danger } : null]}>
        <Text numberOfLines={1} style={{ fontFamily: F.regular, fontSize: 15, color: current ? C.text : C.muted2, flex: 1 }}>{current?.label ?? placeholder}</Text>
        <ChevronDown size={18} color={C.muted} />
      </Pressable>
      {error && <T v="tiny" color={C.danger}>{error}</T>}
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={s.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Fermer" />
        <View style={[s.sheet, { paddingBottom: 12 + insets.bottom }]}>
          <T v="section" style={{ marginBottom: 8 }}>{label}</T>
          <FlatList data={options} keyExtractor={(o) => o.value} ListEmptyComponent={<Empty title="Aucun choix disponible" />} renderItem={({ item }) => (
            <Pressable onPress={() => { onChange(item.value); setOpen(false); }} style={s.option} accessibilityRole="button">
              <T style={{ flex: 1, color: C.text }}>{item.label}</T>{item.value === value && <Check size={18} color={C.primary} />}
            </Pressable>
          )} />
        </View>
      </Modal>
    </View>
  );
}

export function Sheet({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1, justifyContent: 'flex-end' }} behavior="padding">
        <Pressable style={s.backdrop} onPress={onClose} accessibilityLabel="Fermer" />
        <View style={[s.sheet, { maxHeight: '88%', paddingBottom: 16 + insets.bottom }]}>
          <Row between style={{ marginBottom: 12 }}>
            <T v="section" style={{ flex: 1 }}>{title}</T>
            <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Fermer"><X size={22} color={C.muted} /></Pressable>
          </Row>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 14 }}>{children}</ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Question oui / non. */
export function ask(title: string, message: string, yes: string): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${title}\n${message}`));
  return new Promise((resolve) => Alert.alert(title, message, [
    { text: 'Annuler', style: 'cancel', onPress: () => resolve(false) }, { text: yes, onPress: () => resolve(true) },
  ], { cancelable: true, onDismiss: () => resolve(false) }));
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.shell },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, minHeight: 52, backgroundColor: C.panel, borderBottomWidth: 1, borderBottomColor: C.border },
  iconBtn: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  content: { padding: 16, gap: 16 },
  footer: { paddingHorizontal: 16, paddingTop: 12, backgroundColor: C.panel, borderTopWidth: 1, borderTopColor: C.border },
  offline: { backgroundColor: C.warning50, paddingHorizontal: 16, paddingVertical: 7 },
  card: { backgroundColor: C.panel, borderWidth: 1, borderColor: C.border, borderRadius: 20, padding: 18 },
  cardBlue: { backgroundColor: C.primary50, borderColor: C.primary100 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  btnSm: { minHeight: 40, paddingHorizontal: 13, paddingVertical: 8 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  notice: { flexDirection: 'row', gap: 10, padding: 13, borderRadius: 14 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 22, paddingHorizontal: 12 },
  track: { height: 8, borderRadius: 99, backgroundColor: C.border2, overflow: 'hidden' },
  tile: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  stat: { flexGrow: 1, flexBasis: '45%', backgroundColor: C.panel, borderWidth: 1, borderColor: C.border, borderRadius: 16, padding: 14 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderTopWidth: 1, borderTopColor: C.border2 },
  chip: { paddingHorizontal: 14, minHeight: 40, justifyContent: 'center', borderRadius: 99, backgroundColor: C.panel, borderWidth: 1, borderColor: C.border },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: 14, backgroundColor: C.panel, borderWidth: 1, borderColor: C.border },
  input: { minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: C.border, backgroundColor: C.panel, paddingHorizontal: 14, fontFamily: F.regular, fontSize: 15, color: C.text },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(16,28,46,0.45)' },
  sheet: { marginTop: 'auto', maxHeight: '75%', backgroundColor: C.panel, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  option: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, borderTopWidth: 1, borderTopColor: C.border2 },
});
