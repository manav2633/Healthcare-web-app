package org.unidoc.emr.repositories;

import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.unidoc.emr.models.Bed;

public interface BedRepository extends JpaRepository<Bed, Long> {
    @Query("SELECT b FROM Bed b WHERE b.isActive = true AND b.isOccupied = false AND b.room.id = :roomId")
    List<Bed> findAvailableByRoomId(Long roomId);

    @Query("SELECT b FROM Bed b WHERE b.isActive = true AND b.isOccupied = false AND " +
            "LOWER(b.bedNumber) LIKE LOWER(CONCAT('%', :keyword, '%'))")
    List<Bed> findAvailableByKeyword(String keyword);

    @Query(value = """
            SELECT b.id, b.bed_number as bedNumber, b.bed_type as bedType,
                   b.is_occupied as isOccupied, b.is_active as isActive,
                   r.id as roomId, r.room_number as roomNumber,
                   w.id as wardId, w.name as wardName
            FROM beds b
            JOIN rooms r ON b.room_id = r.id
            JOIN wards w ON r.ward_id = w.id
            WHERE (:search IS NULL OR
                LOWER(b.bed_number) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(b.bed_type) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(r.room_number) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(w.name) LIKE LOWER(CONCAT('%', :search, '%')))
            AND (:branchId IS NULL OR b.branch_id = :branchId)
            """, countQuery = """
            SELECT COUNT(*)
            FROM beds b
            JOIN rooms r ON b.room_id = r.id
            JOIN wards w ON r.ward_id = w.id
            WHERE (:search IS NULL OR
                LOWER(b.bed_number) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(b.bed_type) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(r.room_number) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(w.name) LIKE LOWER(CONCAT('%', :search, '%')))
            AND (:branchId IS NULL OR b.branch_id = :branchId)
            """, nativeQuery = true)
    Page<Map<String, Object>> getBedsReport(@Param("search") String search, @Param("branchId") Long branchId,
            Pageable pageable);

    @Query("SELECT b FROM Bed b WHERE b.room.id = :roomId ORDER BY b.isOccupied ASC, b.id ASC")
    List<Bed> findByRoomIdOrderByIsOccupiedAsc(@Param("roomId") Long roomId);
    long countByRoomId(Long roomId);
}