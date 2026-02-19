package org.unidoc.emr.repositories;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.unidoc.emr.models.ConsultationNote;
import org.unidoc.emr.models.User;

@Repository
public interface ConsultationNoteRepository extends JpaRepository<ConsultationNote, Long> {
    List<ConsultationNote> findByPatientId(Long patientId);

    List<ConsultationNote> findByPatientIdOrderByUpdatedAtDesc(Long patientId);

    List<ConsultationNote> findByAppointmentId(Long appointmentId);

    List<ConsultationNote> findByDoctorId(Long doctorId);

    @Query(value = """
            WITH expanded_vitals AS (
                SELECT
                    cn.id,
                    cn.patient_id,
                    cn.appointment_id,
                    vh->>'timestamp' as recorded_timestamp,
                    vh->>'bloodPressure' as blood_pressure,
                    vh->>'pulseRate' as pulse_rate,
                    vh->>'bloodSugar' as blood_sugar,
                    vh->>'spo2' as spo2,
                    vh->>'temperature' as temperature,
                    vh->>'height' as height,
                    vh->>'weight' as weight,
                    vh->>'respiratoryRate' as respiratory_rate,
                    vh->>'createdBy' as created_by,
                    vh->>'createdByName' as created_by_name,
                    vh->>'role' as role
                FROM consultation_notes cn,
                jsonb_array_elements(cn.note_content->'vitalsHistory') vh
                WHERE cn.note_content->'vitalsHistory' IS NOT NULL
            )
            SELECT
                ev.id,
                ev.patient_id as "patientId",
                ev.appointment_id as "appointmentId",
                ev.recorded_timestamp as "recordedDate",
                ev.blood_pressure as "bloodPressure",
                ev.pulse_rate as "pulseRate",
                ev.blood_sugar as "bloodSugar",
                ev.spo2,
                ev.temperature,
                ev.height,
                ev.weight,
                ev.respiratory_rate as "respiratoryRate",
                ev.created_by_name as "createdByName",
                ev.role,
                u.first_name as "patientName"
            FROM expanded_vitals ev
            LEFT JOIN users u ON u.id = ev.patient_id
            WHERE (:search IS NULL OR :search = ''
                OR u.first_name ILIKE CONCAT('%', :search, '%')
                OR ev.blood_pressure ILIKE CONCAT('%', :search, '%'))
            AND (:patientId IS NULL OR ev.patient_id = :patientId)
            ORDER BY ev.recorded_timestamp DESC
            """, nativeQuery = true)
    List<Map<String, Object>> getVitalsReportData(
            @Param("search") String search,
            @Param("patientId") Long patientId,
            Pageable pageable);

    @Query(value = """
            WITH expanded_vitals AS (
                SELECT
                    cn.id,
                    cn.patient_id
                FROM consultation_notes cn,
                jsonb_array_elements(cn.note_content->'vitalsHistory') vh
                WHERE cn.note_content->'vitalsHistory' IS NOT NULL
            )
            SELECT COUNT(*)
            FROM expanded_vitals ev
            LEFT JOIN users u ON u.id = ev.patient_id
            WHERE (:search IS NULL OR :search = '')
            AND (:patientId IS NULL OR ev.patient_id = :patientId)
            """, nativeQuery = true)
    Long getVitalsReportCount(
            @Param("search") String search,
            @Param("patientId") Long patientId);

