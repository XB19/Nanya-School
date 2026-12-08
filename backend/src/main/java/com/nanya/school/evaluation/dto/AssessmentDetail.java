package com.nanya.school.evaluation.dto;

import com.nanya.school.evaluation.Assessment;
import com.nanya.school.evaluation.Question;
import com.nanya.school.evaluation.QuestionType;

import java.util.List;

public record AssessmentDetail(AssessmentSummary summary, String instructions, List<QuestionView> questions) {

    /** @param reveal true = inclut les bonnes réponses (enseignant / correction). */
    public static AssessmentDetail from(Assessment a, boolean reveal) {
        return new AssessmentDetail(AssessmentSummary.from(a), a.getInstructions(),
                a.getQuestions().stream().map(q -> QuestionView.from(q, reveal)).toList());
    }

    public record QuestionView(Long id, String text, QuestionType type, double points, int position,
                               List<ChoiceView> choices, String expectedAnswer, String explanation) {
        static QuestionView from(Question q, boolean reveal) {
            return new QuestionView(q.getId(), q.getText(), q.getType(), q.getPoints(), q.getPosition(),
                    q.getChoices().stream()
                            .map(c -> new ChoiceView(c.getId(), c.getText(), reveal ? c.isCorrect() : null))
                            .toList(),
                    reveal ? q.getExpectedAnswer() : null, reveal ? q.getExplanation() : null);
        }
    }

    public record ChoiceView(Long id, String text, Boolean correct) {
    }
}
