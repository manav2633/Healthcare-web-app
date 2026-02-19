package org.unidoc.emr.repositories;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.CrudRepository;
import org.springframework.data.repository.query.Param;
import org.unidoc.emr.models.Invoice;

import java.time.LocalDate;
import java.util.Map;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Page;

public interface InvoiceRepository extends CrudRepository<Invoice, Long> {
    @Query(nativeQuery = true, 
       countQuery = """
            SELECT COUNT(1)
            FROM INVOICE I
            JOIN USERS PA ON I.PATIENT_ID = PA.ID
            LEFT JOIN USERS DR ON I.CREATED_BY = DR.ID
            WHERE
                (:tenantId IS NULL OR I.TENANT_ID = :tenantId)
                AND (:branchId IS NULL OR I.BRANCH_ID = :branchId)
                AND (
                    :search IS NULL OR
                    LOWER(CONCAT(
                        I.INVOICE_NO, ' ',
                        PA.FIRST_NAME, ' ', COALESCE(PA.LAST_NAME, ''), ' ',
                        PA.MOBILE
                    )) LIKE LOWER(CONCAT('%', :search, '%'))
                )
                AND (:invoiceFrom IS NULL OR CAST(I.CREATED_AT AS DATE) >= :invoiceFrom)
                AND (:invoiceTo IS NULL OR CAST(I.CREATED_AT AS DATE) <= :invoiceTo)
            """,
       value = """
            SELECT
                I.ID AS invoiceId,
                I.INVOICE_NO AS invoiceNo,
                I.TOTAL_AMOUNT AS totalAmount,
                I.PAID_AMOUNT AS paidAmount,
                I.BALANCE_AMOUNT AS balanceAmount,
                I.STATUS AS status,
                PA.ID AS patientId,
                PA.FIRST_NAME || ' ' || COALESCE(PA.LAST_NAME, '') AS patientName,
                PA.DATE_OF_BIRTH AS patientDob,
                PA.GENDER AS patientGender,
                PA.MOBILE AS patientMobile,
                DR.ID AS doctorId,
                DR.FIRST_NAME || ' ' || COALESCE(DR.LAST_NAME, '') AS doctorName,
                CAST(I.CREATED_AT AS DATE) AS visitDate,
                I.CREATED_BY AS createdBy,
                I.CREATED_AT AS createdAt,
                CASE
                    WHEN I.APPOINTMENT_ID IS NOT NULL THEN 'OPD'
                    WHEN I.ADMISSION_ID IS NOT NULL THEN 'IPD'
                    ELSE 'OTHER'
                END AS type
            FROM INVOICE I
            JOIN USERS PA ON I.PATIENT_ID = PA.ID
            LEFT JOIN USERS DR ON I.CREATED_BY = DR.ID
            WHERE
                (:tenantId IS NULL OR I.TENANT_ID = :tenantId)
                AND (:branchId IS NULL OR I.BRANCH_ID = :branchId)
                AND (
                    :search IS NULL OR
                    LOWER(CONCAT(
                        I.INVOICE_NO, ' ',
                        PA.FIRST_NAME, ' ', COALESCE(PA.LAST_NAME, ''), ' ',
                        PA.MOBILE
                    )) LIKE LOWER(CONCAT('%', :search, '%'))
                )
                AND (:invoiceFrom IS NULL OR CAST(I.CREATED_AT AS DATE) >= :invoiceFrom)
                AND (:invoiceTo IS NULL OR CAST(I.CREATED_AT AS DATE) <= :invoiceTo)
            ORDER BY
                (CASE WHEN :sortColumn = 'patientName' AND :sortDirection = 'ASC' THEN PA.FIRST_NAME END),
                (CASE WHEN :sortColumn = 'patientName' AND :sortDirection = 'DESC' THEN PA.FIRST_NAME END) DESC,
                (CASE WHEN :sortColumn = 'invoiceNo' AND :sortDirection = 'ASC' THEN I.INVOICE_NO END),
                (CASE WHEN :sortColumn = 'invoiceNo' AND :sortDirection = 'DESC' THEN I.INVOICE_NO END) DESC,
                (CASE WHEN :sortColumn = 'totalAmount' AND :sortDirection = 'ASC' THEN I.TOTAL_AMOUNT END),
                (CASE WHEN :sortColumn = 'totalAmount' AND :sortDirection = 'DESC' THEN I.TOTAL_AMOUNT END) DESC,
                (CASE WHEN :sortColumn = 'createdAt' AND :sortDirection = 'ASC' THEN I.CREATED_AT END),
                (CASE WHEN :sortColumn = 'createdAt' AND :sortDirection = 'DESC' THEN I.CREATED_AT END) DESC
            """)
Page<Map<String, Object>> getBilledInvoicesReport(
        @Param("search") String search,
        @Param("tenantId") Long tenantId,
        @Param("branchId") Long branchId,
        @Param("invoiceFrom") LocalDate invoiceFrom,
        @Param("invoiceTo") LocalDate invoiceTo,
        @Param("sortColumn") String sortColumn,
        @Param("sortDirection") String sortDirection,
        Pageable pageable);
}