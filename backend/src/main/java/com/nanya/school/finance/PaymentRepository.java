package com.nanya.school.finance;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    List<Payment> findByStudentIdAndAcademicYearOrderByPaymentDateDescIdDesc(Long studentId, String academicYear);

    List<Payment> findByAcademicYearOrderByCreatedAtDesc(String academicYear);

    List<Payment> findByAcademicYear(String academicYear);

    List<Payment> findByReferenceKeyAndStatusNot(String referenceKey, PaymentStatus status);

    List<Payment> findByStatusOrderByPaymentDateAsc(PaymentStatus status);

    List<Payment> findByStatusAndPaymentDateBetween(PaymentStatus status, LocalDate from, LocalDate to);

    List<Payment> findByStatusAndValidatedAtBetween(PaymentStatus status, Instant from, Instant to);
}
