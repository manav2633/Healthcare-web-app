package org.unidoc.emr.controllers;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.unidoc.emr.models.Room;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.request.LongId;
import org.unidoc.emr.payloads.request.OmniReport;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.RoomRepository;
import org.unidoc.emr.repositories.WardRepository;
import org.unidoc.emr.utils.Json;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/ipd/rooms")
public class RoomController {

    @Autowired
    private RoomRepository roomRepo;

    @Autowired
    private WardRepository wardRepo;

    public record RoomPayload(
            Long id,
            String roomNumber,
            Long wardId,
            String roomType,
            Integer totalBeds,
            Boolean isActive) {
    }

    @PostMapping("/save")
    public EncryptedResponse saveRoom(@RequestBody EncryptedRequest req, HttpServletRequest request) throws Exception {
        RoomPayload body = Json.deserialize(RoomPayload.class, req.data());
        var user = (org.unidoc.emr.models.User) request.getAttribute("user");

        Room room;
        if (body.id() != null) {
            room = roomRepo.findById(body.id())
                    .orElseThrow(() -> new RuntimeException("Room not found with id: " + body.id()));
        } else {
            room = new Room();
            // Set branchId only on new room creation
            if (user != null && user.getBranch() != null) {
                room.setBranchId(user.getBranch().getId());
            }
        }

        var ward = wardRepo.findById(body.wardId())
                .orElseThrow(() -> new RuntimeException("Ward not found with id: " + body.wardId()));

        room.setRoomNumber(body.roomNumber());
        room.setWard(ward);
        room.setRoomType(body.roomType());
        room.setCapacity(body.totalBeds());
        room.setIsActive(body.isActive());

        room = roomRepo.save(room);
        return new EncryptedResponse(Map.of("success", true, "room", room));
    }

    @Transactional
    @PostMapping("/delete")
    public EncryptedResponse deleteRoom(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        roomRepo.deleteById(body.id());
        return new EncryptedResponse("Room deleted successfully");
    }

    @PostMapping("/list")
    public EncryptedResponse getRooms(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        var body = Json.deserialize(OmniReport.class, req.data());
        var pageable = body.pageable();
        var search = body.search();
        var user = (org.unidoc.emr.models.User) request.getAttribute("user");

        Long branchId = null;
        if (user != null && user.getBranch() != null) {
            branchId = user.getBranch().getId();
        }

        var result = roomRepo.getRoomsReport(search, branchId, pageable);
        return new EncryptedResponse(result);
    }

    @PostMapping("/view")
    public EncryptedResponse viewRoom(@RequestBody EncryptedRequest req, HttpServletRequest request) throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        var room = roomRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("Room not found with id: " + body.id()));
        return new EncryptedResponse(room);
    }
}