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

let readProvider: JsonRpcProvider | null = null;
let readContract: Contract | null = null;

export async function getContract() {
  const rpcUrl = import.meta.env.VITE_SEPOLIA_RPC_URL;

  if (!rpcUrl) {
    throw new Error("Sepolia RPC URL is not configured.");
  }

  // Create the provider only once
  if (!readProvider) {
    readProvider = new JsonRpcProvider(rpcUrl);
  }

  // Create the contract only once
  if (!readContract) {
    readContract = new Contract(
      CONTRACT_ADDRESS,
      CONTRACT_ABI,
      readProvider
    );
  }

  return readContract;
}

// Retrieve blockchain events in smaller chunks to respect RPC limits
const DEPLOYMENT_BLOCK = 12326437;

const eventCache = new Map<string, {
  events: any[];
  lastBlock: number;
}>();

const pendingEventQueries = new Map<string, Promise<any[]>>();

async function getLatestBlock(provider: JsonRpcProvider) {
  return await provider.getBlockNumber();
}

const LOG_CHUNK_SIZE = 9000;

let eventQueryQueue: Promise<void> = Promise.resolve();

function queueEventQuery<T>(query: () => Promise<T>): Promise<T> {
  const next = eventQueryQueue.then(query, query);

  eventQueryQueue = next.then(
    () => undefined,
    () => undefined
  );

  return next;
}

