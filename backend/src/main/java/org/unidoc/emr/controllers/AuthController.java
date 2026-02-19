package org.unidoc.emr.controllers;

import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.unidoc.emr.exceptions.BadRequestException;
import org.unidoc.emr.models.Branch;
import org.unidoc.emr.models.DoctorProfile;
import org.unidoc.emr.models.NurseProfile;
import org.unidoc.emr.models.PatientProfile;
import org.unidoc.emr.models.ReceptionistProfile;
import org.unidoc.emr.models.Roles;
import org.unidoc.emr.models.Tenant;
import org.unidoc.emr.models.User;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.request.LoginRequest;
import org.unidoc.emr.payloads.request.UserRegistrationRequest;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.payloads.response.UserResponse;
import org.unidoc.emr.repositories.BranchRepository;
import org.unidoc.emr.repositories.DoctorProfileRepository;
import org.unidoc.emr.repositories.NurseProfileRepository;
import org.unidoc.emr.repositories.PatientProfileRepository;
import org.unidoc.emr.repositories.ReceptionistProfileRepository;
import org.unidoc.emr.repositories.RolesRepository;
import org.unidoc.emr.repositories.TenantRepository;
import org.unidoc.emr.repositories.UserRepository;
import org.unidoc.emr.security.services.UserValidationService;
import org.unidoc.emr.services.UserService;
import org.unidoc.emr.utils.Json;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/auth")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private RolesRepository rolesRepository;

    @Autowired
    private DoctorProfileRepository doctorProfileRepository;

    @Autowired
    private NurseProfileRepository nurseProfileRepository;

    @Autowired
    private ReceptionistProfileRepository receptionistProfileRepository;

    @Autowired
    private PatientProfileRepository patientProfileRepository;

    @Autowired
    private TenantRepository tenantRepository;

    @Autowired
    private BranchRepository branchRepository;

    @Autowired
    private UserValidationService validationService;

    @Autowired
    private UserService userService;

    @PostMapping("/save-user")
    @Transactional
    public EncryptedResponse saveUser(@RequestBody EncryptedRequest req, HttpServletRequest request, User user)
            throws Exception {
        try {
            UserRegistrationRequest body = Json.deserialize(UserRegistrationRequest.class, req.data());

            validationService.validateUserRegistration(body);

            String email = body.email();
            String phone = body.phone();
            String role = body.role();

            user.setEmail(email);
            user.setMobile(phone);
            user.setFirstName(body.firstName());
            user.setLastName(body.lastName());
            user.setGender(body.gender());
            user.setDateOfBirth(body.parseDateOfBirth());
            user.setAddress(body.address());

            if ("PATIENT".equalsIgnoreCase(role)) {

                user.setUsername(email.split("@")[0] + "_" + System.currentTimeMillis());
            } else {

                if (body.username() == null || body.username().trim().isEmpty()) {
                    throw new IllegalArgumentException("Username is required for " + role + " role");
                }
                user.setUsername(body.username());
            }

            if ("PATIENT".equalsIgnoreCase(role)) {

                String randomPassword = generateRandomPassword();
                user.setPassword(passwordEncoder.encode(randomPassword));
            } else {
                user.setPassword(passwordEncoder.encode(body.password()));
            }

            if (body.parseTenantId() != null) {
                Tenant tenant = tenantRepository.findById(body.parseTenantId())
                        .orElseThrow(() -> new IllegalArgumentException("Tenant not found"));
                user.setTenant(tenant);
            }

            if (body.parseBranchId() != null) {
                Branch branch = branchRepository.findById(body.parseBranchId())
                        .orElseThrow(() -> new IllegalArgumentException("Branch not found"));
                user.setBranch(branch);
            }

            Set<Roles> roles = new HashSet<>();
            String roleName = role.toUpperCase();
            Roles userRole = rolesRepository.findByRole(roleName)
                    .orElseThrow(() -> new IllegalArgumentException("Role not found: " + roleName));
            roles.add(userRole);
            user.setRoles(roles);

            user.setIsActive(true);
            user.setIsDeleted(false);
            user.setJwtTimestamp(System.currentTimeMillis());

            User savedUser = userRepository.save(user);

            switch (role.toUpperCase()) {
                case "DOCTOR":
                case "ASSISTANT_DOCTOR":
                    createDoctorProfile(savedUser, body);
                    break;
                case "NURSE":
                    createNurseProfile(savedUser, body);
                    break;
                case "RECEPTIONIST":
                    createReceptionistProfile(savedUser, body);
                    break;
                case "PATIENT":
                    createPatientProfile(savedUser, body);
                    break;
            }

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "User registered successfully");
            response.put("userId", savedUser.getId());
            response.put("username", savedUser.getUsername());
            response.put("email", savedUser.getEmail());
            response.put("role", role);
            response.put("user", savedUser);

            if ("PATIENT".equalsIgnoreCase(role)) {
                response.put("note", "Patient registered. Password can be set during first login.");
            }

            return new EncryptedResponse((response));

        } catch (IllegalArgumentException e) {
            e.printStackTrace();
            return new EncryptedResponse(createErrorResponse(e.getMessage()));
        } catch (Exception e) {
            e.printStackTrace();
            return new EncryptedResponse(createErrorResponse("Registration failed: " + e.getMessage()));
        }
    }

    private void createDoctorProfile(User user, UserRegistrationRequest data) {

        if (data.specialization() == null || data.specialization().trim().isEmpty()) {
            throw new IllegalArgumentException("Specialization is required for doctor");
        }
        if (data.licenseNumber() == null || data.licenseNumber().trim().isEmpty()) {
            throw new IllegalArgumentException("License number is required for doctor");
        }
        if (data.qualification() == null || data.qualification().trim().isEmpty()) {
            throw new IllegalArgumentException("Qualification is required for doctor");
        }
        if (data.experience() == null || data.experience().trim().isEmpty()) {
            throw new IllegalArgumentException("Experience is required for doctor");
        }
        if (data.consultationFee() == null || data.consultationFee().trim().isEmpty()) {
            throw new IllegalArgumentException("Consultation fee is required for doctor");
        }

        if (doctorProfileRepository.existsByLicenseNumber(data.licenseNumber())) {
            throw new IllegalArgumentException("License number already exists");
        }

        DoctorProfile doctorProfile = new DoctorProfile();
        doctorProfile.setUser(user);
        doctorProfile.setSpecialization(data.specialization());
        doctorProfile.setLicenseNumber(data.licenseNumber());
        doctorProfile.setQualification(data.qualification());
        doctorProfile.setExperienceYears(data.parseExperience());
        doctorProfile.setConsultationFee(data.parseConsultationFee());
        doctorProfile.setAvailableForConsultation(true);

        if ("ASSISTANT_DOCTOR".equalsIgnoreCase(data.role()) && data.parseSupervisingDoctorId() != null) {
            User supervisingDoctor = userRepository.findById(data.parseSupervisingDoctorId())
                    .orElseThrow(() -> new IllegalArgumentException("Supervising doctor not found"));
            doctorProfile.setSupervisingDoctor(supervisingDoctor);
        }

        doctorProfileRepository.save(doctorProfile);
    }

    private void createNurseProfile(User user, UserRegistrationRequest data) {

        if (data.nursingLicense() == null || data.nursingLicense().trim().isEmpty()) {
            throw new IllegalArgumentException("Nursing license is required");
        }
        if (data.qualification() == null || data.qualification().trim().isEmpty()) {
            throw new IllegalArgumentException("Qualification is required for nurse");
        }
        if (data.department() == null || data.department().trim().isEmpty()) {
            throw new IllegalArgumentException("Department is required for nurse");
        }

        NurseProfile nurseProfile = new NurseProfile();
        nurseProfile.setUser(user);
        nurseProfile.setLicenseNumber(data.nursingLicense());
        nurseProfile.setQualification(data.qualification());
        nurseProfile.setDepartment(data.department());

        if (data.parseAssignedDoctorId() != null) {
            User assignedDoctor = userRepository.findById(data.parseAssignedDoctorId())
                    .orElseThrow(() -> new IllegalArgumentException("Assigned doctor not found"));
            nurseProfile.setReportingDoctor(assignedDoctor);
        }

        nurseProfileRepository.save(nurseProfile);
    }

    private void createReceptionistProfile(User user, UserRegistrationRequest data) {

        if (data.employeeId() == null || data.employeeId().trim().isEmpty()) {
            throw new IllegalArgumentException("Employee ID is required for receptionist");
        }
        if (data.shift() == null || data.shift().trim().isEmpty()) {
            throw new IllegalArgumentException("Shift is required for receptionist");
        }

        ReceptionistProfile receptionistProfile = new ReceptionistProfile();
        receptionistProfile.setUser(user);
        receptionistProfile.setEmployeeId(data.employeeId());
        receptionistProfile.setShift(data.shift());

        receptionistProfileRepository.save(receptionistProfile);
    }

    private void createPatientProfile(User user, UserRegistrationRequest data) {

        if (data.bloodGroup() == null || data.bloodGroup().trim().isEmpty()) {
            throw new IllegalArgumentException("Blood group is required for patient");
        }
        if (data.emergencyContact() == null || data.emergencyContact().trim().isEmpty()) {
            throw new IllegalArgumentException("Emergency contact is required for patient");
        }
        if (data.emergencyContactName() == null || data.emergencyContactName().trim().isEmpty()) {
            throw new IllegalArgumentException("Emergency contact name is required for patient");
        }

        PatientProfile patientProfile = new PatientProfile();
        patientProfile.setUser(user);
        patientProfile.setBloodGroup(data.bloodGroup());
        patientProfile.setEmergencyContactNumber(data.emergencyContact());
        patientProfile.setEmergencyContactName(data.emergencyContactName());
        patientProfile.setAbhaNumber(data.abhaNumber());
        patientProfile.setAbhaAddress(data.abhaAddress());
        patientProfile.setAbhaLinked(data.abhaLinked());

        if (data.parseAssignedDoctorId() != null) {
            User primaryDoctor = userRepository.findById(data.parseAssignedDoctorId())
                    .orElseThrow(() -> new IllegalArgumentException("Primary doctor not found"));
            patientProfile.setPrimaryDoctor(primaryDoctor);
        }

        patientProfileRepository.save(patientProfile);
    }

    private String generateRandomPassword() {

        String chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%";
        StringBuilder password = new StringBuilder();
        java.util.Random random = new java.util.Random();
        for (int i = 0; i < 10; i++) {
            password.append(chars.charAt(random.nextInt(chars.length())));
        }
        return password.toString();
    }

    private String createErrorResponse(String message) {
        Map<String, Object> errorResponse = new HashMap<>();
        errorResponse.put("success", false);
        errorResponse.put("message", message);
        return "errorResponse";
    }

    @Transactional
    @PostMapping("/sign-in")
    public <json> EncryptedResponse signIn(
            @Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {

        LoginRequest body = Json.deserialize(LoginRequest.class, req.data());

        String username = body.username();
        User user = userRepository.findLockedByUsernameWithRelations(username);
        String password = body.password();

        String fp = body.fp();

        userService.validatePassword(password);
        try {
            userService.authenticateUser(username, password);
        } catch (Exception e) {
            throw new BadRequestException("Invalid Credentials!");
        }

        Long expirationTimestampMillis = null;

        String jwt = userService.generateJwt(user, fp, expirationTimestampMillis);

        UserResponse userResponse = new UserResponse(user);

        var res = Map.of("token", jwt, "user", userResponse);
        return new EncryptedResponse(res);
    }
}
