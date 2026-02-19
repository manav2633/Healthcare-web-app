package org.unidoc.emr.repositories;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.unidoc.emr.models.Appointment;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    List<Appointment> findByPatientId(Long patientId);

    List<Appointment> findByDoctorId(Long doctorId);

    @Query(nativeQuery = true, value = """
            SELECT DISTINCT ON (AP.ID)
                AP.ID AS "appointmentId",
                AP.APPOINTMENT_DATE AS "appointmentDate",
                AP.APPOINTMENT_TIME AS "appointmentTime",
                PA.ID AS "patientId",
                PA.FIRST_NAME || ' ' || COALESCE(PA.LAST_NAME, '') AS "patientName",
                PA.DATE_OF_BIRTH AS "patientDob",
                PA.GENDER AS "patientGender",
                PA.MOBILE AS "patientMobile",
                DR.ID AS "doctorId",
                DR.FIRST_NAME || ' ' || COALESCE(DR.LAST_NAME, '') AS "doctorName",
                AP.STATUS AS "status",
                AP.CREATED_BY AS "createdBy",
                EXISTS(SELECT 1 FROM LAB_TEST LT WHERE LT.APPOINTMENT_ID = AP.ID) AS "isLabTestCreated",
                EXISTS(
                    SELECT 1
                    FROM consultation_notes cn,
                         jsonb_array_elements(cn.note_content->'investigationsHistory') ih,
                         jsonb_array_elements(ih->'investigations') inv
                    WHERE cn.appointment_id = AP.ID
                      AND (inv->>'id') IS NOT NULL
                      AND (inv->>'id') ~ '^[0-9]+$'
                      AND CAST(inv->>'id' AS NUMERIC) > 1
                ) AS "hasInvestigations"
            FROM APPOINTMENTS AP
            JOIN USERS PA ON AP.PATIENT_ID = PA.ID
            JOIN USERS DR ON AP.DOCTOR_ID = DR.ID
            LEFT JOIN nurse_profiles NP ON NP.reporting_doctor_id = AP.DOCTOR_ID
            WHERE
                (CAST(:status AS TEXT) IS NULL OR AP.STATUS = CAST(:status AS TEXT))
                AND (CAST(:userId AS TEXT) IS NULL OR AP.DOCTOR_ID = :userId OR AP.CREATED_BY = :userId OR NP.user_id = :userId)
                AND (CAST(:appointmentFrom AS TEXT) IS NULL OR AP.APPOINTMENT_DATE >= CAST(:appointmentFrom AS DATE))
                AND (CAST(:appointmentTo AS TEXT) IS NULL OR AP.APPOINTMENT_DATE <= CAST(:appointmentTo AS DATE))
                AND (CAST(:branchId AS TEXT) IS NULL OR AP.BRANCH_ID = :branchId)
                AND (CAST(:search AS TEXT) IS NULL OR LOWER(CONCAT(CAST(AP.ID AS VARCHAR), ' ', PA.FIRST_NAME, ' ', DR.FIRST_NAME)) LIKE LOWER(CONCAT('%', :search, '%')))
            ORDER BY
                AP.ID,
                CASE
                    WHEN CAST(:sortColumn AS TEXT) = 'patientName' AND CAST(:sortDirection AS TEXT) = 'ASC'
                    THEN PA.FIRST_NAME || ' ' || COALESCE(PA.LAST_NAME, '')
                END ASC NULLS LAST,
                CASE
                    WHEN CAST(:sortColumn AS TEXT) = 'patientName' AND CAST(:sortDirection AS TEXT) = 'DESC'
                    THEN PA.FIRST_NAME || ' ' || COALESCE(PA.LAST_NAME, '')
                END DESC NULLS LAST,
                CASE
                    WHEN CAST(:sortColumn AS TEXT) = 'patientMobile' AND CAST(:sortDirection AS TEXT) = 'ASC'
                    THEN PA.MOBILE
                END ASC NULLS LAST,
                CASE
                    WHEN CAST(:sortColumn AS TEXT) = 'patientMobile' AND CAST(:sortDirection AS TEXT) = 'DESC'
                    THEN PA.MOBILE
                END DESC NULLS LAST,
                CASE
                    WHEN CAST(:sortColumn AS TEXT) = 'doctorName' AND CAST(:sortDirection AS TEXT) = 'ASC'
                    THEN DR.FIRST_NAME || ' ' || COALESCE(DR.LAST_NAME, '')
                END ASC NULLS LAST,
                CASE
                    WHEN CAST(:sortColumn AS TEXT) = 'doctorName' AND CAST(:sortDirection AS TEXT) = 'DESC'
                    THEN DR.FIRST_NAME || ' ' || COALESCE(DR.LAST_NAME, '')
                END DESC NULLS LAST,
                CASE
                    WHEN CAST(:sortColumn AS TEXT) = 'appointmentDate' AND CAST(:sortDirection AS TEXT) = 'ASC'
                    THEN AP.APPOINTMENT_DATE
                END ASC NULLS LAST,
                CASE
                    WHEN CAST(:sortColumn AS TEXT) = 'appointmentDate' AND CAST(:sortDirection AS TEXT) = 'DESC'
                    THEN AP.APPOINTMENT_DATE
                END DESC NULLS LAST
            """, countQuery = """
            SELECT COUNT(DISTINCT AP.ID)
            FROM APPOINTMENTS AP
            JOIN USERS PA ON AP.PATIENT_ID = PA.ID
            JOIN USERS DR ON AP.DOCTOR_ID = DR.ID
            LEFT JOIN nurse_profiles NP ON NP.reporting_doctor_id = AP.DOCTOR_ID
            WHERE
                (CAST(:status AS TEXT) IS NULL OR AP.STATUS = CAST(:status AS TEXT))
                AND (CAST(:userId AS TEXT) IS NULL OR AP.DOCTOR_ID = :userId OR AP.CREATED_BY = :userId OR NP.user_id = :userId)
                AND (CAST(:appointmentFrom AS TEXT) IS NULL OR AP.APPOINTMENT_DATE >= CAST(:appointmentFrom AS DATE))
                AND (CAST(:appointmentTo AS TEXT) IS NULL OR AP.APPOINTMENT_DATE <= CAST(:appointmentTo AS DATE))
                AND (CAST(:branchId AS TEXT) IS NULL OR AP.BRANCH_ID = :branchId)
                AND (CAST(:search AS TEXT) IS NULL OR LOWER(CONCAT(CAST(AP.ID AS VARCHAR), ' ', PA.FIRST_NAME, ' ', DR.FIRST_NAME)) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<Map<String, Object>> getAppointmentReport(
            @Param("search") String search,
            @Param("status") String status,
            @Param("userId") Long userId,
            @Param("appointmentFrom") LocalDate appointmentFrom,
            @Param("appointmentTo") LocalDate appointmentTo,
            @Param("branchId") Long branchId,
            @Param("sortColumn") String sortColumn,
            @Param("sortDirection") String sortDirection,
            Pageable pageable);

    @Query(nativeQuery = true, value = """
            SELECT
                AP.ID AS "appointmentId",
                AP.APPOINTMENT_DATE AS "appointmentDate",
                AP.APPOINTMENT_TIME AS "appointmentTime",
                AP.STATUS AS "status",
                PA.ID AS "patientId",
                CONCAT(PA.FIRST_NAME, ' ', COALESCE(PA.LAST_NAME, '')) AS "patientName",
                PA.MOBILE AS "patientMobile",
                DR.ID AS "doctorId",
                CONCAT(DR.FIRST_NAME, ' ', COALESCE(DR.LAST_NAME, '')) AS "doctorName"
            FROM
                APPOINTMENTS AP
            JOIN USERS PA ON AP.PATIENT_ID = PA.ID
            JOIN USERS DR ON AP.DOCTOR_ID = DR.ID
            WHERE
                AP.DOCTOR_ID = :doctorId AND
                AP.APPOINTMENT_DATE BETWEEN :startDate AND :endDate
            ORDER BY
                AP.APPOINTMENT_DATE, AP.APPOINTMENT_TIME
                                                """)
    List<Map<String, Object>> getCalendarAppointments(Long doctorId, LocalDate startDate, LocalDate endDate);

    @Query(nativeQuery = true, value = """
            SELECT
                COUNT(CASE WHEN AP.STATUS = 'SCHEDULED' AND AP.APPOINTMENT_DATE = CURRENT_DATE THEN 1 END) AS "schedule",
                COUNT(CASE WHEN AP.STATUS = 'CANCELLED' AND AP.APPOINTMENT_DATE = CURRENT_DATE THEN 1 END) AS "no_show",
                COUNT(CASE WHEN AP.STATUS = 'COMPLETED' AND AP.APPOINTMENT_DATE = CURRENT_DATE THEN 1 END) AS "completed"
            FROM APPOINTMENTS AP
            WHERE
                (CAST(:startDate AS DATE) IS NULL OR AP.APPOINTMENT_DATE >= CAST(:startDate AS DATE))
                AND (CAST(:endDate AS DATE) IS NULL OR AP.APPOINTMENT_DATE <= CAST(:endDate AS DATE))
                AND (:userId IS NULL OR AP.DOCTOR_ID = :userId OR AP.CREATED_BY = :userId)
                AND (:branchId IS NULL OR AP.BRANCH_ID = :branchId)
            """)
    Map<String, Object> getAppointmentCounts(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("userId") Long userId,
            @Param("branchId") Long branchId);

    @Query(nativeQuery = true, value = """
            SELECT
                AP.ID AS "appointmentId",
                PA.ID AS "patientId",
                PA.FIRST_NAME || ' ' || COALESCE(PA.LAST_NAME, '') AS "patientName",
                PA.MOBILE AS "patientMobile",
                AP.APPOINTMENT_DATE AS "appointmentDate",
                DR.ID AS "doctorId",
                DR.FIRST_NAME || ' ' || COALESCE(DR.LAST_NAME, '') AS "doctorName"
            FROM APPOINTMENTS AP
            JOIN USERS PA ON AP.PATIENT_ID = PA.ID
            JOIN USERS DR ON AP.DOCTOR_ID = DR.ID
            WHERE
                AP.STATUS = 'COMPLETED'
                AND (:tenantId IS NULL OR AP.TENANT_ID = :tenantId)
                AND (:branchId IS NULL OR AP.BRANCH_ID = :branchId)
                AND (
                    :userId IS NULL OR
                    AP.DOCTOR_ID = :userId OR
                    AP.CREATED_BY = :userId
                )
                AND (
                    :search IS NULL OR
                    LOWER(CONCAT(
                        CAST(AP.ID AS VARCHAR), ' ',
                        PA.FIRST_NAME, ' ', COALESCE(PA.LAST_NAME, ''), ' ',
                        PA.MOBILE, ' ',
                        DR.FIRST_NAME, ' ', COALESCE(DR.LAST_NAME, '')
                    )) LIKE LOWER(CONCAT('%', :search, '%'))
                )
            ORDER BY AP.APPOINTMENT_DATE DESC, AP.ID DESC
            """)
    List<Map<String, Object>> findCompletedAppointmentsForBilling(
            @Param("search") String search,
            @Param("tenantId") Long tenantId,
            @Param("userId") Long userId,
            @Param("branchId") Long branchId);

    @Query(nativeQuery = true, value = """
            SELECT * FROM (
                SELECT
                    AP.ID AS id,
                    'OPD' AS type,
                    PA.ID AS patientId,
                    PA.FIRST_NAME || ' ' || COALESCE(PA.LAST_NAME, '') AS patientName,
                    PA.DATE_OF_BIRTH AS patientDob,
                    PA.GENDER AS patientGender,
                    PA.MOBILE AS patientMobile,
                    AP.APPOINTMENT_DATE AS visitDate,
                    DR.ID AS doctorId,
                    DR.FIRST_NAME || ' ' || COALESCE(DR.LAST_NAME, '') AS doctorName,
                    AP.CREATED_BY AS createdBy,
                    AP.CREATED_AT AS createdAt
                FROM APPOINTMENTS AP
                JOIN USERS PA ON AP.PATIENT_ID = PA.ID
                JOIN USERS DR ON AP.DOCTOR_ID = DR.ID
                WHERE AP.STATUS = 'COMPLETED'
                    AND AP.ID NOT IN (SELECT APPOINTMENT_ID FROM INVOICE WHERE APPOINTMENT_ID IS NOT NULL)
                    AND (:tenantId IS NULL OR AP.TENANT_ID = :tenantId)
                    AND (:userId IS NULL OR AP.DOCTOR_ID = :userId OR AP.CREATED_BY = :userId)
                    AND (:branchId IS NULL OR AP.BRANCH_ID = :branchId)
                    AND (
                        :search IS NULL OR
                        LOWER(CONCAT(
                            CAST(AP.ID AS VARCHAR), ' ',
                            PA.FIRST_NAME, ' ', COALESCE(PA.LAST_NAME, ''), ' ',
                            PA.MOBILE, ' ',
                            DR.FIRST_NAME, ' ', COALESCE(DR.LAST_NAME, '')
                        )) LIKE LOWER(CONCAT('%', :search, '%'))
                    )

                UNION ALL

                SELECT
                    AD.ID AS id,
                    'IPD' AS type,
                    PA.ID AS patientId,
                    PA.FIRST_NAME || ' ' || COALESCE(PA.LAST_NAME, '') AS patientName,
                    PA.DATE_OF_BIRTH AS patientDob,
                    PA.GENDER AS patientGender,
                    PA.MOBILE AS patientMobile,
                    AD.ADMISSION_DATE AS visitDate,
                    DR.ID AS doctorId,
                    DR.FIRST_NAME || ' ' || COALESCE(DR.LAST_NAME, '') AS doctorName,
                    AD.CREATED_BY AS createdBy,
                    AD.CREATED_AT AS createdAt
                FROM ADMISSIONS AD
                JOIN USERS PA ON AD.PATIENT_ID = PA.ID
                JOIN USERS DR ON AD.DOCTOR_ID = DR.ID
                WHERE AD.STATUS = 'DISCHARGED'
                    AND AD.ID NOT IN (SELECT ADMISSION_ID FROM INVOICE WHERE ADMISSION_ID IS NOT NULL)
                    AND (:tenantId IS NULL OR AD.TENANT_ID = :tenantId)
                    AND (
                        :userId IS NULL OR
                        AD.DOCTOR_ID = :userId OR
                        AD.CREATED_BY = :userId OR
                        EXISTS (
                            SELECT 1 FROM jsonb_array_elements(AD.TAKING_CARE->'caregivers') AS caregiver
                            WHERE CAST(caregiver->>'userId' AS bigint) = :userId
                        )
                    )
                    AND (:branchId IS NULL OR AD.BRANCH_ID = :branchId)
                    AND (
                        :search IS NULL OR
                        LOWER(CONCAT(
                            CAST(AD.ID AS VARCHAR), ' ',
                            PA.FIRST_NAME, ' ', COALESCE(PA.LAST_NAME, ''), ' ',
                            PA.MOBILE, ' ',
                            DR.FIRST_NAME, ' ', COALESCE(DR.LAST_NAME, '')
                        )) LIKE LOWER(CONCAT('%', :search, '%'))
                    )
            ) combined
            ORDER BY
                (CASE WHEN :sortColumn = 'patientName' AND :sortDirection = 'ASC' THEN patientName END),
                (CASE WHEN :sortColumn = 'patientName' AND :sortDirection = 'DESC' THEN patientName END) DESC,
                (CASE WHEN :sortColumn = 'patientMobile' AND :sortDirection = 'ASC' THEN patientMobile END),
                (CASE WHEN :sortColumn = 'patientMobile' AND :sortDirection = 'DESC' THEN patientMobile END) DESC,
                (CASE WHEN :sortColumn = 'doctorName' AND :sortDirection = 'ASC' THEN doctorName END),
                (CASE WHEN :sortColumn = 'doctorName' AND :sortDirection = 'DESC' THEN doctorName END) DESC,
                (CASE WHEN :sortColumn = 'visitDate' AND :sortDirection = 'ASC' THEN visitDate END),
                (CASE WHEN :sortColumn = 'visitDate' AND :sortDirection = 'DESC' THEN visitDate END) DESC,
                (CASE WHEN :sortColumn = 'type' AND :sortDirection = 'ASC' THEN type END),
                (CASE WHEN :sortColumn = 'type' AND :sortDirection = 'DESC' THEN type END) DESC,
                (CASE WHEN :sortColumn = 'createdAt' AND :sortDirection = 'ASC' THEN createdAt END),
                (CASE WHEN :sortColumn = 'createdAt' AND :sortDirection = 'DESC' THEN createdAt END) DESC
            """)
    Page<Map<String, Object>> getReadyToCreateBillReport(
            @Param("search") String search,
            @Param("tenantId") Long tenantId,
            @Param("userId") Long userId,
            @Param("branchId") Long branchId,
            @Param("sortColumn") String sortColumn,
            @Param("sortDirection") String sortDirection,
            Pageable pageable);
}