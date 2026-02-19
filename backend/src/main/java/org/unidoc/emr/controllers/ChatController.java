package org.unidoc.emr.controllers;

import java.util.List;
import java.util.Map;
import java.time.LocalDateTime;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.unidoc.emr.models.Chat;
import org.unidoc.emr.models.ChatParticipant;
import org.unidoc.emr.models.ChatMessage;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.ChatRepository;
import org.unidoc.emr.repositories.ChatParticipantRepository;
import org.unidoc.emr.repositories.ChatMessageRepository;
import org.unidoc.emr.utils.Json;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

        @Autowired
        private ChatRepository chatRepo;

        @Autowired
        private ChatParticipantRepository participantRepo;

        @Autowired
        private ChatMessageRepository messageRepo;

        // ============================================
        // PAYLOADS
        // ============================================

        public record CreateChatPayload(
                        String consultationType, // OPD/IPD/TELE
                        Long appointmentId,
                        Long admissionId,
                        List<ParticipantData> participants) {
        }

        public record ParticipantData(
                        Long userId,
                        String role, // DOCTOR/PATIENT/STAFF
                        Long visibleFromMessageId) {
        }

        public record SendMessagePayload(
                        Long chatId,
                        String messageType, // TEXT/FILE/ACTION/API_CALL/API_RESULT/SYSTEM/NOTE_LINK
                        String messageText,
                        String fileUrl,
                        String fileName,
                        String mimeType,
                        Long parentMessageId,
                        String payload) {
        }

        public record AddParticipantPayload(
                        Long chatId,
                        Long userId,
                        String role,
                        Long visibleFromMessageId) {
        }

        public record UpdateChatStatusPayload(
                        Long chatId,
                        String status) { // ACTIVE/CLOSED/ARCHIVED
        }

        public record UpdateParticipantPayload(
                        Long participantId,
                        String status, // ACTIVE/LEFT/REMOVED
                        Long visibleFromMessageId) {
        }

        public record MessageStatusPayload(
                        Long messageId,
                        String status) { // SENT/DELIVERED/SEEN/FAILED/DELETED
        }

        public record GetMessagesPayload(
                        Long chatId,
                        Integer page,
                        Integer size) {
        }

        public record GetChatsPayload(
                        String consultationType,
                        Long appointmentId,
                        Long admissionId,
                        String status,
                        Integer page,
                        Integer size) {
        }

        // ============================================
        // 1. CREATE CHAT (OPD/IPD with participants)
        // ============================================
        @PostMapping("/create")
        @Transactional
        public EncryptedResponse createChat(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                CreateChatPayload body = Json.deserialize(CreateChatPayload.class, req.data());
                var user = (org.unidoc.emr.models.User) request.getAttribute("user");

                // Create chat
                Chat chat = new Chat();
                chat.setConsultationType(body.consultationType());
                chat.setAppointmentId(body.appointmentId());
                chat.setAdmissionId(body.admissionId());
                chat.setChatCreatedBy(user.getId());
                chat.setStatus("ACTIVE");
                chat.setCreatedBy(user.getId());
                chat.setUpdatedBy(user.getId());

                chat = chatRepo.save(chat);

                // Add participants
                if (body.participants() != null && !body.participants().isEmpty()) {
                        for (ParticipantData p : body.participants()) {
                                ChatParticipant participant = new ChatParticipant();
                                participant.setChatId(chat.getId());
                                participant.setUserId(p.userId());
                                participant.setRole(p.role());
                                participant.setStatus("ACTIVE");
                                participant.setVisibleFromMessageId(p.visibleFromMessageId());
                                participant.setCreatedBy(user.getId());
                                participant.setUpdatedBy(user.getId());
                                participantRepo.save(participant);
                        }
                }

                // TODO: Emit socket event -> chatCreated
                // socketService.emit("chatCreated", chat.getId(), chat);

                return new EncryptedResponse(Map.of(
                                "success", true,
                                "chat", chat,
                                "message", "Chat created successfully"));
        }

        // ============================================
        // 2. SEND MESSAGE (Text/File/Action/API)
        // ============================================
        @PostMapping("/message/send")
        @Transactional
        public EncryptedResponse sendMessage(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                SendMessagePayload body = Json.deserialize(SendMessagePayload.class, req.data());
                var user = (org.unidoc.emr.models.User) request.getAttribute("user");

                // Verify chat exists
                Chat chat = chatRepo.findById(body.chatId())
                                .orElseThrow(() -> new RuntimeException("Chat not found"));

                // Verify user is participant
                ChatParticipant sender = participantRepo.findByChatIdAndUserId(body.chatId(), user.getId())
                                .orElseThrow(() -> new RuntimeException("User not a participant in this chat"));

                if (!"ACTIVE".equals(sender.getStatus())) {
                        throw new RuntimeException("User is not active in this chat");
                }

                // Create message
                ChatMessage message = new ChatMessage();
                message.setChatId(body.chatId());
                message.setSenderId(user.getId());
                message.setMessageType(body.messageType());
                message.setMessageText(body.messageText());
                message.setFileUrl(body.fileUrl());
                message.setFileName(body.fileName());
                message.setMimeType(body.mimeType());
                message.setParentMessageId(body.parentMessageId());
                message.setPayload(body.payload());
                message.setStatus("SENT");
                message.setCreatedBy(user.getId());
                message.setUpdatedBy(user.getId());

                message = messageRepo.save(message);

                // Update chat updated_at
                chat.setUpdatedAt(LocalDateTime.now());
                chat.setUpdatedBy(user.getId());
                chatRepo.save(chat);

                // TODO: Emit socket event -> newMessage
                // socketService.emitToChat(body.chatId(), "newMessage", message);

                return new EncryptedResponse(Map.of(
                                "success", true,
                                "message", message));
        }

        // ============================================
        // 3. GET MESSAGES (with pagination + history control)
        // ============================================
        @PostMapping("/messages/get")
        public EncryptedResponse getMessages(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                GetMessagesPayload body = Json.deserialize(GetMessagesPayload.class, req.data());
                var user = (org.unidoc.emr.models.User) request.getAttribute("user");

                // Verify participant
                ChatParticipant participant = participantRepo.findByChatIdAndUserId(body.chatId(), user.getId())
                                .orElseThrow(() -> new RuntimeException("User not a participant in this chat"));

                int page = body.page() != null ? body.page() : 0;
                int size = body.size() != null ? body.size() : 50;
                Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "id"));

                Page<ChatMessage> messages;

                // Apply history visibility
                if (participant.getVisibleFromMessageId() != null) {
                        messages = messageRepo.findByChatIdAndIdGreaterThanEqual(
                                        body.chatId(),
                                        participant.getVisibleFromMessageId(),
                                        pageable);
                } else {
                        messages = messageRepo.findByChatId(body.chatId(), pageable);
                }

                return new EncryptedResponse(Map.of(
                                "success", true,
                                "messages", messages.getContent(),
                                "totalPages", messages.getTotalPages(),
                                "totalElements", messages.getTotalElements(),
                                "currentPage", messages.getNumber()));
        }

        // ============================================
        // 4. GET USER CHATS (filter by type/status)
        // ============================================
        @PostMapping("/list")
        public EncryptedResponse getUserChats(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                GetChatsPayload body = Json.deserialize(GetChatsPayload.class, req.data());
                var user = (org.unidoc.emr.models.User) request.getAttribute("user");

                int page = body.page() != null ? body.page() : 0;
                int size = body.size() != null ? body.size() : 20;
                Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "updated_at"));

                Page<Map<String, Object>> chats = chatRepo.getUserChats(
                                user.getId(),
                                body.consultationType(),
                                body.appointmentId(),
                                body.admissionId(),
                                body.status(),
                                pageable);

                return new EncryptedResponse(
                                Map.of(
                                                "success", true,
                                                "data", Map.of(
                                                                "chats", chats.getContent(),
                                                                "pagination", Map.of(
                                                                                "currentPage", chats.getNumber() + 1, // 1-based
                                                                                "lastPage", chats.getTotalPages(),
                                                                                "perPage", chats.getSize(),
                                                                                "total", chats.getTotalElements()))));

        }

        // ============================================
        // 5. ADD PARTICIPANT (Referral doctor/Staff)
        // ============================================
        @PostMapping("/participant/add")
        @Transactional
        public EncryptedResponse addParticipant(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                AddParticipantPayload body = Json.deserialize(AddParticipantPayload.class, req.data());
                var user = (org.unidoc.emr.models.User) request.getAttribute("user");

                // Verify chat exists
                Chat chat = chatRepo.findById(body.chatId())
                                .orElseThrow(() -> new RuntimeException("Chat not found"));

                // Verify requester is chat creator or has permission
                if (!chat.getChatCreatedBy().equals(user.getId())) {
                        throw new RuntimeException("Only chat creator can add participants");
                }

                // Check if already participant
                if (participantRepo.findByChatIdAndUserId(body.chatId(), body.userId()).isPresent()) {
                        throw new RuntimeException("User is already a participant");
                }

                // Add participant
                ChatParticipant participant = new ChatParticipant();
                participant.setChatId(body.chatId());
                participant.setUserId(body.userId());
                participant.setRole(body.role());
                participant.setStatus("ACTIVE");
                participant.setVisibleFromMessageId(body.visibleFromMessageId());
                participant.setCreatedBy(user.getId());
                participant.setUpdatedBy(user.getId());

                participant = participantRepo.save(participant);

                // Create system message
                ChatMessage systemMsg = new ChatMessage();
                systemMsg.setChatId(body.chatId());
                systemMsg.setSenderId(user.getId());
                systemMsg.setMessageType("SYSTEM");
                systemMsg.setMessageText("Added new participant");
                systemMsg.setStatus("SENT");
                systemMsg.setPayload("{\"action\":\"PARTICIPANT_ADDED\",\"userId\":" + body.userId() + ",\"role\":\""
                                + body.role() + "\"}");
                systemMsg.setCreatedBy(user.getId());
                messageRepo.save(systemMsg);

                // TODO: Emit socket event -> participantAdded
                // socketService.emitToChat(body.chatId(), "participantAdded", participant);

                return new EncryptedResponse(Map.of(
                                "success", true,
                                "participant", participant,
                                "message", "Participant added successfully"));
        }

        // ============================================
        // 6. UPDATE PARTICIPANT (status/history visibility)
        // ============================================
        @PostMapping("/participant/update")
        @Transactional
        public EncryptedResponse updateParticipant(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                UpdateParticipantPayload body = Json.deserialize(UpdateParticipantPayload.class, req.data());
                var user = (org.unidoc.emr.models.User) request.getAttribute("user");

                ChatParticipant participant = participantRepo.findById(body.participantId())
                                .orElseThrow(() -> new RuntimeException("Participant not found"));

                // Verify permission
                Chat chat = chatRepo.findById(participant.getChatId())
                                .orElseThrow(() -> new RuntimeException("Chat not found"));

                if (!chat.getChatCreatedBy().equals(user.getId())) {
                        throw new RuntimeException("Only chat creator can update participants");
                }

                if (body.status() != null) {
                        participant.setStatus(body.status());
                }

                if (body.visibleFromMessageId() != null) {
                        participant.setVisibleFromMessageId(body.visibleFromMessageId());
                }

                participant.setUpdatedBy(user.getId());
                participant = participantRepo.save(participant);

                // TODO: Emit socket event -> participantUpdated
                // socketService.emitToChat(participant.getChatId(), "participantUpdated",
                // participant);

                return new EncryptedResponse(Map.of(
                                "success", true,
                                "participant", participant));
        }

        // ============================================
        // 7. UPDATE MESSAGE STATUS (SEEN/DELIVERED)
        // ============================================
        @PostMapping("/message/status")
        @Transactional
        public EncryptedResponse updateMessageStatus(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                MessageStatusPayload body = Json.deserialize(MessageStatusPayload.class, req.data());
                var user = (org.unidoc.emr.models.User) request.getAttribute("user");

                ChatMessage message = messageRepo.findById(body.messageId())
                                .orElseThrow(() -> new RuntimeException("Message not found"));

                // Verify user is participant
                participantRepo.findByChatIdAndUserId(message.getChatId(), user.getId())
                                .orElseThrow(() -> new RuntimeException("User not a participant in this chat"));

                message.setStatus(body.status());
                message.setUpdatedBy(user.getId());
                message = messageRepo.save(message);

                // TODO: Emit socket event -> messageStatusUpdated
                // socketService.emitToChat(message.getChatId(), "messageStatusUpdated",
                // Map.of("messageId", message.getId(), "status", body.status()));

                return new EncryptedResponse(Map.of(
                                "success", true,
                                "message", message));
        }

        // ============================================
        // 8. UPDATE CHAT STATUS (CLOSE/ARCHIVE)
        // ============================================
        @PostMapping("/status/update")
        @Transactional
        public EncryptedResponse updateChatStatus(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                UpdateChatStatusPayload body = Json.deserialize(UpdateChatStatusPayload.class, req.data());
                var user = (org.unidoc.emr.models.User) request.getAttribute("user");

                Chat chat = chatRepo.findById(body.chatId())
                                .orElseThrow(() -> new RuntimeException("Chat not found"));

                // Only creator can close/archive
                if (!chat.getChatCreatedBy().equals(user.getId())) {
                        throw new RuntimeException("Only chat creator can update chat status");
                }

                chat.setStatus(body.status());
                chat.setUpdatedBy(user.getId());
                chat = chatRepo.save(chat);

                // Create system message
                ChatMessage systemMsg = new ChatMessage();
                systemMsg.setChatId(body.chatId());
                systemMsg.setSenderId(user.getId());
                systemMsg.setMessageType("SYSTEM");
                systemMsg.setMessageText("Chat status changed to " + body.status());
                systemMsg.setStatus("SENT");
                systemMsg.setPayload("{\"action\":\"CHAT_STATUS_CHANGED\",\"status\":\"" + body.status() + "\"}");
                systemMsg.setCreatedBy(user.getId());
                messageRepo.save(systemMsg);

                // TODO: Emit socket event -> chatStatusUpdated
                // socketService.emitToChat(body.chatId(), "chatStatusUpdated",
                // Map.of("chatId", chat.getId(), "status", body.status()));

                return new EncryptedResponse(Map.of(
                                "success", true,
                                "chat", chat));
        }

        // ============================================
        // 9. GET CHAT DETAILS (with participants)
        // ============================================
        @PostMapping("/details")
        public EncryptedResponse getChatDetails(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                Map<String, Object> body = Json.deserialize(Map.class, req.data());
                Long chatId = ((Number) body.get("chatId")).longValue();
                var user = (org.unidoc.emr.models.User) request.getAttribute("user");

                Chat chat = chatRepo.findById(chatId)
                                .orElseThrow(() -> new RuntimeException("Chat not found"));

                // Verify user is participant
                participantRepo.findByChatIdAndUserId(chatId, user.getId())
                                .orElseThrow(() -> new RuntimeException("User not a participant in this chat"));

                List<ChatParticipant> participants = participantRepo.findByChatIdAndStatus(chatId, "ACTIVE");

                return new EncryptedResponse(Map.of(
                                "success", true,
                                "chat", chat,
                                "participants", participants));
        }

        // ============================================
        // 10. GET CHAT BY CONTEXT (OPD/IPD specific)
        // ============================================
        @PostMapping("/find-by-context")
        public EncryptedResponse findChatByContext(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                Map<String, Object> body = Json.deserialize(Map.class, req.data());
                String consultationType = (String) body.get("consultationType");
                Long appointmentId = body.get("appointmentId") != null
                                ? ((Number) body.get("appointmentId")).longValue()
                                : null;
                Long admissionId = body.get("admissionId") != null ? ((Number) body.get("admissionId")).longValue()
                                : null;

                Chat chat = null;

                if (appointmentId != null) {
                        chat = chatRepo.findByConsultationTypeAndAppointmentIdAndStatus(consultationType, appointmentId,
                                        "ACTIVE")
                                        .orElse(null);
                } else if (admissionId != null) {
                        chat = chatRepo.findByConsultationTypeAndAdmissionIdAndStatus(consultationType, admissionId,
                                        "ACTIVE")
                                        .orElse(null);
                }

                if (chat == null) {
                        return new EncryptedResponse(Map.of(
                                        "success", false,
                                        "message", "No active chat found for this context"));
                }

                List<ChatParticipant> participants = participantRepo.findByChatIdAndStatus(chat.getId(), "ACTIVE");

                return new EncryptedResponse(Map.of(
                                "success", true,
                                "chat", chat,
                                "participants", participants));
        }

        // ============================================
        // 11. BULK MESSAGE STATUS UPDATE (mark all as seen)
        // ============================================
        @PostMapping("/messages/mark-seen")
        @Transactional
        public EncryptedResponse markMessagesAsSeen(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                Map<String, Object> body = Json.deserialize(Map.class, req.data());
                Long chatId = ((Number) body.get("chatId")).longValue();
                var user = (org.unidoc.emr.models.User) request.getAttribute("user");

                // Verify participant
                participantRepo.findByChatIdAndUserId(chatId, user.getId())
                                .orElseThrow(() -> new RuntimeException("User not a participant in this chat"));

                int updated = messageRepo.markAllAsSeen(chatId, user.getId());

                // TODO: Emit socket event -> messagesSeen
                // socketService.emitToChat(chatId, "messagesSeen",
                // Map.of("userId", user.getId(), "chatId", chatId));

                return new EncryptedResponse(Map.of(
                                "success", true,
                                "messagesUpdated", updated));
        }
}