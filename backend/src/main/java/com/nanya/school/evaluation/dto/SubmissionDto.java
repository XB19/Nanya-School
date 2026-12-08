package com.nanya.school.evaluation.dto;

import com.nanya.school.evaluation.Answer;
import com.nanya.school.evaluation.QuestionType;
import com.nanya.school.evaluation.Submission;
import com.nanya.school.evaluation.SubmissionStatus;

import java.time.Instant;
import java.util.List;
import java.util.Set;

public record SubmissionDto(Long id, Long assessmentId, String assessmentTitle, String subjectName,
                            Long studentId, String studentName, int attemptNumber, SubmissionStatus status,
                            double score, double maxScore, double scoreOn20, Instant submittedAt,
                            Instant gradedAt, String teacherFeedback, List<AnswerDto> answers) {

    public static SubmissionDto from(Submission s, boolean withAnswers) {
        return new SubmissionDto(s.getId(), s.getAssessment().getId(), s.getAssessment().getTitle(),
                s.getAssessment().getCourse().getSubject().getName(), s.getStudent().getId(),
                s.getStudent().getFullName(), s.getAttemptNumber(), s.getStatus(), s.getScore(), s.getMaxScore(),
                s.getScoreOn20(), s.getSubmittedAt(), s.getGradedAt(), s.getTeacherFeedback(),
                withAnswers ? s.getAnswers().stream().map(AnswerDto::from).toList() : null);
    }

    public record AnswerDto(Long id, Long questionId, String questionText, QuestionType questionType,
                            Set<Long> choiceIds, List<String> choiceTexts, String text, Double pointsAwarded,
                            double maxPoints,
                            Boolean correct, String comment, String explanation) {
        static AnswerDto from(Answer a) {
            return new AnswerDto(a.getId(), a.getQuestion().getId(), a.getQuestion().getText(),
                    a.getQuestion().getType(), Set.copyOf(a.getSelectedChoiceIds()),
                    a.getQuestion().getChoices().stream().filter(c -> a.getSelectedChoiceIds().contains(c.getId()))
                            .map(c -> c.getText()).toList(),
                    a.getTextAnswer(),
                    a.getPointsAwarded(), a.getQuestion().getPoints(), a.getCorrect(), a.getComment(),
                    a.getQuestion().getExplanation());
        }
    }
}
