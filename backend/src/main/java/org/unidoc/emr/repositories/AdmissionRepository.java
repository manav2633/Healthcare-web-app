package org.unidoc.emr.repositories;

import java.util.Map;
import java.time.LocalDate;
import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.unidoc.emr.models.Admission;
import org.springframework.data.domain.Page;

public interface AdmissionRepository extends JpaRepository<Admission, Long> {

    @Query(nativeQuery = true, value = """
            SELECT DISTINCT ON (AP.ID)
                AP.ID AS "admissionId",
                AP.ADMISSION_DATE AS "admissionDate",
                AP.ADMISSION_REASON AS "admissionReason",
                AP.ADMISSION_NOTES AS "admissionNotes",
                AP.IS_SUBMITTED AS "isSubmitted",
                AP.ADMISSION_TYPE AS "admissionType",
                AP.EXPECTED_DISCHARGE_DATE AS "dischargeDate",
                AP.ACTUAL_DISCHARGE_DATE AS "actualDischargeDate",
                AP.STATUS AS "admissionStatus",
                AP.TAKING_CARE AS "takingCare",
                CASE
                    WHEN AP.STATUS = 'DISCHARGED' AND AP.ACTUAL_DISCHARGE_DATE IS NOT NULL THEN
                        EXTRACT(DAY FROM (AP.ACTUAL_DISCHARGE_DATE - AP.ADMISSION_DATE))
                    ELSE
                        EXTRACT(DAY FROM (CURRENT_TIMESTAMP - AP.ADMISSION_DATE))
                END AS "lengthOfStay",
                PA.ID AS "patientId",
                PA.FIRST_NAME || ' ' || COALESCE(PA.LAST_NAME, '') AS "patientName",
                PA.DATE_OF_BIRTH AS "patientDob",
                PA.GENDER AS "patientGender",
                PA.MOBILE AS "patientMobile",
                DR.ID AS "doctorId",
                DR.FIRST_NAME || ' ' || COALESCE(DR.LAST_NAME, '') AS "doctorName",
                W.ID AS "wardId",
                W.NAME AS "wardName",
                W.WARD_TYPE AS "wardType",
                W.FLOOR AS "wardFloor",
                W.DEPARTMENT AS "wardDepartment",
                R.ID AS "roomId",
                R.ROOM_NUMBER AS "roomNumber",
                R.ROOM_TYPE AS "roomType",
                R.CAPACITY AS "roomCapacity",
                B.ID AS "bedId",
                B.BED_NUMBER AS "bedNumber",
                B.BED_TYPE AS "bedType",
                B.IS_OCCUPIED AS "isOccupied"
            FROM
                ADMISSIONS AP
            JOIN USERS PA ON AP.PATIENT_ID = PA.ID
            JOIN USERS DR ON AP.DOCTOR_ID = DR.ID
            JOIN BEDS B ON AP.BED_ID = B.ID
            JOIN ROOMS R ON B.ROOM_ID = R.ID
            JOIN WARDS W ON R.WARD_ID = W.ID
            WHERE
                (:status IS NULL OR AP.STATUS = :status)
                AND (
                    :userId IS NULL OR
                    AP.DOCTOR_ID = :userId OR
                    AP.CREATED_BY = :userId OR
                    EXISTS (
                        SELECT 1 FROM jsonb_array_elements(AP.TAKING_CARE->'caregivers') AS caregiver
                        WHERE CAST(caregiver->>'userId' AS bigint) = :userId
                    )
                )
                AND (:branchId IS NULL OR AP.BRANCH_ID = :branchId)
                AND (
                    :search IS NULL OR
                    LOWER(CONCAT(
                        PA.FIRST_NAME, ' ', COALESCE(PA.LAST_NAME, ''),
                        ' ', DR.FIRST_NAME, ' ', COALESCE(DR.LAST_NAME, ''),
                        ' ', W.NAME, ' ', R.ROOM_NUMBER, ' ', B.BED_NUMBER,
                        ' ', AP.ADMISSION_REASON, ' ', AP.ADMISSION_NOTES
                    )) LIKE LOWER(CONCAT('%', :search, '%'))
                )
                AND (CAST(:admissionFrom AS TEXT) IS NULL OR AP.ADMISSION_DATE >= :admissionFrom)
                AND (CAST(:admissionTo AS TEXT) IS NULL OR AP.ADMISSION_DATE <= :admissionTo)
            ORDER BY
                AP.ID,
                (CASE WHEN :sortColumn = 'patientName' AND :sortDirection = 'ASC' THEN PA.FIRST_NAME || ' ' || COALESCE(PA.LAST_NAME, '') END),
                (CASE WHEN :sortColumn = 'patientName' AND :sortDirection = 'DESC' THEN PA.FIRST_NAME || ' ' || COALESCE(PA.LAST_NAME, '') END) DESC,
                (CASE WHEN :sortColumn = 'patientMobile' AND :sortDirection = 'ASC' THEN PA.MOBILE END),
                (CASE WHEN :sortColumn = 'patientMobile' AND :sortDirection = 'DESC' THEN PA.MOBILE END) DESC,
                (CASE WHEN :sortColumn = 'doctorName' AND :sortDirection = 'ASC' THEN DR.FIRST_NAME || ' ' || COALESCE(DR.LAST_NAME, '') END),
                (CASE WHEN :sortColumn = 'doctorName' AND :sortDirection = 'DESC' THEN DR.FIRST_NAME || ' ' || COALESCE(DR.LAST_NAME, '') END) DESC,
                (CASE WHEN :sortColumn = 'admissionDate' AND :sortDirection = 'ASC' THEN AP.ADMISSION_DATE END),
                (CASE WHEN :sortColumn = 'admissionDate' AND :sortDirection = 'DESC' THEN AP.ADMISSION_DATE END) DESC,
                (CASE WHEN :sortColumn = 'wardName' AND :sortDirection = 'ASC' THEN W.NAME END),
                (CASE WHEN :sortColumn = 'wardName' AND :sortDirection = 'DESC' THEN W.NAME END) DESC,
                (CASE WHEN :sortColumn = 'dischargeDate' AND :sortDirection = 'ASC' THEN AP.EXPECTED_DISCHARGE_DATE END),
                (CASE WHEN :sortColumn = 'dischargeDate' AND :sortDirection = 'DESC' THEN AP.EXPECTED_DISCHARGE_DATE END) DESC,
                AP.UPDATED_AT DESC NULLS LAST
            """, countQuery = """
            SELECT COUNT(DISTINCT AP.ID)
            FROM
                ADMISSIONS AP
            JOIN USERS PA ON AP.PATIENT_ID = PA.ID
            JOIN USERS DR ON AP.DOCTOR_ID = DR.ID
            JOIN BEDS B ON AP.BED_ID = B.ID
            JOIN ROOMS R ON B.ROOM_ID = R.ID
            JOIN WARDS W ON R.WARD_ID = W.ID
            WHERE
                (:status IS NULL OR AP.STATUS = :status)
                AND (
                    :userId IS NULL OR
                    AP.DOCTOR_ID = :userId OR
                    AP.CREATED_BY = :userId OR
                     EXISTS (
                        SELECT 1 FROM jsonb_array_elements(AP.TAKING_CARE->'caregivers') AS caregiver
                        WHERE CAST(caregiver->>'userId' AS bigint) = :userId
                    )
                )
                AND (:branchId IS NULL OR AP.BRANCH_ID = :branchId)
                AND (
                    :search IS NULL OR
                    LOWER(CONCAT(
                        PA.FIRST_NAME, ' ', COALESCE(PA.LAST_NAME, ''),
                        ' ', DR.FIRST_NAME, ' ', COALESCE(DR.LAST_NAME, ''),
                        ' ', W.NAME, ' ', R.ROOM_NUMBER, ' ', B.BED_NUMBER,
                        ' ', AP.ADMISSION_REASON, ' ', AP.ADMISSION_NOTES
                    )) LIKE LOWER(CONCAT('%', :search, '%'))
                )
                AND (CAST(:admissionFrom AS TEXT) IS NULL OR AP.ADMISSION_DATE >= :admissionFrom)
                AND (CAST(:admissionTo AS TEXT) IS NULL OR AP.ADMISSION_DATE <= :admissionTo)
            """)
    Page<Map<String, Object>> getAdmissionReportData(
            @Param("search") String search,
            @Param("status") String status,
            @Param("userId") Long userId,
            @Param("branchId") Long branchId,
            @Param("admissionFrom") LocalDate admissionFrom,
            @Param("admissionTo") LocalDate admissionTo,
            @Param("sortColumn") String sortColumn,
            @Param("sortDirection") String sortDirection,
            Pageable pageable);

