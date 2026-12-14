
import { useState } from "react";
import { getContractWithSigner } from "../utils/contract";

type AcceptTransferProps = {
  onTransactionSuccess: () => void;
};

function AcceptTransfer({ onTransactionSuccess }: AcceptTransferProps) {
  const [batchId, setBatchId] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleAcceptTransfer() {
    try {
      setLoading(true);
      setMessage("");

      if (!batchId.trim()) {
        setMessage("Please enter a Batch ID.");
        return;
      }

      const contract = await getContractWithSigner();

      const transaction = await contract.acceptTransfer(
        batchId.trim()
      );

      setMessage("Transfer submitted. Waiting for confirmation...");

      await transaction.wait();

      setMessage("Transfer accepted successfully!");

      // Refresh dashboard statistics and recent activity
      await onTransactionSuccess();

      setBatchId("");
    } catch (error) {
      console.error(error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Failed to accept transfer."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="accept-transfer">
      <h2>Accept Product Transfer</h2>

      <label>Batch ID</label>
      <input
        type="text"
        placeholder="Enter Batch ID"
        value={batchId}
        onChange={(e) => setBatchId(e.target.value)}
      />

      <button
        onClick={handleAcceptTransfer}
        disabled={loading}
      >
        {loading ? "Processing..." : "Accept Transfer"}
      </button>

      {message && <p>{message}</p>}
    </div>
  );
}

export default AcceptTransfer;
