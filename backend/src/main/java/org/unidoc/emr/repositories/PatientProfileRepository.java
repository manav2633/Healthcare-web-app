package org.unidoc.emr.repositories;

import java.util.Optional;
import java.util.Map;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.unidoc.emr.models.PatientProfile;

@Repository
public interface PatientProfileRepository extends JpaRepository<PatientProfile, Long> {
    Optional<PatientProfile> findByUserId(Long userId);

    // In your PatientProfileRepository or UserRepository

    @Query(value = """
            SELECT
                u.id as "userId",
                u.first_name as "firstName",
                u.last_name as "lastName",
                u.date_of_birth as "dateOfBirth",
                u.gender,
                u.mobile,
                u.email,
                u.address,
                pp.blood_group as "bloodGroup",
                pp.allergies,
                pp.chronic_conditions as "chronicConditions",
                pp.medical_history as "medicalHistory",
                pp.emergency_contact_name as "emergencyContactName",
                pp.emergency_contact_number as "emergencyContactNumber",
                pp.abha_number as "abhaNumber",
                pp.abha_address as "abhaAddress",
                CONCAT(pd.first_name, ' ', pd.last_name) as "primaryDoctorName"
            FROM users u
            LEFT JOIN patient_profiles pp ON u.id = pp.user_id
            LEFT JOIN users pd ON pp.primary_doctor_id = pd.id
            WHERE u.id = :patientUserId
                AND u.is_deleted = false
            """, nativeQuery = true)
    Map<String, Object> getPatientDetailsForAiSummary(@Param("patientUserId") Long patientUserId);
    
}
