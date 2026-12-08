import type { QuestionView } from '../api/types';

export interface AnswerState { choiceIds: number[]; text: string }

/** Saisie de la réponse d'un élève pour une question. */
export default function QuestionInput({ q, value, onChange, reveal }: {
  q: QuestionView; value: AnswerState; onChange: (v: AnswerState) => void; reveal?: boolean;
}) {
  if (q.type === 'SHORT_ANSWER' || q.type === 'OPEN') {
    return q.type === 'OPEN'
      ? <textarea className="textarea mt-2" value={value.text} disabled={reveal} placeholder="Ta réponse…"
          onChange={(e) => onChange({ ...value, text: e.target.value })} />
      : <input className="input mt-2" value={value.text} disabled={reveal} placeholder="Ta réponse…"
          onChange={(e) => onChange({ ...value, text: e.target.value })} />;
  }
  const multiple = q.type === 'MULTIPLE_CHOICE';
  return (
    <div>
      {multiple && <div className="tiny muted mt-1">Plusieurs réponses possibles</div>}
      {q.choices.map((c) => {
        const selected = value.choiceIds.includes(c.id);
        let cls = selected ? 'selected' : '';
        if (reveal && c.correct) cls = 'correct';
        else if (reveal && selected && !c.correct) cls = 'wrong';
        return (
          <label key={c.id} className={`choice ${cls}`}>
            <input type={multiple ? 'checkbox' : 'radio'} name={`q-${q.id}`} checked={selected} disabled={reveal}
              onChange={() => onChange({
                ...value,
                choiceIds: multiple
                  ? (selected ? value.choiceIds.filter((x) => x !== c.id) : [...value.choiceIds, c.id])
                  : [c.id],
              })} />
            <span>{c.text}</span>
          </label>
        );
      })}
    </div>
  );
}
