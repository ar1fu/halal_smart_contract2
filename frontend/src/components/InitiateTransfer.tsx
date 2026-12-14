
import { useState } from "react";
import { getContractWithSigner } from "../utils/contract";

type InitiateTransferProps = {
  onTransactionSuccess: () => void;
};

function InitiateTransfer({ onTransactionSuccess }: InitiateTransferProps) {
  const [batchId, setBatchId] = useState("");
  const [recipient, setRecipient] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleInitiateTransfer() {
    try {
      setLoading(true);
      setMessage("");

      if (!batchId.trim() || !recipient.trim()) {
        setMessage("Please fill in all fields.");
        return;
      }

      const contract = await getContractWithSigner();

      const transaction = await contract.initiateTransfer(
        batchId.trim(),
        recipient.trim()
      );

      setMessage("Transfer submitted. Waiting for confirmation...");

      await transaction.wait();

      setMessage("Transfer initiated successfully!");

      // Refresh dashboard statistics and recent activity
      await onTransactionSuccess();

      setBatchId("");
      setRecipient("");
    } catch (error) {
      console.error(error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Failed to initiate transfer."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="initiate-transfer">
      <h2>Initiate Product Transfer</h2>

      <label>Batch ID</label>
      <input
        type="text"
        placeholder="e.g. KC-MY-001"
        value={batchId}
        onChange={(e) => setBatchId(e.target.value)}
      />

      <label>Recipient Wallet Address</label>
      <input
        type="text"
        placeholder="Enter distributor wallet address"
        value={recipient}
        onChange={(e) => setRecipient(e.target.value)}
      />

      <button
        onClick={handleInitiateTransfer}
        disabled={loading}
      >
        {loading ? "Processing..." : "Initiate Transfer"}
      </button>

      {message && <p>{message}</p>}
    </div>
  );
}

export default InitiateTransfer;
