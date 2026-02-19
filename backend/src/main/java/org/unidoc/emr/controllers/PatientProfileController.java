package org.unidoc.emr.controllers;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.unidoc.emr.controllers.UserController.GetPatientDetailRequest;
import org.unidoc.emr.controllers.UserController.RegisterPatientRequest;
import org.unidoc.emr.controllers.UserController.UpdatePatientRequest;
import org.unidoc.emr.crypto.Crypto;
import org.unidoc.emr.models.Branch;
import org.unidoc.emr.models.PatientInsuranceDetails;
import org.unidoc.emr.models.PatientProfile;
import org.unidoc.emr.models.PatientsDocument;
import org.unidoc.emr.models.Roles;
import org.unidoc.emr.models.Tenant;
import org.unidoc.emr.models.TenantPatient;
import org.unidoc.emr.models.User;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.BranchRepository;
import org.unidoc.emr.repositories.PatientInsuranceDetailsRepository;
import org.unidoc.emr.repositories.PatientProfileRepository;
import org.unidoc.emr.repositories.PatientsDocumentRepository;
import org.unidoc.emr.repositories.RolesRepository;
import org.unidoc.emr.repositories.TenantPatientRepository;
import org.unidoc.emr.services.R2Service;
import org.unidoc.emr.utils.Json;
import org.unidoc.emr.repositories.UserRepository;
import jakarta.transaction.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/patients")
public class PatientProfileController {

    private final R2Service r2Service;
    private final PatientsDocumentRepository docRepo;
    @Autowired
    private UserRepository userRepo;

    @Autowired
    private TenantPatientRepository tenantPatientRepository;

    @Autowired
    private PatientProfileRepository patientProfileRepository;

    @Autowired
    private org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;

    @Autowired
    private BranchRepository branchRepository;

    @Autowired
    private RolesRepository rolesRepository;

    @Autowired
    private PatientInsuranceDetailsRepository patientInsuranceDetailsRepository;

    private static final List<String> DEFAULT_ALLOWED_TYPES = Arrays.asList(
            "image/jpeg", "image/png", "image/jpg", "application/pdf");
    private static final long DEFAULT_MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
    private static final int DEFAULT_MAX_FILES = 5;

    public PatientProfileController(R2Service r2Service, PatientsDocumentRepository docRepo) {
        this.r2Service = r2Service;
        this.docRepo = docRepo;
    }

