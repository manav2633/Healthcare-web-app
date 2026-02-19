package org.unidoc.emr.controllers;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/contact")
public class ContactUsController {

    // In-memory storage for demo purposes
    // In production, you would use a database repository
    private final List<ContactInquiry> inquiryStorage = new ArrayList<>();

    /**
     * Get contact information
     * 
     * @return Contact details for Unidoc Healthcare
     */
    @GetMapping("/contact-info")
    public ContactInfoResponse getContactInfo() {
        return new ContactInfoResponse(
                "Contact Us",
                "Unidoc Healthcare Pvt Ltd.",
                "Get in touch with us for any inquiries or support",
                "contact@unidoc.in",
                "+91 909 909 8151",
                null, // address - can be added later
                null, // website - can be added later
                getSocialMediaLinks(),
                getContactMethods(),
                getOfficeHours());
    }

    /**
     * Submit a contact inquiry
     * 
     * @param request Contact inquiry request
     * @return Success response with inquiry ID
     */
    @PostMapping("/submit-inquiry")
    public ResponseEntity<ContactInquiryResponse> submitInquiry(@Valid @RequestBody ContactInquiryRequest request) {
        try {
            // Create inquiry with timestamp
            ContactInquiry inquiry = new ContactInquiry(
                    generateInquiryId(),
                    request.name(),
                    request.email(),
                    request.phone(),
                    request.subject(),
                    request.message(),
                    request.inquiryType(),
                    "pending",
                    LocalDateTime.now());

            // Store inquiry (in production, save to database)
            inquiryStorage.add(inquiry);

            // Return success response
            return ResponseEntity.ok(new ContactInquiryResponse(
                    true,
                    "Thank you for contacting us! We have received your inquiry and will get back to you soon.",
                    inquiry.inquiryId(),
                    inquiry.submittedAt()));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ContactInquiryResponse(
                            false,
                            "An error occurred while submitting your inquiry. Please try again or contact us directly.",
                            null,
                            null));
        }
    }

    /**
     * Get all contact inquiries (for admin purposes)
     * 
     * @return List of all inquiries
     */
    @GetMapping("/inquiries")
    public ResponseEntity<InquiryListResponse> getAllInquiries() {
        return ResponseEntity.ok(new InquiryListResponse(
                inquiryStorage.size(),
                inquiryStorage));
    }

    /**
     * Get inquiry types/categories
     * 
     * @return Available inquiry types
     */
    @GetMapping("/inquiry-types")
    public ResponseEntity<InquiryTypesResponse> getInquiryTypes() {
        List<InquiryType> types = List.of(
                new InquiryType("general", "General Inquiry", "General questions about our services", "💬"),
                new InquiryType("support", "Technical Support", "Technical issues or support needed", "🛠️"),
                new InquiryType("appointment", "Appointment Related", "Questions about appointments or consultations",
                        "📅"),
                new InquiryType("billing", "Billing & Payments", "Questions about billing, payments, or pricing", "💳"),
                new InquiryType("partnership", "Business Partnership", "Partnership or collaboration opportunities",
                        "🤝"),
                new InquiryType("feedback", "Feedback", "Share your feedback or suggestions", "📝"),
                new InquiryType("other", "Other", "Any other inquiries", "📧"));

        return ResponseEntity.ok(new InquiryTypesResponse(
                "Inquiry Types",
                "Select the type of inquiry that best matches your question",
                types));
    }

    /**
     * Get FAQ for contact page
     * 
     * @return Common questions about contacting support
     */
    @GetMapping("/contact-faq")
    public ResponseEntity<ContactFaqResponse> getContactFaq() {
        List<ContactFaqItem> faqs = List.of(
                new ContactFaqItem(
                        "How quickly will I receive a response?",
                        "We typically respond to inquiries within 24-48 hours during business days.",
                        1),
                new ContactFaqItem(
                        "What are your office hours?",
                        "Our support team is available Monday to Saturday, 9:00 AM to 6:00 PM IST.",
                        2),
                new ContactFaqItem(
                        "Can I call for urgent issues?",
                        "Yes, for urgent matters, please call us at +91 909 909 8151 during office hours.",
                        3),
                new ContactFaqItem(
                        "Do you offer 24/7 support?",
                        "Currently, our support is available during business hours. For emergencies, please visit the nearest hospital.",
                        4));

        return ResponseEntity.ok(new ContactFaqResponse(
                "Frequently Asked Questions",
                faqs));
    }

    /**
     * Generate unique inquiry ID
     */
    private String generateInquiryId() {
        return "INQ-" + System.currentTimeMillis() + "-" + (inquiryStorage.size() + 1);
    }

    /**
     * Get social media links
     */
    private List<SocialMediaLink> getSocialMediaLinks() {
        List<SocialMediaLink> links = new ArrayList<>();
        // Add social media links as needed
        links.add(new SocialMediaLink("email", "Email", "contact@unidoc.in", "mailto:contact@unidoc.in", "📧"));
        links.add(new SocialMediaLink("phone", "Phone", "+91 909 909 8151", "tel:+919099098151", "📞"));
        return links;
    }

    /**
     * Get contact methods
     */
    private List<ContactMethod> getContactMethods() {
        List<ContactMethod> methods = new ArrayList<>();

        methods.add(new ContactMethod(
                "email",
                "Email Us",
                "Send us an email for general inquiries",
                "contact@unidoc.in",
                "📧",
                true));

        methods.add(new ContactMethod(
                "phone",
                "Call Us",
                "Call us during office hours for immediate assistance",
                "+91 909 909 8151",
                "📞",
                true));

        methods.add(new ContactMethod(
                "form",
                "Contact Form",
                "Fill out our contact form and we'll get back to you",
                "/contact/submit-inquiry",
                "📝",
                true));

        return methods;
    }

    /**
     * Get office hours
     */
    private List<OfficeHour> getOfficeHours() {
        List<OfficeHour> hours = new ArrayList<>();

        hours.add(new OfficeHour("Monday", "9:00 AM", "6:00 PM", true));
        hours.add(new OfficeHour("Tuesday", "9:00 AM", "6:00 PM", true));
        hours.add(new OfficeHour("Wednesday", "9:00 AM", "6:00 PM", true));
        hours.add(new OfficeHour("Thursday", "9:00 AM", "6:00 PM", true));
        hours.add(new OfficeHour("Friday", "9:00 AM", "6:00 PM", true));
        hours.add(new OfficeHour("Saturday", "9:00 AM", "6:00 PM", true));
        hours.add(new OfficeHour("Sunday", "Closed", "Closed", false));

        return hours;
    }

    // ==================== DTOs ====================

    /**
     * Contact information response
     */
    public record ContactInfoResponse(
            String title,
            String companyName,
            String description,
            String email,
            String phone,
            String address,
            String website,
            List<SocialMediaLink> socialMedia,
            List<ContactMethod> contactMethods,
            List<OfficeHour> officeHours) {
    }

    /**
     * Social media link
     */
    public record SocialMediaLink(
            String id,
            String name,
            String displayValue,
            String url,
            String icon) {
    }

    /**
     * Contact method
     */
    public record ContactMethod(
            String id,
            String title,
            String description,
            String value,
            String icon,
            boolean available) {
    }

    /**
     * Office hours
     */
    public record OfficeHour(
            String day,
            String openTime,
            String closeTime,
            boolean isOpen) {
    }

    /**
     * Contact inquiry request
     */
    public record ContactInquiryRequest(
            @NotBlank(message = "Name is required") @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters") String name,

            @NotBlank(message = "Email is required") @Email(message = "Invalid email format") String email,

            @Pattern(regexp = "^[+]?[0-9]{10,15}$", message = "Invalid phone number format") String phone,

            @NotBlank(message = "Subject is required") @Size(min = 5, max = 200, message = "Subject must be between 5 and 200 characters") String subject,

            @NotBlank(message = "Message is required") @Size(min = 10, max = 2000, message = "Message must be between 10 and 2000 characters") String message,

            @NotBlank(message = "Inquiry type is required") String inquiryType) {
    }

    /**
     * Contact inquiry response
     */
    public record ContactInquiryResponse(
            boolean success,
            String message,
            String inquiryId,
            LocalDateTime submittedAt) {
    }

    /**
     * Contact inquiry entity
     */
    public record ContactInquiry(
            String inquiryId,
            String name,
            String email,
            String phone,
            String subject,
            String message,
            String inquiryType,
            String status,
            LocalDateTime submittedAt) {
    }

    /**
     * Inquiry list response
     */
    public record InquiryListResponse(
            int totalInquiries,
            List<ContactInquiry> inquiries) {
    }

    /**
     * Inquiry types response
     */
    public record InquiryTypesResponse(
            String title,
            String description,
            List<InquiryType> types) {
    }

    /**
     * Inquiry type
     */
    public record InquiryType(
            String id,
            String name,
            String description,
            String icon) {
    }

    /**
     * Contact FAQ response
     */
    public record ContactFaqResponse(
            String title,
            List<ContactFaqItem> faqs) {
    }

    /**
     * Contact FAQ item
     */
    public record ContactFaqItem(
            String question,
            String answer,
            int order) {
    }
}