    @Query(value = """
            WITH expanded_investigations AS (
                SELECT
                    cn.id,
                    cn.patient_id,
                    cn.appointment_id,
                    cn.admission_id,
                    ih->>'timestamp' as investigation_timestamp,
                    inv->>'investigationName' as investigation_name,
                    inv->>'frequency' as frequency,
                    inv->>'duration' as duration,
                    inv->>'durationUnit' as duration_unit,
                    inv->>'startDate' as start_date,
                    inv->>'endDate' as end_date,
                    ih->>'createdByName' as created_by_name,
                    ih->>'role' as role
                FROM consultation_notes cn,
                jsonb_array_elements(cn.note_content->'investigationsHistory') ih,
                jsonb_array_elements(ih->'investigations') inv
                WHERE cn.note_content->'investigationsHistory' IS NOT NULL
            )
            SELECT
                ei.id,
                ei.patient_id as "patientId",
                ei.appointment_id as "appointmentId",
                ei.admission_id as "admissionId",
                ei.investigation_timestamp as "orderedDate",
                ei.investigation_name as "investigationName",
                ei.frequency,
                ei.duration,
                ei.duration_unit as "durationUnit",
                ei.start_date as "startDate",
                ei.end_date as "endDate",
                ei.created_by_name as "createdByName",
                ei.role,
                u.first_name as "patientName"
            FROM expanded_investigations ei
            LEFT JOIN users u ON u.id = ei.patient_id
            WHERE (:search IS NULL OR :search = ''
                OR u.first_name ILIKE CONCAT('%', :search, '%')
                OR ei.investigation_name ILIKE CONCAT('%', :search, '%'))
            AND (:patientId IS NULL OR ei.patient_id = :patientId)
            ORDER BY ei.investigation_timestamp DESC
            """, nativeQuery = true)
    List<Map<String, Object>> getInvestigationsReportData(
            @Param("search") String search,
            @Param("patientId") Long patientId,
            Pageable pageable);

    @Query(value = """
            WITH expanded_investigations AS (
                SELECT
                    cn.id,
                    cn.patient_id,
                    jsonb_array_elements(ih->'investigations')->>'investigationName' as investigation_name
                FROM consultation_notes cn,
                jsonb_array_elements(cn.note_content->'investigationsHistory') ih
                WHERE cn.note_content->'investigationsHistory' IS NOT NULL
            )
            SELECT COUNT(*)
            FROM expanded_investigations ei
            LEFT JOIN users u ON u.id = ei.patient_id
            WHERE (:search IS NULL OR :search = ''
                OR u.first_name ILIKE CONCAT('%', :search, '%')
                OR ei.investigation_name ILIKE CONCAT('%', :search, '%'))
            AND (:patientId IS NULL OR ei.patient_id = :patientId)
            """, nativeQuery = true)
    Long getInvestigationsReportCount(
            @Param("search") String search,
            @Param("patientId") Long patientId);

    @Query(value = """
            WITH all_followups AS (
                SELECT
                    cn.id,
                    cn.patient_id,
                    cn.appointment_id,
                    cn.admission_id,
                    fh->>'timestamp' as followup_timestamp,
                    fh->'followUpPlan'->>'duration' as duration,
                    fh->'followUpPlan'->>'customDuration' as custom_duration,
                    fh->'followUpPlan'->>'durationUnit' as duration_unit,
                    fh->'followUpPlan'->>'consultationMethod' as consultation_method,
                    fh->'followupNote'->>'followupDate' as followup_date,
                    fh->'followupNote'->>'followupType' as followup_type,
                    fh->'followupNote'->>'doctorName' as doctor_name,
                    fh->'followupNote'->'homeMedications' as home_medications,
                    fh->'followupNote'->>'patientInstructions' as patient_instructions,
                    fh->>'createdByName' as created_by_name,
                    fh->>'role' as role
                FROM consultation_notes cn,
                jsonb_array_elements(cn.note_content->'followUpPlanHistory') fh
                WHERE cn.note_content->'followUpPlanHistory' IS NOT NULL
                UNION ALL
                SELECT
                    cn.id,
                    cn.patient_id,
                    cn.appointment_id,
                    cn.admission_id,
                    fh->>'timestamp' as followup_timestamp,
                    NULL as duration,
                    NULL as custom_duration,
                    NULL as duration_unit,
                    NULL as consultation_method,
                    fh->'followupNote'->>'followupDate' as followup_date,
                    fh->'followupNote'->>'followupType' as followup_type,
                    fh->'followupNote'->>'doctorName' as doctor_name,
                    fh->'followupNote'->'homeMedications' as home_medications,
                    fh->'followupNote'->>'patientInstructions' as patient_instructions,
                    fh->>'createdByName' as created_by_name,
                    fh->>'role' as role
                FROM consultation_notes cn,
                jsonb_array_elements(cn.note_content->'followupHistory') fh
                WHERE cn.note_content->'followupHistory' IS NOT NULL
            )
            SELECT
                ef.id,
                ef.patient_id as "patientId",
                ef.appointment_id as "appointmentId",
                ef.admission_id as "admissionId",
                ef.followup_timestamp as "scheduledDate",
                ef.duration,
                ef.custom_duration as "customDuration",
                ef.duration_unit as "durationUnit",
                ef.consultation_method as "consultationMethod",
                ef.followup_date as "followupDate",
                ef.followup_type as "followupType",
                ef.doctor_name as "doctorName",
                ef.home_medications as "homeMedications",
                ef.patient_instructions as "patientInstructions",
                ef.created_by_name as "createdByName",
                ef.role,
                u.first_name as "patientName"
            FROM all_followups ef
            LEFT JOIN users u ON u.id = ef.patient_id
            WHERE (:search IS NULL OR :search = ''
                OR u.first_name ILIKE CONCAT('%', :search, '%')
                OR ef.consultation_method ILIKE CONCAT('%', :search, '%')
                OR ef.doctor_name ILIKE CONCAT('%', :search, '%'))
            AND (:patientId IS NULL OR ef.patient_id = :patientId)
            ORDER BY ef.followup_timestamp DESC
            """, nativeQuery = true)
    List<Map<String, Object>> getFollowupsReportData(
            @Param("search") String search,
            @Param("patientId") Long patientId,
            Pageable pageable);

