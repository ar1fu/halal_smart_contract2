
import { useState } from "react";
import { getBatchDetails } from "../utils/contract";

function ViewBatch() {
  const [batchId, setBatchId] = useState("");
  const [batch, setBatch] = useState<any>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const productStatuses = [
    "Created",
    "Certified",
    "In Transit",
    "At Retailer",
  ];

  const transferStatuses = [
    "None",
    "Pending",
    "Completed",
  ];

  async function handleSearch() {
    try {
      setLoading(true);
      setMessage("");
      setBatch(null);

      if (!batchId.trim()) {
        setMessage("Please enter a Batch ID.");
        return;
      }

      const result = await getBatchDetails(batchId.trim());

      setBatch(result);
    } catch (error) {
      console.error(error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to retrieve batch details."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="view-batch">
      <h2>View Product Batch</h2>

      <label>Batch ID</label>

      <input
        type="text"
        placeholder="Enter Batch ID"
        value={batchId}
        onChange={(e) => setBatchId(e.target.value)}
      />

      <button onClick={handleSearch} disabled={loading}>
        {loading ? "Searching..." : "Search Batch"}
      </button>

      {message && <p>{message}</p>}

      {batch && (
        <div className="batch-details">
          <h3>Product Details</h3>

          <p><strong>Batch ID:</strong> {batch.batchId}</p>
          <p><strong>Product:</strong> {batch.productName}</p>
          <p><strong>Origin:</strong> {batch.origin}</p>
          <p><strong>Producer:</strong> {batch.producer}</p>
          <p><strong>Current Owner:</strong> {batch.currentOwner}</p>
          <p><strong>Pending Recipient:</strong> {batch.pendingRecipient}</p>

          <p>
            <strong>Product Status:</strong>{" "}
            {productStatuses[Number(batch.status)]}
          </p>

          <p>
            <strong>Transfer Status:</strong>{" "}
            {transferStatuses[Number(batch.transferStatus)]}
          </p>

          <p>
            <strong>Exists:</strong>{" "}
            {batch.exists ? "Yes" : "No"}
          </p>
        </div>
      )}
    </div>
  );
}

export default ViewBatch;
