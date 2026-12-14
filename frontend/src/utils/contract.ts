import {
  BrowserProvider,
  JsonRpcProvider,
  Contract,
  Interface,
} from "ethers";

import HalalSupplyChainArtifact from "../contracts/HalalSupplyChain.json";

// Deployed contract address on Ethereum Sepolia
export const CONTRACT_ADDRESS =
  "0x0BeA6398fdd2E8Dc29103a40FfA2b1D0050E2dA0";

const CONTRACT_ABI = HalalSupplyChainArtifact.abi;

// Public read-only connection (no MetaMask required)
export async function getContract() {
  const provider = new JsonRpcProvider(
    "https://ethereum-sepolia-rpc.publicnode.com"
  );

  return new Contract(
    CONTRACT_ADDRESS,
    CONTRACT_ABI,
    provider
  );
}

// Wallet connection for transactions
export async function getContractWithSigner() {
  if (!window.ethereum) {
    throw new Error("MetaMask is not installed.");
  }

  const provider = new BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();

  return new Contract(
    CONTRACT_ADDRESS,
    CONTRACT_ABI,
    signer
  );
}

export async function getAdminAddress() {
  const contract = await getContract();
  return await contract.admin();
}

export async function getParticipantRole(address: string) {
  const contract = await getContract();
  const role = await contract.roles(address);

  return Number(role);
}

export async function getBatchDetails(batchId: string) {
  const contract = await getContract();
  return await contract.getBatch(batchId);
}

export async function getTrackingHistory(batchId: string) {
  const contract = await getContract();
  return await contract.getTrackingHistory(batchId);
}

export async function getCertificationDetails(batchId: string) {
  const contract = await getContract();
  return await contract.getCertification(batchId);
}

// Retrieve dashboard statistics from blockchain events
export async function getDashboardStats() {
  const contract = await getContract();

  // Block where our smart contract was deployed
  const deploymentBlock = 12326437;

  const [
    batchCreatedEvents,
    batchCertifiedEvents,
    transferInitiatedEvents,
    batchTransferredEvents,
  ] = await Promise.all([
    contract.queryFilter(
      contract.filters.BatchCreated(),
      deploymentBlock,
      "latest"
    ),

    contract.queryFilter(
      contract.filters.BatchCertified(),
      deploymentBlock,
      "latest"
    ),

    contract.queryFilter(
      contract.filters.TransferInitiated(),
      deploymentBlock,
      "latest"
    ),

    contract.queryFilter(
      contract.filters.BatchTransferred(),
      deploymentBlock,
      "latest"
    ),
  ]);

  return {
    totalBatches: batchCreatedEvents.length,

    certifiedBatches: batchCertifiedEvents.length,

    pendingTransfers:
      transferInitiatedEvents.length -
      batchTransferredEvents.length,
  };
}

// Recover original batch ID from transaction input
async function getBatchId(
  event: any,
  contract: Contract,
  provider: JsonRpcProvider
) {
    const tx = await provider.getTransaction(
      event.transactionHash
    );

    if (!tx) {
      console.warn("Transaction not found:", event.transactionHash);
      return "Unknown";
    }

    // First, try decoding a normal direct contract call
    let parsed = contract.interface.parseTransaction({
      data: tx.data,
      value: tx.value,
    });

    if (!parsed && tx.data.startsWith("0xcef6d209")) {
      const delegationInterface = new Interface([
        "function redeemDelegations(bytes[] permissionContexts, bytes32[] modes, bytes[] executionCallDatas)",
      ]);

      const delegation = delegationInterface.parseTransaction({
        data: tx.data,
        value: tx.value,
      });

      
      const modes = delegation?.args[1] as string[];
      const executionCallDatas = delegation?.args[2] as string[];

      for (let i = 0; i < executionCallDatas.length; i++) {
        const execution = executionCallDatas[i];
        const mode = modes[i];

        // Check whether this is a single execution.
        const callType = mode.slice(2, 4);

        if (callType !== "00") {
          console.log("Unsupported execution mode:", mode);
          continue;
        }

        // Decode ERC-7579 single execution.
        const target = "0x" + execution.slice(2, 42);
        const value = BigInt("0x" + execution.slice(42, 106));
        const innerCallData = "0x" + execution.slice(106);

        if (target.toLowerCase() === CONTRACT_ADDRESS.toLowerCase()) {
          const decodedCall = contract.interface.parseTransaction({
            data: innerCallData,
            value,
          });

          // Return the Batch ID if decoding was successful
          if (decodedCall) {
            return decodedCall.args[0].toString();
          }
        }
      }
    }

    // If the transaction is wrapped, search for the
    // actual smart contract function call inside it.
    if (!parsed) {
      const functionNames = [
        "registerBatch",
        "certifyBatch",
        "initiateTransfer",
        "acceptTransfer",
        "updateStatus",
      ];

      for (const functionName of functionNames) {
        const fragment = contract.interface.getFunction(
          functionName
        );

        if (!fragment) continue;

        const selectorPosition = tx.data
          .toLowerCase()
          .indexOf(fragment.selector.toLowerCase());

        if (selectorPosition === -1) continue;

        const innerCallData = tx.data.slice(selectorPosition);

        parsed = contract.interface.parseTransaction({
          data: "0x" + innerCallData.replace(/^0x/, ""),
          value: tx.value,
        });

        if (parsed) break;
      }
    }

    if (!parsed) {
      console.warn(
        "Unable to decode transaction:",
        event.transactionHash
      );

      return "Unknown";
    }

    return parsed.args[0].toString();
}

