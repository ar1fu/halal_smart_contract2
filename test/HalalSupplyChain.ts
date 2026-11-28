
import { expect } from "chai";
import { describe, it } from "mocha";
import hre from "hardhat";

const { ethers } = await hre.network.create();

describe("HalalSupplyChain", function () {

    async function deployContract() {

        const [admin, producer, authority, distributor, retailer, outsider] =
            await ethers.getSigners();

        const contract = await ethers.deployContract("HalalSupplyChain");
        await contract.waitForDeployment();

        return {
            contract,
            admin,
            producer,
            authority,
            distributor,
            retailer,
            outsider
        };
    }

    async function prepareCertifiedBatch() {
        const {
            contract,
            admin,
            producer,
            authority,
            distributor,
            retailer,
            outsider
        } = await deployContract();

        await contract.addParticipant(producer.address, 2);
        await contract.addParticipant(authority.address, 3);
        await contract.addParticipant(distributor.address, 4);
        await contract.addParticipant(retailer.address, 5);

        await contract.connect(producer).registerBatch(
            "KC-MY-TRANSFER",
            "Frozen King Crab",
            "Malaysia",
            "Port Klang"
        );

        const expiryDate = BigInt(
            Math.floor(Date.now() / 1000) + 86400 * 365
        );

        await contract.connect(authority).certifyBatch(
            "KC-MY-TRANSFER",
            "JAKIM-KC-TRANSFER",
            expiryDate,
            "Malaysia"
        );

        return {
            contract,
            admin,
            producer,
            authority,
            distributor,
            retailer,
            outsider
        };
    }

    async function prepareInTransitBatch() {
    const { contract, producer, distributor, retailer, authority, admin, outsider } =
        await prepareCertifiedBatch();

    await contract.connect(producer).initiateTransfer(
        "KC-MY-TRANSFER",
        distributor.address
    );

    await contract.connect(distributor).acceptTransfer("KC-MY-TRANSFER");

    return {
        contract,
        admin,
        producer,
        authority,
        distributor,
        retailer,
        outsider
    };
}

        it("Should allow Distributor to transfer batch to Retailer", async function () {
    const { contract, producer, distributor, retailer } =
        await prepareCertifiedBatch();

    // Producer transfers the batch to Distributor
    await contract.connect(producer).initiateTransfer(
        "KC-MY-TRANSFER",
        distributor.address
    );

    await contract.connect(distributor).acceptTransfer("KC-MY-TRANSFER");

    // Distributor transfers the batch to Retailer
    await contract.connect(distributor).initiateTransfer(
        "KC-MY-TRANSFER",
        retailer.address
    );

    // Retailer accepts the transfer
    await contract.connect(retailer).acceptTransfer("KC-MY-TRANSFER");

    const batch = await contract.getBatch("KC-MY-TRANSFER");

    expect(batch.currentOwner).to.equal(retailer.address);
    expect(batch.pendingRecipient).to.equal(
        "0x0000000000000000000000000000000000000000"
    );
    expect(batch.status).to.equal(3); // AtRetailer
    expect(batch.transferStatus).to.equal(2); // Completed
});



    it("Should assign the deployer as Admin", async function () {
        const { contract, admin } = await deployContract();

        expect(await contract.roles(admin.address)).to.equal(1n);
        expect(await contract.admin()).to.equal(admin.address);
    });

    it("Should allow Admin to assign participant roles", async function () {
        const {
            contract,
            producer,
            authority,
            distributor,
            retailer
        } = await deployContract();

        await contract.addParticipant(producer.address, 2);
        await contract.addParticipant(authority.address, 3);
        await contract.addParticipant(distributor.address, 4);
        await contract.addParticipant(retailer.address, 5);

        expect(await contract.roles(producer.address)).to.equal(2n);
        expect(await contract.roles(authority.address)).to.equal(3n);
        expect(await contract.roles(distributor.address)).to.equal(4n);
        expect(await contract.roles(retailer.address)).to.equal(5n);
    });

    it("Should prevent non-admin from assigning participant roles", async function () {
        const { contract, producer, outsider } = await deployContract();

        await expect(
            contract.connect(producer).addParticipant(outsider.address, 2)
        ).to.be.revertedWith("Only admin can perform this action");
    });


    it("Should allow Producer to register a batch", async function () {
        const { contract, admin, producer } = await deployContract();

        await contract.addParticipant(producer.address, 2);

        await contract.connect(producer).registerBatch(
            "KC-MY-001",
            "Frozen King Crab",
            "Malaysia",
            "Port Klang"
        );

        const batch = await contract.getBatch("KC-MY-001");

        expect(batch.batchId).to.equal("KC-MY-001");
        expect(batch.productName).to.equal("Frozen King Crab");
        expect(batch.origin).to.equal("Malaysia");
        expect(batch.producer).to.equal(producer.address);
        expect(batch.currentOwner).to.equal(producer.address);
        expect(batch.status).to.equal(0n);
    });

    it("Should prevent non-producer from registering a batch", async function () {
        const { contract, outsider } = await deployContract();

        await expect(
            contract.connect(outsider).registerBatch(
                "KC-MY-002",
                "Frozen King Crab",
                "Malaysia",
                "Port Klang"
            )
        ).to.be.revertedWith("Only producer can register");
    });

    it("Should reject duplicate batch IDs", async function () {
        const { contract, admin, producer } = await deployContract();

        await contract.addParticipant(producer.address, 2);

        await contract.connect(producer).registerBatch(
            "KC-MY-001",
            "Frozen King Crab",
            "Malaysia",
            "Port Klang"
        );

        await expect(
            contract.connect(producer).registerBatch(
                "KC-MY-001",
                "Frozen King Crab",
                "Malaysia",
                "Port Klang"
            )
        ).to.be.revertedWith("Batch ID already exists");
    });


    it("Should allow Halal Authority to certify a batch", async function () {
        const { contract, producer, authority } = await deployContract();

        await contract.addParticipant(producer.address, 2);
        await contract.addParticipant(authority.address, 3);

        await contract.connect(producer).registerBatch(
            "KC-MY-001",
            "Frozen King Crab",
            "Malaysia",
            "Port Klang"
        );

        const expiryDate = BigInt(Math.floor(Date.now() / 1000) + 86400 * 365);

        await contract.connect(authority).certifyBatch(
            "KC-MY-001",
            "JAKIM-KC-001",
            expiryDate,
            "Malaysia"
        );

        const certification = await contract.getCertification("KC-MY-001");
        const batch = await contract.getBatch("KC-MY-001");

        expect(certification.certificateId).to.equal("JAKIM-KC-001");
        expect(certification.authority).to.equal(authority.address);
        expect(certification.isValid).to.equal(true);
        expect(batch.status).to.equal(1n);
    });

    it("Should prevent Producer from certifying a batch", async function () {
        const { contract, producer } = await deployContract();

        await contract.addParticipant(producer.address, 2);

        await contract.connect(producer).registerBatch(
            "KC-MY-002",
            "Frozen King Crab",
            "Malaysia",
            "Port Klang"
        );

        const expiryDate = BigInt(Math.floor(Date.now() / 1000) + 86400 * 365);

        await expect(
            contract.connect(producer).certifyBatch(
                "KC-MY-002",
                "JAKIM-KC-002",
                expiryDate,
                "Malaysia"
            )
        ).to.be.revertedWith("Only halal authority");
    });

    it("Should reject a second certification for the same batch", async function () {
        const { contract, producer, authority } = await deployContract();

        await contract.addParticipant(producer.address, 2);
        await contract.addParticipant(authority.address, 3);

        await contract.connect(producer).registerBatch(
            "KC-MY-003",
            "Frozen King Crab",
            "Malaysia",
            "Port Klang"
        );

        const expiryDate = BigInt(Math.floor(Date.now() / 1000) + 86400 * 365);

        await contract.connect(authority).certifyBatch(
            "KC-MY-003",
            "JAKIM-KC-003",
            expiryDate,
            "Malaysia"
        );

        await expect(
            contract.connect(authority).certifyBatch(
                "KC-MY-003",
                "JAKIM-KC-004",
                expiryDate,
                "Malaysia"
            )
        ).to.be.revertedWith("Batch already has a certificate");
    });

    it("Should reject an expired certificate", async function () {
        const { contract, producer, authority } = await deployContract();

        await contract.addParticipant(producer.address, 2);
        await contract.addParticipant(authority.address, 3);

        await contract.connect(producer).registerBatch(
            "KC-MY-004",
            "Frozen King Crab",
            "Malaysia",
            "Port Klang"
        );

        const expiredDate = BigInt(Math.floor(Date.now() / 1000) - 86400);

        await expect(
            contract.connect(authority).certifyBatch(
                "KC-MY-004",
                "JAKIM-KC-005",
                expiredDate,
                "Malaysia"
            )
        ).to.be.revertedWith("Expiry must be in the future");
    });

    
it("Should allow Producer to initiate transfer to Distributor", async function () {
    const { contract, producer, distributor } =
        await prepareCertifiedBatch();

    await contract.connect(producer).initiateTransfer(
        "KC-MY-TRANSFER",
        distributor.address
    );

    const batch = await contract.getBatch("KC-MY-TRANSFER");

    // Ownership should not change before acceptance
    expect(batch.currentOwner).to.equal(producer.address);

    // Distributor should be the pending recipient
    expect(batch.pendingRecipient).to.equal(distributor.address);

    // Transfer status should be Pending (1)
    expect(batch.transferStatus).to.equal(1n);
});

it("Should prevent non-owner from initiating a transfer", async function () {
    const { contract, outsider, retailer } =
        await prepareCertifiedBatch();

    await expect(
        contract.connect(outsider).initiateTransfer(
            "KC-MY-TRANSFER",
            retailer.address
        )
    ).to.be.revertedWith("Not current owner");
});

it("Should prevent unauthorized users from accepting a transfer", async function () {
    const { contract, producer, distributor, outsider } =
        await prepareCertifiedBatch();

    await contract.connect(producer).initiateTransfer(
        "KC-MY-TRANSFER",
        distributor.address
    );

    await expect(
        contract.connect(outsider).acceptTransfer("KC-MY-TRANSFER")
    ).to.be.revertedWith("Not the intended recipient");
});

it("Should allow Distributor to accept transfer and become owner", async function () {
    const { contract, producer, distributor } =
        await prepareCertifiedBatch();

    await contract.connect(producer).initiateTransfer(
        "KC-MY-TRANSFER",
        distributor.address
    );

    await contract.connect(distributor).acceptTransfer(
        "KC-MY-TRANSFER"
    );

    const batch = await contract.getBatch("KC-MY-TRANSFER");

    expect(batch.currentOwner).to.equal(distributor.address);
    expect(batch.pendingRecipient).to.equal(ethers.ZeroAddress);

    // Product status should now be InTransit (2)
    expect(batch.status).to.equal(2n);

    // Transfer status should be Completed (2)
    expect(batch.transferStatus).to.equal(2n);
});

it("Should allow current owner to update tracking information", async function () {
    const { contract, distributor } = await prepareInTransitBatch();

    await contract.connect(distributor).updateStatus(
        "KC-MY-TRANSFER",
        "Kuala Lumpur Distribution Centre",
        "Batch received and stored"
    );

    const history = await contract.getTrackingHistory("KC-MY-TRANSFER");
    const latestRecord = history[history.length - 1];

    expect(latestRecord.location).to.equal(
        "Kuala Lumpur Distribution Centre"
    );
    expect(latestRecord.remarks).to.equal(
        "Batch received and stored"
    );
});

it("Should prevent non-owner from updating tracking information", async function () {
    const { contract, outsider } = await prepareInTransitBatch();

    await expect(
        contract.connect(outsider).updateStatus(
            "KC-MY-TRANSFER",
            "Kuala Lumpur",
            "Unauthorized update"
        )
    ).to.revert(ethers);
});

it("Should reject tracking updates with an empty location", async function () {
    const { contract, distributor } = await prepareInTransitBatch();

    await expect(
        contract.connect(distributor).updateStatus(
            "KC-MY-TRANSFER",
            "",
            "Missing location"
        )
    ).to.revert(ethers);
});

it("Should retrieve batch information", async function () {
    const { contract, producer } = await prepareCertifiedBatch();

    const batch = await contract.getBatch("KC-MY-TRANSFER");

    expect(batch.batchId).to.equal("KC-MY-TRANSFER");
    expect(batch.productName).to.equal("Frozen King Crab");
    expect(batch.origin).to.equal("Malaysia");
    expect(batch.producer).to.equal(producer.address);
    expect(batch.currentOwner).to.equal(producer.address);
    expect(batch.exists).to.equal(true);
});

it("Should retrieve halal certification details", async function () {
    const { contract, authority } = await prepareCertifiedBatch();

    const certification = await contract.getCertification("KC-MY-TRANSFER");

    expect(certification.certificateId).to.equal("JAKIM-KC-TRANSFER");
    expect(certification.authority).to.equal(authority.address);
    expect(certification.isValid).to.equal(true);
});

it("Should retrieve batch tracking history", async function () {
    const { contract } = await prepareCertifiedBatch();

    const history = await contract.getTrackingHistory("KC-MY-TRANSFER");

    expect(history.length).to.equal(2);

    expect(history[0].location).to.equal("Port Klang");
    expect(history[0].remarks).to.equal("Batch registered");

    expect(history[1].location).to.equal("Malaysia");
    expect(history[1].remarks).to.equal("Batch certified");
});

it("Should reject retrieving a nonexistent batch", async function () {
    const { contract } = await deployContract();

    await expect(
        contract.getBatch("INVALID-BATCH")
    ).to.revert(ethers);
});

it("Should reject retrieving certification for a nonexistent batch", async function () {
    const { contract } = await deployContract();

    await expect(
        contract.getCertification("INVALID-BATCH")
    ).to.revert(ethers);
});

it("Should reject retrieving tracking history for a nonexistent batch", async function () {
    const { contract } = await deployContract();

    await expect(
        contract.getTrackingHistory("INVALID-BATCH")
    ).to.revert(ethers);
});

it("Should complete the full halal supply chain lifecycle", async function () {
    const { contract, producer, distributor, retailer } =
        await prepareCertifiedBatch();

    // Step 1: Producer transfers batch to Distributor
    await contract.connect(producer).initiateTransfer(
        "KC-MY-TRANSFER",
        distributor.address
    );

    // Step 2: Distributor accepts ownership
    await contract.connect(distributor).acceptTransfer(
        "KC-MY-TRANSFER"
    );

    // Step 3: Distributor updates tracking information
    await contract.connect(distributor).updateStatus(
        "KC-MY-TRANSFER",
        "Kuala Lumpur Distribution Centre",
        "Batch received by distributor"
    );

    // Step 4: Distributor transfers batch to Retailer
    await contract.connect(distributor).initiateTransfer(
        "KC-MY-TRANSFER",
        retailer.address
    );

    // Step 5: Retailer accepts ownership
    await contract.connect(retailer).acceptTransfer(
        "KC-MY-TRANSFER"
    );

    // Step 6: Verify final batch information
    const batch = await contract.getBatch("KC-MY-TRANSFER");

    expect(batch.currentOwner).to.equal(retailer.address);
    expect(batch.status).to.equal(3); // AtRetailer
    expect(batch.transferStatus).to.equal(2); // Completed

    // Step 7: Verify certification
    const certification = await contract.getCertification(
        "KC-MY-TRANSFER"
    );

    expect(certification.certificateId).to.equal(
        "JAKIM-KC-TRANSFER"
    );

    // Step 8: Verify tracking history
    const history = await contract.getTrackingHistory(
        "KC-MY-TRANSFER"
    );

    expect(history.length).to.equal(5);
    expect(history[0].remarks).to.equal("Batch registered");
    expect(history[1].remarks).to.equal("Batch certified");
    expect(history[3].location).to.equal(
        "Kuala Lumpur Distribution Centre"
    );
});

it("Should return false when an issued certificate has expired", async function () {
    const { contract, producer, authority } =
        await deployContract();

    await contract.addParticipant(producer.address, 2);
    await contract.addParticipant(authority.address, 3);

    await contract.connect(producer).registerBatch(
        "KC-EXPIRY-TEST",
        "Frozen King Crab",
        "Malaysia",
        "Port Klang"
    );

    // Get the latest blockchain timestamp
    const latestBlock = await ethers.provider.getBlock("latest");

    // Certificate expires one hour after the current block
    const expiryDate = BigInt(latestBlock!.timestamp + 3600);

    await contract.connect(authority).certifyBatch(
        "KC-EXPIRY-TEST",
        "JAKIM-EXPIRY-TEST",
        expiryDate,
        "Malaysia"
    );

    // Advance blockchain time beyond certificate expiry
    await ethers.provider.send("evm_increaseTime", [3601]);
    await ethers.provider.send("evm_mine", []);

    // Retrieve certification after expiry
    const certification = await contract.getCertification(
        "KC-EXPIRY-TEST"
    );

    expect(certification.isValid).to.equal(false);
});

it("Should reject batch registration with an empty location", async function () {
    const { contract, producer } = await deployContract();

    await contract.addParticipant(producer.address, 2);

    await expect(
        contract.connect(producer).registerBatch(
            "KC-EMPTY-LOCATION",
            "Frozen King Crab",
            "Malaysia",
            ""
        )
    ).to.revert(ethers);
});

it("Should reject certification with an empty location", async function () {
    const { contract, producer, authority } =
        await deployContract();

    await contract.addParticipant(producer.address, 2);
    await contract.addParticipant(authority.address, 3);

    await contract.connect(producer).registerBatch(
        "KC-EMPTY-CERT-LOCATION",
        "Frozen King Crab",
        "Malaysia",
        "Port Klang"
    );

    const expiryDate = BigInt(
        Math.floor(Date.now() / 1000) + 86400
    );

    await expect(
        contract.connect(authority).certifyBatch(
            "KC-EMPTY-CERT-LOCATION",
            "JAKIM-EMPTY-LOCATION",
            expiryDate,
            ""
        )
    ).to.revert(ethers);
});

});

