package org.unidoc.emr.controllers;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.unidoc.emr.models.Bed;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.request.LongId;
import org.unidoc.emr.payloads.request.OmniReport;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.BedRepository;
import org.unidoc.emr.repositories.RoomRepository;
import org.unidoc.emr.utils.Json;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/ipd/beds")
public class BedController {

    @Autowired
    private BedRepository bedRepo;

    @Autowired
    private RoomRepository roomRepo;

    public record BedPayload(
            Long id,
            String bedNumber,
            Long roomId,
            String bedType,
            Boolean isActive) {
    }

    @PostMapping("/save")
    public EncryptedResponse saveBed(@RequestBody EncryptedRequest req, HttpServletRequest request) throws Exception {
        BedPayload body = Json.deserialize(BedPayload.class, req.data());
        var user = (org.unidoc.emr.models.User) request.getAttribute("user");

        // Fetch room early to validate capacity
        var room = roomRepo.findById(body.roomId())
                .orElseThrow(() -> new RuntimeException("Room not found with id: " + body.roomId()));

        // Count current beds in this room
        long currentBedCount = bedRepo.countByRoomId(room.getId());
        if (body.id() == null && currentBedCount >= room.getCapacity()) {
            throw new RuntimeException(
                    "Cannot add more beds. Room capacity (" + room.getCapacity() + ") already reached.");
        }

        Bed bed;
        if (body.id() != null) {
            bed = bedRepo.findById(body.id())
                    .orElseThrow(() -> new RuntimeException("Bed not found with id: " + body.id()));
        } else {
            bed = new Bed();
            if (user != null && user.getBranch() != null) {
                bed.setBranchId(user.getBranch().getId());
            }
        }

        bed.setBedNumber(body.bedNumber());
        bed.setRoom(room);
        bed.setIsOccupied(false);
        bed.setBedType(body.bedType());
        bed.setIsActive(body.isActive());
        bed = bedRepo.save(bed);
        return new EncryptedResponse(Map.of("success", true, "bed", bed));
    }

    @Transactional
    @PostMapping("/delete")
    public EncryptedResponse deleteBed(@RequestBody EncryptedRequest req, HttpServletRequest request) throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        bedRepo.deleteById(body.id());
        return new EncryptedResponse("Bed deleted successfully");
    }

    @PostMapping("/list")
    public EncryptedResponse getBeds(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        var body = Json.deserialize(OmniReport.class, req.data());
        var pageable = body.pageable();
        var search = body.search();
        var user = (org.unidoc.emr.models.User) request.getAttribute("user");

        Long branchId = null;
        if (user != null && user.getBranch() != null) {
            branchId = user.getBranch().getId();
        }

        var result = bedRepo.getBedsReport(search, branchId, pageable);
        return new EncryptedResponse(result);
    }

    @PostMapping("/view")
    public EncryptedResponse viewBed(@RequestBody EncryptedRequest req, HttpServletRequest request) throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        var bed = bedRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("Bed not found with id: " + body.id()));
        return new EncryptedResponse(bed);
    }
}