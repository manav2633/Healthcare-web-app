package org.unidoc.emr.services;

import com.twilio.Twilio;
import com.twilio.rest.api.v2010.account.Message;
import com.twilio.type.PhoneNumber;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import jakarta.annotation.PostConstruct;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;

@Service
public class TwilioService {

    @Value("${twilio.account.sid}")
    private String accountSid;

    @Value("${twilio.auth.token}")
    private String authToken;

    @Value("${twilio.whatsapp.from}")
    private String fromWhatsAppNumber;

    private static final String APPOINTMENT_TEMPLATE_SID = "HXa1bc28d935ce7689368dc02bd73759f2";
    private static final String CONSULTATION_FINISHED_TEMPLATE_SID = "HX81f79ef930c1bb9e99e31ba9ecc2d0c4";

    private boolean isConfigured = false;

    @PostConstruct
    public void init() {
        accountSid = accountSid != null ? accountSid.trim() : null;
        authToken = authToken != null ? authToken.trim() : null;
        fromWhatsAppNumber = fromWhatsAppNumber != null ? fromWhatsAppNumber.trim() : null;

        if (accountSid != null && !accountSid.isEmpty() &&
                authToken != null && !authToken.isEmpty() &&
                fromWhatsAppNumber != null && !fromWhatsAppNumber.isEmpty()) {

            try {
                Twilio.init(accountSid, authToken);
                isConfigured = true;
                System.out.println("Twilio initialized successfully");
                System.out.println("Account SID: " + accountSid);
                System.out.println("From WhatsApp Number: " + fromWhatsAppNumber);
            } catch (Exception e) {
                System.err.println("Twilio initialization failed: " + e.getMessage());
                isConfigured = false;
            }
        } else {
            System.err.println("Twilio credentials not properly configured");
        }
    }

    public void sendAppointmentBookingNotification(
            String patientMobile,
            String doctorName,
            LocalDate appointmentDate,
            LocalTime appointmentTime,
            String tenantName) {

        if (!isConfigured) {
            System.err.println("Twilio not configured, skipping appointment notification");
            return;
        }

        try {
            String formattedDate = appointmentDate != null
                    ? appointmentDate.format(DateTimeFormatter.ofPattern("dd MMM yyyy"))
                    : "Not specified";

            String formattedTime = appointmentTime != null
                    ? appointmentTime.format(DateTimeFormatter.ofPattern("hh:mm a"))
                    : "Not specified";

            String cleanedTo = formatPhoneNumber(patientMobile);
            String to = cleanedTo.startsWith("whatsapp:")
                    ? cleanedTo
                    : "whatsapp:" + cleanedTo;

            String variablesJson = String.format(
                    "{\"doctor_name\":\"%s\",\"date\":\"%s\",\"time\":\"%s\"}",
                    escapeJson(doctorName),
                    escapeJson(formattedDate),
                    escapeJson(formattedTime));

            System.out.println("Sending appointment notification to: " + to);
            System.out.println("Using template SID: " + APPOINTMENT_TEMPLATE_SID);
            System.out.println("ContentVariables: " + variablesJson);

            Message message = Message.creator(
                    new PhoneNumber(to),
                    new PhoneNumber(fromWhatsAppNumber),
                    "")
                    .setContentSid(APPOINTMENT_TEMPLATE_SID)
                    .setContentVariables(variablesJson)
                    .create();

            System.out.println("Appointment WhatsApp notification sent successfully");
            System.out.println("Message SID: " + message.getSid());
            System.out.println("Status: " + message.getStatus());

        } catch (Exception e) {
            System.err.println("Failed to send appointment WhatsApp notification");
            System.err.println("Error: " + e.getMessage());
            e.printStackTrace();
        }
    }

    public void sendConsultationCompleteNotification(
            String patientMobile,
            String patientName,
            String doctorName,
            String mrn,
            LocalDate consultationDate,
            String tenantName,
            String publicViewLink) {

        if (!isConfigured) {
            System.err.println("Twilio not configured, skipping consultation notification");
            return;
        }

        try {
            String formattedDate = consultationDate.format(DateTimeFormatter.ofPattern("dd MMM yyyy"));

            String cleanedTo = formatPhoneNumber(patientMobile);
            String to = cleanedTo.startsWith("whatsapp:")
                    ? cleanedTo
                    : "whatsapp:" + cleanedTo;
            String variablesJson = String.format(
                    "{\"patient_name\":\"%s\",\"doctor_name\":\"%s\",\"date\":\"%s\",\"tenant_name\":\"%s\",\"pdf_link\":\"%s\"}",
                    escapeJson(patientName),
                    escapeJson(doctorName),
                    escapeJson(formattedDate),
                    escapeJson(tenantName),
                    escapeJson(publicViewLink));

            System.out.println("Sending consultation notification to: " + to);
            System.out.println("Using template SID: " + CONSULTATION_FINISHED_TEMPLATE_SID);
            System.out.println("ContentVariables: " + variablesJson);

            Message message = Message.creator(
                    new PhoneNumber(to),
                    new PhoneNumber(fromWhatsAppNumber),
                    "")
                    .setContentSid(CONSULTATION_FINISHED_TEMPLATE_SID)
                    .setContentVariables(variablesJson)
                    .create();

            System.out.println("Consultation complete WhatsApp notification sent successfully");
            System.out.println("Message SID: " + message.getSid());
            System.out.println("Status: " + message.getStatus());

        } catch (Exception e) {
            String errorMsg = e.getMessage();
            if (errorMsg != null && (errorMsg.contains("No such host") || errorMsg.contains("UnknownHostException")
                    || errorMsg.contains("api.twilio.com"))) {
                System.err.println(
                        "Twilio Network Error: Could not resolve api.twilio.com. Check internet connection. Notification skipped.");
            } else {
                System.err.println("Failed to send consultation WhatsApp notification: " + errorMsg);
                e.printStackTrace();
            }
        }
    }

    private String escapeJson(String s) {
        if (s == null)
            return "";
        return s.replace("\\", "\\\\").replace("\"", "\\\"");
    }

    private String formatPhoneNumber(String mobile) {
        String cleaned = mobile.replaceAll("[^0-9+]", "");

        if (cleaned.startsWith("+")) {
            return cleaned;
        }

        if (cleaned.length() == 10) {
            return "+91" + cleaned;
        }

        if (cleaned.startsWith("91") && cleaned.length() == 12) {
            return "+" + cleaned;
        }

        return "+91" + cleaned;
    }
}