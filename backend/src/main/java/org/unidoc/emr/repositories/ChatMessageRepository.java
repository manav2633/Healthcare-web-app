package org.unidoc.emr.repositories;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.unidoc.emr.models.ChatMessage;

import java.util.List;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    Page<ChatMessage> findByChatId(Long chatId, Pageable pageable);

    Page<ChatMessage> findByChatIdAndIdGreaterThanEqual(
            Long chatId,
            Long messageId,
            Pageable pageable);

    List<ChatMessage> findByChatIdAndSenderId(Long chatId, Long senderId);

    List<ChatMessage> findByChatIdAndMessageType(Long chatId, String messageType);

    @Query("SELECT m FROM ChatMessage m WHERE m.chatId = :chatId AND m.parentMessageId = :parentId")
    List<ChatMessage> findReplies(@Param("chatId") Long chatId, @Param("parentId") Long parentMessageId);

    @Modifying
    @Query("UPDATE ChatMessage m SET m.status = 'SEEN', m.updatedAt = CURRENT_TIMESTAMP " +
           "WHERE m.chatId = :chatId AND m.senderId != :userId AND m.status != 'SEEN'")
    int markAllAsSeen(@Param("chatId") Long chatId, @Param("userId") Long userId);

    @Query("SELECT COUNT(m) FROM ChatMessage m WHERE m.chatId = :chatId " +
           "AND m.senderId != :userId AND m.status != 'SEEN'")
    long getUnreadCount(@Param("chatId") Long chatId, @Param("userId") Long userId);
}