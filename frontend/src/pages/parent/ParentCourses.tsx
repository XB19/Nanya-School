import { BookOpen, Users } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import type { CourseSummary, User } from '../../api/types';
import CourseCard from '../../components/CourseCard';
import { FilterTabs, SearchBox } from '../../components/Filters';
import { Card, Empty, ErrorBox, Loader, PageHeader } from '../../components/ui';
import { searchCourses } from '../../utils/search';
import { useFetch } from '../../utils/useFetch';

/** Cours au programme de l'enfant : son niveau, et sa série ou un cours commun au lycée. */
const isFor = (c: CourseSummary, child: User) =>
  c.level.id === child.levelId && (!c.series || !child.series || c.series === child.series);

const classOf = (child: User) => [child.levelName, child.series].filter(Boolean).join(' ');

export default function ParentCourses() {
  const [params, setParams] = useSearchParams();
  const urlSearch = params.get('q') ?? '';
  const [search, setSearch] = useState(urlSearch);
  const [seen, setSeen] = useState(urlSearch);
  if (urlSearch !== seen) { setSeen(urlSearch); setSearch(urlSearch); }

  const { data, loading, error, reload } = useFetch(async () => {
    const [children, courses] = await Promise.all([
      api.get<User[]>('/api/parent/children'), api.get<CourseSummary[]>('/api/courses')]);
    return { children, courses };
  });
  if (loading) return <Loader />;
  if (error || !data) return <ErrorBox message={error ?? 'Erreur'} onRetry={reload} />;

  const { children } = data;
  const coursesOf = (child: User) => data.courses.filter((c) => isFor(c, child));
  const found = (child: User) => searchCourses(coursesOf(child), search);
  // Sans choix du parent : le premier enfant dont la classe répond à la recherche venue de la barre du haut.
  const child = children.find((c) => String(c.id) === params.get('childId'))
    ?? children.find((c) => searchCourses(coursesOf(c), urlSearch).length > 0) ?? children[0];
  const list = child ? found(child) : [];
  const several = children.length > 1;

  const choose = (id: string) => {
    const next = new URLSearchParams(params);
    next.set('childId', id);
    setParams(next, { replace: true });
  };

  return (
    <>
      <PageHeader title={several ? 'Cours de mes enfants' : child ? `Cours de ${child.firstName}` : 'Cours de mes enfants'}
        subtitle="Consultez les leçons de votre enfant pour l'aider à réviser." />

      {!child ? (
        <Card><Empty title="Aucun enfant rattaché" icon={<Users />}>Contactez l'établissement pour rattacher le compte de votre enfant au vôtre.</Empty></Card>
      ) : (
        <>
          <div className="filters mb-3">
            {several && (
              <FilterTabs label="Choisir un enfant" value={String(child.id)} onChange={choose}
                options={children.map((c) => ({ value: String(c.id), label: classOf(c) ? `${c.firstName} (${classOf(c)})` : c.firstName, count: found(c).length }))} />
            )}
            <div style={{ flex: '1 1 260px', minWidth: 0 }}>
              <SearchBox value={search} onChange={setSearch} placeholder="Titre ou matière…" />
            </div>
          </div>

          {!several && classOf(child) && <h2 className="group-title">{classOf(child)} <span>{list.length} cours</span></h2>}
          {!list.length ? (
            <Card>
              {!child.levelId ? (
                <Empty title="Classe non renseignée" icon={<BookOpen />}>L'établissement doit indiquer la classe de {child.firstName} pour afficher ses cours.</Empty>
              ) : search.trim() ? (
                <Empty title="Aucun cours trouvé" icon={<BookOpen />}>Essayez un autre mot.</Empty>
              ) : (
                <Empty title="Pas encore de cours" icon={<BookOpen />}>Les cours de {child.firstName} apparaîtront ici dès que ses professeurs les publieront.</Empty>
              )}
            </Card>
          ) : (
            <div className="grid grid-4">{list.map((c) => <CourseCard key={c.id} course={c} />)}</div>
          )}
        </>
      )}
    </>
  );
}
