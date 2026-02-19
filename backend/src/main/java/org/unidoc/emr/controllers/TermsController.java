package org.unidoc.emr.controllers;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/terms")
public class TermsController {

        /**
         * Get Terms of Use content
         * 
         * @return Terms of Use sections
         */
        @GetMapping("/terms-of-use")
        public TermsOfUseResponse getTermsOfUse() {
                List<TermsSection> sections = new ArrayList<>();

                // Information Gathered and Tracked
                sections.add(new TermsSection(
                                "Information Gathered and Tracked",
                                "Users agree to the collection and storage of certain information, subject to the Privacy Policy. Unidoc Healthcare may transfer User Content to affiliates or other countries with the User's consent.",
                                1));

                // Service Levels
                sections.add(new TermsSection(
                                "Service Levels",
                                "Unidoc aims for at least 90% System Availability annually, excluding scheduled maintenance and other specified downtime. Unidoc Healthcare may notify Users of maintenance windows.",
                                2));

                // Waiver and Severability of Terms
                sections.add(new TermsSection(
                                "Waiver and Severability of Terms",
                                "Failure to enforce any provision of the Agreement does not waive the right to enforce it later. If any provision is found invalid, the remaining provisions remain in effect.",
                                3));

                // Assignment
                sections.add(new TermsSection(
                                "Assignment",
                                "Users may not assign their rights and obligations without Unidoc Healthcare's consent. Unidoc Healthcare may assign its rights with notice.",
                                4));

                // Contact Us
                sections.add(new TermsSection(
                                "Contact Us",
                                "Users can contact Unidoc Healthcare for queries or grievances at contact@unidoc.in.",
                                5));

                // User Responsibilities
                sections.add(new TermsSection(
                                "User Responsibilities",
                                "Users shall not disrupt the platform's functionality or attempt unauthorized access to any part of the platform or other User accounts.\n\n"
                                                +
                                                "Users shall not copy, reproduce, alter, modify, or reverse engineer the platform or its components. Users are responsible for all activities originating from their device and must report lost or stolen devices immediately to disable their account and change passwords.\n\n"
                                                +
                                                "Users are liable for any losses incurred due to unauthorized account usage and must comply with all applicable laws while using the platform. Unidoc Healthcare is not liable for Users' use of third-party websites linked to the platform.\n\n"
                                                +
                                                "Certain Services on the platform may require payment, and Unidoc Healthcare reserves the right to revise charges at its discretion. Users accept Service charges displayed at the time of usage.",
                                6));

                // Intellectual Property
                sections.add(new TermsSection(
                                "Intellectual Property",
                                "Users may not post, modify, distribute, or reproduce copyrighted material, trademarks, or other proprietary information belonging to Unidoc Healthcare, Third Party Service Providers, or others without prior consent. Unidoc Healthcare may terminate repeat copyright infringers' accounts.",
                                7));

                // User-Third Party Service Provider Disputes
                sections.add(new TermsSection(
                                "User-Third Party Service Provider Disputes",
                                "Users are responsible for interactions with Third Party Service Providers, including from or on behalf of Third Party Service Providers, and agree to receive Service-related notifications via SMS, email, or mobile notifications.\n\n"
                                                +
                                                "Unidoc Healthcare may introduce subscription or membership fees in the future, with reasonable prior notice. Services may be subject to limitations, such as storage space limits, depending on Third Party Service Provider engagement.\n\n"
                                                +
                                                "The platform or its software may automatically check for updates or upgrades, which Users may be required to install. Unidoc Healthcare reserves the right to prescribe limits on platform or Service usage, while complying with the Privacy Policy.\n\n"
                                                +
                                                "Advertisements may be displayed on the Services or in connection with User Content or Unidoc Healthcare Content. Users acknowledge and agree to this practice.\n\n"
                                                +
                                                "Unidoc Healthcare reserves the right to deactivate User accounts for inappropriate conduct, including the use of abusive language, and may impose limits on Service usage without prior notice.",
                                8));

                // User Content
                sections.add(new TermsSection(
                                "User Content",
                                "For the provision of Services, Unidoc Healthcare may enable Users to upload their existing medical records, maintain a repository of reports from Third Party Service Providers, and share text, files, images, photos, videos, or any other materials, as well as provide feedback/ratings for Third Party Service Providers (collectively, \"User Content\").",
                                9));

                // User Eligibility
                sections.add(new TermsSection(
                                "User Eligibility",
                                "By using the platform and Services, Users confirm that they:\n\n" +
                                                "• have the legal right, authority, and capacity to enter into and abide by all terms and conditions of this Agreement;\n"
                                                +
                                                "• are using your actual identity and not impersonating any other person;\n"
                                                +
                                                "• agree to comply with all applicable laws and regulations regarding your use of the platform, including Services.",
                                10));

                // Term and Termination
                sections.add(new TermsSection(
                                "Term and Termination",
                                "This Agreement remains in effect as long as you use the Services or are a User on the platform. Unidoc Healthcare may terminate your access to the platform or Services, in whole or in part, at any time, without prior notice.",
                                11));

                // Registration, User Profile & Provision of Services
                sections.add(new TermsSection(
                                "Registration, User Profile & Provision of Services",
                                "Certain Services on the platform require user registration to create a profile. The registration process necessitates disclosure of identity and/or other information, subject to the platform's Privacy Policy.\n\n"
                                                +
                                                "Users may register with the platform and create a personal profile, enabling access to additional sections and Services. By completing the registration process and creating a User Profile, Users confirm acceptance of the Agreement. Unidoc Healthcare reserves the right to refuse registration applications at its discretion.\n\n"
                                                +
                                                "To create a User Profile, Users may be required to provide certain information and create login credentials. Users must ensure all information provided is accurate, complete, and current.",
                                12));

                return new TermsOfUseResponse(
                                "Terms of Use",
                                "Unidoc Healthcare - Terms and Conditions",
                                "Last updated: December 2025",
                                sections);
        }

        /**
         * Get Privacy Policy content
         * 
         * @return Privacy Policy information
         */
        @GetMapping("/privacy-policy")
        public Map<String, Object> getPrivacyPolicy() {
                return Map.of(
                                "title", "Privacy Policy",
                                "subtitle", "Unidoc Healthcare Privacy Policy",
                                "lastUpdated", "December 2025",
                                "content",
                                "Unidoc Healthcare is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and safeguard your personal information when you use our platform and services.",
                                "sections", List.of(
                                                Map.of(
                                                                "title", "Information We Collect",
                                                                "content",
                                                                "We collect information that you provide directly to us, including personal details, medical records, and usage data."),
                                                Map.of(
                                                                "title", "How We Use Your Information",
                                                                "content",
                                                                "We use your information to provide and improve our services, communicate with you, and ensure platform security."),
                                                Map.of(
                                                                "title", "Data Security",
                                                                "content",
                                                                "We implement appropriate technical and organizational measures to protect your personal information."),
                                                Map.of(
                                                                "title", "Your Rights",
                                                                "content",
                                                                "You have the right to access, correct, or delete your personal information at any time.")));
        }

        /**
         * Response DTO for Terms of Use
         */
        public record TermsOfUseResponse(
                        String title,
                        String subtitle,
                        String lastUpdated,
                        List<TermsSection> sections) {
        }

        /**
         * Individual section of Terms of Use
         */
        public record TermsSection(
                        String title,
                        String content,
                        int order) {
        }
}
