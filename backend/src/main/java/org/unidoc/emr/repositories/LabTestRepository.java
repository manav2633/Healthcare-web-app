package org.unidoc.emr.repositories;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import org.unidoc.emr.models.LabTest;

import java.util.Map;

@Repository
public interface LabTestRepository extends JpaRepository<LabTest, Long> {

    @Query(nativeQuery = true, value = """
            SELECT
                LT.ID AS "id",
                LT.PATIENT_ID AS "patientId",
                PA.FIRST_NAME || ' ' || COALESCE(PA.LAST_NAME, '') AS "patientName",
                LT.APPOINTMENT_ID AS "appointmentId",
                LT.ADMISSION_ID AS "admissionId",
                LT.STATUS AS "status",
                LT.CONSULTATION_TYPE AS "consultationType",
                LT.REMARK AS "remark",
                LT.IS_LAB_REPO_UPLOADED AS "isLabRepoUploaded",
                LT.CREATED_AT AS "createdAt",
                LT.UPDATED_AT AS "updatedAt"
            FROM LAB_TEST LT
            JOIN USERS PA ON LT.PATIENT_ID = PA.ID
            WHERE
                (:status IS NULL OR :status = '' OR LT.STATUS = :status)
                AND (:consultationType IS NULL OR :consultationType = '' OR LT.CONSULTATION_TYPE = :consultationType)
                AND PA.TENANT_ID = :tenantId
                AND (
                    :search IS NULL OR :search = '' OR
                    LOWER(CONCAT(
                        PA.FIRST_NAME, ' ', COALESCE(PA.LAST_NAME, ''),
                        ' ', COALESCE(LT.REMARK, '')
                    )) LIKE LOWER(CONCAT('%', :search, '%'))
                )
                AND (:fromDate IS NULL OR :fromDate = '' OR LT.CREATED_AT >= TO_TIMESTAMP(:fromDate, 'YYYY-MM-DD'))
                AND (:toDate IS NULL OR :toDate = '' OR LT.CREATED_AT <= TO_TIMESTAMP(:toDate, 'YYYY-MM-DD') + INTERVAL '1 day' - INTERVAL '1 second')
            ORDER BY
                CASE WHEN :sortColumn = 'patientName' AND :sortDirection = 'ASC' THEN PA.FIRST_NAME END ASC,
                CASE WHEN :sortColumn = 'patientName' AND :sortDirection = 'DESC' THEN PA.FIRST_NAME END DESC,
                CASE WHEN :sortColumn = 'consultationType' AND :sortDirection = 'ASC' THEN LT.CONSULTATION_TYPE END ASC,
                CASE WHEN :sortColumn = 'consultationType' AND :sortDirection = 'DESC' THEN LT.CONSULTATION_TYPE END DESC,
                CASE WHEN :sortColumn = 'status' AND :sortDirection = 'ASC' THEN LT.STATUS END ASC,
                CASE WHEN :sortColumn = 'status' AND :sortDirection = 'DESC' THEN LT.STATUS END DESC,
                CASE WHEN :sortColumn = 'createdAt' AND :sortDirection = 'ASC' THEN LT.CREATED_AT END ASC,
                CASE WHEN :sortColumn = 'createdAt' AND :sortDirection = 'DESC' THEN LT.CREATED_AT END DESC,
                LT.ID DESC
            """)
    Page<Map<String, Object>> getLabTestReportData(
            @Param("search") String search,
            @Param("status") String status,
            @Param("consultationType") String consultationType,
            @Param("tenantId") Long tenantId,
            @Param("fromDate") String fromDate,
            @Param("toDate") String toDate,
            @Param("sortColumn") String sortColumn,
            @Param("sortDirection") String sortDirection,
            Pageable pageable);

    @Query(nativeQuery = true, value = """
            SELECT COUNT(*)
            FROM LAB_TEST LT
            JOIN USERS PA ON LT.PATIENT_ID = PA.ID
            WHERE
                (:status IS NULL OR :status = '' OR LT.STATUS = :status)
                AND (:consultationType IS NULL OR :consultationType = '' OR LT.CONSULTATION_TYPE = :consultationType)
                AND PA.TENANT_ID = :tenantId
                AND (
                    :search IS NULL OR :search = '' OR
                    LOWER(CONCAT(
                        PA.FIRST_NAME, ' ', COALESCE(PA.LAST_NAME, ''),
                        ' ', COALESCE(LT.REMARK, '')
                    )) LIKE LOWER(CONCAT('%', :search, '%'))
                )
                AND (:fromDate IS NULL OR :fromDate = '' OR LT.CREATED_AT >= TO_TIMESTAMP(:fromDate, 'YYYY-MM-DD'))
                AND (:toDate IS NULL OR :toDate = '' OR LT.CREATED_AT <= TO_TIMESTAMP(:toDate, 'YYYY-MM-DD') + INTERVAL '1 day' - INTERVAL '1 second')
            """)
    long getLabTestReportCount(
            @Param("search") String search,
            @Param("status") String status,
            @Param("consultationType") String consultationType,
            @Param("tenantId") Long tenantId,
            @Param("fromDate") String fromDate,
            @Param("toDate") String toDate);

    @Query("SELECT COUNT(lt) FROM LabTest lt WHERE lt.appointmentId = :appointmentId AND lt.patientId = :patientId")
    long countByAppointmentIdAndPatientId(@Param("appointmentId") Long appointmentId,
            @Param("patientId") Long patientId);
}