    @PostMapping("/new-register-patient")
    @Transactional
    public EncryptedResponse newRegisterPatient(
            @RequestParam("data") String data,
            @RequestParam(value = "profilePhoto", required = false) MultipartFile profilePhoto,
            @RequestParam(value = "documents", required = false) MultipartFile[] documents,
            HttpServletRequest request) throws Exception {

        try {
            User loggedInUser = (User) request.getAttribute("user");
            if (loggedInUser == null) {
                throw new IllegalArgumentException("User not authenticated");
            }

            String decryptedData = Crypto.decryptStatic(data);
            RegisterPatientRequest body = Json.deserializeWithoutDecryption(RegisterPatientRequest.class,
                    decryptedData);

            Tenant tenant = loggedInUser.getTenant();
            if (tenant == null) {
                throw new IllegalArgumentException("Logged-in user does not belong to any tenant");
            }

            Long tenantId = tenant.getId();

            User existingUser = null;
            if (body.email() != null && !body.email().isEmpty()) {
                existingUser = userRepo.findByEmail(body.email()).orElse(null);
            }
            if (existingUser == null && body.phone() != null && !body.phone().isEmpty()) {
                existingUser = userRepo.findByMobile(body.phone()).orElse(null);
            }

            if (existingUser != null) {
                if (tenantPatientRepository.existsByTenantIdAndUserId(tenantId, existingUser.getId())) {
                    Optional<TenantPatient> existingTp = tenantPatientRepository.findByTenantIdAndUserId(tenantId,
                            existingUser.getId());
                    Map<String, Object> errorResponse = new HashMap<>();
                    errorResponse.put("success", false);
                    errorResponse.put("message", "Patient already registered in this tenant");
                    errorResponse.put("existingPatient", true);
                    if (existingTp.isPresent()) {
                        errorResponse.put("patientNumber", existingTp.get().getPatientNumber());
                    }
                    return new EncryptedResponse(errorResponse);
                }

                TenantPatient tenantPatient = createTenantPatientEntry(existingUser, tenant, loggedInUser, body);

                Map<String, Object> response = new HashMap<>();
                response.put("success", true);
                response.put("message", "Existing patient registered in this tenant");
                response.put("userId", existingUser.getId());
                response.put("patientNumber", tenantPatient.getPatientNumber());
                response.put("isExistingUser", true);

                return new EncryptedResponse(response);
            }

            User patient = new User();
            patient.setFirstName(body.firstName());
            patient.setLastName(body.lastName());
            patient.setEmail(body.email());
            patient.setMobile(body.phone());
            patient.setGender(body.gender());
            patient.setDateOfBirth(body.parseDateOfBirth());
            patient.setAddress(body.address());
            patient.setTenant(tenant);

            String username = body.email() != null && !body.email().isEmpty()
                    ? body.email().split("@")[0] + "_" + System.currentTimeMillis()
                    : "patient_" + body.phone() + "_" + System.currentTimeMillis();
            patient.setUsername(username);

            String randomPassword = generateRandomPassword();
            patient.setPassword(passwordEncoder.encode(randomPassword));

            Branch branch = null;
            if (body.branchId() != null) {
                branch = branchRepository.findById(body.branchId())
                        .orElseThrow(() -> new IllegalArgumentException("Branch not found"));
                patient.setBranch(branch);
            } else if (loggedInUser.getBranch() != null) {
                branch = loggedInUser.getBranch();
                patient.setBranch(branch);
            }

            Set<Roles> roles = new HashSet<>();
            Roles patientRole = rolesRepository.findByRole("PATIENT")
                    .orElseThrow(() -> new IllegalArgumentException("PATIENT role not found"));
            roles.add(patientRole);
            patient.setRoles(roles);

            patient.setIsActive(true);
            patient.setIsDeleted(false);
            patient.setJwtTimestamp(System.currentTimeMillis());
            patient.setCreatedBy(loggedInUser.getId());

            String profilePhotoUrl = null;
            if (profilePhoto != null && !profilePhoto.isEmpty()) {
                List<Map<String, Object>> photoResults = r2Service.uploadMultiple(
                        new MultipartFile[] { profilePhoto },
                        "profile-photos",
                        Arrays.asList("image/jpeg", "image/png", "image/jpg"),
                        5 * 1024 * 1024,
                        1);
                if (!photoResults.isEmpty()) {
                    profilePhotoUrl = (String) photoResults.get(0).get("fileUrl");
                    patient.setProfileImage(profilePhotoUrl);
                }
            }

            User savedPatient = userRepo.save(patient);

            PatientProfile patientProfile = new PatientProfile();
            patientProfile.setUser(savedPatient);
            patientProfile.setBloodGroup(body.bloodGroup() != null ? body.bloodGroup() : "");
            patientProfile.setEmergencyContactNumber(body.emergencyContact());
            patientProfile.setEmergencyContactName(body.emergencyContactName());
            patientProfile.setAbhaNumber(body.abhaNumber());
            patientProfile.setAbhaAddress(body.abhaAddress());
            patientProfile.setAbhaLinked(body.abhaLinked());

            if (body.assignedDoctorId() != null) {
                User primaryDoctor = userRepo.findById(body.assignedDoctorId())
                        .orElseThrow(() -> new IllegalArgumentException("Primary doctor not found"));
                patientProfile.setPrimaryDoctor(primaryDoctor);
            }

            patientProfileRepository.save(patientProfile);

            TenantPatient tenantPatient = createTenantPatientEntry(savedPatient, tenant, loggedInUser, body);

            // Handle insurance details (optional)
            List<Map<String, Object>> insuranceList = new ArrayList<>();
            if (body.insuranceDetails() != null && !body.insuranceDetails().isEmpty()) {
                for (var insData : body.insuranceDetails()) {
                    PatientInsuranceDetails insurance = new PatientInsuranceDetails();
                    insurance.setPatientId(savedPatient.getId());
                    insurance.setInsuranceProviderName(insData.get("insuranceProviderName"));
                    insurance.setPolicyNumber(insData.get("policyNumber"));
                    insurance.setPolicyHolderName(insData.get("policyHolderName"));
                    insurance.setBillingType(
                            insData.get("billingType") != null ? insData.get("billingType") : "INSURANCE");
                    insurance.setInsuranceCoveredAmount(insData.get("insuranceCoveredAmount") != null
                            ? new BigDecimal(insData.get("insuranceCoveredAmount"))
                            : BigDecimal.ZERO);
                    insurance.setIsActive(true);
                    insurance.setCreatedBy(loggedInUser.getId());
                    insurance.setUpdatedBy(loggedInUser.getId());

                    PatientInsuranceDetails saved = patientInsuranceDetailsRepository.save(insurance);

                    Map<String, Object> insMap = new HashMap<>();
                    insMap.put("id", saved.getId());
                    insMap.put("insuranceProviderName", saved.getInsuranceProviderName());
                    insMap.put("policyNumber", saved.getPolicyNumber());
                    insMap.put("policyHolderName", saved.getPolicyHolderName());
                    insMap.put("billingType", saved.getBillingType());
                    insMap.put("insuranceCoveredAmount", saved.getInsuranceCoveredAmount());
                    insuranceList.add(insMap);
                }
            }

            List<PatientsDocument> savedDocs = new ArrayList<>();
            if (documents != null && documents.length > 0) {
                List<Map<String, Object>> uploadResults = r2Service.uploadMultiple(
                        documents,
                        "patient-documents",
                        Arrays.asList("image/jpeg", "image/png", "image/jpg", "application/pdf"),
                        10 * 1024 * 1024,
                        10);

                UUID groupId = UUID.randomUUID();
                String docType = body.documentType() != null ? body.documentType() : "OTHER";

                for (int i = 0; i < uploadResults.size(); i++) {
                    Map<String, Object> result = uploadResults.get(i);
                    PatientsDocument doc = new PatientsDocument();
                    doc.setPatientId(savedPatient.getId());
                    doc.setTenantId(tenantId);
                    doc.setDocumentType(docType);
                    doc.setDocumentGroupId(groupId);
                    doc.setFileUrl((String) result.get("fileUrl"));
                    doc.setFilename((String) result.get("filename"));
                    doc.setFileSize((Long) result.get("fileSize"));
                    doc.setMimeType((String) result.get("mimeType"));
                    doc.setFileHash((String) result.get("fileHash"));
                    doc.setCreatedBy(loggedInUser.getId());
                    doc.setUpdatedBy(loggedInUser.getId());
                    doc.setOrderBy(i + 1);
                    savedDocs.add(docRepo.save(doc));
                }
            }

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Patient registered successfully");
            response.put("userId", savedPatient.getId());
            response.put("patientNumber", tenantPatient.getPatientNumber());
            response.put("tenantPatientId", tenantPatient.getId());
            response.put("documentsUploaded", savedDocs.size());
            response.put("profilePhotoUploaded", profilePhotoUrl != null);
            response.put("profilePhotoUrl", profilePhotoUrl);
            response.put("documents", savedDocs);
            response.put("insuranceDetails", insuranceList);
            response.put("isNewUser", true);

            return new EncryptedResponse(response);

        } catch (IllegalArgumentException e) {
            e.printStackTrace();
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", e.getMessage());
            return new EncryptedResponse(errorResponse);
        } catch (Exception e) {
            e.printStackTrace();
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Patient registration failed: " + e.getMessage());
            return new EncryptedResponse(errorResponse);
        }
    }

