package org.unidoc.emr.services;

import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.unidoc.emr.models.ConsultationNote;
import org.unidoc.emr.repositories.ConsultationNoteRepository;
import org.unidoc.emr.repositories.PatientProfileRepository;

@Service
public class AiSummaryService {

    @Autowired
    private ConsultationNoteRepository consultationNoteRepository;

    @Autowired
    private PatientProfileRepository patientProfileRepository;

    public String generateAiSummaryForPatient(Long patientUserId) throws Exception {

        // First, fetch patient details
        Map<String, Object> patientDetails = patientProfileRepository.getPatientDetailsForAiSummary(patientUserId);

        if (patientDetails == null) {
            throw new Exception("Patient not found.");
        }

        // Fetch consultation notes
        List<ConsultationNote> consultationNotes = consultationNoteRepository.findByPatientId(patientUserId);

        // Prepare the request body according to the API specification
        Map<String, Object> requestBody = buildPatientSummaryRequest(patientDetails, consultationNotes);
        System.out.println("requestBody: " + requestBody);

        // Call the Python API
        return callPatientSummaryApi(requestBody);
    }

    private Map<String, Object> buildPatientSummaryRequest(
            Map<String, Object> patientDetails,
            List<ConsultationNote> consultationNotes) {

        // Build patient object
        Map<String, Object> patient = new HashMap<>();
        patient.put("mrn", patientDetails.getOrDefault("userId", "").toString());
        patient.put("fname", patientDetails.getOrDefault("firstName", ""));
        patient.put("mname", patientDetails.getOrDefault("mname", ""));
        patient.put("lname", patientDetails.getOrDefault("lastName", ""));
        patient.put("dob", patientDetails.getOrDefault("dateOfBirth", ""));
        patient.put("gender", patientDetails.getOrDefault("gender", ""));
        patient.put("blood_group", patientDetails.getOrDefault("bloodGroup", ""));

        // Initialize empty arrays for EHR data
        List<Map<String, Object>> ehrSummary = new ArrayList<>();
        List<Map<String, Object>> ehrPastMedicalHistory = new ArrayList<>();
        List<Map<String, Object>> ehrPastSurgicalHistory = new ArrayList<>();
        List<Map<String, Object>> ehrNotesVaccination = new ArrayList<>();
        List<Map<String, Object>> ehrMedicationsMedicine = new ArrayList<>();
        List<Map<String, Object>> ehrMediaFamilyDisease = new ArrayList<>();
        List<Map<String, Object>> ehrMediaAdmission = new ArrayList<>();
        List<Map<String, Object>> ehrConsultNote = new ArrayList<>();
        List<Map<String, Object>> ehrMediaInvestigation = new ArrayList<>();
        List<Map<String, Object>> consultMedia = new ArrayList<>();
        List<Map<String, Object>> ehrMedias = new ArrayList<>();
        List<Map<String, Object>> ehrAdvices = new ArrayList<>();

        int problemId = 1;

        // Process consultation notes and populate relevant fields
        if (consultationNotes != null && !consultationNotes.isEmpty()) {
            for (ConsultationNote note : consultationNotes) {
                try {
                    Map<String, Object> noteContent = note.getNoteContent();

                    // Extract and add consultation note with proper structure
                    Map<String, Object> consultNote = new HashMap<>();
                    consultNote.put("from", "Doctor");
                    consultNote.put("date", note.getCreatedAt() != null ? note.getCreatedAt().toString() : "");
                    consultNote.put("ehr_docs", new ArrayList<>());
                    ehrConsultNote.add(consultNote);

                    // Extract vitals and add to ehr_summary with proper structure
                    Object vitalsHistoryObj = noteContent.get("vitalsHistory");
                    if (vitalsHistoryObj instanceof List) {
                        @SuppressWarnings("unchecked")
                        List<Map<String, Object>> vitalsHistory = (List<Map<String, Object>>) vitalsHistoryObj;
                        if (!vitalsHistory.isEmpty()) {
                            Map<String, Object> latestVitals = vitalsHistory.get(vitalsHistory.size() - 1);
                            
                            // Create proper ehr_summary structure
                            Map<String, Object> ehrItem = new HashMap<>();
                            ehrItem.put("id", problemId++);
                            ehrItem.put("active_problem", "Vitals recorded on " + 
                                (note.getCreatedAt() != null ? note.getCreatedAt().toString() : ""));
                            
                            StringBuilder remark = new StringBuilder();
                            if (latestVitals.containsKey("bloodPressure")) {
                                remark.append("BP: ").append(latestVitals.get("bloodPressure"));
                            }
                            if (latestVitals.containsKey("pulse")) {
                                if (remark.length() > 0) remark.append(", ");
                                remark.append("Pulse: ").append(latestVitals.get("pulse"));
                            }
                            if (latestVitals.containsKey("temperature")) {
                                if (remark.length() > 0) remark.append(", ");
                                remark.append("Temp: ").append(latestVitals.get("temperature"));
                            }
                            if (latestVitals.containsKey("weight")) {
                                if (remark.length() > 0) remark.append(", ");
                                remark.append("Weight: ").append(latestVitals.get("weight"));
                            }
                            
                            ehrItem.put("remark", remark.length() > 0 ? remark.toString() : "Vitals recorded");
                            ehrSummary.add(ehrItem);
                        }
                    }

                    // Extract chief complaints and add to ehr_summary
                    Object chiefComplaintsObj = noteContent.get("chiefComplaints");
                    if (chiefComplaintsObj instanceof List) {
                        @SuppressWarnings("unchecked")
                        List<Map<String, Object>> chiefComplaints = (List<Map<String, Object>>) chiefComplaintsObj;
                        for (Map<String, Object> complaint : chiefComplaints) {
                            Map<String, Object> ehrItem = new HashMap<>();
                            ehrItem.put("id", problemId++);
                            ehrItem.put("active_problem", complaint.getOrDefault("complaint", ""));
                            ehrItem.put("remark", complaint.getOrDefault("duration", ""));
                            ehrSummary.add(ehrItem);
                        }
                    }

                    // Extract diagnosis and add to ehr_summary
                    Object diagnosisObj = noteContent.get("diagnosis");
                    if (diagnosisObj instanceof List) {
                        @SuppressWarnings("unchecked")
                        List<Map<String, Object>> diagnosisList = (List<Map<String, Object>>) diagnosisObj;
                        for (Map<String, Object> diag : diagnosisList) {
                            Map<String, Object> ehrItem = new HashMap<>();
                            ehrItem.put("id", problemId++);
                            ehrItem.put("active_problem", diag.getOrDefault("diagnosis", ""));
                            ehrItem.put("remark", diag.getOrDefault("notes", ""));
                            ehrSummary.add(ehrItem);
                        }
                    }

                    // Extract medications with proper structure
                    Object medicationsHistoryObj = noteContent.get("medicationsHistory");
                    if (medicationsHistoryObj instanceof List) {
                        @SuppressWarnings("unchecked")
                        List<Map<String, Object>> medicationsHistory = (List<Map<String, Object>>) medicationsHistoryObj;
                        for (Map<String, Object> med : medicationsHistory) {
                            Map<String, Object> medication = new HashMap<>();
                            medication.put("medicine_name", med.getOrDefault("medicineName", 
                                med.getOrDefault("medicine_name", "")));
                            medication.put("medicine_dose", med.getOrDefault("dosage", 
                                med.getOrDefault("dose", "")));
                            ehrMedicationsMedicine.add(medication);
                        }
                    }

                    // Also check for medications field (alternative structure)
                    Object medicationsObj = noteContent.get("medications");
                    if (medicationsObj instanceof List) {
                        @SuppressWarnings("unchecked")
                        List<Map<String, Object>> medications = (List<Map<String, Object>>) medicationsObj;
                        for (Map<String, Object> med : medications) {
                            Map<String, Object> medication = new HashMap<>();
                            medication.put("medicine_name", med.getOrDefault("name", 
                                med.getOrDefault("medicine_name", "")));
                            medication.put("medicine_dose", med.getOrDefault("dosage", 
                                med.getOrDefault("dose", "")));
                            ehrMedicationsMedicine.add(medication);
                        }
                    }

                    // Extract investigations with proper structure
                    Object investigationsHistoryObj = noteContent.get("investigationsHistory");
                    if (investigationsHistoryObj instanceof List) {
                        @SuppressWarnings("unchecked")
                        List<Map<String, Object>> investigationsHistory = (List<Map<String, Object>>) investigationsHistoryObj;
                        for (Map<String, Object> inv : investigationsHistory) {
                            Map<String, Object> investigation = new HashMap<>();
                            investigation.put("investigation_name", inv.getOrDefault("investigationName", 
                                inv.getOrDefault("investigation_name", "")));
                            investigation.put("type", inv.getOrDefault("type", ""));
                            investigation.put("remark", inv.getOrDefault("remark", 
                                inv.getOrDefault("notes", "")));
                            ehrMediaInvestigation.add(investigation);
                        }
                    }

                    // Also check for investigations field (alternative structure)
                    Object investigationsObj = noteContent.get("investigations");
                    if (investigationsObj instanceof List) {
                        @SuppressWarnings("unchecked")
                        List<Map<String, Object>> investigations = (List<Map<String, Object>>) investigationsObj;
                        for (Map<String, Object> inv : investigations) {
                            Map<String, Object> investigation = new HashMap<>();
                            investigation.put("investigation_name", inv.getOrDefault("name", 
                                inv.getOrDefault("investigation_name", "")));
                            investigation.put("type", inv.getOrDefault("type", "Lab Test"));
                            investigation.put("remark", inv.getOrDefault("remark", 
                                inv.getOrDefault("notes", "")));
                            ehrMediaInvestigation.add(investigation);
                        }
                    }

                    // Extract advice with proper structure
                    Object adviceHistoryObj = noteContent.get("adviceHistory");
                    if (adviceHistoryObj instanceof List) {
                        @SuppressWarnings("unchecked")
                        List<Map<String, Object>> adviceHistory = (List<Map<String, Object>>) adviceHistoryObj;
                        for (Map<String, Object> adv : adviceHistory) {
                            Map<String, Object> advice = new HashMap<>();
                            advice.put("advice", adv.getOrDefault("advice", 
                                adv.getOrDefault("text", "")));
                            advice.put("is_ehr", true);
                            ehrAdvices.add(advice);
                        }
                    }

                    // Also check for advice field (alternative structure)
                    Object adviceObj = noteContent.get("advice");
                    if (adviceObj instanceof List) {
                        @SuppressWarnings("unchecked")
                        List<Map<String, Object>> adviceList = (List<Map<String, Object>>) adviceObj;
                        for (Map<String, Object> adv : adviceList) {
                            Map<String, Object> advice = new HashMap<>();
                            advice.put("advice", adv.getOrDefault("advice", 
                                adv.getOrDefault("text", "")));
                            advice.put("is_ehr", true);
                            ehrAdvices.add(advice);
                        }
                    } else if (adviceObj instanceof String) {
                        Map<String, Object> advice = new HashMap<>();
                        advice.put("advice", adviceObj.toString());
                        advice.put("is_ehr", true);
                        ehrAdvices.add(advice);
                    }

                } catch (Exception e) {
                    System.err.println("Error parsing consultation note: " + e.getMessage());
                    e.printStackTrace();
                    // Continue processing other notes
                }
            }
        }

        // Build consult object
        Map<String, Object> consult = new HashMap<>();
        consult.put("patient", patient);
        consult.put("ehr_summary", ehrSummary);
        consult.put("ehr_past_medical_history", ehrPastMedicalHistory);
        consult.put("ehr_past_surgical_history", ehrPastSurgicalHistory);
        consult.put("ehr_notes_vaccination", ehrNotesVaccination);
        consult.put("ehr_medications_medicine", ehrMedicationsMedicine);
        consult.put("ehr_media_family_disease", ehrMediaFamilyDisease);
        consult.put("ehr_media_admission", ehrMediaAdmission);
        consult.put("ehr_consult_note", ehrConsultNote);
        consult.put("ehr_media_investigation", ehrMediaInvestigation);
        consult.put("consult_media", consultMedia);
        consult.put("ehr_medias", ehrMedias);
        consult.put("ehr_advices", ehrAdvices);

        // Build final request structure
        Map<String, Object> summary = new HashMap<>();
        summary.put("consults", List.of(consult));

        Map<String, Object> request = new HashMap<>();
        request.put("summary", summary);

        return request;
    }