// Retrieve recent activity from blockchain events
export async function getRecentActivity() {
  const contract = await getContract();

  const provider = contract.runner as JsonRpcProvider;
  const deploymentBlock = 12326437;

  const [
    batchCreatedEvents,
    batchCertifiedEvents,
    transferInitiatedEvents,
    batchTransferredEvents,
    trackingUpdatedEvents,
  ] = await Promise.all([
    contract.queryFilter(contract.filters.BatchCreated(), deploymentBlock, "latest"),
    contract.queryFilter(contract.filters.BatchCertified(), deploymentBlock, "latest"),
    contract.queryFilter(contract.filters.TransferInitiated(), deploymentBlock, "latest"),
    contract.queryFilter(contract.filters.BatchTransferred(), deploymentBlock, "latest"),
    contract.queryFilter(contract.filters.TrackingUpdated(), deploymentBlock, "latest"),
  ]);


  const activities = await Promise.all([
    ...batchCreatedEvents.map(async (event: any) => ({
      type: "Batch Created",
      batchId: await getBatchId(event, contract, provider),
      participant: String(event.args[1]),
      details: "New product batch registered",
      timestamp: Number(event.args[2]),
    })),

    ...batchCertifiedEvents.map(async (event: any) => ({
      type: "Batch Certified",
      batchId: await getBatchId(event, contract, provider),
      participant: String(event.args[1]),
      details: `Certificate ID: ${event.args[2]}`,
      timestamp: Number(event.args[3]),
    })),

    ...transferInitiatedEvents.map(async (event: any) => ({
      type: "Transfer Initiated",
      batchId: await getBatchId(event, contract, provider),
      participant: String(event.args[1]),
      details: `Transfer to ${String(event.args[2])}`,
      timestamp: Number(event.args[3]),
    })),

    ...batchTransferredEvents.map(async (event: any) => ({
      type: "Batch Transferred",
      batchId: await getBatchId(event, contract, provider),
      participant: String(event.args[2]),
      details: `Ownership transferred from ${String(event.args[1])}`,
      timestamp: Number(event.args[3]),
    })),

    ...trackingUpdatedEvents.map(async (event: any) => ({
      type: "Tracking Updated",
      batchId: await getBatchId(event, contract, provider),
      participant: String(event.args[1]),
      details: `Location: ${String(event.args[2])}`,
      timestamp: Number(event.args[3]),
    })),
  ]);

  activities.sort((a, b) => b.timestamp - a.timestamp);

  return activities.slice(0, 5);

}
export async function getProducerStats(producerAddress: string) {
  const contract = await getContract();

  const deploymentBlock = 12326437;

  const [
    batchCreatedEvents,
    transferInitiatedEvents,
  ] = await Promise.all([
    contract.queryFilter(
      contract.filters.BatchCreated(null, producerAddress),
      deploymentBlock,
      "latest"
    ),

    contract.queryFilter(
      contract.filters.TransferInitiated(null, producerAddress),
      deploymentBlock,
      "latest"
    ),
  ]);

  return {
    batchesRegistered: batchCreatedEvents.length,
    transfersInitiated: transferInitiatedEvents.length,
  };
}

