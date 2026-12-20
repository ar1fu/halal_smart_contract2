
import { useState } from "react";
import {
  Search,
  ShieldCheck,
  ShieldAlert,
  Award,
  CalendarDays,
  Building2,
  Hash,
  LoaderCircle,
  FileCheck2,
} from "lucide-react";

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
    <div className="certification-details-page">

      <div className="page-heading">
        <div>
          <span className="page-eyebrow">HALAL VERIFICATION</span>
          <h2>Certification Details</h2>
          <p>Verify the halal certification status of a registered product batch.</p>
        </div>
      </div>

      <div className="cert-details-layout">

        <div className="cert-search-card">
          <div className="section-heading">
            <div className="section-icon">
              <Search size={20} />
            </div>
            <div>
              <h3>Find Certification</h3>
              <p>Enter the batch ID to retrieve its certification record.</p>
            </div>
          </div>

          <div className="form-field">
            <label>Batch ID</label>
            <div className="input-with-icon">
              <Hash size={18} />
              <input
                type="text"
                placeholder="e.g. KC-MY-001"
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !loading) handleSearch();
                }}
              />
            </div>
            <span className="field-hint">
              Enter the exact Batch ID registered on the blockchain.
            </span>
          </div>

          <button
            className="cert-search-button"
            onClick={handleSearch}
            disabled={loading}
          >
            {loading ? (
              <>
                <LoaderCircle size={18} className="loading-icon" />
                Searching...
              </>
            ) : (
              <>
                <Search size={18} />
                View Certification
              </>
            )}
          </button>

          {message && (
            <div className="registration-message message-error">
              <ShieldAlert size={18} />
              <span>{message}</span>
            </div>
          )}
        </div>

        <div className="cert-info-panel">
          <div className="cert-info-icon">
            <ShieldCheck size={30} />
          </div>

          <h3>Blockchain-Verified Records</h3>
          <p>
            Certification information is retrieved directly from the
            smart contract, providing transparent and traceable records.
          </p>

          <div className="cert-info-divider" />

          <div className="cert-info-point">
            <FileCheck2 size={18} />
            <span>Certificate identification</span>
          </div>

          <div className="cert-info-point">
            <Building2 size={18} />
            <span>Issuing authority information</span>
          </div>

          <div className="cert-info-point">
            <CalendarDays size={18} />
            <span>Certification validity period</span>
          </div>
        </div>
      </div>

      {certification && (
        <div className="cert-result-card">

          <div className="cert-result-header">
            <div className="section-heading">
              <div className="section-icon">
                <Award size={20} />
              </div>
              <div>
                <h3>Certification Information</h3>
                <p>Retrieved certification record</p>
              </div>
            </div>

            <span
              className={`cert-status-badge ${
                certification.isValid ? "cert-valid" : "cert-expired"
              }`}
            >
              {certification.isValid ? (
                <ShieldCheck size={15} />
              ) : (
                <ShieldAlert size={15} />
              )}
              {certification.isValid ? "Valid" : "Expired"}
            </span>
          </div>

          <div className="cert-result-grid">

            <div className="cert-detail-item">
              <span>Certificate ID</span>
              <strong>{certification.certificateId}</strong>
            </div>

            <div className="cert-detail-item">
              <span>Issuing Authority</span>
              <strong>{certification.authority}</strong>
            </div>

            <div className="cert-detail-item">
              <span>Issue Date</span>
              <strong>{formatDate(certification.issueDate)}</strong>
            </div>

            <div className="cert-detail-item">
              <span>Expiry Date</span>
              <strong>{formatDate(certification.expiryDate)}</strong>
            </div>

          </div>

          <div className="cert-result-footer">
            <ShieldCheck size={17} />
            <span>
              Certification information retrieved from the blockchain.
            </span>
          </div>
        </div>
      )}

    </div>
  );
}

export default CertificationDetails;