    @Query(value = """
            WITH all_followups AS (
                SELECT
                    cn.id,
                    cn.patient_id,
                    fh->'followUpPlan'->>'duration' as duration,
                    fh->'followUpPlan'->>'customDuration' as custom_duration,
                    fh->'followUpPlan'->>'consultationMethod' as consultation_method,
                    fh->'followupNote'->>'doctorName' as doctor_name
                FROM consultation_notes cn,
                jsonb_array_elements(cn.note_content->'followUpPlanHistory') fh
                WHERE cn.note_content->'followUpPlanHistory' IS NOT NULL
                UNION ALL
                SELECT
                    cn.id,
                    cn.patient_id,
                    NULL as duration,
                    NULL as custom_duration,
                    NULL as consultation_method,
                    fh->'followupNote'->>'doctorName' as doctor_name
                FROM consultation_notes cn,
                jsonb_array_elements(cn.note_content->'followupHistory') fh
                WHERE cn.note_content->'followupHistory' IS NOT NULL
            )
            SELECT COUNT(*)
            FROM all_followups ef
            LEFT JOIN users u ON u.id = ef.patient_id
            WHERE (:search IS NULL OR :search = ''
                OR u.first_name ILIKE CONCAT('%', :search, '%')
                OR ef.consultation_method ILIKE CONCAT('%', :search, '%')
                OR ef.doctor_name ILIKE CONCAT('%', :search, '%'))
            AND (:patientId IS NULL OR ef.patient_id = :patientId)
            """, nativeQuery = true)
    Long getFollowupsReportCount(
            @Param("search") String search,
            @Param("patientId") Long patientId);

    @Query(value = """
            WITH expanded_medications AS (
                SELECT
                    cn.id,
                    cn.patient_id,
                    cn.appointment_id,
                    cn.admission_id,
                    mh->>'timestamp' as medication_timestamp,
                    med->>'medicineName' as medicine_name,
                    med->>'dosage' as dosage,
                    med->>'duration' as duration,
                    med->>'whenToTake' as when_to_take,
                    med->>'remark' as remark,
                    med->>'startDate' as start_date,
                    med->>'endDate' as end_date,
                    mh->>'createdByName' as created_by_name,
                    mh->>'role' as role
                FROM consultation_notes cn,
                jsonb_array_elements(cn.note_content->'medicationsHistory') mh,
                jsonb_array_elements(mh->'medications') med
                WHERE cn.note_content->'medicationsHistory' IS NOT NULL
            )
            SELECT
                em.id,
                em.patient_id as "patientId",
                em.appointment_id as "appointmentId",
                em.admission_id as "admissionId",
                em.medication_timestamp as "prescribedDate",
                em.medicine_name as "medicineName",
                em.dosage,
                em.duration,
                em.when_to_take as "whenToTake",
                em.remark,
                em.start_date as "startDate",
                em.end_date as "endDate",
                em.created_by_name as "createdByName",
                em.role,
                u.first_name as "patientName"
            FROM expanded_medications em
            LEFT JOIN users u ON u.id = em.patient_id
            WHERE (:search IS NULL OR :search = ''
                OR u.first_name ILIKE CONCAT('%', :search, '%')
                OR em.medicine_name ILIKE CONCAT('%', :search, '%'))
            AND (:patientId IS NULL OR em.patient_id = :patientId)
            AND (:admissionId IS NULL OR em.admission_id = :admissionId)
            AND (:appointmentId IS NULL OR em.appointment_id = :appointmentId)
            ORDER BY em.medication_timestamp DESC
            """, nativeQuery = true)
    List<Map<String, Object>> getMedicationsReportData(
            @Param("search") String search,
            @Param("patientId") Long patientId,
            @Param("admissionId") Long admissionId,
            @Param("appointmentId") Long appointmentId,
            Pageable pageable);