    private String callPatientSummaryApi(Map<String, Object> requestBody) throws Exception {
        java.net.HttpURLConnection conn = null;
        try {
            String pythonApiUrl = "http://13.234.200.69:8001/ai_summary_pro";

            // Convert any LocalDateTime objects to ISO string format
            Map<String, Object> sanitizedRequestBody = sanitizeDateFields(requestBody);

            // Convert to JSON string
            com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
            String jsonString = mapper.writeValueAsString(sanitizedRequestBody);

            // Prepare form data with json_data as a field
            String formData = "json_data=" + java.net.URLEncoder.encode(jsonString, "UTF-8");

            System.out.println("Calling Python AI service: " + pythonApiUrl);
            System.out.println("Sending form data with json_data: " + jsonString);

            // Create connection
            java.net.URL url = new java.net.URL(pythonApiUrl);
            conn = (java.net.HttpURLConnection) url.openConnection();
            conn.setRequestMethod("POST");
            conn.setRequestProperty("Content-Type", "application/x-www-form-urlencoded; charset=UTF-8");
            conn.setRequestProperty("Accept", "application/json");
            conn.setDoOutput(true);
            conn.setDoInput(true);
            conn.setConnectTimeout(60000); // 60 seconds
            conn.setReadTimeout(60000); // 60 seconds

            // Write form data to output stream
            try (java.io.OutputStream os = conn.getOutputStream()) {
                byte[] input = formData.getBytes("utf-8");
                os.write(input, 0, input.length);
                os.flush();
            }

            // Get response code
            int responseCode = conn.getResponseCode();
            System.out.println("Response Code: " + responseCode);

            // Read response
            StringBuilder response = new StringBuilder();
            java.io.InputStream inputStream = null;

            try {
                if (responseCode >= 200 && responseCode < 300) {
                    inputStream = conn.getInputStream();
                } else {
                    inputStream = conn.getErrorStream();
                }

                if (inputStream != null) {
                    try (java.io.BufferedReader br = new java.io.BufferedReader(
                            new java.io.InputStreamReader(inputStream, "utf-8"))) {
                        String responseLine;
                        while ((responseLine = br.readLine()) != null) {
                            response.append(responseLine.trim());
                        }
                    }
                }
            } finally {
                if (inputStream != null) {
                    try {
                        inputStream.close();
                    } catch (IOException e) {
                        // Ignore close exception
                    }
                }
            }

            String responseBody = response.toString();
            System.out.println("Response Body: " + responseBody);

            // Process successful response
            if (responseCode >= 200 && responseCode < 300) {
                if (responseBody == null || responseBody.trim().isEmpty()) {
                    throw new Exception("Empty response received from AI service");
                }

                // Parse JSON response
                Map<String, Object> result = mapper.readValue(responseBody, Map.class);
                System.out.println("Parsed response from Python API: " + result);

                // Check if it's an error response
                if (result.containsKey("status")) {
                    Object statusObj = result.get("status");
                    Boolean status = null;
                    
                    if (statusObj instanceof Boolean) {
                        status = (Boolean) statusObj;
                    } else if (statusObj instanceof String) {
                        status = Boolean.parseBoolean(statusObj.toString());
                    }
                    
                    if (Boolean.FALSE.equals(status)) {
                        String errorMsg = result.containsKey("error") ? 
                            result.get("error").toString() : 
                            (result.containsKey("message") ? result.get("message").toString() : "Unknown error");
                        throw new Exception("AI service error: " + errorMsg);
                    }
                }

                // Extract summary from response - check correct key first
                if (result.containsKey("json_llm_summary_output")) {
                    // This is the correct key from Python API
                    Object summaryObj = result.get("json_llm_summary_output");
                    return summaryObj != null ? summaryObj.toString() : "";
                } 
                else if (result.containsKey("summary")) {
                    return result.get("summary").toString();
                } 
                else if (result.containsKey("patient_summary")) {
                    return result.get("patient_summary").toString();
                } 
                else if (result.containsKey("data")) {
                    return result.get("data").toString();
                } 
                else if (result.containsKey("result")) {
                    return result.get("result").toString();
                } 
                else {
                    // Return the entire response as JSON string if no specific key found
                    System.out.println("Warning: No expected summary key found in response. Returning full response.");
                    return responseBody;
                }
            } else {
                // Handle error responses
                throw new Exception("AI summary generation failed with status code: " +
                        responseCode + ", response: " + responseBody);
            }

        } catch (java.net.MalformedURLException e) {
            System.err.println("Invalid Python API URL: " + e.getMessage());
            e.printStackTrace();
            throw new Exception("Invalid Python AI service URL", e);
        } catch (java.net.SocketTimeoutException e) {
            System.err.println("Python API connection timeout: " + e.getMessage());
            e.printStackTrace();
            throw new Exception(
                    "Python AI service connection timeout. The service might be slow or unavailable.", e);
        } catch (java.net.ConnectException e) {
            System.err.println("Cannot connect to Python API: " + e.getMessage());
            e.printStackTrace();
            throw new Exception(
                    "Cannot connect to Python AI service at http://13.234.200.69:8001. " +
                            "Please verify the service is running.",
                    e);
        } catch (java.io.IOException e) {
            System.err.println("IO error calling Python API: " + e.getMessage());
            e.printStackTrace();
            throw new Exception("IO error while calling Python API service: " + e.getMessage(), e);
        } catch (Exception e) {
            System.err.println("Unexpected error calling Python API: " + e.getMessage());
            e.printStackTrace();
            throw new Exception("AI summary generation failed: " + e.getMessage(), e);
        } finally {
            if (conn != null) {
                try {
                    conn.disconnect();
                } catch (Exception e) {
                    // Ignore disconnect errors
                }
            }
        }
    }