    @PostMapping("/update-patient")
    @Transactional
    public EncryptedResponse updatePatient(
            @RequestParam("data") String data,
            @RequestParam(value = "profilePhoto", required = false) MultipartFile profilePhoto,
            @RequestParam(value = "documents", required = false) MultipartFile[] documents,
            @RequestParam(value = "documentType", required = false) String documentType,
            HttpServletRequest request) throws Exception {

        try {
            User loggedInUser = (User) request.getAttribute("user");
            if (loggedInUser == null) {
                throw new IllegalArgumentException("User not authenticated");
            }

            String decryptedData = Crypto.decryptStatic(data);
            UpdatePatientRequest body = Json.deserializeWithoutDecryption(UpdatePatientRequest.class, decryptedData);
            LocalDate dob = body.dateOfBirth() != null ? LocalDate.parse(body.dateOfBirth()) : null;

            if (body.patientId() == null) {
                throw new IllegalArgumentException("patientId is required");
            }

            User patient = userRepo.findById(body.patientId())
                    .orElseThrow(() -> new IllegalArgumentException("Patient not found"));

            Tenant tenant = loggedInUser.getTenant();
            if (tenant == null || !tenantPatientRepository.existsByTenantIdAndUserId(tenant.getId(), patient.getId())) {
                throw new IllegalArgumentException("Patient does not belong to your tenant");
            }

            if (body.email() != null && !body.email().isEmpty() && !body.email().equals(patient.getEmail())) {
                if (userRepo.existsByEmailAndIdNot(body.email(), patient.getId())) {
                    Map<String, Object> error = new HashMap<>();
                    error.put("success", false);
                    error.put("message", "Email is already in use by another user");
                    error.put("field", "email");
                    error.put("code", "EMAIL_ALREADY_EXISTS");
                    return new EncryptedResponse(error);
                }
            }

            if (body.phone() != null && !body.phone().isEmpty() && !body.phone().equals(patient.getMobile())) {
                if (userRepo.existsByMobileAndIdNot(body.phone(), patient.getId())) {
                    Map<String, Object> error = new HashMap<>();
                    error.put("success", false);
                    error.put("message", "Mobile number is already in use by another user");
                    error.put("field", "mobile");
                    error.put("code", "MOBILE_ALREADY_EXISTS");
                    return new EncryptedResponse(error);
                }
            }

            if (body.firstName() != null)
                patient.setFirstName(body.firstName());
            if (body.lastName() != null)
                patient.setLastName(body.lastName());
            if (body.email() != null)
                patient.setEmail(body.email());
            if (body.phone() != null)
                patient.setMobile(body.phone());
            if (body.gender() != null)
                patient.setGender(body.gender());
            if (dob != null)
                patient.setDateOfBirth(dob);
            if (body.address() != null)
                patient.setAddress(body.address());

            String profilePhotoUrl = patient.getProfileImage();
            if (profilePhoto != null && !profilePhoto.isEmpty()) {
                if (profilePhotoUrl != null && !profilePhotoUrl.isEmpty()) {
                    try {
                        r2Service.delete(profilePhotoUrl);
                    } catch (Exception e) {
                        System.err.println("Failed to delete old profile photo: " + e.getMessage());
                    }
                }

                List<Map<String, Object>> photoResults = r2Service.uploadMultiple(
                        new MultipartFile[] { profilePhoto },
                        "profile-photos",
                        Arrays.asList("image/jpeg", "image/png", "image/jpg"),
                        5 * 1024 * 1024,
                        1);
                if (!photoResults.isEmpty()) {
                    profilePhotoUrl = (String) photoResults.get(0).get("fileUrl");
                    patient.setProfileImage(profilePhotoUrl);
                }
            }

            if (body.branchId() != null) {
                Branch branch = branchRepository.findById(body.branchId())
                        .orElseThrow(() -> new IllegalArgumentException("Branch not found"));
                patient.setBranch(branch);
            }

            userRepo.save(patient);

            PatientProfile profile = patientProfileRepository.findByUserId(patient.getId())
                    .orElseThrow(() -> new RuntimeException("Patient profile not found"));

            if (body.bloodGroup() != null)
                profile.setBloodGroup(body.bloodGroup());
            if (body.emergencyContact() != null)
                profile.setEmergencyContactNumber(body.emergencyContact());
            if (body.emergencyContactName() != null)
                profile.setEmergencyContactName(body.emergencyContactName());
            if (body.abhaNumber() != null)
                profile.setAbhaNumber(body.abhaNumber());
            if (body.abhaAddress() != null)
                profile.setAbhaAddress(body.abhaAddress());
            if (body.abhaLinked() != null)
                profile.setAbhaLinked(body.abhaLinked());

            if (body.assignedDoctorId() != null) {
                User doctor = userRepo.findById(body.assignedDoctorId())
                        .orElseThrow(() -> new IllegalArgumentException("Doctor not found"));
                profile.setPrimaryDoctor(doctor);
            }

            patientProfileRepository.save(profile);

            TenantPatient tp = tenantPatientRepository.findByTenantIdAndUserId(tenant.getId(), patient.getId())
                    .orElseThrow(() -> new RuntimeException("TenantPatient record not found"));

            tenantPatientRepository.save(tp);

            // Handle insurance updates (optional)
            List<Map<String, Object>> insuranceList = new ArrayList<>();
            if (body.insuranceDetails() != null && !body.insuranceDetails().isEmpty()) {
                for (var insData : body.insuranceDetails()) {
                    PatientInsuranceDetails insurance;

                    if (insData.get("id") != null) {
                        insurance = patientInsuranceDetailsRepository.findById(Long.parseLong(insData.get("id")))
                                .orElseThrow(() -> new IllegalArgumentException("Insurance record not found"));
                    } else {
                        insurance = new PatientInsuranceDetails();
                        insurance.setPatientId(patient.getId());
                        insurance.setCreatedBy(loggedInUser.getId());
                    }

                    if (insData.get("insuranceProviderName") != null)
                        insurance.setInsuranceProviderName(insData.get("insuranceProviderName"));
                    if (insData.get("policyNumber") != null)
                        insurance.setPolicyNumber(insData.get("policyNumber"));
                    if (insData.get("policyHolderName") != null)
                        insurance.setPolicyHolderName(insData.get("policyHolderName"));
                    if (insData.get("billingType") != null)
                        insurance.setBillingType(insData.get("billingType"));
                    if (insData.get("insuranceCoveredAmount") != null) {
                        insurance.setInsuranceCoveredAmount(new BigDecimal(insData.get("insuranceCoveredAmount")));
                    }

                    insurance.setUpdatedBy(loggedInUser.getId());
                    insurance.setUpdatedAt(LocalDateTime.now());

                    PatientInsuranceDetails saved = patientInsuranceDetailsRepository.save(insurance);

                    Map<String, Object> insMap = new HashMap<>();
                    insMap.put("id", saved.getId());
                    insMap.put("insuranceProviderName", saved.getInsuranceProviderName());
                    insMap.put("policyNumber", saved.getPolicyNumber());
                    insMap.put("policyHolderName", saved.getPolicyHolderName());
                    insMap.put("billingType", saved.getBillingType());
                    insMap.put("insuranceCoveredAmount", saved.getInsuranceCoveredAmount());
                    insuranceList.add(insMap);
                }
            }

            List<PatientsDocument> savedDocs = new ArrayList<>();
            if (documents != null && documents.length > 0) {
                List<Map<String, Object>> uploadResults = r2Service.uploadMultiple(
                        documents,
                        "patient-documents",
                        Arrays.asList("image/jpeg", "image/png", "image/jpg", "application/pdf"),
                        10 * 1024 * 1024,
                        10);

                UUID groupId = UUID.randomUUID();
                String docType = documentType != null ? documentType : "OTHER";

                for (int i = 0; i < uploadResults.size(); i++) {
                    Map<String, Object> result = uploadResults.get(i);
                    PatientsDocument doc = new PatientsDocument();
                    doc.setPatientId(patient.getId());
                    doc.setTenantId(tenant.getId());
                    doc.setDocumentType(docType);
                    doc.setDocumentGroupId(groupId);
                    doc.setFileUrl((String) result.get("fileUrl"));
                    doc.setFilename((String) result.get("filename"));
                    doc.setFileSize((Long) result.get("fileSize"));
                    doc.setMimeType((String) result.get("mimeType"));
                    doc.setFileHash((String) result.get("fileHash"));
                    doc.setCreatedBy(loggedInUser.getId());
                    doc.setUpdatedBy(loggedInUser.getId());
                    doc.setOrderBy(i + 1);
                    savedDocs.add(docRepo.save(doc));
                }
            }

            List<PatientsDocument> allDocuments = docRepo.findByPatientIdAndIsDeletedFalse(patient.getId());

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Patient updated successfully");
            response.put("userId", patient.getId());
            response.put("patientNumber", tp.getPatientNumber());
            response.put("profilePhotoUrl", profilePhotoUrl);
            response.put("newDocumentsUploaded", savedDocs.size());
            response.put("documents", allDocuments);
            response.put("insuranceDetails", insuranceList);

            return new EncryptedResponse(response);

        } catch (IllegalArgumentException e) {
            e.printStackTrace();
            Map<String, Object> error = new HashMap<>();
            error.put("success", false);
            error.put("message", e.getMessage());
            return new EncryptedResponse(error);
        } catch (Exception e) {
            e.printStackTrace();
            Map<String, Object> error = new HashMap<>();
            error.put("success", false);
            error.put("message", "Failed to update patient: " + e.getMessage());
            return new EncryptedResponse(error);
        }
    }

