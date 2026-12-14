
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract HalalSupplyChain {

    // ==========================================
    // 1. ENUMS
    // ==========================================

    enum Role {
        None,
        Admin,
        Producer,
        HalalAuthority,
        Distributor,
        Retailer
    }

    enum ProductStatus {
        Created,
        Certified,
        InTransit,
        AtRetailer
    }

    enum TransferStatus {
        None,
        Pending,
        Completed
    }


    // ==========================================
    // 2. STRUCTS
    // ==========================================

    struct ProductBatch {
        string batchId;
        string productName;
        string origin;
        address producer;
        address currentOwner;
        address pendingRecipient;
        ProductStatus status;
        TransferStatus transferStatus;
        bool exists;
    }

    struct HalalCertification {
        string certificateId;
        address authority;
        uint256 issueDate;
        uint256 expiryDate;
        bool isValid;
    }

    struct TrackingRecord {
        address participant;
        string location;
        ProductStatus status;
        uint256 timestamp;
        string remarks;
    }


    // ==========================================
    // 3. STATE VARIABLES
    // ==========================================

    address public admin;

    mapping(address => Role) public roles;

    mapping(string => ProductBatch) public batches;

    mapping(string => HalalCertification) private certifications;

    mapping(string => TrackingRecord[]) private trackingHistory;

    event ParticipantRoleUpdated(address indexed participant, Role role);

    event BatchCreated(
    string indexed batchId,
    address indexed producer,
    uint256 timestamp
    );

    event BatchCertified(
        string indexed batchId,
        address indexed authority,
        string certificateId,
        uint256 timestamp
    );

    event TransferInitiated(
        string indexed batchId,
        address indexed from,
        address indexed to,
        uint256 timestamp
    );

    event BatchTransferred(
        string indexed batchId,
        address indexed from,
        address indexed to,
        uint256 timestamp
    );

    event TrackingUpdated(
        string indexed batchId,
        address indexed participant,
        string location,
        uint256 timestamp
    );

    constructor() {
        admin = msg.sender;
        roles[msg.sender] = Role.Admin;
    }

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can perform this action");
        _;
    }

    function addParticipant(address participant, Role role) external onlyAdmin {
        require(participant != address(0), "Invalid participant address");
        require(
            role == Role.Producer ||
            role == Role.HalalAuthority ||
            role == Role.Distributor ||
            role == Role.Retailer,
            "Invalid participant role"
        );

        roles[participant] = role;
        emit ParticipantRoleUpdated(participant, role);
    }

    function registerBatch(
        string calldata batchId,
        string calldata productName,
        string calldata origin,
        string calldata location
    ) external {
        require(roles[msg.sender] == Role.Producer, "Only producer can register");
        require(bytes(batchId).length > 0, "Batch ID cannot be empty");
        require(bytes(productName).length > 0, "Product name cannot be empty");
        require(bytes(origin).length > 0, "Origin cannot be empty");
        require(!batches[batchId].exists, "Batch ID already exists");
        require(bytes(location).length > 0, "Location cannot be empty");

        batches[batchId] = ProductBatch({
            batchId: batchId,
            productName: productName,
            origin: origin,
            producer: msg.sender,
            currentOwner: msg.sender,
            pendingRecipient: address(0),
            status: ProductStatus.Created,
            transferStatus: TransferStatus.None,
            exists: true
        });

        trackingHistory[batchId].push(
            TrackingRecord({
                participant: msg.sender,
                location: location,
                status: ProductStatus.Created,
                timestamp: block.timestamp,
                remarks: "Batch registered"
            })
        );

        emit BatchCreated(batchId, msg.sender, block.timestamp);
    }

    function certifyBatch(
        string calldata batchId,
        string calldata certificateId,
        uint256 expiryDate,
        string calldata location
    ) external {
        require(
            roles[msg.sender] == Role.HalalAuthority,
            "Only halal authority"
        );

        require(batches[batchId].exists, "Batch does not exist");

        require(
            bytes(certificateId).length > 0,
            "Certificate ID cannot be empty"
        );

        require(
            bytes(certifications[batchId].certificateId).length == 0,
            "Batch already has a certificate"
        );

        require(
            batches[batchId].status == ProductStatus.Created,
            "Batch must be newly registered"
        );

        require(
            expiryDate > block.timestamp,
            "Expiry must be in the future"
        );

        require(bytes(location).length > 0, "Location cannot be empty");

        certifications[batchId] = HalalCertification({
            certificateId: certificateId,
            authority: msg.sender,
            issueDate: block.timestamp,
            expiryDate: expiryDate,
            isValid: true
        });

        batches[batchId].status = ProductStatus.Certified;

        trackingHistory[batchId].push(
            TrackingRecord({
                participant: msg.sender,
                location: location,
                status: ProductStatus.Certified,
                timestamp: block.timestamp,
                remarks: "Batch certified"
            })
        );

        emit BatchCertified(
            batchId,
            msg.sender,
            certificateId,
            block.timestamp
        );
    }

    function initiateTransfer(
        string calldata batchId,
        address recipient
    ) external {
        ProductBatch storage batch = batches[batchId];

        require(batch.exists, "Batch does not exist");
        require(msg.sender == batch.currentOwner, "Not current owner");
        require(batch.pendingRecipient == address(0), "Transfer already pending");
        require(recipient != address(0), "Invalid recipient");
        require(recipient != msg.sender, "Cannot transfer to yourself");

        Role recipientRole = roles[recipient];

        if (batch.status == ProductStatus.Certified) {
            require(
                recipientRole == Role.Distributor,
                "Recipient must be distributor"
            );
        } else if (batch.status == ProductStatus.InTransit) {
            require(
                recipientRole == Role.Retailer,
                "Recipient must be retailer"
            );
        } else {
            revert("Batch is not ready for transfer");
        }

        batch.pendingRecipient = recipient;
        batch.transferStatus = TransferStatus.Pending;

        emit TransferInitiated(
            batchId,
            msg.sender,
            recipient,
            block.timestamp
        );
    }

    function acceptTransfer(string calldata batchId) external {
        ProductBatch storage batch = batches[batchId];

        require(batch.exists, "Batch does not exist");
        require(
            batch.pendingRecipient == msg.sender,
            "Not the intended recipient"
        );

        address previousOwner = batch.currentOwner;

        batch.currentOwner = msg.sender;
        batch.pendingRecipient = address(0);
        batch.transferStatus = TransferStatus.Completed;

        if (roles[msg.sender] == Role.Distributor) {
            batch.status = ProductStatus.InTransit;
        } else if (roles[msg.sender] == Role.Retailer) {
            batch.status = ProductStatus.AtRetailer;
        } else {
            revert("Invalid recipient role");
        }

        trackingHistory[batchId].push(
            TrackingRecord({
                participant: msg.sender,
                location: "Not specified",
                status: batch.status,
                timestamp: block.timestamp,
                remarks: "Transfer accepted"
            })
        );

        emit BatchTransferred(
            batchId,
            previousOwner,
            msg.sender,
            block.timestamp
        );
    }

    function updateStatus(
        string calldata batchId,
        string calldata location,
        string calldata remarks
    ) external {
        ProductBatch storage batch = batches[batchId];

        require(batch.exists, "Batch does not exist");
        require(msg.sender == batch.currentOwner, "Not current owner");
        require(
            batch.status == ProductStatus.InTransit ||
            batch.status == ProductStatus.AtRetailer,
            "Invalid batch status"
        );
        require(bytes(location).length > 0, "Location cannot be empty");

        trackingHistory[batchId].push(
            TrackingRecord({
                participant: msg.sender,
                location: location,
                status: batch.status,
                timestamp: block.timestamp,
                remarks: remarks
            })
        );

        emit TrackingUpdated(
            batchId,
            msg.sender,
            location,
            block.timestamp
        );
    }

    function getBatch(
        string calldata batchId
    ) external view returns (ProductBatch memory) {
        require(batches[batchId].exists, "Batch does not exist");

        return batches[batchId];
    }

    function getCertification(
        string calldata batchId
    ) external view returns (HalalCertification memory) {
        require(batches[batchId].exists, "Batch does not exist");

        require(
            bytes(certifications[batchId].certificateId).length > 0,
            "Certification not found"
        );

        HalalCertification memory certification = certifications[batchId];

        certification.isValid =
            certification.isValid &&
            block.timestamp < certification.expiryDate;

        return certification;
    }

    function getTrackingHistory(
        string calldata batchId
    ) external view returns (TrackingRecord[] memory) {
        require(batches[batchId].exists, "Batch does not exist");

        return trackingHistory[batchId];
    }

}


