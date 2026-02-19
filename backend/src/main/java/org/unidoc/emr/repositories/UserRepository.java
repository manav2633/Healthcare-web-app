package org.unidoc.emr.repositories;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.QueryHints;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.unidoc.emr.controllers.UserController.DoctorSummary;
import org.unidoc.emr.models.User;

import jakarta.persistence.LockModeType;
import jakarta.persistence.QueryHint;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    @Lock(value = LockModeType.PESSIMISTIC_WRITE)
    @QueryHints({ @QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000") })
    User findLockedById(Long id);

    @Lock(value = LockModeType.PESSIMISTIC_WRITE)
    @QueryHints({ @QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000") })
    User findLockedByUsername(String username);

    @Lock(value = LockModeType.PESSIMISTIC_WRITE)
    @QueryHints({ @QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000") })
    @Query("SELECT u FROM User u LEFT JOIN FETCH u.tenant LEFT JOIN FETCH u.branch LEFT JOIN FETCH u.roles WHERE u.username = :username")
    User findLockedByUsernameWithRelations(String username);

    @Query("SELECT u FROM User u LEFT JOIN FETCH u.tenant LEFT JOIN FETCH u.branch LEFT JOIN FETCH u.roles WHERE u.username = :username")
    User findByUsernameWithRelations(String username);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    boolean existsByMobile(String mobile);

    Optional<User> findByEmail(String email);

    Optional<User> findByMobile(String mobile);

    User findFirstByUsername(String username);

    User findByUsername(String username);

    @Modifying
    @Query(nativeQuery = true, value = """
            UPDATE users
            SET uuid = :uuid
            WHERE id = :userId
            """)
    void updateUuid(Long userId, String uuid);

    @Query(nativeQuery = true, value = """
            SELECT u.id, u.first_name, u.last_name, u.email, u.mobile, u.gender,
                   u.date_of_birth, u.address, tp.patient_number, tp.id as tenant_patient_id,
                   tp.blood_group, tp.emergency_contact_name, tp.emergency_contact_number
            FROM users u
            JOIN user_role_mapping urm ON u.id = urm.id
            JOIN user_roles ur ON ur.role_id = urm.role_id
            JOIN tenant_patients tp ON tp.user_id = u.id
            WHERE ur.role = 'PATIENT'
            AND tp.tenant_id = :tenantId
            AND tp.is_active = true
            AND (:keywords IS NULL OR CONCAT(u.first_name, ' ', u.last_name, ' ', u.mobile, ' ', tp.patient_number) ILIKE %:keywords%)
            ORDER BY tp.id DESC
             """)
    List<Map<String, Object>> getPatients(@Param("keywords") String keywords, @Param("tenantId") Long tenantId);

    @Query(nativeQuery = true, value = """
            SELECT u.id, u.first_name, u.last_name, u.email, u.mobile, u.gender,
                   u.date_of_birth, u.address, tp.patient_number, tp.id as tenant_patient_id,
                   tp.blood_group, tp.emergency_contact_name, tp.emergency_contact_number
            FROM users u
            JOIN user_role_mapping urm ON u.id = urm.id
            JOIN user_roles ur ON ur.role_id = urm.role_id
            JOIN tenant_patients tp ON tp.user_id = u.id
            WHERE ur.role = 'PATIENT'
            AND tp.tenant_id = :tenantId
            AND tp.is_active = true
            AND (:search IS NULL OR CONCAT(u.first_name, ' ', u.last_name, ' ', u.mobile, ' ', tp.patient_number) ILIKE %:search%)
            ORDER BY tp.id DESC
             """)
    Page<Map<String, Object>> getPatientReport(@Param("search") String search, @Param("tenantId") Long tenantId,
            Pageable pageable);

    @Query(nativeQuery = true, value = """
            select * from users u join user_role_mapping urm on u.id = urm.id
            join user_roles ur on ur.role_id = urm.role_id
            where
            ur.role = 'DOCTOR'
            and
            (:tenantId is null or u.tenant_id = :tenantId)
            and
            (:keywords is null or concat(u) ilike %:keywords%)

             """)
    List<Map<String, Object>> getDoctors(String keywords, Long tenantId);

    @Query(nativeQuery = true, value = """
                        select u.ID AS "patientId",
             CONCAT(u.FIRST_NAME, ' ', u.LAST_NAME) AS "patientName",
                u.DATE_OF_BIRTH AS "patientDob",
                u.GENDER AS "patientGender",
                u.MOBILE AS "patientMobile",
                (
                    SELECT cn.note_content\\:\\:jsonb -> 'vitalsHistory' -> -1
                    FROM consultation_notes cn
                    WHERE cn.patient_id = u.id
                    AND cn.note_content\\:\\:jsonb -> 'vitalsHistory' IS NOT NULL
                    ORDER BY cn.updated_at DESC
                    LIMIT 1
                ) AS "latestVitals"
            from users u join user_role_mapping urm on u.id = urm.id
                        join user_roles ur on ur.role_id = urm.role_id
                        where
                        ur.role = 'PATIENT'
                        and u.id = :patientId
                        limit 1

                         """)
    Map<String, Object> getPatientInfo(Long patientId);

    @Query(nativeQuery = true, value = """
            SELECT schedule
            FROM users
            WHERE id = :doctorId
             """)
    Map<String, Object> getDoctorSchedule(Long doctorId);

    @Query(nativeQuery = true, value = """
                SELECT DISTINCT
                    PA.ID AS "id",
                    PA.FIRST_NAME AS "first_name",
                    PA.LAST_NAME AS "last_name",
                    PA.FIRST_NAME || ' ' || COALESCE(PA.LAST_NAME, '') AS "full_name",
                    PA.EMAIL AS "email",
                    PA.MOBILE AS "mobile",
                    PA.GENDER AS "gender",
                    AP.ID AS "appointment_id",
                    AD.ID AS "admission_id",
                    PA.DATE_OF_BIRTH AS "date_of_birth",
                    PA.ADDRESS AS "address",
                    CASE
                        WHEN AD.ID IS NOT NULL THEN 'IPD'
                        ELSE 'OPD'
                    END AS "patient_type"
                FROM USERS PA
                LEFT JOIN APPOINTMENTS AP ON AP.PATIENT_ID = PA.ID
                LEFT JOIN ADMISSIONS AD ON AD.PATIENT_ID = PA.ID

                WHERE 1=1

                -- Patient Type Filter
                AND (
                    :patientType IS NULL
                    OR
                    (:patientType = 'OPD' AND AD.ID IS NULL)
                    OR
                    (:patientType = 'IPD' AND AD.ID IS NOT NULL)
                )

                -- Existing appointment/admission conditions
                AND (
                    (AP.STATUS = 'SCHEDULED'
                     AND (:branchId IS NULL OR AP.BRANCH_ID = :branchId)
                     AND (:userId IS NULL OR AP.DOCTOR_ID = :userId OR AP.CREATED_BY = :userId)
                    )
                    OR
                    (AD.STATUS = 'ADMITTED'
                     AND (:branchId IS NULL OR AD.BRANCH_ID = :branchId)
                    )
                )

                -- Search keywords
                AND (:keywords IS NULL OR
                     LOWER(
                         PA.FIRST_NAME || ' ' ||
                         COALESCE(PA.LAST_NAME, '') || ' ' ||
                         COALESCE(PA.MOBILE, '')
                     ) LIKE LOWER(CONCAT('%', :keywords, '%'))
                    )

                ORDER BY PA.ID DESC
            """)
    List<Map<String, Object>> getPatientsWithAppointments(
            @Param("keywords") String keywords,
            @Param("userId") Long userId,
            @Param("branchId") Long branchId,
            @Param("patientType") String patientType // ← new parameter
    );

    @Query(nativeQuery = true, value = """
            SELECT
                u.id,
                u.first_name as "firstName",
                u.last_name as "lastName",
                u.mobile,
                u.email,
                u.gender,
                u.date_of_birth as "dateOfBirth",
                u.address,
                u.profile_image as "profileImage",
                pp.blood_group as "bloodGroup",
                pp.emergency_contact_name as "emergencyContactName",
                pp.emergency_contact_number as "emergencyContactNumber",
                pp.abha_number as "abhaNumber",
                pp.abha_address as "abhaAddress",
                pp.abha_linked as "abhaLinked"
            FROM users u
            LEFT JOIN patient_profiles pp ON pp.user_id = u.id
            INNER JOIN user_role_mapping urm ON urm.id = u.id
            INNER JOIN user_roles r ON r.role_id = urm.role_id
            WHERE u.mobile = :mobile
            AND r.role = 'PATIENT'
            AND u.is_deleted = false
            AND u.is_active = true
            LIMIT 1
            """)
    Map<String, Object> findPatientByMobile(@Param("mobile") String mobile);

    // For update - exclude self
    @Query("SELECT COUNT(u) > 0 FROM User u WHERE u.mobile = :mobile AND u.id != :id")
    boolean existsByMobileAndIdNot(@Param("mobile") String mobile, @Param("id") Long id);

    @Query("SELECT COUNT(u) > 0 FROM User u WHERE u.email = :email AND u.id != :id")
    boolean existsByEmailAndIdNot(@Param("email") String email, @Param("id") Long id);

    // Bonus: case-insensitive versions if you need them
    @Query("SELECT COUNT(u) > 0 FROM User u WHERE LOWER(u.email) = LOWER(:email) AND u.id != :id")
    boolean existsByEmailIgnoreCaseAndIdNot(@Param("email") String email, @Param("id") Long id);

    @Query(nativeQuery = true, value = """
            SELECT
                u.id AS id,
                CONCAT(u.first_name, ' ', u.last_name) AS name,
                u.tenant_id AS tenantId,
                u.branch_id AS branchId
            FROM users u
            JOIN user_role_mapping urm ON u.id = urm.id
            JOIN user_roles ur ON ur.role_id = urm.role_id
            WHERE ur.role = 'DOCTOR'
              AND (:tenantId IS NULL OR u.tenant_id = :tenantId)
              AND (:branchId IS NULL OR u.branch_id = :branchId)
              AND u.is_deleted = false
              AND u.is_active = true
            ORDER BY u.first_name, u.last_name
            """)
    List<DoctorSummary> getDoctorsByTenantAndBranch(@Param("tenantId") Long tenantId, @Param("branchId") Long branchId);

    // UserRepository.java

    // ── PATIENT LIST ───────────────────────────────────────────────
    @Query(nativeQuery = true, value = """
            SELECT
                U.ID AS "id",
                U.USERNAME AS "username",
                U.FIRST_NAME AS "firstName",
                U.LAST_NAME AS "lastName",
                U.EMAIL AS "email",
                U.MOBILE AS "mobile",
                U.GENDER AS "gender",
                U.DATE_OF_BIRTH AS "dateOfBirth",
                T.NAME AS "tenantName",
                B.NAME AS "branchName"
            FROM USERS U
            JOIN USER_ROLE_MAPPING URM ON U.ID = URM.ID
            JOIN USER_ROLES R ON URM.ROLE_ID = R.ROLE_ID
            LEFT JOIN TENANTS T ON U.TENANT_ID = T.ID
            LEFT JOIN BRANCHES B ON U.BRANCH_ID = B.ID
            WHERE
                R.ROLE = 'PATIENT'
                AND (:search IS NULL OR
                     LOWER(U.FIRST_NAME) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.LAST_NAME) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.EMAIL) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.MOBILE) LIKE LOWER(CONCAT('%', :search, '%')))
                AND (:tenantId IS NULL OR U.TENANT_ID = :tenantId)
                AND (:branchId IS NULL OR U.BRANCH_ID = :branchId)
                AND U.IS_DELETED = FALSE
            ORDER BY
                (CASE WHEN :sortColumn = 'firstName' AND :sortDirection = 'ASC' THEN U.FIRST_NAME END),
                (CASE WHEN :sortColumn = 'firstName' AND :sortDirection = 'DESC' THEN U.FIRST_NAME END) DESC,
                (CASE WHEN :sortColumn = 'lastName' AND :sortDirection = 'ASC' THEN U.LAST_NAME END),
                (CASE WHEN :sortColumn = 'lastName' AND :sortDirection = 'DESC' THEN U.LAST_NAME END) DESC,
                (CASE WHEN :sortColumn = 'email' AND :sortDirection = 'ASC' THEN U.EMAIL END),
                (CASE WHEN :sortColumn = 'email' AND :sortDirection = 'DESC' THEN U.EMAIL END) DESC,
                (CASE WHEN :sortColumn = 'mobile' AND :sortDirection = 'ASC' THEN U.MOBILE END),
                (CASE WHEN :sortColumn = 'mobile' AND :sortDirection = 'DESC' THEN U.MOBILE END) DESC,
                (CASE WHEN :sortColumn = 'username' AND :sortDirection = 'ASC' THEN U.USERNAME END),
                (CASE WHEN :sortColumn = 'username' AND :sortDirection = 'DESC' THEN U.USERNAME END) DESC,
                U.CREATED_AT DESC
            """, countQuery = """
            SELECT COUNT(*)
            FROM USERS U
            JOIN USER_ROLE_MAPPING URM ON U.ID = URM.ID
            JOIN USER_ROLES R ON URM.ROLE_ID = R.ROLE_ID
            WHERE
                R.ROLE = 'PATIENT'
                AND (:search IS NULL OR
                     LOWER(U.FIRST_NAME) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.LAST_NAME) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.EMAIL) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.MOBILE) LIKE LOWER(CONCAT('%', :search, '%')))
                AND (:tenantId IS NULL OR U.TENANT_ID = :tenantId)
                AND (:branchId IS NULL OR U.BRANCH_ID = :branchId)
                AND U.IS_DELETED = FALSE
            """)
    Page<Map<String, Object>> getPatientList(String search, Long tenantId, Long branchId, String sortColumn,
            String sortDirection, Pageable pageable);

    // ── DOCTOR LIST ───────────────────────────────────────────────
    // UserRepository.java
    @Query(nativeQuery = true, value = """
            SELECT
                U.ID AS "id",
                U.USERNAME AS "username",
                U.FIRST_NAME AS "firstName",
                U.LAST_NAME AS "lastName",
                U.EMAIL AS "email",
                U.MOBILE AS "mobile",
                U.GENDER AS "gender",
                U.DATE_OF_BIRTH AS "dateOfBirth",
                T.NAME AS "tenantName",
                B.NAME AS "branchName"
            FROM USERS U
            JOIN USER_ROLE_MAPPING URM ON U.ID = URM.ID
            JOIN USER_ROLES R ON URM.ROLE_ID = R.ROLE_ID
            LEFT JOIN TENANTS T ON U.TENANT_ID = T.ID
            LEFT JOIN BRANCHES B ON U.BRANCH_ID = B.ID
            WHERE
                R.ROLE = 'DOCTOR'
                AND (:search IS NULL OR
                     LOWER(U.FIRST_NAME) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.LAST_NAME) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.EMAIL) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.MOBILE) LIKE LOWER(CONCAT('%', :search, '%')))
                AND (:tenantId IS NULL OR U.TENANT_ID = :tenantId)
                AND (:branchId IS NULL OR U.BRANCH_ID = :branchId)
                AND U.IS_DELETED = FALSE
            ORDER BY
                CASE WHEN :sortColumn = 'firstName' AND :sortDirection = 'ASC' THEN U.FIRST_NAME END,
                CASE WHEN :sortColumn = 'firstName' AND :sortDirection = 'DESC' THEN U.FIRST_NAME END DESC,
                CASE WHEN :sortColumn = 'lastName' AND :sortDirection = 'ASC' THEN U.LAST_NAME END,
                CASE WHEN :sortColumn = 'lastName' AND :sortDirection = 'DESC' THEN U.LAST_NAME END DESC,
                CASE WHEN :sortColumn = 'email' AND :sortDirection = 'ASC' THEN U.EMAIL END,
                CASE WHEN :sortColumn = 'email' AND :sortDirection = 'DESC' THEN U.EMAIL END DESC,
                CASE WHEN :sortColumn = 'mobile' AND :sortDirection = 'ASC' THEN U.MOBILE END,
                CASE WHEN :sortColumn = 'mobile' AND :sortDirection = 'DESC' THEN U.MOBILE END DESC,
                CASE WHEN :sortColumn = 'username' AND :sortDirection = 'ASC' THEN U.USERNAME END,
                CASE WHEN :sortColumn = 'username' AND :sortDirection = 'DESC' THEN U.USERNAME END DESC,
                U.CREATED_AT DESC
            """, countQuery = """
            SELECT COUNT(*)
            FROM USERS U
            JOIN USER_ROLE_MAPPING URM ON U.ID = URM.ID
            JOIN USER_ROLES R ON URM.ROLE_ID = R.ROLE_ID
            WHERE
                R.ROLE = 'DOCTOR'
                AND (:search IS NULL OR
                     LOWER(U.FIRST_NAME) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.LAST_NAME) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.EMAIL) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.MOBILE) LIKE LOWER(CONCAT('%', :search, '%')))
                AND (:tenantId IS NULL OR U.TENANT_ID = :tenantId)
                AND (:branchId IS NULL OR U.BRANCH_ID = :branchId)
                AND U.IS_DELETED = FALSE
            """)
    Page<Map<String, Object>> getDoctorListBase(
            @Param("search") String search,
            @Param("tenantId") Long tenantId,
            @Param("branchId") Long branchId,
            @Param("sortColumn") String sortColumn,
            @Param("sortDirection") String sortDirection,
            Pageable pageable);

    // ── NURSE LIST ───────────────────────────────────────────────
    @Query(nativeQuery = true, value = """
            SELECT
                U.ID AS "id",
                U.USERNAME AS "username",
                U.FIRST_NAME AS "firstName",
                U.LAST_NAME AS "lastName",
                U.EMAIL AS "email",
                U.MOBILE AS "mobile",
                U.GENDER AS "gender",
                U.DATE_OF_BIRTH AS "dateOfBirth",
                T.NAME AS "tenantName",
                B.NAME AS "branchName"
            FROM USERS U
            JOIN USER_ROLE_MAPPING URM ON U.ID = URM.ID
            JOIN USER_ROLES R ON URM.ROLE_ID = R.ROLE_ID
            LEFT JOIN TENANTS T ON U.TENANT_ID = T.ID
            LEFT JOIN BRANCHES B ON U.BRANCH_ID = B.ID
            WHERE
                R.ROLE = 'NURSE'
                AND (:search IS NULL OR
                     LOWER(U.FIRST_NAME) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.LAST_NAME) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.EMAIL) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.MOBILE) LIKE LOWER(CONCAT('%', :search, '%')))
                AND (:tenantId IS NULL OR U.TENANT_ID = :tenantId)
                AND (:branchId IS NULL OR U.BRANCH_ID = :branchId)
                AND U.IS_DELETED = FALSE
            ORDER BY
                (CASE WHEN :sortColumn = 'firstName' AND :sortDirection = 'ASC' THEN U.FIRST_NAME END),
                (CASE WHEN :sortColumn = 'firstName' AND :sortDirection = 'DESC' THEN U.FIRST_NAME END) DESC,
                (CASE WHEN :sortColumn = 'lastName' AND :sortDirection = 'ASC' THEN U.LAST_NAME END),
                (CASE WHEN :sortColumn = 'lastName' AND :sortDirection = 'DESC' THEN U.LAST_NAME END) DESC,
                (CASE WHEN :sortColumn = 'email' AND :sortDirection = 'ASC' THEN U.EMAIL END),
                (CASE WHEN :sortColumn = 'email' AND :sortDirection = 'DESC' THEN U.EMAIL END) DESC,
                (CASE WHEN :sortColumn = 'mobile' AND :sortDirection = 'ASC' THEN U.MOBILE END),
                (CASE WHEN :sortColumn = 'mobile' AND :sortDirection = 'DESC' THEN U.MOBILE END) DESC,
                (CASE WHEN :sortColumn = 'username' AND :sortDirection = 'ASC' THEN U.USERNAME END),
                (CASE WHEN :sortColumn = 'username' AND :sortDirection = 'DESC' THEN U.USERNAME END) DESC,
                U.CREATED_AT DESC
            """, countQuery = """
            SELECT COUNT(*)
            FROM USERS U
            JOIN USER_ROLE_MAPPING URM ON U.ID = URM.ID
            JOIN USER_ROLES R ON URM.ROLE_ID = R.ROLE_ID
            WHERE
                R.ROLE = 'NURSE'
                AND (:search IS NULL OR
                     LOWER(U.FIRST_NAME) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.LAST_NAME) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.EMAIL) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.MOBILE) LIKE LOWER(CONCAT('%', :search, '%')))
                AND (:tenantId IS NULL OR U.TENANT_ID = :tenantId)
                AND (:branchId IS NULL OR U.BRANCH_ID = :branchId)
                AND U.IS_DELETED = FALSE
            """)
    Page<Map<String, Object>> getNurseList(String search, Long tenantId, Long branchId, String sortColumn,
            String sortDirection, Pageable pageable);

    // ── RECEPTIONIST LIST ───────────────────────────────────────────────
    @Query(nativeQuery = true, value = """
            SELECT
                U.ID AS "id",
                U.USERNAME AS "username",
                U.FIRST_NAME AS "firstName",
                U.LAST_NAME AS "lastName",
                U.EMAIL AS "email",
                U.MOBILE AS "mobile",
                U.GENDER AS "gender",
                U.DATE_OF_BIRTH AS "dateOfBirth",
                T.NAME AS "tenantName",
                B.NAME AS "branchName"
            FROM USERS U
            JOIN USER_ROLE_MAPPING URM ON U.ID = URM.ID
            JOIN USER_ROLES R ON URM.ROLE_ID = R.ROLE_ID
            LEFT JOIN TENANTS T ON U.TENANT_ID = T.ID
            LEFT JOIN BRANCHES B ON U.BRANCH_ID = B.ID
            WHERE
                R.ROLE = 'RECEPTIONIST'
                AND (:search IS NULL OR
                     LOWER(U.FIRST_NAME) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.LAST_NAME) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.EMAIL) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.MOBILE) LIKE LOWER(CONCAT('%', :search, '%')))
                AND (:tenantId IS NULL OR U.TENANT_ID = :tenantId)
                AND (:branchId IS NULL OR U.BRANCH_ID = :branchId)
                AND U.IS_DELETED = FALSE
            ORDER BY
                (CASE WHEN :sortColumn = 'firstName' AND :sortDirection = 'ASC' THEN U.FIRST_NAME END),
                (CASE WHEN :sortColumn = 'firstName' AND :sortDirection = 'DESC' THEN U.FIRST_NAME END) DESC,
                (CASE WHEN :sortColumn = 'lastName' AND :sortDirection = 'ASC' THEN U.LAST_NAME END),
                (CASE WHEN :sortColumn = 'lastName' AND :sortDirection = 'DESC' THEN U.LAST_NAME END) DESC,
                (CASE WHEN :sortColumn = 'email' AND :sortDirection = 'ASC' THEN U.EMAIL END),
                (CASE WHEN :sortColumn = 'email' AND :sortDirection = 'DESC' THEN U.EMAIL END) DESC,
                (CASE WHEN :sortColumn = 'mobile' AND :sortDirection = 'ASC' THEN U.MOBILE END),
                (CASE WHEN :sortColumn = 'mobile' AND :sortDirection = 'DESC' THEN U.MOBILE END) DESC,
                (CASE WHEN :sortColumn = 'username' AND :sortDirection = 'ASC' THEN U.USERNAME END),
                (CASE WHEN :sortColumn = 'username' AND :sortDirection = 'DESC' THEN U.USERNAME END) DESC,
                U.CREATED_AT DESC
            """, countQuery = """
            SELECT COUNT(*)
            FROM USERS U
            JOIN USER_ROLE_MAPPING URM ON U.ID = URM.ID
            JOIN USER_ROLES R ON URM.ROLE_ID = R.ROLE_ID
            WHERE
                R.ROLE = 'RECEPTIONIST'
                AND (:search IS NULL OR
                     LOWER(U.FIRST_NAME) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.LAST_NAME) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.EMAIL) LIKE LOWER(CONCAT('%', :search, '%')) OR
                     LOWER(U.MOBILE) LIKE LOWER(CONCAT('%', :search, '%')))
                AND (:tenantId IS NULL OR U.TENANT_ID = :tenantId)
                AND (:branchId IS NULL OR U.BRANCH_ID = :branchId)
                AND U.IS_DELETED = FALSE
            """)
    Page<Map<String, Object>> getReceptionistList(String search, Long tenantId, Long branchId, String sortColumn,
            String sortDirection, Pageable pageable);

    // helpers
    // UserRepository.java

    @Query(nativeQuery = true, value = """
            SELECT AP.DOCTOR_ID AS doctorId, COUNT(*) AS count
            FROM APPOINTMENTS AP
            WHERE AP.STATUS = 'SCHEDULED'
              AND AP.DOCTOR_ID = ANY(STRING_TO_ARRAY(:doctorIds, ',')\\:\\:BIGINT[])
              AND (:tenantId IS NULL OR AP.TENANT_ID = :tenantId)
              AND (:branchId IS NULL OR AP.BRANCH_ID = :branchId)
            GROUP BY AP.DOCTOR_ID
            """)
    List<Map<String, Object>> getActiveOpdCounts(
            @Param("doctorIds") String doctorIds,
            @Param("tenantId") Long tenantId,
            @Param("branchId") Long branchId);

    @Query(nativeQuery = true, value = """
            SELECT ADM.DOCTOR_ID AS doctorId, COUNT(*) AS directCount
            FROM ADMISSIONS ADM
            WHERE ADM.STATUS != 'DISCHARGED'
              AND ADM.DOCTOR_ID = ANY(STRING_TO_ARRAY(:doctorIds, ',')\\:\\:BIGINT[])
              AND (:tenantId IS NULL OR ADM.TENANT_ID = :tenantId)
              AND (:branchId IS NULL OR ADM.BRANCH_ID = :branchId)
            GROUP BY ADM.DOCTOR_ID
            """)
    List<Map<String, Object>> getDirectIpdCounts(
            @Param("doctorIds") String doctorIds,
            @Param("tenantId") Long tenantId,
            @Param("branchId") Long branchId);

    @Query(nativeQuery = true, value = """
            SELECT (caregiver->>'userId')\\:\\:BIGINT AS doctorId, COUNT(*) AS careCount
            FROM ADMISSIONS ADM,
                 JSONB_ARRAY_ELEMENTS(
                     CASE
                         WHEN ADM.TAKING_CARE IS NOT NULL
                          AND JSONB_TYPEOF(ADM.TAKING_CARE) = 'object'
                          AND ADM.TAKING_CARE -> 'caregivers' IS NOT NULL
                          AND JSONB_TYPEOF(ADM.TAKING_CARE->'caregivers') = 'array'
                         THEN ADM.TAKING_CARE->'caregivers'
                         ELSE '[]'\\:\\:JSONB
                     END
                 ) AS caregiver
            WHERE ADM.STATUS != 'DISCHARGED'
              AND (caregiver->>'userType') = 'DOCTOR'
              AND (caregiver->>'userId') IS NOT NULL
              AND (caregiver->>'userId')\\:\\:TEXT ~ '^[0-9]+$'
              AND (caregiver->>'userId')\\:\\:BIGINT = ANY(STRING_TO_ARRAY(:doctorIds, ',')\\:\\:BIGINT[])
              AND (:tenantId IS NULL OR ADM.TENANT_ID = :tenantId)
              AND (:branchId IS NULL OR ADM.BRANCH_ID = :branchId)
            GROUP BY (caregiver->>'userId')\\:\\:BIGINT
            """)
    List<Map<String, Object>> getCareIpdCounts(
            @Param("doctorIds") String doctorIds,
            @Param("tenantId") Long tenantId,
            @Param("branchId") Long branchId);
}
