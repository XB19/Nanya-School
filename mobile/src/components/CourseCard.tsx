import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, type Href } from 'expo-router';
import {
  Atom, BookOpen, Brain, Earth, FlaskConical, Landmark, Languages, Leaf, MessagesSquare, Sigma, type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { absolute } from '../lib/svg';
import type { CourseSummary, Subject } from '../lib/types';
import { C, F } from '../theme';
import { ProgressBar, T } from './ui';

const THEMES: Record<string, [string, string, LucideIcon]> = {
  MATH: ['#153a66', '#5b8fe0', Sigma], FR: ['#1d4e89', '#19aeea', BookOpen], ANG: ['#0f6f8f', '#2ec4d6', Languages],
  HG: ['#23845a', '#6cc6a0', Earth], SVT: ['#1f7a4f', '#19aeea', Leaf], PC: ['#2b3f8f', '#7c6cf0', FlaskConical],
  PHILO: ['#4b3c8f', '#5b8fe0', Brain], ALL: ['#8a5a00', '#d9a21b', MessagesSquare], ECM: ['#1d4e89', '#2e9e6a', Landmark],
};
const themeOf = (sub: Subject) => THEMES[sub.code] ?? (/scien|techno/i.test(sub.name)
  ? ['#153a66', '#19aeea', Atom] as const : ['#1d4e89', '#2e9e6a', BookOpen] as const);

export function SubjectCover({ subject, tag, height, imageUrl }: { subject: Subject; tag: string; height: number; imageUrl?: string }) {
  const [from, to, Icon] = themeOf(subject);
  const [broken, setBroken] = useState(false);
  return (
    <LinearGradient colors={[from, to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' }}>
      {imageUrl && !broken ? <Image source={{ uri: absolute(imageUrl) }} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" onError={() => setBroken(true)} /> : (
        <>
          <View style={{ position: 'absolute', right: -36, bottom: -46, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.13)' }} />
          <Icon size={height * 0.4} color="rgba(255,255,255,0.92)" strokeWidth={1.6} />
        </>
      )}
      <View style={{ position: 'absolute', left: 10, top: 10, right: 10 }}>
        <Text numberOfLines={1} style={{ alignSelf: 'flex-start', maxWidth: '100%', overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.94)', color: C.primary, fontFamily: F.semi, fontSize: 11.5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 99 }}>{tag}</Text>
      </View>
    </LinearGradient>
  );
}

export function CourseCard({ course: c, percent, width }: { course: CourseSummary; percent?: number; width?: number }) {
  const router = useRouter();
  return (
    <Pressable onPress={() => router.push(`/courses/${c.id}` as Href)} accessibilityRole="button" accessibilityLabel={`${c.title}, ${c.subject.name}, ${c.level.name}`}
      style={({ pressed }) => [{ width, backgroundColor: C.panel, borderRadius: 20, borderWidth: 1, borderColor: C.border, overflow: 'hidden' }, pressed && { opacity: 0.85 }]}>
      <SubjectCover subject={c.subject} tag={`${c.subject.name} · ${c.level.name}${c.series ? ` ${c.series}` : ''}`} height={width ? 112 : 104} imageUrl={c.coverImageUrl} />
      <View style={{ padding: 14, gap: 6 }}>
        <T v="item" numberOfLines={2} style={width ? { minHeight: 42 } : undefined}>{c.title}</T>
        {percent !== undefined ? (
          <View style={{ gap: 5 }}><ProgressBar value={percent} green={percent >= 100} /><T v="tiny">{Math.round(percent)} % · {c.lessonCount} leçons</T></View>
        ) : <T v="tiny">{c.lessonCount} leçon{c.lessonCount > 1 ? 's' : ''}{c.teacherName ? ` · ${c.teacherName}` : ''}</T>}
      </View>
    </Pressable>
  );
}