    @PostMapping("/get-patient-detail")
    public EncryptedResponse getPatientDetail(
            @RequestBody EncryptedRequest req,
            HttpServletRequest request) throws Exception {

        try {
            User loggedInUser = (User) request.getAttribute("user");
            if (loggedInUser == null) {
                throw new IllegalArgumentException("User not authenticated");
            }

            GetPatientDetailRequest body = Json.deserialize(GetPatientDetailRequest.class, req.data());

            if (body.patientId() == null) {
                throw new IllegalArgumentException("patientId is required");
            }

            User patient = userRepo.findById(body.patientId())
                    .orElseThrow(() -> new IllegalArgumentException("Patient not found"));

            Tenant tenant = loggedInUser.getTenant();
            if (tenant == null || !tenantPatientRepository.existsByTenantIdAndUserId(tenant.getId(), patient.getId())) {
                throw new IllegalArgumentException("You don't have access to this patient");
            }

            PatientProfile profile = patientProfileRepository.findByUserId(patient.getId()).orElse(null);
            TenantPatient tp = tenantPatientRepository.findByTenantIdAndUserId(tenant.getId(), patient.getId())
                    .orElse(null);

            List<PatientsDocument> documents = docRepo.findByPatientIdAndIsDeletedFalse(patient.getId());
            List<Map<String, Object>> docsWithUrls = new ArrayList<>();
            for (PatientsDocument doc : documents) {
                Map<String, Object> docMap = new HashMap<>();
                docMap.put("id", doc.getId());
                docMap.put("filename", doc.getFilename());
                docMap.put("fileSize", doc.getFileSize());
                docMap.put("mimeType", doc.getMimeType());
                docMap.put("documentType", doc.getDocumentType());
                docMap.put("createdAt", doc.getCreatedAt());
                docMap.put("presignedUrl", r2Service.getPresignedUrl(doc.getFileUrl()));
                docsWithUrls.add(docMap);
            }

            // Fetch insurance details
            List<PatientInsuranceDetails> insuranceRecords = patientInsuranceDetailsRepository
                    .findByPatientIdAndIsActiveTrue(patient.getId());

            List<Map<String, Object>> insuranceList = new ArrayList<>();
            for (PatientInsuranceDetails ins : insuranceRecords) {
                Map<String, Object> insMap = new HashMap<>();
                insMap.put("id", ins.getId());
                insMap.put("insuranceProviderName", ins.getInsuranceProviderName());
                insMap.put("policyNumber", ins.getPolicyNumber());
                insMap.put("policyHolderName", ins.getPolicyHolderName());
                insMap.put("billingType", ins.getBillingType());
                insMap.put("insuranceCoveredAmount", ins.getInsuranceCoveredAmount());
                insMap.put("createdAt", ins.getCreatedAt());
                insuranceList.add(insMap);
            }

            Map<String, Object> data = new HashMap<>();
            data.put("userId", patient.getId());
            data.put("firstName", patient.getFirstName());
            data.put("lastName", patient.getLastName());
            data.put("email", patient.getEmail());
            data.put("mobile", patient.getMobile());
            data.put("gender", patient.getGender());
            data.put("dateOfBirth", patient.getDateOfBirth());
            data.put("address", patient.getAddress());

            if (patient.getProfileImage() != null) {
                data.put("profileImage", r2Service.getPresignedUrl(patient.getProfileImage()));
            }

            data.put("patientNumber", tp != null ? tp.getPatientNumber() : null);
            data.put("tenantPatientId", tp != null ? tp.getId() : null);
            data.put("documents", docsWithUrls);
            data.put("insuranceDetails", insuranceList);

            if (profile != null) {
                data.put("bloodGroup", profile.getBloodGroup());
                data.put("emergencyContact", profile.getEmergencyContactNumber());
                data.put("emergencyContactName", profile.getEmergencyContactName());
                data.put("abhaNumber", profile.getAbhaNumber());
                data.put("abhaAddress", profile.getAbhaAddress());
                data.put("abhaLinked", profile.getAbhaLinked());
                data.put("primaryDoctorId",
                        profile.getPrimaryDoctor() != null ? profile.getPrimaryDoctor().getId() : null);
            }

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", data);

            return new EncryptedResponse(response);

        } catch (IllegalArgumentException e) {
            Map<String, Object> error = new HashMap<>();
            error.put("success", false);
            error.put("message", e.getMessage());
            return new EncryptedResponse(error);
        } catch (Exception e) {
            e.printStackTrace();
            Map<String, Object> error = new HashMap<>();
            error.put("success", false);
            error.put("message", "Failed to fetch patient details");
            return new EncryptedResponse(error);
        }
    }