    @Query(nativeQuery = true, value = """
            SELECT COUNT(DISTINCT AP.ID)
            FROM ADMISSIONS AP
            JOIN USERS PA ON AP.PATIENT_ID = PA.ID
            JOIN USERS DR ON AP.DOCTOR_ID = DR.ID
            JOIN BEDS B ON AP.BED_ID = B.ID
            JOIN ROOMS R ON B.ROOM_ID = R.ID
            JOIN WARDS W ON R.WARD_ID = W.ID
            WHERE
                (:status IS NULL OR AP.STATUS = :status)
                AND (
                    :userId IS NULL OR
                    AP.DOCTOR_ID = :userId OR
                    AP.CREATED_BY = :userId OR
                    EXISTS (
                        SELECT 1 FROM jsonb_array_elements(AP.TAKING_CARE->'caregivers') AS caregiver
                        WHERE CAST(caregiver->>'userId' AS bigint) = :userId
                    )
                )
                AND (:branchId IS NULL OR AP.BRANCH_ID = :branchId)
                AND (
                    :search IS NULL OR
                    LOWER(CONCAT(
                        PA.FIRST_NAME, ' ', COALESCE(PA.LAST_NAME, ''),
                        ' ', DR.FIRST_NAME, ' ', COALESCE(DR.LAST_NAME, ''),
                        ' ', W.NAME, ' ', R.ROOM_NUMBER, ' ', B.BED_NUMBER,
                        ' ', AP.ADMISSION_REASON, ' ', AP.ADMISSION_NOTES
                    )) LIKE LOWER(CONCAT('%', :search, '%'))
                )
                AND (CAST(:admissionFrom AS TEXT) IS NULL OR AP.ADMISSION_DATE >= :admissionFrom)
                AND (CAST(:admissionTo AS TEXT) IS NULL OR AP.ADMISSION_DATE <= :admissionTo)
            """)
    long getAdmissionReportCount(
            @Param("search") String search,
            @Param("status") String status,
            @Param("userId") Long userId,
            @Param("branchId") Long branchId,
            @Param("admissionFrom") LocalDate admissionFrom,
            @Param("admissionTo") LocalDate admissionTo);

