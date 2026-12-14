
import { useState } from "react";
import { getCertificationDetails } from "../utils/contract";

function CertificationDetails() {
  const [batchId, setBatchId] = useState("");
  const [certification, setCertification] = useState<any>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSearch() {
    try {
      setLoading(true);
      setMessage("");
      setCertification(null);

      if (!batchId.trim()) {
        setMessage("Please enter a Batch ID.");
        return;
      }

      const result = await getCertificationDetails(batchId.trim());

      // Temporary debugging logs
      console.log("Expiry timestamp:", result.expiryDate.toString());

      console.log(
        "Expiry date (UTC):",
        new Date(
          Number(result.expiryDate) * 1000
        ).toISOString()
      );

setCertification(result);

      setCertification(result);
    } catch (error) {
      console.error(error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to retrieve certification details."
      );
    } finally {
      setLoading(false);
    }
  }

  function formatDate(timestamp: bigint | number) {
    return new Date(Number(timestamp) * 1000).toLocaleString();
  }

  

  return (
    <div className="certification-details">
      <h2>Halal Certification Details</h2>

      <label>Batch ID</label>
      <input
        type="text"
        placeholder="e.g. KC-MY-001"
        value={batchId}
        onChange={(e) => setBatchId(e.target.value)}
      />

      <button onClick={handleSearch} disabled={loading}>
        {loading ? "Searching..." : "View Certification"}
      </button>

      {message && <p>{message}</p>}

      {certification && (
        <div className="certification-result">
          <h3>Certification Information</h3>

          <p>
            <strong>Certificate ID:</strong>{" "}
            {certification.certificateId}
          </p>

          <p>
            <strong>Issuing Authority:</strong>{" "}
            {certification.authority}
          </p>

          <p>
            <strong>Issue Date:</strong>{" "}
            {formatDate(certification.issueDate)}
          </p>

          <p>
            <strong>Expiry Date:</strong>{" "}
            {formatDate(certification.expiryDate)}
          </p>

          <p>
            <strong>Validity:</strong>{" "}
            {certification.isValid ? "Valid" : "Expired"}
          </p>
        </div>
      )}
    </div>
  );
}

export default CertificationDetails;