    @PostMapping("/add-patient-insurance")
    @Transactional
    public EncryptedResponse addPatientInsurance(
            @RequestBody EncryptedRequest req,
            HttpServletRequest request) throws Exception {

        try {
            User loggedInUser = (User) request.getAttribute("user");
            if (loggedInUser == null) {
                throw new IllegalArgumentException("User not authenticated");
            }

            Map<String, Object> body = Json.deserialize(Map.class, req.data());

            Long patientId = body.get("patientId") != null ? Long.parseLong(body.get("patientId").toString()) : null;
            if (patientId == null) {
                throw new IllegalArgumentException("patientId is required");
            }

            User patient = userRepo.findById(patientId)
                    .orElseThrow(() -> new IllegalArgumentException("Patient not found"));

            Tenant tenant = loggedInUser.getTenant();
            if (tenant == null || !tenantPatientRepository.existsByTenantIdAndUserId(tenant.getId(), patient.getId())) {
                throw new IllegalArgumentException("Patient does not belong to your tenant");
            }

            PatientInsuranceDetails insurance = new PatientInsuranceDetails();
            insurance.setPatientId(patientId);
            insurance.setInsuranceProviderName((String) body.get("insuranceProviderName"));
            insurance.setPolicyNumber((String) body.get("policyNumber"));
            insurance.setPolicyHolderName((String) body.get("policyHolderName"));
            insurance.setBillingType(body.get("billingType") != null ? (String) body.get("billingType") : "INSURANCE");
            insurance.setInsuranceCoveredAmount(body.get("insuranceCoveredAmount") != null
                    ? new BigDecimal(body.get("insuranceCoveredAmount").toString())
                    : BigDecimal.ZERO);
            insurance.setIsActive(true);
            insurance.setCreatedBy(loggedInUser.getId());
            insurance.setUpdatedBy(loggedInUser.getId());

            PatientInsuranceDetails saved = patientInsuranceDetailsRepository.save(insurance);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Insurance details added successfully");
            response.put("data", Map.of(
                    "id", saved.getId(),
                    "insuranceProviderName", saved.getInsuranceProviderName(),
                    "policyNumber", saved.getPolicyNumber(),
                    "policyHolderName", saved.getPolicyHolderName(),
                    "billingType", saved.getBillingType(),
                    "insuranceCoveredAmount", saved.getInsuranceCoveredAmount(),
                    "createdAt", saved.getCreatedAt()));

            return new EncryptedResponse(response);

        } catch (IllegalArgumentException e) {
            Map<String, Object> error = new HashMap<>();
            error.put("success", false);
            error.put("message", e.getMessage());
            return new EncryptedResponse(error);
        } catch (Exception e) {
            e.printStackTrace();
            Map<String, Object> error = new HashMap<>();
            error.put("success", false);
            error.put("message", "Failed to add insurance details: " + e.getMessage());
            return new EncryptedResponse(error);
        }
    }