    // Helper method to convert LocalDateTime objects to strings recursively
    @SuppressWarnings("unchecked")
    private Map<String, Object> sanitizeDateFields(Map<String, Object> map) {
        Map<String, Object> result = new HashMap<>();

        for (Map.Entry<String, Object> entry : map.entrySet()) {
            Object value = entry.getValue();

            if (value instanceof java.time.LocalDateTime) {
                // Convert LocalDateTime to ISO 8601 string format
                result.put(entry.getKey(), value.toString());
            } else if (value instanceof java.time.LocalDate) {
                // Convert LocalDate to ISO 8601 string format
                result.put(entry.getKey(), value.toString());
            } else if (value instanceof Map) {
                // Recursively sanitize nested maps
                result.put(entry.getKey(), sanitizeDateFields((Map<String, Object>) value));
            } else if (value instanceof List) {
                // Recursively sanitize lists
                result.put(entry.getKey(), sanitizeDateFieldsInList((List<?>) value));
            } else {
                // Keep other values as-is
                result.put(entry.getKey(), value);
            }
        }

        return result;
    }

    // Helper method to sanitize date fields in lists
    @SuppressWarnings("unchecked")
    private List<Object> sanitizeDateFieldsInList(List<?> list) {
        List<Object> result = new ArrayList<>();

        for (Object item : list) {
            if (item instanceof java.time.LocalDateTime) {
                result.add(item.toString());
            } else if (item instanceof java.time.LocalDate) {
                result.add(item.toString());
            } else if (item instanceof Map) {
                result.add(sanitizeDateFields((Map<String, Object>) item));
            } else if (item instanceof List) {
                result.add(sanitizeDateFieldsInList((List<?>) item));
            } else {
                result.add(item);
            }
        }

        return result;
    }
}