package org.unidoc.emr.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.unidoc.emr.models.ChatParticipant;

import java.util.List;
import java.util.Optional;

@Repository
public interface ChatParticipantRepository extends JpaRepository<ChatParticipant, Long> {

    Optional<ChatParticipant> findByChatIdAndUserId(Long chatId, Long userId);

    List<ChatParticipant> findByChatId(Long chatId);

    List<ChatParticipant> findByChatIdAndStatus(Long chatId, String status);

    List<ChatParticipant> findByUserId(Long userId);

    List<ChatParticipant> findByUserIdAndStatus(Long userId, String status);
}