    @PostMapping("/get-patient-insurance")
    public EncryptedResponse getPatientInsurance(
            @RequestBody EncryptedRequest req,
            HttpServletRequest request) throws Exception {

        try {
            User loggedInUser = (User) request.getAttribute("user");
            if (loggedInUser == null) {
                throw new IllegalArgumentException("User not authenticated");
            }

            Map<String, Object> body = Json.deserialize(Map.class, req.data());

            Long patientId = body.get("patientId") != null ? Long.parseLong(body.get("patientId").toString()) : null;
            if (patientId == null) {
                throw new IllegalArgumentException("patientId is required");
            }

            User patient = userRepo.findById(patientId)
                    .orElseThrow(() -> new IllegalArgumentException("Patient not found"));

            Tenant tenant = loggedInUser.getTenant();
            if (tenant == null || !tenantPatientRepository.existsByTenantIdAndUserId(tenant.getId(), patient.getId())) {
                throw new IllegalArgumentException("You don't have access to this patient");
            }

            List<PatientInsuranceDetails> insuranceRecords = patientInsuranceDetailsRepository
                    .findByPatientIdAndIsActiveTrue(patientId);

            List<Map<String, Object>> insuranceList = new ArrayList<>();
            for (PatientInsuranceDetails ins : insuranceRecords) {
                Map<String, Object> insMap = new HashMap<>();
                insMap.put("id", ins.getId());
                insMap.put("insuranceProviderName", ins.getInsuranceProviderName());
                insMap.put("policyNumber", ins.getPolicyNumber());
                insMap.put("policyHolderName", ins.getPolicyHolderName());
                insMap.put("billingType", ins.getBillingType());
                insMap.put("insuranceCoveredAmount", ins.getInsuranceCoveredAmount());
                insMap.put("isActive", ins.getIsActive());
                insMap.put("createdAt", ins.getCreatedAt());
                insMap.put("updatedAt", ins.getUpdatedAt());
                insuranceList.add(insMap);
            }

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", insuranceList);

            return new EncryptedResponse(response);

        } catch (IllegalArgumentException e) {
            Map<String, Object> error = new HashMap<>();
            error.put("success", false);
            error.put("message", e.getMessage());
            return new EncryptedResponse(error);
        } catch (Exception e) {
            e.printStackTrace();
            Map<String, Object> error = new HashMap<>();
            error.put("success", false);
            error.put("message", "Failed to fetch insurance details");
            return new EncryptedResponse(error);
        }
    }

