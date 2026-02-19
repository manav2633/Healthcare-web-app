package org.unidoc.emr.repositories;

import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.unidoc.emr.models.Room;

public interface RoomRepository extends JpaRepository<Room, Long> {
    @Query("""
                SELECT
                    r.id as id,
                    r.roomNumber as roomNumber,
                    r.roomType as roomType,
                    r.capacity as totalBeds,
                    COUNT(b) as occupiedBeds,
                    CASE
                        WHEN COUNT(b) >= r.capacity THEN true
                        ELSE false
                    END as isAllOccupied
                FROM Room r
                LEFT JOIN Bed b ON b.room.id = r.id AND b.isOccupied = true
                WHERE r.ward.id = :wardId AND r.isActive = true
                GROUP BY r.id, r.roomNumber, r.roomType, r.capacity
            """)
    List<Map<String, Object>> findRoomsByWardId(Long wardId);

    @Query("""
                SELECT
                    r.id as id,
                    r.roomNumber as roomNumber,
                    r.roomType as roomType,
                    r.capacity as totalBeds,
                    (r.capacity - COUNT(b)) as availableBeds
                FROM Room r
                LEFT JOIN Bed b ON b.room.id = r.id AND b.isOccupied = true
                WHERE r.isActive = true
                AND (LOWER(r.roomNumber) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(r.roomType) LIKE LOWER(CONCAT('%', :keyword, '%')))
                GROUP BY r.id, r.roomNumber, r.roomType, r.capacity
                HAVING (r.capacity - COUNT(b)) > 0
            """)
    List<Map<String, Object>> findAvailableByKeyword(String keyword);

    @Query(value = """
            SELECT r.id, r.room_number as roomNumber, r.room_type as roomType,
                   r.capacity as totalBeds, r.is_active as isActive,
                   w.id as wardId, w.name as wardName, w.ward_type as wardType
            FROM rooms r
            JOIN wards w ON r.ward_id = w.id
            WHERE (:search IS NULL OR
                LOWER(r.room_number) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(r.room_type) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(w.name) LIKE LOWER(CONCAT('%', :search, '%')))
            AND (:branchId IS NULL OR r.branch_id = :branchId)
            """, countQuery = """
            SELECT COUNT(*)
            FROM rooms r
            JOIN wards w ON r.ward_id = w.id
            WHERE (:search IS NULL OR
                LOWER(r.room_number) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(r.room_type) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(w.name) LIKE LOWER(CONCAT('%', :search, '%')))
            AND (:branchId IS NULL OR r.branch_id = :branchId)
            """, nativeQuery = true)
    Page<Map<String, Object>> getRoomsReport(@Param("search") String search, @Param("branchId") Long branchId,
            Pageable pageable);
}