    @Query(value = """
            WITH expanded_medications AS (
                SELECT
                    cn.id,
                    cn.patient_id,
                    cn.appointment_id,
                    cn.admission_id,
                    jsonb_array_elements(mh->'medications')->>'medicineName' as medicine_name
                FROM consultation_notes cn,
                jsonb_array_elements(cn.note_content->'medicationsHistory') mh
                WHERE cn.note_content->'medicationsHistory' IS NOT NULL
            )
            SELECT COUNT(*)
            FROM expanded_medications em
            LEFT JOIN users u ON u.id = em.patient_id
            WHERE (:search IS NULL OR :search = ''
                OR u.first_name ILIKE CONCAT('%', :search, '%')
                OR em.medicine_name ILIKE CONCAT('%', :search, '%'))
            AND (:patientId IS NULL OR em.patient_id = :patientId)
            AND (:admissionId IS NULL OR em.admission_id = :admissionId)
            AND (:appointmentId IS NULL OR em.appointment_id = :appointmentId)
            """, nativeQuery = true)
    Long getMedicationsReportCount(
            @Param("search") String search,
            @Param("patientId") Long patientId,
            @Param("admissionId") Long admissionId,
            @Param("appointmentId") Long appointmentId);

    List<ConsultationNote> findByAdmissionId(Long admissionId);

    java.util.Optional<ConsultationNote> findByPatientIdAndAdmissionId(Long patientId, Long admissionId);

    @Query(value = """
            WITH medications_with_index AS (
                SELECT
                    mh->>'id' as history_id,
                    CAST((med.ordinality - 1) AS INTEGER) as medication_index,
                    med.value->>'id' as medication_id,
                    med.value->>'medicineName' as medicine_name,
                    med.value->>'dosage' as dosage,
                    COALESCE(med.value->>'duration', '') as duration,
                    COALESCE(med.value->>'durationUnit', '') as duration_unit,
                    med.value->>'whenToTake' as when_to_take,
                    med.value->>'startDate' as start_date,
                    med.value->>'endDate' as end_date,
                    COALESCE(med.value->>'remark', '') as remark,
                    med.value->'administrationHistory' as admin_history
                FROM consultation_notes cn,
                jsonb_array_elements(cn.note_content->'medicationsHistory') mh,
                jsonb_array_elements(mh->'medications') WITH ORDINALITY AS med(value, ordinality)
                WHERE cn.patient_id = :patientId
                AND cn.admission_id = :admissionId
                AND TO_DATE(med.value->>'startDate', 'YYYY-MM-DD') <= TO_DATE(:date, 'YYYY-MM-DD')
                AND TO_DATE(med.value->>'endDate', 'YYYY-MM-DD') >= TO_DATE(:date, 'YYYY-MM-DD')
            ),
            latest_admin AS (
                SELECT
                    mwi.history_id,
                    mwi.medication_index,
                    ah->>'administrationDate' as admin_date,
                    ah->>'administrationStatus' as admin_status,
                    ah->>'administeredByName' as admin_by,
                    ah->>'timestamp' as admin_timestamp,
                    ah->>'remark' as admin_remark,
                    ROW_NUMBER() OVER (
                        PARTITION BY mwi.history_id, mwi.medication_index, ah->>'administrationDate'
                        ORDER BY ah->>'timestamp' DESC
                    ) as rn
                FROM medications_with_index mwi,
                jsonb_array_elements(mwi.admin_history) ah
                WHERE ah->>'administrationDate' = :date
            )
            SELECT
                mwi.history_id as "historyId",
                mwi.medication_index as "medicationIndex",
                mwi.medication_id as "medicationId",
                mwi.medicine_name as "medicineName",
                mwi.dosage,
                mwi.duration,
                mwi.duration_unit as "durationUnit",
                mwi.when_to_take as "whenToTake",
                mwi.start_date as "startDate",
                mwi.end_date as "endDate",
                mwi.remark,
                la.admin_status as "administrationStatus",
                la.admin_by as "administeredBy",
                la.admin_timestamp as "administeredAt",
                la.admin_remark as "administrationRemark"
            FROM medications_with_index mwi
            LEFT JOIN latest_admin la ON la.history_id = mwi.history_id
                AND la.medication_index = mwi.medication_index
                AND la.rn = 1
            ORDER BY mwi.medicine_name
            """, nativeQuery = true)
    List<Map<String, Object>> getIpdMedicationsForDate(
            @Param("patientId") Long patientId,
            @Param("admissionId") Long admissionId,
            @Param("date") String date);