    @PostMapping("/update-patient-insurance")
    @Transactional
    public EncryptedResponse updatePatientInsurance(
            @RequestBody EncryptedRequest req,
            HttpServletRequest request) throws Exception {

        try {
            User loggedInUser = (User) request.getAttribute("user");
            if (loggedInUser == null) {
                throw new IllegalArgumentException("User not authenticated");
            }

            Map<String, Object> body = Json.deserialize(Map.class, req.data());

            Long insuranceId = body.get("insuranceId") != null ? Long.parseLong(body.get("insuranceId").toString())
                    : null;
            if (insuranceId == null) {
                throw new IllegalArgumentException("insuranceId is required");
            }

            PatientInsuranceDetails insurance = patientInsuranceDetailsRepository.findById(insuranceId)
                    .orElseThrow(() -> new IllegalArgumentException("Insurance record not found"));

            User patient = userRepo.findById(insurance.getPatientId())
                    .orElseThrow(() -> new IllegalArgumentException("Patient not found"));

            Tenant tenant = loggedInUser.getTenant();
            if (tenant == null || !tenantPatientRepository.existsByTenantIdAndUserId(tenant.getId(), patient.getId())) {
                throw new IllegalArgumentException("You don't have access to this insurance record");
            }

            if (body.get("insuranceProviderName") != null) {
                insurance.setInsuranceProviderName((String) body.get("insuranceProviderName"));
            }
            if (body.get("policyNumber") != null) {
                insurance.setPolicyNumber((String) body.get("policyNumber"));
            }
            if (body.get("policyHolderName") != null) {
                insurance.setPolicyHolderName((String) body.get("policyHolderName"));
            }
            if (body.get("billingType") != null) {
                insurance.setBillingType((String) body.get("billingType"));
            }
            if (body.get("insuranceCoveredAmount") != null) {
                insurance.setInsuranceCoveredAmount(new BigDecimal(body.get("insuranceCoveredAmount").toString()));
            }
            if (body.get("isActive") != null) {
                insurance.setIsActive((Boolean) body.get("isActive"));
            }

            insurance.setUpdatedBy(loggedInUser.getId());
            insurance.setUpdatedAt(LocalDateTime.now());

            PatientInsuranceDetails updated = patientInsuranceDetailsRepository.save(insurance);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Insurance details updated successfully");
            response.put("data", Map.of(
                    "id", updated.getId(),
                    "insuranceProviderName", updated.getInsuranceProviderName(),
                    "policyNumber", updated.getPolicyNumber(),
                    "policyHolderName", updated.getPolicyHolderName(),
                    "billingType", updated.getBillingType(),
                    "insuranceCoveredAmount", updated.getInsuranceCoveredAmount(),
                    "isActive", updated.getIsActive(),
                    "updatedAt", updated.getUpdatedAt()));

            return new EncryptedResponse(response);

        } catch (IllegalArgumentException e) {
            Map<String, Object> error = new HashMap<>();
            error.put("success", false);
            error.put("message", e.getMessage());
            return new EncryptedResponse(error);
        } catch (Exception e) {
            e.printStackTrace();
            Map<String, Object> error = new HashMap<>();
            error.put("success", false);
            error.put("message", "Failed to update insurance details: " + e.getMessage());
            return new EncryptedResponse(error);
        }
    }

    // OTHER HELPER INDIVIDUL APIS
    @PostMapping("/upload")
    public EncryptedResponse upload(
            @RequestParam("files") MultipartFile[] files,
            @RequestParam("patientId") Long patientId,
            @RequestParam("documentType") String documentType,
            @RequestParam(value = "folderName", defaultValue = "patient-documents") String folderName,
            @RequestParam(value = "maxFileSize", defaultValue = "10485760") long maxFileSize,
            @RequestParam(value = "maxFiles", defaultValue = "5") int maxFiles,
            HttpServletRequest request) throws Exception {
        System.out.println("intheupload");

        var user = (User) request.getAttribute("user");

        List<Map<String, Object>> uploadResults = r2Service.uploadMultiple(
                files, folderName, DEFAULT_ALLOWED_TYPES, maxFileSize, maxFiles);
        System.out.println("uploadResults" + uploadResults);
        List<PatientsDocument> savedDocs = new ArrayList<>();
        UUID groupId = (UUID) uploadResults.get(0).get("documentGroupId");

        for (int i = 0; i < uploadResults.size(); i++) {
            PatientsDocument doc = new PatientsDocument();
            doc.setPatientId(patientId);
            doc.setTenantId(user.getTenant().getId());
            doc.setDocumentType(documentType);
            doc.setDocumentGroupId(groupId);
            doc.setFileUrl((String) uploadResults.get(i).get("fileUrl"));
            doc.setFilename((String) uploadResults.get(i).get("filename"));
            doc.setFileSize((Long) uploadResults.get(i).get("fileSize"));
            doc.setMimeType((String) uploadResults.get(i).get("mimeType"));
            doc.setFileHash((String) uploadResults.get(i).get("fileHash"));
            doc.setCreatedBy(user.getId());
            doc.setUpdatedBy(user.getId());
            doc.setOrderBy(i + 1); // 1-based index

            savedDocs.add(docRepo.save(doc));
        }
        return new EncryptedResponse(Map.of("success", true, "documents", savedDocs));
    }

    @PostMapping("/get-presigned-url")
    public EncryptedResponse getPresignedUrl(@RequestBody EncryptedRequest req) throws Exception {
        var body = Json.deserialize(Map.class, req.data());
        Long docId = ((Number) body.get("documentId")).longValue();

        PatientsDocument doc = docRepo.findById(docId)
                .orElseThrow(() -> new RuntimeException("Document not found"));

        String presignedUrl = r2Service.getPresignedUrl(doc.getFileUrl());

        return new EncryptedResponse(Map.of(
                "success", true,
                "url", presignedUrl,
                "expiresIn", 3600 // 1 hour
        ));
    }

