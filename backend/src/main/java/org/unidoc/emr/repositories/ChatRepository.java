package org.unidoc.emr.repositories;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.unidoc.emr.models.Chat;

import java.util.Map;
import java.util.Optional;

@Repository
public interface ChatRepository extends JpaRepository<Chat, Long> {

    Optional<Chat> findByConsultationTypeAndAppointmentIdAndStatus(
            String consultationType,
            Long appointmentId,
            String status);

    Optional<Chat> findByConsultationTypeAndAdmissionIdAndStatus(
            String consultationType,
            Long admissionId,
            String status);

    @Query(value = """
        SELECT 
            c.id as id,
            c.consultation_type as "consultationType",
            c.appointment_id as "appointmentId",
            c.admission_id as "admissionId",
            c.chat_created_by as "chatCreatedBy",
            c.status as status,
            c.created_at as "createdAt",
            c.updated_at as "updatedAt",
            (SELECT COUNT(*) FROM chat_messages cm 
             WHERE cm.chat_id = c.id 
             AND cm.status != 'SEEN' 
             AND cm.sender_id != :userId) as "unreadCount",
            (SELECT cm2.message_text FROM chat_messages cm2 
             WHERE cm2.chat_id = c.id 
             ORDER BY cm2.id DESC LIMIT 1) as "lastMessage",
            (SELECT cm3.created_at FROM chat_messages cm3 
             WHERE cm3.chat_id = c.id 
             ORDER BY cm3.id DESC LIMIT 1) as "lastMessageAt"
        FROM chats c
        INNER JOIN chat_participants cp ON c.id = cp.chat_id
        WHERE cp.user_id = :userId
        AND cp.status = 'ACTIVE'
        AND (:consultationType IS NULL OR c.consultation_type = :consultationType)
        AND (:appointmentId IS NULL OR c.appointment_id = :appointmentId)
        AND (:admissionId IS NULL OR c.admission_id = :admissionId)
        AND (:status IS NULL OR c.status = :status)
        ORDER BY c.updated_at DESC
    """, nativeQuery = true)
    Page<Map<String, Object>> getUserChats(
            @Param("userId") Long userId,
            @Param("consultationType") String consultationType,
            @Param("appointmentId") Long appointmentId,
            @Param("admissionId") Long admissionId,
            @Param("status") String status,
            Pageable pageable);
}