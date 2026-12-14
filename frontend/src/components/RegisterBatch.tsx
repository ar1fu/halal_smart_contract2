
import { useState } from "react";
import { getContractWithSigner } from "../utils/contract";

type RegisterBatchProps = {
  onTransactionSuccess: () => void;
};

function RegisterBatch({ onTransactionSuccess }: RegisterBatchProps) {
  const [batchId, setBatchId] = useState("");
  const [productName, setProductName] = useState("Frozen King Crab");
  const [origin, setOrigin] = useState("Malaysia");
  const [location, setLocation] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegisterBatch() {
    try {
      setLoading(true);
      setMessage("");

      if (!batchId.trim() || !productName.trim() ||
          !origin.trim() || !location.trim()) {
        setMessage("Please fill in all fields.");
        return;
      }

      const contract = await getContractWithSigner();

      const transaction = await contract.registerBatch(
        batchId.trim(),
        productName.trim(),
        origin.trim(),
        location.trim()
      );

      setMessage("Transaction submitted. Waiting for confirmation...");

      await transaction.wait();

      setMessage("Product batch registered successfully!");

      // Refresh dashboard statistics and recent activity
      await onTransactionSuccess();

      setBatchId("");
      setLocation("");
    } catch (error) {
      console.error(error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Failed to register product batch."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="register-batch">
      <h2>Register Product Batch</h2>

      <label>Batch ID</label>
      <input
        type="text"
        placeholder="e.g. KC-MY-001"
        value={batchId}
        onChange={(e) => setBatchId(e.target.value)}
      />

      <label>Product Name</label>
      <input
        type="text"
        value={productName}
        onChange={(e) => setProductName(e.target.value)}
      />

      <label>Country of Origin</label>
      <input
        type="text"
        value={origin}
        onChange={(e) => setOrigin(e.target.value)}
      />

      <label>Current Location</label>
      <input
        type="text"
        placeholder="e.g. Port Klang"
        value={location}
        onChange={(e) => setLocation(e.target.value)}
      />

      <button onClick={handleRegisterBatch} disabled={loading}>
        {loading ? "Processing..." : "Register Batch"}
      </button>

      {message && <p>{message}</p>}
    </div>
  );
}

export default RegisterBatch;
