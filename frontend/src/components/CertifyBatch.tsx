
import { useState } from "react";
import {
  Award,
  Hash,
  CalendarDays,
  MapPin,
  ShieldCheck,
  FileCheck2,
  LoaderCircle,
} from "lucide-react";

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

      // Refresh dashboard statistics and recent activity.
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

  const messageType = message.includes("successfully")
    ? "message-success"
    : message.includes("Waiting")
      ? "message-pending"
      : "message-error";

  return (
    <div className="certify-batch-page">

      <div className="page-heading">
        <div>
          <span className="page-eyebrow">HALAL AUTHORITY</span>
          <h2>Certify Product Batch</h2>
          <p>Issue halal certification for registered product batches.</p>
        </div>
      </div>

      <div className="certification-layout">

        {/* Certification Form */}
        <div className="registration-card">

          <div className="section-heading">
            <div className="section-icon">
              <Award size={20} />
            </div>

            <div>
              <h3>Certification Information</h3>
              <p>Provide the required details to certify a product batch.</p>
            </div>
          </div>

          <div className="registration-form">

            <div className="form-field">
              <label>Batch ID</label>

              <div className="input-with-icon">
                <Hash size={18} />
                <input
                  type="text"
                  placeholder="e.g. KC-MY-001"
                  value={batchId}
                  onChange={(e) => setBatchId(e.target.value)}
                />
              </div>

              <span className="field-hint">
                Enter the ID of the registered product batch.
              </span>
            </div>

            <div className="form-field">
              <label>Certificate ID</label>

              <div className="input-with-icon">
                <FileCheck2 size={18} />
                <input
                  type="text"
                  placeholder="e.g. JAKIM-KC-001"
                  value={certificateId}
                  onChange={(e) => setCertificateId(e.target.value)}
                />
              </div>
            </div>

            <div className="form-field">
              <label>Expiry Date</label>

              <div className="input-with-icon">
                <CalendarDays size={18} />
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                />
              </div>

              <span className="field-hint">
                Select a future date for certificate expiry.
              </span>
            </div>

            <div className="form-field">
              <label>Certification Location</label>

              <div className="input-with-icon">
                <MapPin size={18} />
                <input
                  type="text"
                  placeholder="e.g. Kuala Lumpur"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
            </div>

            <button
              className="register-submit-button"
              onClick={handleCertification}
              disabled={loading}
            >
              {loading ? (
                <>
                  <LoaderCircle size={18} className="loading-icon" />
                  Processing...
                </>
              ) : (
                <>
                  <ShieldCheck size={18} />
                  Certify Product Batch
                </>
              )}
            </button>

            {message && (
              <div className={`registration-message ${messageType}`}>
                {messageType === "message-success" ? (
                  <ShieldCheck size={18} />
                ) : messageType === "message-pending" ? (
                  <LoaderCircle size={18} />
                ) : (
                  <Award size={18} />
                )}

                <span>{message}</span>
              </div>
            )}

          </div>
        </div>

        {/* Information Panel */}
        <div className="registration-info">

          <div className="registration-info-icon">
            <ShieldCheck size={30} />
          </div>

          <h3>Halal Certification</h3>

          <p>
            The Halal Authority can issue certification for eligible
            product batches. Certification details are recorded on
            the blockchain for transparency and traceability.
          </p>

          <div className="registration-info-divider" />

          <div className="registration-step">
            <div className="registration-step-number">01</div>
            <div>
              <strong>Identify Product Batch</strong>
              <span>Enter the registered batch ID.</span>
            </div>
          </div>

          <div className="registration-step">
            <div className="registration-step-number">02</div>
            <div>
              <strong>Provide Certificate Details</strong>
              <span>Enter certificate ID and expiry date.</span>
            </div>
          </div>

          <div className="registration-step">
            <div className="registration-step-number">03</div>
            <div>
              <strong>Submit Certification</strong>
              <span>Confirm the transaction through your wallet.</span>
            </div>
          </div>

          <div className="registration-network">
            <span className="footer-status-dot" />
            Blockchain-powered certification
          </div>

        </div>
      </div>
    </div>
  );
}

export default CertifyBatch;
