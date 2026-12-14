
import { useState } from "react";
import { getContractWithSigner } from "../utils/contract";

type CertifyBatchProps = {
  onTransactionSuccess: () => void;
};

function CertifyBatch({ onTransactionSuccess }: CertifyBatchProps) {
  const [batchId, setBatchId] = useState("");
  const [certificateId, setCertificateId] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [location, setLocation] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleCertification() {
    try {
      setLoading(true);
      setMessage("");

      if (
        !batchId.trim() ||
        !certificateId.trim() ||
        !expiryDate ||
        !location.trim()
      ) {
        setMessage("Please fill in all fields.");
        return;
      }

      // Convert the selected date to a Unix timestamp (seconds).
      const expiryTimestamp = Math.floor(
        new Date(`${expiryDate}T23:59:59`).getTime() / 1000
      );

      if (expiryTimestamp <= Math.floor(Date.now() / 1000)) {
        setMessage("Expiry date must be in the future.");
        return;
      }

      const contract = await getContractWithSigner();

      const transaction = await contract.certifyBatch(
        batchId.trim(),
        certificateId.trim(),
        expiryTimestamp,
        location.trim()
      );

      setMessage("Transaction submitted. Waiting for confirmation...");

      await transaction.wait();

      setMessage("Batch certified successfully!");

      // Refresh dashboard statistics and recent activity
      await onTransactionSuccess();

      setBatchId("");
      setCertificateId("");
      setExpiryDate("");
      setLocation("");
    } catch (error) {
      console.error(error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Failed to certify batch."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="certify-batch">
      <h2>Certify Product Batch</h2>

      <label>Batch ID</label>
      <input
        type="text"
        placeholder="e.g. KC-MY-001"
        value={batchId}
        onChange={(e) => setBatchId(e.target.value)}
      />

      <label>Certificate ID</label>
      <input
        type="text"
        placeholder="e.g. JAKIM-KC-001"
        value={certificateId}
        onChange={(e) => setCertificateId(e.target.value)}
      />

      <label>Expiry Date</label>
      <input
        type="date"
        value={expiryDate}
        onChange={(e) => setExpiryDate(e.target.value)}
      />

      <label>Certification Location</label>
      <input
        type="text"
        placeholder="e.g. Kuala Lumpur"
        value={location}
        onChange={(e) => setLocation(e.target.value)}
      />

      <button onClick={handleCertification} disabled={loading}>
        {loading ? "Processing..." : "Certify Batch"}
      </button>

      {message && <p>{message}</p>}
    </div>
  );
}

export default CertifyBatch;