    @Query(nativeQuery = true, value = """
            SELECT
                AP.ID AS "admissionId",
                AP.PATIENT_ID AS "patientId",
                AP.ADMISSION_DATE AS "admissionDate",
                AP.STATUS AS "admissionStatus",
                AP.TAKING_CARE AS "takingCare",
                PA.FIRST_NAME AS "patientName",
                AP.DOCTOR_ID AS "doctorId",
                PA.LAST_NAME AS "patientLastName",
                W.ID AS "wardId",
                W.NAME AS "wardName",
                R.ROOM_NUMBER AS "roomNumber",
                B.BED_NUMBER AS "bedNumber"
            FROM
                ADMISSIONS AP
            JOIN USERS PA ON AP.PATIENT_ID = PA.ID
            JOIN BEDS B ON AP.BED_ID = B.ID
            JOIN ROOMS R ON B.ROOM_ID = R.ID
            JOIN WARDS W ON R.WARD_ID = W.ID
            WHERE
                W.ID = :wardId AND
                AP.STATUS = :status AND
                (:branchId IS NULL OR AP.BRANCH_ID = :branchId) 
             ORDER BY AP.CREATED_AT DESC
            """)
    java.util.List<Map<String, Object>> findAdmissionsByWardAndStatus(Long wardId, String status, 
            Long branchId);

    Admission findAdmissionById(Long admissionId);

    @Query("""
                SELECT a
                FROM Admission a
                WHERE a.id = :admissionId
                  AND (
                    a.doctorId = :userId
                    OR a.createdBy = :userId
                  )
            """)
    Admission findAdmissionByIdAndUserAccess(
            @Param("admissionId") Long admissionId,
            @Param("userId") Long userId);

    @Query(nativeQuery = true, value = """
            SELECT
                ADM.ID AS "admissionId",
                PA.ID AS "patientId",
                PA.FIRST_NAME || ' ' || COALESCE(PA.LAST_NAME, '') AS "patientName",
                PA.MOBILE AS "patientMobile",
                ADM.ADMISSION_DATE AS "admissionDate",
                DR.ID AS "doctorId",
                DR.FIRST_NAME || ' ' || COALESCE(DR.LAST_NAME, '') AS "doctorName"
            FROM ADMISSIONS ADM
            JOIN USERS PA ON ADM.PATIENT_ID = PA.ID
            JOIN USERS DR ON ADM.DOCTOR_ID = DR.ID
            WHERE
                ADM.STATUS = 'DISCHARGED'
                AND (:tenantId IS NULL OR ADM.TENANT_ID = :tenantId)
                AND (:branchId IS NULL OR ADM.BRANCH_ID = :branchId)
                AND (
                    :userId IS NULL OR
                    ADM.DOCTOR_ID = :userId OR
                    ADM.CREATED_BY = :userId OR
                    EXISTS (
                        SELECT 1 FROM jsonb_array_elements(ADM.TAKING_CARE->'caregivers') AS caregiver
                        WHERE CAST(caregiver->>'userId' AS bigint) = :userId
                    )
                )
                AND (
                    :search IS NULL OR
                    LOWER(CONCAT(
                        CAST(ADM.ID AS VARCHAR), ' ',
                        PA.FIRST_NAME, ' ', COALESCE(PA.LAST_NAME, ''), ' ',
                        PA.MOBILE, ' ',
                        DR.FIRST_NAME, ' ', COALESCE(DR.LAST_NAME, '')
                    )) LIKE LOWER(CONCAT('%', :search, '%'))
                )
            ORDER BY ADM.ADMISSION_DATE DESC, ADM.ID DESC
            """)
    List<Map<String, Object>> findDischargedAdmissionsForBilling(
            @Param("search") String search,
            @Param("tenantId") Long tenantId,
            @Param("userId") Long userId,
            @Param("branchId") Long branchId);

}