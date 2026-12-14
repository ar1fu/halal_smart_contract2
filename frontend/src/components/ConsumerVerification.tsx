
import { useState } from "react";
import {
  getBatchDetails,
  getCertificationDetails,
  getTrackingHistory,
} from "../utils/contract";

function ConsumerVerification() {
  const [batchId, setBatchId] = useState("");
  const [batch, setBatch] = useState<any>(null);
  const [certification, setCertification] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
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

  function formatDate(timestamp: bigint | number) {
    return new Date(
      Number(timestamp) * 1000
    ).toLocaleString();
  }

  function shortenAddress(address: string) {
    if (!address) return "N/A";

    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }

  async function copyAddress(address: string) {
    try {
      await navigator.clipboard.writeText(address);
      setMessage("Wallet address copied successfully!");
    } catch (error) {
      console.error(error);
      setMessage("Unable to copy wallet address.");
    }
  }

  async function handleVerification() {
    try {
      setLoading(true);
      setMessage("");

      setBatch(null);
      setCertification(null);
      setHistory([]);

      if (!batchId.trim()) {
        setMessage("Please enter a Batch ID.");
        return;
      }

      // Retrieve product details
      const batchResult = await getBatchDetails(
        batchId.trim()
      );

      setBatch(batchResult);

      // Retrieve halal certification
      const certificationResult =
        await getCertificationDetails(batchId.trim());

      setCertification(certificationResult);

      // Retrieve supply chain history
      const historyResult = await getTrackingHistory(
        batchId.trim()
      );

      setHistory(historyResult);

    } catch (error) {
      console.error(error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to verify product information."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="consumer-verification">
      <h2>Consumer Product Verification</h2>

      <p>
        Verify product information, halal certification,
        and supply chain history.
      </p>

      <label>Batch ID</label>

      <input
        type="text"
        placeholder="Enter Batch ID"
        value={batchId}
        onChange={(e) => setBatchId(e.target.value)}
      />

      <button
        onClick={handleVerification}
        disabled={loading}
      >
        {loading ? "Verifying..." : "Verify Product"}
      </button>

      {message && <p>{message}</p>}

      {batch && (
        <>
          <div className="verification-section">
            <h3>Product Information</h3>

            <p><strong>Batch ID:</strong> {batch.batchId}</p>
            <p><strong>Product:</strong> {batch.productName}</p>
            <p><strong>Origin:</strong> {batch.origin}</p>
            <p>
              <strong>Producer:</strong>{" "}
              {shortenAddress(batch.producer)}
              <button
                onClick={() => copyAddress(batch.producer)}
              >
                Copy
              </button>
            </p>
            <p>
              <strong>Current Owner:</strong>{" "}
              {shortenAddress(batch.currentOwner)}
              <button
                onClick={() => copyAddress(batch.currentOwner)}
              >
                Copy
              </button>
            </p>
            <p>
              <strong>Product Status:</strong>{" "}
              {productStatuses[Number(batch.status)]}
            </p>
            <p>
              <strong>Transfer Status:</strong>{" "}
              {transferStatuses[Number(batch.transferStatus)]}
            </p>
          </div>

          {certification && (
            <div className="verification-section">
              <h3>Halal Certification</h3>

              <p>
                <strong>Certificate ID:</strong>{" "}
                {certification.certificateId}
              </p>

              <p>
                <strong>Issuing Authority:</strong>{" "}
                {shortenAddress(certification.authority)}
                <button
                  onClick={() => copyAddress(certification.authority)}
                >
                  Copy
                </button>
              </p>

              <p>
                <strong>Issue Date:</strong>{" "}
                {formatDate(certification.issueDate)}
              </p>

              <p>
                <strong>Expiry Date:</strong>{" "}
                {formatDate(certification.expiryDate)}
              </p>

              <div
                className={`certification-status ${
                  certification.isValid ? "valid" : "expired"
                }`}
              >
                <div className="certification-status-icon">
                  {certification.isValid ? "✓" : "!"}
                </div>

                <div>
                  <strong>Certification Validity</strong>
                  <p>
                    {certification.isValid
                      ? "Valid Certification"
                      : "Expired Certification"}
                  </p>
                </div>
              </div>
            </div>
          )}

          
          <div className="verification-section">
            <h3>Supply Chain Journey</h3>

            {history.length === 0 ? (
              <p>No tracking history available.</p>
            ) : (
              <div className="tracking-timeline">
                {history.map((record, index) => (
                  <div className="timeline-item" key={index}>
                    <div className="timeline-marker">
                      <span>{index + 1}</span>
                    </div>

                    <div className="timeline-content">
                      <div className="timeline-heading">
                        <h4>
                          {productStatuses[Number(record.status)]}
                        </h4>

                        <span className="timeline-completed">
                          Completed
                        </span>
                      </div>

                      <p>
                        <strong>Participant:</strong>{" "}
                        {shortenAddress(record.participant)}
                        <button
                          className="copy-button"
                          onClick={() => copyAddress(record.participant)}
                        >
                          Copy
                        </button>
                      </p>

                      <p>
                        <strong>Location:</strong>{" "}
                        {record.location}
                      </p>

                      <p>
                        <strong>Remarks:</strong>{" "}
                        {record.remarks}
                      </p>

                      <p className="timeline-date">
                        {formatDate(record.timestamp)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="verification-disclaimer">
              <h4>Important Verification Notice</h4>

              <p>
                This platform provides blockchain-based verification
                of recorded product information, halal certification
                details, and supply chain activities.
              </p>

              <p>
                Blockchain technology helps protect the integrity
                of recorded information. However, it does not
                independently verify the physical condition or
                halal status of the product. Consumers should
                refer to the relevant issuing authority for
                official certification confirmation.
              </p>
            </div>
          </div>

        </>
      )}
    </div>
  );
}

export default ConsumerVerification;