async function queryFilterWithRetry(
  contract: Contract,
  filter: any,
  fromBlock: number,
  toBlock: number
) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await queueEventQuery(async () => {
        const events = await contract.queryFilter(
          filter,
          fromBlock,
          toBlock
        );

        await new Promise(resolve => setTimeout(resolve, 250));

        return events;
      });
    } catch (error) {
      const err = error as any;

      const message = [
        err?.shortMessage,
        err?.message,
        err?.value,
        err?.info?.error?.message,
        JSON.stringify(err?.value),
        JSON.stringify(err?.info),
      ].filter(Boolean).join(" ");

      if (!message.includes("Too Many Requests") || attempt >= 4) {
        throw error;
      }

      const delay = 1000 * Math.pow(2, attempt);

      console.warn(`Infura rate limited. Retrying in ${delay}ms...`);

      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

async function queryEvents(contract: Contract, filter: any) {
  const provider = contract.runner as JsonRpcProvider;
  const cacheKey = JSON.stringify(filter);

  // Reuse an event query that is already running
  const pending = pendingEventQueries.get(cacheKey);

  if (pending) {
    return pending;
  }

  const queryPromise = (async () => {
    const latestBlock = await getLatestBlock(provider);
    const cached = eventCache.get(cacheKey);

    const fromBlock = cached
      ? cached.lastBlock + 1
      : DEPLOYMENT_BLOCK;

    if (fromBlock > latestBlock) {
      return cached?.events ?? [];
    }

    const newEvents: any[] = [];

    for (
      let block = fromBlock;
      block <= latestBlock;
      block += LOG_CHUNK_SIZE
    ) {
      const toBlock = Math.min(
        block + LOG_CHUNK_SIZE - 1,
        latestBlock
      );

      const events = await queryFilterWithRetry(
        contract,
        filter,
        block,
        toBlock
      );

      newEvents.push(...events);
    }

    const allEvents = [
      ...(cached?.events ?? []),
      ...newEvents,
    ];

    eventCache.set(cacheKey, {
      events: allEvents,
      lastBlock: latestBlock,
    });

    return allEvents;
  })();

  pendingEventQueries.set(cacheKey, queryPromise);

  try {
    return await queryPromise;
  } finally {
    pendingEventQueries.delete(cacheKey);
  }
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

const transactionCache = new Map<string, Promise<any>>();

async function getTransactionWithRetry(
  provider: JsonRpcProvider,
  transactionHash: string
) {
  const cachedTransaction = transactionCache.get(transactionHash);

  if (cachedTransaction) {
    return cachedTransaction;
  }

  const request = (async () => {
    for (let attempt = 0; ; attempt++) {
      try {
        return await queueEventQuery(() =>
          provider.getTransaction(transactionHash)
        );
      } catch (error) {
        const err = error as any;

        const message = [
          err?.shortMessage,
          err?.message,
          JSON.stringify(err?.value),
          JSON.stringify(err?.info),
        ].filter(Boolean).join(" ");

        if (
          !message.includes("Too Many Requests") &&
          !message.includes("-32005")
        ) {
          throw error;
        }

        if (attempt >= 4) {
          throw error;
        }

        const delay = 1000 * Math.pow(2, attempt);

        console.warn(
          `Infura transaction lookup rate limited. Retrying in ${delay}ms...`
        );

        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  })();

  transactionCache.set(transactionHash, request);

  try {
    return await request;
  } catch (error) {
    transactionCache.delete(transactionHash);
    throw error;
  }
}

// Recover original batch ID from transaction input
async function getBatchId(
  event: any,
  contract: Contract,
  provider: JsonRpcProvider
) {
  const tx = await getTransactionWithRetry(
    provider,
    event.transactionHash
  );

  if (!tx) {
    console.warn("Transaction not found:", event.transactionHash);
    return "Unknown";
  }

  // Try decoding a normal direct contract call
  let parsed = contract.interface.parseTransaction({
    data: tx.data,
    value: tx.value,
  });

  // Handle smart-account delegation wrapper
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

      const callType = mode.slice(2, 4);

      if (callType !== "00") {
        continue;
      }

      const target = "0x" + execution.slice(2, 42);
      const value = BigInt("0x" + execution.slice(42, 106));
      const innerCallData = "0x" + execution.slice(106);

      if (target.toLowerCase() === CONTRACT_ADDRESS.toLowerCase()) {
        const decodedCall = contract.interface.parseTransaction({
          data: innerCallData,
          value,
        });

        if (decodedCall) {
          return String(decodedCall.args[0]);
        }
      }
    }
  }

  // Handle normal decoded transactions
  if (parsed) {
    return String(parsed.args[0]);
  }

  console.warn("Unable to decode transaction:", event.transactionHash);
  return "Unknown";
}


async function buildBatchIdLookup(
  batchCreatedEvents: any[],
  contract: Contract,
  provider: JsonRpcProvider
) {
  const batchIdLookup = new Map<string, string>();

  for (const event of batchCreatedEvents) {
    const batchId = await getBatchId(event, contract, provider);

    // The indexed batchId hash is stored in the first event topic
    const batchIdHash = String(event.topics[1]).toLowerCase();

    batchIdLookup.set(batchIdHash, batchId);
  }

  return batchIdLookup;
}

function getBatchIdFromLookup(
  event: any,
  batchIdLookup: Map<string, string>
) {
  const batchIdHash = String(event.topics[1]).toLowerCase();

  const batchId = batchIdLookup.get(batchIdHash);

  if (!batchId) {
    throw new Error(
      `Batch ID not found for event: ${event.transactionHash}`
    );
  }

  return batchId;
}



export async function getAdminDashboardData() {
  const contract = await getContract();
  const provider = contract.runner as JsonRpcProvider;

  // Retrieve event types in parallel
  const [
    batchCreatedEvents,
    batchCertifiedEvents,
    transferInitiatedEvents,
    batchTransferredEvents,
    trackingUpdatedEvents,
  ] = await Promise.all([
    queryEvents(contract, contract.filters.BatchCreated()),
    queryEvents(contract, contract.filters.BatchCertified()),
    queryEvents(contract, contract.filters.TransferInitiated()),
    queryEvents(contract, contract.filters.BatchTransferred()),
    queryEvents(contract, contract.filters.TrackingUpdated()),
  ]);

  // Calculate dashboard statistics
  const stats = {
    totalBatches: batchCreatedEvents.length,
    certifiedBatches: batchCertifiedEvents.length,
    pendingTransfers:
      transferInitiatedEvents.length -
      batchTransferredEvents.length,
  };

  // Build activities without decoding batch IDs yet
  const activities = [
    ...batchCreatedEvents.map((event: any) => ({
      type: "Batch Created",
      event,
      participant: String(event.args[1]),
      details: "New product batch registered",
      timestamp: Number(event.args[2]),
    })),

    ...batchCertifiedEvents.map((event: any) => ({
      type: "Batch Certified",
      event,
      participant: String(event.args[1]),
      details: `Certificate ID: ${event.args[2]}`,
      timestamp: Number(event.args[3]),
    })),

    ...transferInitiatedEvents.map((event: any) => ({
      type: "Transfer Initiated",
      event,
      participant: String(event.args[1]),
      details: `Transfer to ${String(event.args[2])}`,
      timestamp: Number(event.args[3]),
    })),

    ...batchTransferredEvents.map((event: any) => ({
      type: "Batch Transferred",
      event,
      participant: String(event.args[1]),
      details: `Transferred to ${String(event.args[2])}`,
      timestamp: Number(event.args[3]),
    })),

    ...trackingUpdatedEvents.map((event: any) => ({
      type: "Tracking Updated",
      event,
      participant: String(event.args[1]),
      details: `Status updated to ${String(event.args[2])}`,
      timestamp: Number(event.args[3]),
    })),
  ];

  // Keep only the latest five activities
  activities.sort((a, b) => b.timestamp - a.timestamp);
  const recentActivities = activities.slice(0, 5);

  // Decode only the batch IDs required by recent activities
  const createdEventLookup = new Map<string, any>();

  for (const event of batchCreatedEvents) {
    const hash = String(event.topics[1]).toLowerCase();
    createdEventLookup.set(hash, event);
  }

  const requiredHashes = new Set(
    recentActivities.map(activity =>
      String(activity.event.topics[1]).toLowerCase()
    )
  );

  const batchIdLookup = new Map<string, string>();

  await Promise.all(
    [...requiredHashes].map(async hash => {
      const createdEvent = createdEventLookup.get(hash);

      if (!createdEvent) return;

      const batchId = await getBatchId(
        createdEvent,
        contract,
        provider
      );

      batchIdLookup.set(hash, batchId);
    })
  );

  // Return the latest activities
  const finalActivities = recentActivities.map(activity => {
    const hash = String(activity.event.topics[1]).toLowerCase();

    return {
      type: activity.type,
      batchId: batchIdLookup.get(hash) ?? "Unknown",
      participant: activity.participant,
      details: activity.details,
      timestamp: activity.timestamp,
    };
  });

  return {
    stats,
    activities: finalActivities,
  };
}


export async function getDashboardData() {
  return await getAdminDashboardData();
}

export async function getDashboardStats() {
  const result = await getAdminDashboardData();

  return result.stats;
}

export async function getRecentActivity() {
  const contract = await getContract();
  const provider = contract.runner as JsonRpcProvider;

  const [
    batchCreatedEvents,
    batchCertifiedEvents,
    transferInitiatedEvents,
    batchTransferredEvents,
    trackingUpdatedEvents,
  ] = await Promise.all([
    queryEvents(contract, contract.filters.BatchCreated()),
    queryEvents(contract, contract.filters.BatchCertified()),
    queryEvents(contract, contract.filters.TransferInitiated()),
    queryEvents(contract, contract.filters.BatchTransferred()),
    queryEvents(contract, contract.filters.TrackingUpdated()),
  ]);

  const batchIdLookup = await buildBatchIdLookup(
  batchCreatedEvents,
  contract,
  provider
  );

  const activities = await Promise.all([
    ...batchCreatedEvents.map(async (event: any) => ({
      type: "Batch Created",
      batchId: getBatchIdFromLookup(event, batchIdLookup),
      participant: String(event.args[1]),
      details: "New product batch registered",
      timestamp: Number(event.args[2]),
    })),
    ...batchCertifiedEvents.map(async (event: any) => ({
      type: "Batch Certified",
      batchId: getBatchIdFromLookup(event, batchIdLookup),
      participant: String(event.args[1]),
      details: `Certificate ID: ${event.args[2]}`,
      timestamp: Number(event.args[3]),
    })),
    ...transferInitiatedEvents.map(async (event: any) => ({
      type: "Transfer Initiated",
      batchId: getBatchIdFromLookup(event, batchIdLookup),
      participant: String(event.args[1]),
      details: `Transfer to ${String(event.args[2])}`,
      timestamp: Number(event.args[3]),
    })),
    ...batchTransferredEvents.map(async (event: any) => ({
      type: "Batch Transferred",
      batchId: getBatchIdFromLookup(event, batchIdLookup),
      participant: String(event.args[1]),
      details: `Transferred to ${String(event.args[2])}`,
      timestamp: Number(event.args[3]),
    })),
    ...trackingUpdatedEvents.map(async (event: any) => ({
      type: "Tracking Updated",
      batchId: getBatchIdFromLookup(event, batchIdLookup),
      participant: String(event.args[1]),
      details: `Location updated to ${String(event.args[2])}`,
      timestamp: Number(event.args[3]),
    })),
  ]);
  

  activities.sort((a, b) => b.timestamp - a.timestamp);

  return activities.slice(0, 5);
}

export async function getProducerStats(producerAddress: string) {
  const contract = await getContract();


  const [createdEvents, transferEvents] = await Promise.all([
    queryEvents(contract, contract.filters.BatchCreated(null, producerAddress)),
    queryEvents(contract, contract.filters.TransferInitiated(null, producerAddress)),
  ]);

  return {
    batchesRegistered: createdEvents.length,
    transfersInitiated: transferEvents.length,
  };
}

export async function getProducerRecentActivity(producerAddress: string) {
  const contract = await getContract();
  const provider = contract.runner as JsonRpcProvider;

  const [createdEvents, transferEvents] = await Promise.all([
    queryEvents(contract, contract.filters.BatchCreated(null, producerAddress)),
    queryEvents(contract, contract.filters.TransferInitiated(null, producerAddress)),
  ]);
  const batchIdLookup = await buildBatchIdLookup(createdEvents, contract, provider);

  const activities = await Promise.all([
    ...createdEvents.map(async (event: any) => ({
      type: "Batch Created",
      batchId: getBatchIdFromLookup(event, batchIdLookup),
      participant: String(event.args[1]),
      details: "New product batch registered",
      timestamp: Number(event.args[2]),
    })),

    ...transferEvents.map(async (event: any) => ({
      type: "Transfer Initiated",
      batchId: getBatchIdFromLookup(event, batchIdLookup),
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

  const certifiedEvents = await queryEvents(
    contract,
    contract.filters.BatchCertified(null, authorityAddress)
  );

  return {
    batchesCertified: certifiedEvents.length,
  };
}


// Retrieve recent certification activity
export async function getAuthorityRecentActivity(authorityAddress: string) {
  const contract = await getContract();
  const provider = contract.runner as JsonRpcProvider;

  const certifiedEvents = await queryEvents(
    contract,
    contract.filters.BatchCertified(null, authorityAddress)
  );

  const batchIdLookup = await buildBatchIdLookup(certifiedEvents, contract, provider);

  const activities = await Promise.all(
    certifiedEvents.map(async (event: any) => ({
      type: "Batch Certified",
      batchId: getBatchIdFromLookup(event, batchIdLookup),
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
  const provider = contract.runner as JsonRpcProvider;

  const [batchCreatedEvents, batchTransferredEvents] =
    await Promise.all([
      queryEvents(
        contract,
        contract.filters.BatchCreated()
      ),
      queryEvents(
        contract,
        contract.filters.BatchTransferred()
      ),
    ]);

  // Decode each batch ID only once
  const batchIdLookup = await buildBatchIdLookup(
    batchCreatedEvents,
    contract,
    provider
  );

  // Sort transfers chronologically
  batchTransferredEvents.sort(
    (a: any, b: any) =>
      Number(a.blockNumber) - Number(b.blockNumber) ||
      Number(a.index) - Number(b.index)
  );

  // Reconstruct current ownership
  const batchOwners = new Map<string, string>();

  for (const event of batchCreatedEvents) {
    const batchId = getBatchIdFromLookup(event, batchIdLookup);

    batchOwners.set(
      batchId,
      String(event.args[1]).toLowerCase()
    );
  }

  for (const event of batchTransferredEvents) {
    const batchId = getBatchIdFromLookup(event, batchIdLookup);

    batchOwners.set(
      batchId,
      String(event.args[2]).toLowerCase()
    );
  }

  const batchesOwned = Array.from(batchOwners.values()).filter(
    owner => owner === distributorAddress.toLowerCase()
  ).length;

  const transfersReceived = batchTransferredEvents.filter(
    (event: any) =>
      String(event.args[2]).toLowerCase() ===
      distributorAddress.toLowerCase()
  ).length;

  return {
    batchesOwned,
    transfersReceived,
  };
}

export async function getDistributorRecentActivity(distributorAddress: string) {
  const contract = await getContract();
  const provider = contract.runner as JsonRpcProvider;

const [
  batchCreatedEvents,
  incomingInitiated,
  incomingReceived,
  outgoingInitiated,
  outgoingCompleted,
] = await Promise.all([
  // Retrieve batch creation events for batch ID lookup
  queryEvents(contract, contract.filters.BatchCreated()),

  // Incoming transfer requests
  queryEvents(
    contract,
    contract.filters.TransferInitiated(null, null, distributorAddress)
  ),

  // Successfully received batches
  queryEvents(
    contract,
    contract.filters.BatchTransferred(null, null, distributorAddress)
  ),

  // Outgoing transfer requests
  queryEvents(
    contract,
    contract.filters.TransferInitiated(null, distributorAddress, null)
  ),

  // Successfully transferred batches
  queryEvents(
    contract,
    contract.filters.BatchTransferred(null, distributorAddress, null)
  ),
]);

  // Decode each batch ID only once
  const batchIdLookup = await buildBatchIdLookup(
    batchCreatedEvents,
    contract,
    provider
  );

  const activities = await Promise.all([
    ...incomingInitiated.map(async (event: any) => ({
      type: "Incoming Transfer",
      batchId: getBatchIdFromLookup(event, batchIdLookup),
      participant: String(event.args[1]),
      details: `Transfer requested from ${String(event.args[1])}`,
      timestamp: Number(event.args[3]),
    })),

    ...incomingReceived.map(async (event: any) => ({
      type: "Batch Received",
      batchId: getBatchIdFromLookup(event, batchIdLookup),
      participant: String(event.args[1]),
      details: `Received from ${String(event.args[1])}`,
      timestamp: Number(event.args[3]),
    })),

    ...outgoingInitiated.map(async (event: any) => ({
      type: "Outgoing Transfer",
      batchId: getBatchIdFromLookup(event, batchIdLookup),
      participant: String(event.args[2]),
      details: `Transfer requested to ${String(event.args[2])}`,
      timestamp: Number(event.args[3]),
    })),

    ...outgoingCompleted.map(async (event: any) => ({
      type: "Batch Transferred",
      batchId: getBatchIdFromLookup(event, batchIdLookup),
      participant: String(event.args[2]),
      details: `Transferred to ${String(event.args[2])}`,
      timestamp: Number(event.args[3]),
    })),
  ]);

  activities.sort((a, b) => b.timestamp - a.timestamp);

  return activities.slice(0, 5);
}


export async function getDistributorDashboardData(
  distributorAddress: string
) {
  const contract = await getContract();
  const provider = contract.runner as JsonRpcProvider;

  const address = distributorAddress.toLowerCase();

  // Retrieve each event type once
  const [
    batchCreatedEvents,
    batchTransferredEvents,
    transferInitiatedEvents,
  ] = await Promise.all([
    queryEvents(
      contract,
      contract.filters.BatchCreated()
    ),
    queryEvents(
      contract,
      contract.filters.BatchTransferred()
    ),
    queryEvents(
      contract,
      contract.filters.TransferInitiated()
    ),
  ]);

  // Build reusable batch ID lookup
  const batchIdLookup = await buildBatchIdLookup(
    batchCreatedEvents,
    contract,
    provider
  );

  // Reconstruct current ownership
  const batchOwners = new Map<string, string>();

  for (const event of batchCreatedEvents) {
    const batchId = getBatchIdFromLookup(
      event,
      batchIdLookup
    );

    batchOwners.set(
      batchId,
      String(event.args[1]).toLowerCase()
    );
  }

  batchTransferredEvents.sort(
    (a: any, b: any) =>
      Number(a.blockNumber) - Number(b.blockNumber) ||
      Number(a.index) - Number(b.index)
  );

  for (const event of batchTransferredEvents) {
    const batchId = getBatchIdFromLookup(
      event,
      batchIdLookup
    );

    batchOwners.set(
      batchId,
      String(event.args[2]).toLowerCase()
    );
  }

  // Calculate statistics
  const batchesOwned = Array.from(batchOwners.values()).filter(
    owner => owner === address
  ).length;

  const transfersReceived = batchTransferredEvents.filter(
    (event: any) =>
      String(event.args[2]).toLowerCase() === address
  ).length;

  // Filter transfer activity locally
  const incomingInitiated = transferInitiatedEvents.filter(
    (event: any) =>
      String(event.args[2]).toLowerCase() === address
  );

  const outgoingInitiated = transferInitiatedEvents.filter(
    (event: any) =>
      String(event.args[1]).toLowerCase() === address
  );

  const incomingReceived = batchTransferredEvents.filter(
    (event: any) =>
      String(event.args[2]).toLowerCase() === address
  );

  const outgoingCompleted = batchTransferredEvents.filter(
    (event: any) =>
      String(event.args[1]).toLowerCase() === address
  );

  // Build recent activities
  const activities = [
    ...incomingInitiated.map((event: any) => ({
      type: "Incoming Transfer",
      batchId: getBatchIdFromLookup(event, batchIdLookup),
      participant: String(event.args[1]),
      details: `Transfer requested from ${String(event.args[1])}`,
      timestamp: Number(event.args[3]),
    })),

    ...incomingReceived.map((event: any) => ({
      type: "Batch Received",
      batchId: getBatchIdFromLookup(event, batchIdLookup),
      participant: String(event.args[1]),
      details: `Received from ${String(event.args[1])}`,
      timestamp: Number(event.args[3]),
    })),

    ...outgoingInitiated.map((event: any) => ({
      type: "Outgoing Transfer",
      batchId: getBatchIdFromLookup(event, batchIdLookup),
      participant: String(event.args[2]),
      details: `Transfer requested to ${String(event.args[2])}`,
      timestamp: Number(event.args[3]),
    })),

    ...outgoingCompleted.map((event: any) => ({
      type: "Batch Transferred",
      batchId: getBatchIdFromLookup(event, batchIdLookup),
      participant: String(event.args[2]),
      details: `Transferred to ${String(event.args[2])}`,
      timestamp: Number(event.args[3]),
    })),
  ];

  activities.sort(
    (a, b) => b.timestamp - a.timestamp
  );

  return {
    stats: {
      batchesOwned,
      transfersReceived,
    },
    activities: activities.slice(0, 5),
  };
}


export async function getRetailerStats(retailerAddress: string) {
  const contract = await getContract();

  // Retrieve batch creation and completed transfer events
  const [batchCreatedEvents, batchTransferredEvents] =
    await Promise.all([
      queryEvents(
        contract,
        contract.filters.BatchCreated()
      ),
      queryEvents(
        contract,
        contract.filters.BatchTransferred()
      ),
    ]);

    batchTransferredEvents.sort(
  (a: any, b: any) =>
    Number(a.blockNumber) - Number(b.blockNumber) ||
    Number(a.index) - Number(b.index)
);

  // Track the current owner of every batch
  const batchOwners = new Map<string, string>();

  // Initial owner is the producer
  for (const event of batchCreatedEvents) {
    const batchId = await getBatchId(event, contract, contract.runner as JsonRpcProvider);

    batchOwners.set(
      batchId,
      String(event.args[1]).toLowerCase()
    );
  }

  // Update ownership after each completed transfer
  for (const event of batchTransferredEvents) {
    const batchId = await getBatchId(event, contract, contract.runner as JsonRpcProvider);

    batchOwners.set(
      batchId,
      String(event.args[2]).toLowerCase()
    );
  }

  // Count batches currently owned by this Retailer
  const batchesOwned = Array.from(batchOwners.values()).filter(
    owner => owner === retailerAddress.toLowerCase()
  ).length;

  // Count completed transfers received by this Retailer
  const transferredEvents = batchTransferredEvents.filter(
    (event: any) =>
      String(event.args[2]).toLowerCase() ===
      retailerAddress.toLowerCase()
  );

  return {
    batchesOwned,
    transfersReceived: transferredEvents.length,
  };
}

export async function getRetailerRecentActivity(retailerAddress: string) {
  const contract = await getContract();
  const provider = contract.runner as JsonRpcProvider;

const [
  batchCreatedEvents,
  incomingInitiated,
  incomingReceived,
] = await Promise.all([
  // Retrieve batch creation events for batch ID lookup
  queryEvents(contract, contract.filters.BatchCreated()),

  // Incoming transfer requests
  queryEvents(
    contract,
    contract.filters.TransferInitiated(null, null, retailerAddress)
  ),

  // Successfully received batches
  queryEvents(
    contract,
    contract.filters.BatchTransferred(null, null, retailerAddress)
  ),
]);

  const batchIdLookup = await buildBatchIdLookup(
  batchCreatedEvents,
  contract,
  provider
);
  const activities = await Promise.all([
    ...incomingInitiated.map(async (event: any) => ({
      type: "Incoming Transfer",
      batchId: getBatchIdFromLookup(event, batchIdLookup),
      participant: String(event.args[1]),
      details: `Transfer requested from ${String(event.args[1])}`,
      timestamp: Number(event.args[3]),
    })),

    ...incomingReceived.map(async (event: any) => ({
      type: "Batch Received",
      batchId: getBatchIdFromLookup(event, batchIdLookup),
      participant: String(event.args[1]),
      details: `Received from ${String(event.args[1])}`,
      timestamp: Number(event.args[3]),
    })),
  ]);

  activities.sort((a, b) => b.timestamp - a.timestamp);

  return activities.slice(0, 5);
}


export async function getRetailerDashboardData(
  retailerAddress: string
) {
  const contract = await getContract();
  const provider = contract.runner as JsonRpcProvider;

  // Retrieve all required events together
  const [
    batchCreatedEvents,
    batchTransferredEvents,
    incomingInitiated,
  ] = await Promise.all([
    queryEvents(
      contract,
      contract.filters.BatchCreated()
    ),
    queryEvents(
      contract,
      contract.filters.BatchTransferred()
    ),
    queryEvents(
      contract,
      contract.filters.TransferInitiated(
        null,
        null,
        retailerAddress
      )
    ),
  ]);

  // Decode batch IDs once using creation events
  const batchIdLookup = await buildBatchIdLookup(
    batchCreatedEvents,
    contract,
    provider
  );

  // Reconstruct current ownership
  const batchOwners = new Map<string, string>();

  for (const event of batchCreatedEvents) {
    const batchId = getBatchIdFromLookup(
      event,
      batchIdLookup
    );

    batchOwners.set(
      batchId,
      String(event.args[1]).toLowerCase()
    );
  }

  batchTransferredEvents.sort(
    (a: any, b: any) =>
      Number(a.blockNumber) - Number(b.blockNumber) ||
      Number(a.index) - Number(b.index)
  );

  for (const event of batchTransferredEvents) {
    const batchId = getBatchIdFromLookup(
      event,
      batchIdLookup
    );

    batchOwners.set(
      batchId,
      String(event.args[2]).toLowerCase()
    );
  }

  // Calculate statistics
  const batchesOwned = Array.from(batchOwners.values()).filter(
    owner => owner === retailerAddress.toLowerCase()
  ).length;

  const transfersReceived = batchTransferredEvents.filter(
    (event: any) =>
      String(event.args[2]).toLowerCase() ===
      retailerAddress.toLowerCase()
  ).length;

  // Build recent activities using the same batch ID lookup
  const activities = [
    ...incomingInitiated.map((event: any) => ({
      type: "Incoming Transfer",
      batchId: getBatchIdFromLookup(event, batchIdLookup),
      participant: String(event.args[1]),
      details: `Transfer requested from ${String(event.args[1])}`,
      timestamp: Number(event.args[3]),
    })),

    ...batchTransferredEvents
      .filter(
        (event: any) =>
          String(event.args[2]).toLowerCase() ===
          retailerAddress.toLowerCase()
      )
      .map((event: any) => ({
        type: "Batch Received",
        batchId: getBatchIdFromLookup(event, batchIdLookup),
        participant: String(event.args[1]),
        details: `Received from ${String(event.args[1])}`,
        timestamp: Number(event.args[3]),
      })),
  ];

  activities.sort(
    (a, b) => b.timestamp - a.timestamp
  );

  return {
    stats: {
      batchesOwned,
      transfersReceived,
    },
    activities: activities.slice(0, 5),
  };
}