export async function getProducerRecentActivity(producerAddress: string) {
  const contract = await getContract();
  const provider = contract.runner as JsonRpcProvider;

  const deploymentBlock = 12326437;

  const [batchCreatedEvents, transferInitiatedEvents] =
    await Promise.all([
      contract.queryFilter(
        contract.filters.BatchCreated(null, producerAddress),
        deploymentBlock,
        "latest"
      ),

      contract.queryFilter(
        contract.filters.TransferInitiated(null, producerAddress),
        deploymentBlock,
        "latest"
      ),
    ]);

  const activities = await Promise.all([
    ...batchCreatedEvents.map(async (event: any) => ({
      type: "Batch Created",
      batchId: await getBatchId(event, contract, provider),
      participant: String(event.args[1]),
      details: "New product batch registered",
      timestamp: Number(event.args[2]),
    })),

    ...transferInitiatedEvents.map(async (event: any) => ({
      type: "Transfer Initiated",
      batchId: await getBatchId(event, contract, provider),
      participant: String(event.args[1]),
      details: `Transfer to ${String(event.args[2])}`,
      timestamp: Number(event.args[3]),
    })),
  ]);

  activities.sort((a, b) => b.timestamp - a.timestamp);

  return activities.slice(0, 5);
}
// Retrieve statistics for the Halal Authority
export async function getAuthorityStats(authorityAddress: string) {
  const contract = await getContract();

  const deploymentBlock = 12326437;

  const certifiedEvents = await contract.queryFilter(
    contract.filters.BatchCertified(null, authorityAddress),
    deploymentBlock,
    "latest"
  );

  return {
    batchesCertified: certifiedEvents.length,
  };
}


// Retrieve recent certification activity
export async function getAuthorityRecentActivity(authorityAddress: string) {
  const contract = await getContract();
  const provider = contract.runner as JsonRpcProvider;

  const deploymentBlock = 12326437;

  const certifiedEvents = await contract.queryFilter(
    contract.filters.BatchCertified(null, authorityAddress),
    deploymentBlock,
    "latest"
  );

  const activities = await Promise.all(
    certifiedEvents.map(async (event: any) => ({
      type: "Batch Certified",
      batchId: await getBatchId(event, contract, provider),
      participant: String(event.args[1]),
      details: `Certificate ID: ${event.args[2]}`,
      timestamp: Number(event.args[3]),
    }))
  );

  activities.sort((a, b) => b.timestamp - a.timestamp);

  return activities.slice(0, 5);
}

// Retrieve statistics for the Distributor
export async function getDistributorStats(distributorAddress: string) {
  const contract = await getContract();

  const deploymentBlock = 12326437;

  // Retrieve all registered batches
  const batchCreatedEvents = await contract.queryFilter(
    contract.filters.BatchCreated(),
    deploymentBlock,
    "latest"
  );

  // Check current ownership of each batch
  const ownershipResults = await Promise.all(
    batchCreatedEvents.map(async (event: any) => {
      const batchId = await getBatchId(event, contract, contract.runner as JsonRpcProvider);
      const batch = await contract.getBatch(batchId);

      return String(batch.currentOwner).toLowerCase() ===
        distributorAddress.toLowerCase();
    })
  );

  // Count successfully received transfers
  const transferredEvents = await contract.queryFilter(
    contract.filters.BatchTransferred(null, null, distributorAddress),
    deploymentBlock,
    "latest"
  );

  return {
    batchesOwned: ownershipResults.filter(Boolean).length,
    transfersReceived: transferredEvents.length,
  };
}