    // UPDATE: Modify existing endpoints to include presigned URLs in response
    @PostMapping("/list")
    public EncryptedResponse list(@RequestBody EncryptedRequest req) throws Exception {
        var body = Json.deserialize(Map.class, req.data());
        Long patientId = ((Number) body.get("patientId")).longValue();

        List<PatientsDocument> docs = docRepo.findByPatientIdAndIsDeletedFalse(patientId);

        // Add presigned URLs to each document
        List<Map<String, Object>> docsWithUrls = new ArrayList<>();
        for (PatientsDocument doc : docs) {
            Map<String, Object> docMap = new HashMap<>();
            docMap.put("id", doc.getId());
            docMap.put("filename", doc.getFilename());
            docMap.put("fileSize", doc.getFileSize());
            docMap.put("mimeType", doc.getMimeType());
            docMap.put("documentType", doc.getDocumentType());
            docMap.put("createdAt", doc.getCreatedAt());
            docMap.put("presignedUrl", r2Service.getPresignedUrl(doc.getFileUrl()));
            docsWithUrls.add(docMap);
        }

        return new EncryptedResponse(Map.of("success", true, "documents", docsWithUrls));
    }

    @PostMapping("/delete-doc")
    public EncryptedResponse delete(@RequestBody EncryptedRequest req, HttpServletRequest request) throws Exception {
        var body = Json.deserialize(Map.class, req.data());
        Long docId = ((Number) body.get("documentId")).longValue();
        var user = (User) request.getAttribute("user");

        PatientsDocument doc = docRepo.findById(docId)
                .orElseThrow(() -> new RuntimeException("Document not found"));

        r2Service.delete(doc.getFileUrl());
        doc.setIsDeleted(true);
        doc.setUpdatedBy(user.getId());
        docRepo.save(doc);

        return new EncryptedResponse(Map.of("success", true));
    }

    @PostMapping("/get-by-patient")
    public EncryptedResponse getByPatient(@RequestBody EncryptedRequest req) throws Exception {
        var body = Json.deserialize(Map.class, req.data());
        Long patientId = ((Number) body.get("patientId")).longValue();

        List<PatientsDocument> docs = docRepo.findByPatientIdAndIsDeletedFalse(patientId);

        // Add presigned URLs
        List<Map<String, Object>> docsWithUrls = new ArrayList<>();
        for (PatientsDocument doc : docs) {
            Map<String, Object> docMap = new HashMap<>();
            docMap.put("id", doc.getId());
            docMap.put("filename", doc.getFilename());
            docMap.put("fileSize", doc.getFileSize());
            docMap.put("mimeType", doc.getMimeType());
            docMap.put("documentType", doc.getDocumentType());
            docMap.put("createdAt", doc.getCreatedAt());
            docMap.put("presignedUrl", r2Service.getPresignedUrl(doc.getFileUrl()));
            docsWithUrls.add(docMap);
        }

        return new EncryptedResponse(Map.of(
                "success", true,
                "documents", docsWithUrls,
                "total", docs.size()));
    }

    // In PatientDocumentController.java
    // Replace ONLY the newRegisterPatient and updatePatient methods

    private String generateRandomPassword() {
        String chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%";
        StringBuilder password = new StringBuilder();
        java.util.Random random = new java.util.Random();
        for (int i = 0; i < 10; i++) {
            password.append(chars.charAt(random.nextInt(chars.length())));
        }
        return password.toString();
    }

    private TenantPatient createTenantPatientEntry(User user, Tenant tenant, User loggedInUser,
            RegisterPatientRequest body) {
        TenantPatient tenantPatient = new TenantPatient();
        tenantPatient.setUser(user);
        tenantPatient.setTenant(tenant);
        tenantPatient.setPatientNumber(generatePatientNumber(tenant.getId()));
        tenantPatient.setBloodGroup(body.bloodGroup());
        tenantPatient.setEmergencyContactName(body.emergencyContactName());
        tenantPatient.setEmergencyContactNumber(body.emergencyContact());
        tenantPatient.setAbhaNumber(body.abhaNumber());
        tenantPatient.setAbhaAddress(body.abhaAddress());
        tenantPatient.setAbhaLinked(body.abhaLinked());
        tenantPatient.setIsActive(true);
        tenantPatient.setCreatedBy(loggedInUser.getId());

        // Set branch
        if (body.branchId() != null) {
            Branch branch = branchRepository.findById(body.branchId()).orElse(null);
            tenantPatient.setBranch(branch);
        } else if (loggedInUser.getBranch() != null) {
            tenantPatient.setBranch(loggedInUser.getBranch());
        }

        // Set primary doctor if provided
        if (body.assignedDoctorId() != null) {
            User primaryDoctor = userRepo.findById(body.assignedDoctorId()).orElse(null);
            tenantPatient.setPrimaryDoctor(primaryDoctor);
        }

        return tenantPatientRepository.save(tenantPatient);
    }

    private String generatePatientNumber(Long tenantId) {
        // You can improve this with a proper sequence or format
        return "PT-" + tenantId + "-" + System.currentTimeMillis();
    }

}