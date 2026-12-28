import { BookOpen } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { CourseCard } from '../../components/CourseCard';
import { TabPage } from '../../components/TabPage';
import { Card, Chips, Empty, ErrorBox, Loader, SearchBox, T } from '../../components/ui';
import { useUser } from '../../lib/auth';
import { useApi } from '../../lib/cache';
import { classOf, isFor, searchCourses } from '../../lib/search';
import type { CourseSummary, StudentDashboard, User } from '../../lib/types';
import { NoChild } from './index';

export default function Courses() {
  return useUser().role === 'PARENT' ? <ParentCourses /> : <StudentCourses />;
}

/** Recherche et choix de la matière, communs à l'élève et au parent. */
function Catalogue({ courses, percent, grouped, empty }: { courses: CourseSummary[]; percent?: Map<number, number>; grouped?: boolean; empty: string }) {
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('');
  const found = search.trim() ? searchCourses(courses, search) : courses;
  const names = [...new Set(courses.map((c) => c.subject.name))].sort((a, b) => a.localeCompare(b));
  const chosen = names.includes(subject) ? subject : '';
  const list = found.filter((c) => !chosen || c.subject.name === chosen);
  const levels = [...new Map(list.map((c) => [c.level.id, c.level])).values()].sort((a, b) => a.position - b.position);
  const cards = (l: CourseSummary[]) => l.map((c) => <CourseCard key={c.id} course={c} percent={percent?.get(c.id)} />);
  return (
    <>
      <SearchBox value={search} onChange={setSearch} placeholder="Titre ou matière…" />
      {names.length > 1 && (
        <Chips value={chosen} onChange={setSubject} options={[{ value: '', label: 'Toutes', count: found.length },
          ...names.map((n) => ({ value: n, label: n, count: found.filter((c) => c.subject.name === n).length }))]} />
      )}
      {list.length === 0 ? <Card><Empty title={search.trim() ? 'Aucun cours trouvé' : 'Pas encore de cours'} icon={BookOpen}>{search.trim() ? 'Essaie un autre mot.' : empty}</Empty></Card>
        : grouped ? levels.map((l) => <View key={l.id} style={{ gap: 14 }}><T v="section">{l.name}</T>{cards(list.filter((c) => c.level.id === l.id))}</View>)
          : cards(list)}
    </>
  );
}

function StudentCourses() {
  const user = useUser();
  const [all, setAll] = useState(!user.levelId);
  const { data, loading, error, reload, refreshing } = useApi<CourseSummary[]>('/api/courses');
  const dash = useApi<StudentDashboard>('/api/progress/me');
  const courses = data ?? [];
  return (
    <TabPage title="Cours" subtitle="Cours, exercices et ressources." onRefresh={() => { reload(); dash.reload(); }} refreshing={refreshing}>
      {user.levelId && (
        <Chips value={all ? 'all' : 'mine'} onChange={(v) => setAll(v === 'all')}
          options={[{ value: 'mine', label: `Ma classe (${classOf(user)})` }, { value: 'all', label: 'Toutes les classes' }]} />
      )}
      {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} />
        : <Catalogue courses={all ? courses : courses.filter((c) => isFor(c, user))} grouped={all} percent={new Map(dash.data?.courses.map((c) => [c.courseId, c.percent]))} empty="Les cours apparaîtront ici dès que tes professeurs les publieront." />}
    </TabPage>
  );
}

function ParentCourses() {
  const children = useApi<User[]>('/api/parent/children');
  const courses = useApi<CourseSummary[]>('/api/courses');
  const [id, setId] = useState('');
  const list = children.data ?? [];
  const child = list.find((c) => String(c.id) === id) ?? list[0];
  const reload = () => { children.reload(); courses.reload(); };
  const error = children.error ?? courses.error;
  return (
    <TabPage title={list.length === 1 ? `Cours de ${child.firstName}` : 'Cours de mes enfants'} subtitle="Consultez les leçons de votre enfant pour l'aider à réviser." onRefresh={reload} refreshing={courses.refreshing}>
      {error ? <ErrorBox message={error} onRetry={reload} /> : children.loading || courses.loading ? <Loader /> : !child ? <NoChild /> : (
        <>
          {list.length > 1 && <Chips value={String(child.id)} onChange={setId} options={list.map((c) => ({ value: String(c.id), label: classOf(c) ? `${c.firstName} (${classOf(c)})` : c.firstName }))} />}
          <Catalogue key={child.id} courses={(courses.data ?? []).filter((c) => isFor(c, child))}
            empty={child.levelId ? `Les cours de ${child.firstName} apparaîtront ici dès que ses professeurs les publieront.` : `L'établissement doit indiquer la classe de ${child.firstName}.`} />
        </>
      )}
    </TabPage>
  );
}