export async function getDistributorRecentActivity(distributorAddress: string) {
  const contract = await getContract();
  const provider = contract.runner as JsonRpcProvider;

  const deploymentBlock = 12326437;

  const [
    incomingInitiated,
    incomingReceived,
    outgoingInitiated,
    outgoingCompleted,
  ] = await Promise.all([
    // Incoming transfer requests
    contract.queryFilter(
      contract.filters.TransferInitiated(null, null, distributorAddress),
      deploymentBlock,
      "latest"
    ),

    // Successfully received batches
    contract.queryFilter(
      contract.filters.BatchTransferred(null, null, distributorAddress),
      deploymentBlock,
      "latest"
    ),

    // Outgoing transfer requests
    contract.queryFilter(
      contract.filters.TransferInitiated(null, distributorAddress, null),
      deploymentBlock,
      "latest"
    ),

    // Successfully transferred batches
    contract.queryFilter(
      contract.filters.BatchTransferred(null, distributorAddress, null),
      deploymentBlock,
      "latest"
    ),
  ]);

  const activities = await Promise.all([
    ...incomingInitiated.map(async (event: any) => ({
      type: "Incoming Transfer",
      batchId: await getBatchId(event, contract, provider),
      participant: String(event.args[1]),
      details: `Transfer requested from ${String(event.args[1])}`,
      timestamp: Number(event.args[3]),
    })),

    ...incomingReceived.map(async (event: any) => ({
      type: "Batch Received",
      batchId: await getBatchId(event, contract, provider),
      participant: String(event.args[1]),
      details: `Received from ${String(event.args[1])}`,
      timestamp: Number(event.args[3]),
    })),

    ...outgoingInitiated.map(async (event: any) => ({
      type: "Outgoing Transfer",
      batchId: await getBatchId(event, contract, provider),
      participant: String(event.args[2]),
      details: `Transfer requested to ${String(event.args[2])}`,
      timestamp: Number(event.args[3]),
    })),

    ...outgoingCompleted.map(async (event: any) => ({
      type: "Batch Transferred",
      batchId: await getBatchId(event, contract, provider),
      participant: String(event.args[2]),
      details: `Transferred to ${String(event.args[2])}`,
      timestamp: Number(event.args[3]),
    })),
  ]);

  activities.sort((a, b) => b.timestamp - a.timestamp);

  return activities.slice(0, 5);
}

export async function getRetailerStats(retailerAddress: string) {
  const contract = await getContract();

  const deploymentBlock = 12326437;

  // Retrieve all registered batches
  const batchCreatedEvents = await contract.queryFilter(
    contract.filters.BatchCreated(),
    deploymentBlock,
    "latest"
  );

  // Check how many batches are currently owned by this Retailer
  const ownershipResults = await Promise.all(
    batchCreatedEvents.map(async (event: any) => {
      const batchId = await getBatchId(
        event,
        contract,
        contract.runner as JsonRpcProvider
      );

      const batch = await contract.getBatch(batchId);

      return (
        String(batch.currentOwner).toLowerCase() ===
        retailerAddress.toLowerCase()
      );
    })
  );

  // Count completed transfers received by this Retailer
  const transferredEvents = await contract.queryFilter(
    contract.filters.BatchTransferred(null, null, retailerAddress),
    deploymentBlock,
    "latest"
  );

  return {
    batchesOwned: ownershipResults.filter(Boolean).length,
    transfersReceived: transferredEvents.length,
  };
}

export async function getRetailerRecentActivity(retailerAddress: string) {
  const contract = await getContract();
  const provider = contract.runner as JsonRpcProvider;

  const deploymentBlock = 12326437;

  const [incomingInitiated, incomingReceived] = await Promise.all([
    // Incoming transfer requests
    contract.queryFilter(
      contract.filters.TransferInitiated(null, null, retailerAddress),
      deploymentBlock,
      "latest"
    ),

    // Successfully received batches
    contract.queryFilter(
      contract.filters.BatchTransferred(null, null, retailerAddress),
      deploymentBlock,
      "latest"
    ),
  ]);

  const activities = await Promise.all([
    ...incomingInitiated.map(async (event: any) => ({
      type: "Incoming Transfer",
      batchId: await getBatchId(event, contract, provider),
      participant: String(event.args[1]),
      details: `Transfer requested from ${String(event.args[1])}`,
      timestamp: Number(event.args[3]),
    })),

    ...incomingReceived.map(async (event: any) => ({
      type: "Batch Received",
      batchId: await getBatchId(event, contract, provider),
      participant: String(event.args[1]),
      details: `Received from ${String(event.args[1])}`,
      timestamp: Number(event.args[3]),
    })),
  ]);

  activities.sort((a, b) => b.timestamp - a.timestamp);

  return activities.slice(0, 5);
}