    @Query(value = """
            WITH investigations_with_index AS (
                SELECT
                    ih->>'id' as history_id,
                    CAST((inv.ordinality - 1) AS INTEGER) as investigation_index,
                    inv.value->>'id' as investigation_id,
                    inv.value->>'investigationName' as investigation_name,
                    inv.value->>'frequency' as frequency,
                    COALESCE(inv.value->>'duration', '') as duration,
                    COALESCE(inv.value->>'durationUnit', '') as duration_unit,
                    inv.value->>'startDate' as start_date,
                    inv.value->>'endDate' as end_date,
                    inv.value->'labReportHistory' as lab_report_history
                FROM consultation_notes cn,
                jsonb_array_elements(cn.note_content->'investigationsHistory') ih,
                jsonb_array_elements(ih->'investigations') WITH ORDINALITY AS inv(value, ordinality)
                WHERE cn.patient_id = :patientId
                AND cn.admission_id = :admissionId
                AND TO_DATE(inv.value->>'startDate', 'YYYY-MM-DD') <= TO_DATE(:date, 'YYYY-MM-DD')
                AND TO_DATE(inv.value->>'endDate', 'YYYY-MM-DD') >= TO_DATE(:date, 'YYYY-MM-DD')
            ),
            latest_report AS (
                SELECT
                    iwi.history_id,
                    iwi.investigation_index,
                    lr->>'collectionDate' as collection_date,
                    lr->>'reportStatus' as report_status,
                    lr->>'collectedByName' as collected_by,
                    lr->>'timestamp' as collected_timestamp,
                    lr->>'resultValue' as result_value,
                    lr->>'referenceRange' as reference_range,
                    lr->>'collectionNotes' as collection_notes,
                    ROW_NUMBER() OVER (
                        PARTITION BY iwi.history_id, iwi.investigation_index, lr->>'collectionDate'
                        ORDER BY lr->>'timestamp' DESC
                    ) as rn
                FROM investigations_with_index iwi,
                jsonb_array_elements(iwi.lab_report_history) lr
                WHERE lr->>'collectionDate' = :date
            )
            SELECT
                iwi.history_id as "historyId",
                iwi.investigation_index as "investigationIndex",
                iwi.investigation_id as "investigationId",
                iwi.investigation_name as "investigationName",
                iwi.frequency,
                iwi.duration,
                iwi.duration_unit as "durationUnit",
                iwi.start_date as "startDate",
                iwi.end_date as "endDate",
                lr.report_status as "reportStatus",
                lr.collected_by as "collectedBy",
                lr.collected_timestamp as "collectedAt",
                lr.result_value as "resultValue",
                lr.reference_range as "referenceRange",
                lr.collection_notes as "collectionNotes"
            FROM investigations_with_index iwi
            LEFT JOIN latest_report lr ON lr.history_id = iwi.history_id
                AND lr.investigation_index = iwi.investigation_index
                AND lr.rn = 1
            ORDER BY iwi.investigation_name
            """, nativeQuery = true)
    List<Map<String, Object>> getIpdInvestigationsForDate(
            @Param("patientId") Long patientId,
            @Param("admissionId") Long admissionId,
            @Param("date") String date);

