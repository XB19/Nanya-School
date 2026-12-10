package com.nanya.school.finance;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface BankStatementLineRepository extends JpaRepository<BankStatementLine, Long> {
    List<BankStatementLine> findAllByOrderByOperationDateDescIdDesc();

    List<BankStatementLine> findByStatusOrderByOperationDateDesc(BankLineStatus status);

    boolean existsByReferenceKeyAndAmountAndOperationDate(String referenceKey, long amount, LocalDate date);

    Optional<BankStatementLine> findByPaymentId(Long paymentId);

    long countByStatus(BankLineStatus status);
}
