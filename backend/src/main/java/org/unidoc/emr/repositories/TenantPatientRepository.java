package org.unidoc.emr.repositories;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.unidoc.emr.models.TenantPatient;

@Repository
public interface TenantPatientRepository extends JpaRepository<TenantPatient, Long> {

    /**
     * Find a patient by tenant and user
     */
    Optional<TenantPatient> findByTenantIdAndUserId(Long tenantId, Long userId);

    /**
     * Find a patient by tenant and patient number
     */
    Optional<TenantPatient> findByTenantIdAndPatientNumber(Long tenantId, String patientNumber);

    /**
     * Check if a user is registered as patient in a specific tenant
     */
    boolean existsByTenantIdAndUserId(Long tenantId, Long userId);

    /**
     * Check if patient number exists in a tenant
     */
    boolean existsByTenantIdAndPatientNumber(Long tenantId, String patientNumber);

    /**
     * Find all tenant registrations for a user
     */
    List<TenantPatient> findByUserId(Long userId);

    /**
     * Find all patients in a tenant
     */
    List<TenantPatient> findByTenantIdAndIsActiveTrue(Long tenantId);

    /**
     * Find all patients in a tenant with pagination
     */
    Page<TenantPatient> findByTenantIdAndIsActiveTrue(Long tenantId, Pageable pageable);

    /**
     * Find all patients in a branch
     */
    List<TenantPatient> findByBranchIdAndIsActiveTrue(Long branchId);

    /**
     * Find patients by tenant and primary doctor
     */
    List<TenantPatient> findByTenantIdAndPrimaryDoctorIdAndIsActiveTrue(Long tenantId, Long primaryDoctorId);

    /**
     * Search patients by name within a tenant
     */
    @Query("SELECT tp FROM TenantPatient tp JOIN tp.user u WHERE tp.tenant.id = :tenantId " +
            "AND tp.isActive = true " +
            "AND (LOWER(u.firstName) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
            "OR LOWER(u.lastName) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
            "OR LOWER(tp.patientNumber) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
            "OR u.mobile LIKE CONCAT('%', :keyword, '%'))")
    List<TenantPatient> searchPatientsByTenant(@Param("tenantId") Long tenantId, @Param("keyword") String keyword);

    /**
     * Search patients by name within a tenant with pagination
     */
    @Query("SELECT tp FROM TenantPatient tp JOIN tp.user u WHERE tp.tenant.id = :tenantId " +
            "AND tp.isActive = true " +
            "AND (LOWER(u.firstName) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
            "OR LOWER(u.lastName) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
            "OR LOWER(tp.patientNumber) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
            "OR u.mobile LIKE CONCAT('%', :keyword, '%'))")
    Page<TenantPatient> searchPatientsByTenant(@Param("tenantId") Long tenantId, @Param("keyword") String keyword,
            Pageable pageable);

    /**
     * Get the next patient number for a tenant
     * This counts existing patients and returns the count + 1
     */
    @Query("SELECT COUNT(tp) FROM TenantPatient tp WHERE tp.tenant.id = :tenantId")
    Long countByTenantId(@Param("tenantId") Long tenantId);

    /**
     * Find patient with user details loaded
     */
    @Query("SELECT tp FROM TenantPatient tp JOIN FETCH tp.user WHERE tp.id = :id")
    Optional<TenantPatient> findByIdWithUser(@Param("id") Long id);

    /**
     * Find patient by tenant and user with all relations loaded
     */
    @Query("SELECT tp FROM TenantPatient tp " +
            "JOIN FETCH tp.user u " +
            "LEFT JOIN FETCH tp.tenant t " +
            "LEFT JOIN FETCH tp.branch b " +
            "LEFT JOIN FETCH tp.primaryDoctor pd " +
            "WHERE tp.tenant.id = :tenantId AND tp.user.id = :userId")
    Optional<TenantPatient> findByTenantIdAndUserIdWithRelations(@Param("tenantId") Long tenantId,
            @Param("userId") Long userId);

    /**
     * Find all tenants where user is registered as patient
     */
    @Query("SELECT tp FROM TenantPatient tp JOIN FETCH tp.tenant WHERE tp.user.id = :userId AND tp.isActive = true")
    List<TenantPatient> findTenantsByUserId(@Param("userId") Long userId);
}
