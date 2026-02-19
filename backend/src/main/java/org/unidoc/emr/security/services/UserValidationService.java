package org.unidoc.emr.security.services;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;
import org.unidoc.emr.exceptions.BadRequestException;
import org.unidoc.emr.payloads.request.UserRegistrationRequest;

@Service
public class UserValidationService {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    private static final Pattern PHONE_PATTERN = Pattern.compile("^[0-9]{10,15}$");

    private static final Pattern PASSWORD_PATTERN = Pattern
            .compile("^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$");

    public void validateUserRegistration(UserRegistrationRequest request) throws Exception {
        List<String> errors = new ArrayList<>();

        if (request.firstName() == null || request.firstName().trim().length() < 2) {
            errors.add("First name must be at least 2 characters");
        }

        if (request.lastName() == null || request.lastName().trim().length() < 2) {
            errors.add("Last name must be at least 2 characters");
        }

        // if (request.email() == null ||
        // !EMAIL_PATTERN.matcher(request.email()).matches()) {
        // errors.add("Invalid email format");
        // }

        if (request.phone() == null || !PHONE_PATTERN.matcher(request.phone()).matches()) {
            errors.add("Phone number must be 10-15 digits");
        }

        if (!"PATIENT".equalsIgnoreCase(request.role())) {
            if (request.password() == null || request.password().length() < 8) {
                errors.add("Password must be at least 8 characters");
            }

            if (!request.password().equals(request.confirmPassword())) {
                errors.add("Passwords do not match");
            }
        }

        switch (request.role().toUpperCase()) {
            case "DOCTOR", "ASSISTANT_DOCTOR" -> validateDoctorFields(request, errors);
            case "NURSE" -> validateNurseFields(request, errors);
            case "RECEPTIONIST" -> validateReceptionistFields(request, errors);
            case "PATIENT" -> validatePatientFields(request, errors);
        }

        if (!errors.isEmpty()) {
            throw new BadRequestException("Validation failed");
        }
    }

    private void validateDoctorFields(UserRegistrationRequest request, List<String> errors) {
        if (request.specialization() == null || request.specialization().trim().isEmpty()) {
            errors.add("Specialization is required for doctors");
        }
        if (request.licenseNumber() == null || request.licenseNumber().trim().isEmpty()) {
            errors.add("License number is required for doctors");
        }
        if (request.qualification() == null || request.qualification().trim().isEmpty()) {
            errors.add("Qualification is required for doctors");
        }
        if (request.experience() == null || request.experience().trim().isEmpty()) {
            errors.add("Experience is required for doctors");
        }
        if (request.consultationFee() == null || request.consultationFee().trim().isEmpty()) {
            errors.add("Consultation fee is required for doctors");
        }

        if ("ASSISTANT_DOCTOR".equalsIgnoreCase(request.role())) {
            if (request.supervisingDoctorId() == null || request.supervisingDoctorId().trim().isEmpty()) {
                errors.add("Supervising doctor is required for assistant doctors");
            }
        }
    }

    private void validateNurseFields(UserRegistrationRequest request, List<String> errors) {
        if (request.nursingLicense() == null || request.nursingLicense().trim().isEmpty()) {
            errors.add("Nursing license is required");
        }
        if (request.qualification() == null || request.qualification().trim().isEmpty()) {
            errors.add("Qualification is required for nurses");
        }
        if (request.department() == null || request.department().trim().isEmpty()) {
            errors.add("Department is required for nurses");
        }
    }

    private void validateReceptionistFields(UserRegistrationRequest request, List<String> errors) {
        if (request.employeeId() == null || request.employeeId().trim().isEmpty()) {
            errors.add("Employee ID is required for receptionists");
        }
        if (request.shift() == null || request.shift().trim().isEmpty()) {
            errors.add("Shift is required for receptionists");
        }
    }

    private void validatePatientFields(UserRegistrationRequest request, List<String> errors) {
        // if (request.bloodGroup() == null || request.bloodGroup().trim().isEmpty()) {
        // errors.add("Blood group is required for patients");
        // }
        if (request.emergencyContact() == null || request.emergencyContact().trim().isEmpty()) {
            errors.add("Emergency contact is required for patients");
        }
        if (request.emergencyContactName() == null || request.emergencyContactName().trim().isEmpty()) {
            errors.add("Emergency contact name is required for patients");
        }
    }
}
