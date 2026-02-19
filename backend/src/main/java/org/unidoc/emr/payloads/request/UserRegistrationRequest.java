package org.unidoc.emr.payloads.request;

import java.math.BigDecimal;
import java.time.LocalDate;

public record UserRegistrationRequest(
                
                String role, 

                
                String tenantId,
                String branchId,

                
                String assignedDoctorId, 
                String supervisingDoctorId, 

                
                String firstName,
                String lastName,
                String email,
                String phone,
                String gender, 
                String dateOfBirth, 
                String address,

                
                String username, 
                String password,
                String confirmPassword,

                
                String specialization,
                String licenseNumber,
                String qualification,
                String experience, 
                String consultationFee,

                
                String nursingLicense,
                String department,

                
                String employeeId,
                String shift, 

                
                String bloodGroup,
                String emergencyContactName,
                String emergencyContact, String abhaNumber,
                String abhaAddress, Boolean abhaLinked) {

        public LocalDate parseDateOfBirth() {
                return dateOfBirth != null ? LocalDate.parse(dateOfBirth) : null;
        }

        public Integer parseExperience() {
                return experience != null && !experience.isEmpty() ? Integer.parseInt(experience) : null;
        }

        public BigDecimal parseConsultationFee() {
                return consultationFee != null && !consultationFee.isEmpty()
                                ? new BigDecimal(consultationFee)
                                : null;
        }

        public Long parseTenantId() {
                return tenantId != null && !tenantId.isEmpty() ? Long.parseLong(tenantId) : null;
        }

        public Long parseBranchId() {
                return branchId != null && !branchId.isEmpty() ? Long.parseLong(branchId) : null;
        }

        public Long parseAssignedDoctorId() {
                return assignedDoctorId != null && !assignedDoctorId.isEmpty()
                                ? Long.parseLong(assignedDoctorId)
                                : null;
        }

        public Long parseSupervisingDoctorId() {
                return supervisingDoctorId != null && !supervisingDoctorId.isEmpty()
                                ? Long.parseLong(supervisingDoctorId)
                                : null;
        }
}