    @Query(value = """
            WITH expanded_discharge AS (
                SELECT
                    cn.id,
                    cn.patient_id,
                    cn.admission_id,
                    dh->>'timestamp' as discharge_timestamp,
                    dh->'dischargeNote'->>'disposition' as disposition,
                    dh->'dischargeNote'->>'conditionAtDischarge' as condition_at_discharge,
                    dh->'dischargeNote'->>'dischargeDate' as discharge_date,
                    dh->'dischargeNote'->'physicalExam' as physical_exam,
                    dh->'dischargeNote'->'vitals' as vitals,
                    dh->'dischargeNote'->>'linesAndTubesRemoved' as lines_and_tubes_removed,
                    dh->'dischargeNote'->>'notes' as notes,
                    dh->>'createdByName' as created_by_name,
                    dh->>'role' as role
                FROM consultation_notes cn,
                jsonb_array_elements(cn.note_content->'dischargeHistory') dh
                WHERE cn.note_content->'dischargeHistory' IS NOT NULL
            )
            SELECT
                ed.id,
                ed.patient_id as "patientId",
                ed.admission_id as "admissionId",
                ed.discharge_timestamp as "dischargeDate",
                ed.disposition,
                ed.condition_at_discharge as "conditionAtDischarge",
                ed.physical_exam as "physicalExam",
                ed.vitals,
                cast(ed.lines_and_tubes_removed as boolean) as "linesAndTubesRemoved",
                ed.notes,
                ed.created_by_name as "createdByName",
                ed.role,
                u.first_name as "patientName"
            FROM expanded_discharge ed
            LEFT JOIN users u ON u.id = ed.patient_id
            WHERE (:search IS NULL OR :search = ''
                OR u.first_name ILIKE CONCAT('%', :search, '%')
                OR ed.disposition ILIKE CONCAT('%', :search, '%')
                OR ed.condition_at_discharge ILIKE CONCAT('%', :search, '%'))
            AND (:patientId IS NULL OR ed.patient_id = :patientId)
            ORDER BY ed.discharge_timestamp DESC
            """, nativeQuery = true)
    List<Map<String, Object>> getDischargeReportData(
            @Param("search") String search,
            @Param("patientId") Long patientId,
            Pageable pageable);

    @Query(value = """
            WITH expanded_discharge AS (
                SELECT
                    cn.id,
                    cn.patient_id,
                    dh->'dischargeNote'->>'disposition' as disposition,
                    dh->'dischargeNote'->>'conditionAtDischarge' as condition_at_discharge
                FROM consultation_notes cn,
                jsonb_array_elements(cn.note_content->'dischargeHistory') dh
                WHERE cn.note_content->'dischargeHistory' IS NOT NULL
            )
            SELECT COUNT(*)
            FROM expanded_discharge ed
            LEFT JOIN users u ON u.id = ed.patient_id
            WHERE (:search IS NULL OR :search = ''
                OR u.first_name ILIKE CONCAT('%', :search, '%')
                OR ed.disposition ILIKE CONCAT('%', :search, '%')
                OR ed.condition_at_discharge ILIKE CONCAT('%', :search, '%'))
            AND (:patientId IS NULL OR ed.patient_id = :patientId)
            """, nativeQuery = true)
    Long getDischargeReportCount(
            @Param("search") String search,
            @Param("patientId") Long patientId);

    @Query(value = """
            SELECT cn.*
            FROM consultation_notes cn
            WHERE cn.appointment_id = :appointmentId
            ORDER BY cn.created_at DESC
            """, nativeQuery = true)
    List<ConsultationNote> findByAppointmentIdOrderByCreatedAtDesc(@Param("appointmentId") Long appointmentId);

    Optional<ConsultationNote> findByPatientIdAndAppointmentId(Long patientId, Long appointmentId);
}