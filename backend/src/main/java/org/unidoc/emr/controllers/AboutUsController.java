package org.unidoc.emr.controllers;

import java.util.ArrayList;
import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/about")
public class AboutUsController {

    /**
     * Get About Us information
     * 
     * @return About Us content with company information and mission
     */
    @GetMapping("/about-us")
    public AboutUsResponse getAboutUs() {
        List<AboutSection> sections = new ArrayList<>();

        // Introduction Section
        sections.add(new AboutSection(
                "introduction",
                "Our Mission",
                "At Unidoc, we believe in unified excellence to deliver a modern holistic approach to clinical medicine. Unidoc was founded with a goal that every Indian should be able to walk into a clinic or hospital without having to carry physical files.",
                1));

        // Company Overview Section
        sections.add(new AboutSection(
                "company_overview",
                "Who We Are",
                "Unidoc Healthcare Private Limited is committed to transforming the healthcare experience by integrating advanced technology and innovative solutions. Our vision is to create a seamless, paperless environment for patients, doctors, and healthcare providers, ensuring easy access to medical records, efficient management of health information, and improved patient outcomes.",
                2));

        // Services Section
        sections.add(new AboutSection(
                "services",
                "What We Offer",
                "We strive to offer comprehensive healthcare services through our platform, empowering users to manage their health records, schedule appointments, consult with medical experts, and access diagnostic services effortlessly. Our goal is to bridge the gap between technology and healthcare, making quality medical care accessible to everyone.",
                3));

        // Commitment Section
        sections.add(new AboutSection(
                "commitment",
                "Our Commitment",
                "With Unidoc, you can experience the convenience of digital health management and the assurance of a modern healthcare approach. We are dedicated to continually enhancing our platform to meet the evolving needs of our users and to uphold our commitment to excellence in healthcare delivery.",
                4));

        // Key Features
        List<KeyFeature> features = new ArrayList<>();
        features.add(new KeyFeature(
                "paperless",
                "📄 Paperless Healthcare",
                "No more carrying physical files to clinics or hospitals",
                1));

        features.add(new KeyFeature(
                "ehr",
                "💾 Electronic Health Records",
                "Easy access to medical records anytime, anywhere",
                2));

        features.add(new KeyFeature(
                "appointments",
                "📅 Appointment Scheduling",
                "Schedule appointments with medical experts effortlessly",
                3));

        features.add(new KeyFeature(
                "consultations",
                "👨‍⚕️ Medical Consultations",
                "Consult with healthcare professionals through our platform",
                4));

        features.add(new KeyFeature(
                "diagnostics",
                "🧪 Diagnostic Services",
                "Access diagnostic services and reports digitally",
                5));

        features.add(new KeyFeature(
                "technology",
                "🚀 Advanced Technology",
                "Cutting-edge solutions for modern healthcare delivery",
                6));

        // Company Values
        List<CompanyValue> values = new ArrayList<>();
        values.add(new CompanyValue(
                "excellence",
                "Excellence",
                "Unified excellence in healthcare delivery",
                "⭐"));

        values.add(new CompanyValue(
                "innovation",
                "Innovation",
                "Integrating advanced technology and innovative solutions",
                "💡"));

        values.add(new CompanyValue(
                "accessibility",
                "Accessibility",
                "Making quality medical care accessible to everyone",
                "🌍"));

        values.add(new CompanyValue(
                "patient_centric",
                "Patient-Centric",
                "Improved patient outcomes through efficient health management",
                "❤️"));

        return new AboutUsResponse(
                "About Us",
                "Unidoc Healthcare Private Limited",
                "Transforming Healthcare Through Technology",
                sections,
                features,
                values);
    }

    /**
     * Get company information
     * 
     * @return Basic company details
     */
    @GetMapping("/company-info")
    public CompanyInfoResponse getCompanyInfo() {
        return new CompanyInfoResponse(
                "Unidoc Healthcare Private Limited",
                "Healthcare Technology",
                "India",
                "Transforming the healthcare experience through technology",
                "To create a seamless, paperless environment for patients, doctors, and healthcare providers",
                "Making quality medical care accessible to everyone through innovative technology solutions");
    }

    /**
     * Get contact information
     * 
     * @return Contact details for Unidoc
     */
    @GetMapping("/contact-info")
    public ContactInfoResponse getContactInfo() {
        List<ContactMethod> contactMethods = new ArrayList<>();

        contactMethods.add(new ContactMethod(
                "support",
                "Customer Support",
                "For general inquiries and support",
                "support@unidoc.in",
                "email"));

        contactMethods.add(new ContactMethod(
                "business",
                "Business Inquiries",
                "For partnerships and business opportunities",
                "business@unidoc.in",
                "email"));

        return new ContactInfoResponse(
                "Contact Us",
                "Get in touch with Unidoc Healthcare",
                contactMethods);
    }

    /**
     * Response DTO for About Us
     */
    public record AboutUsResponse(
            String title,
            String companyName,
            String tagline,
            List<AboutSection> sections,
            List<KeyFeature> features,
            List<CompanyValue> values) {
    }

    /**
     * About section
     */
    public record AboutSection(
            String id,
            String heading,
            String content,
            int order) {
    }

    /**
     * Key feature
     */
    public record KeyFeature(
            String id,
            String title,
            String description,
            int order) {
    }

    /**
     * Company value
     */
    public record CompanyValue(
            String id,
            String title,
            String description,
            String icon) {
    }

    /**
     * Company information response
     */
    public record CompanyInfoResponse(
            String name,
            String industry,
            String location,
            String description,
            String vision,
            String mission) {
    }

    /**
     * Contact information response
     */
    public record ContactInfoResponse(
            String title,
            String description,
            List<ContactMethod> contactMethods) {
    }

    /**
     * Contact method
     */
    public record ContactMethod(
            String id,
            String title,
            String description,
            String value,
            String type) {
    }
}
