
import { useState } from "react";
import {
  Search,
  Package,
  ShieldCheck,
  ShieldAlert,
  MapPin,
  CalendarDays,
  Wallet,
  Copy,
  Check,
  Truck,
  Store,
  Factory,
  Clock,
  FileCheck2,
  LoaderCircle,
  AlertCircle,
  Info,
  Hash,
  ArrowRightLeft,
} from "lucide-react";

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
      const batchResult = await getBatchDetails(batchId.trim());
      setBatch(batchResult);

      // Retrieve halal certification
      const certificationResult =
        await getCertificationDetails(batchId.trim());

      setCertification(certificationResult);

      // Retrieve supply chain history
      const historyResult = await getTrackingHistory(batchId.trim());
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

  function getStatusLabel(status: number, statuses: string[]) {
    return statuses[status] ?? "Unknown Status";
  }

  function getStatusIcon(status: number) {
    switch (status) {
      case 0:
        return Package;
      case 1:
        return ShieldCheck;
      case 2:
        return Truck;
      case 3:
        return Store;
      default:
        return Package;
    }
  }

  return (
    <div className="consumer-verification-page">

      {/* Page Heading */}
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">PUBLIC VERIFICATION PORTAL</span>
          <h2>Consumer Product Verification</h2>
          <p>
            Verify product information, halal certification and
            supply chain history using blockchain records.
          </p>
        </div>
      </div>

      {/* Search Section */}
      <div className="consumer-search-card">

        <div className="consumer-search-heading">
          <div className="consumer-search-icon">
            <Search size={22} />
          </div>

          <div>
            <h3>Verify Your Product</h3>
            <p>Enter the product Batch ID to retrieve its verification records.</p>
          </div>
        </div>

        <div className="consumer-search-form">
          <div className="consumer-search-input">
            <Hash size={19} />

            <input
              type="text"
              placeholder="Enter Batch ID (e.g. KC-MY-001)"
              value={batchId}
              onChange={(e) => setBatchId(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !loading) {
                  handleVerification();
                }
              }}
            />
          </div>

          <button
            className="consumer-verify-button"
            onClick={handleVerification}
            disabled={loading}
          >
            {loading ? (
              <>
                <LoaderCircle size={18} className="loading-icon" />
                Verifying...
              </>
            ) : (
              <>
                <Search size={18} />
                Verify Product
              </>
            )}
          </button>
        </div>

        {message && (
          <div className={`consumer-message ${
            message.includes("copied successfully")
              ? "consumer-message-success"
              : "consumer-message-error"
          }`}>
            {message.includes("copied successfully") ? (
              <Check size={17} />
            ) : (
              <AlertCircle size={17} />
            )}
            <span>{message}</span>
          </div>
        )}

      </div>

      {/* Verification Results */}
      {batch && (
        <div className="consumer-results">

          {/* Product Information */}
          <section className="consumer-result-card">

            <div className="consumer-section-heading">
              <div className="consumer-section-icon">
                <Package size={21} />
              </div>

              <div>
                <h3>Product Information</h3>
                <p>Basic information about the registered product.</p>
              </div>
            </div>

            <div className="consumer-product-highlight">
              <div>
                <span>PRODUCT NAME</span>
                <h3>{batch.productName}</h3>
              </div>

              <div className="consumer-batch-label">
                <span>BATCH ID</span>
                <strong>{batch.batchId}</strong>
              </div>
            </div>

            <div className="consumer-details-grid">

              <div className="consumer-detail-item">
                <MapPin size={17} />
                <div>
                  <span>Origin</span>
                  <strong>{batch.origin}</strong>
                </div>
              </div>

              <div className="consumer-detail-item">
                <Factory size={17} />
                <div>
                  <span>Producer</span>
                  <strong>{shortenAddress(batch.producer)}</strong>

                  {batch.producer && (
                    <button
                      className="consumer-copy-button"
                      onClick={() => copyAddress(batch.producer)}
                    >
                      <Copy size={12} />
                      Copy address
                    </button>
                  )}
                </div>
              </div>

              <div className="consumer-detail-item">
                <Wallet size={17} />
                <div>
                  <span>Current Owner</span>
                  <strong>{shortenAddress(batch.currentOwner)}</strong>

                  {batch.currentOwner && (
                    <button
                      className="consumer-copy-button"
                      onClick={() => copyAddress(batch.currentOwner)}
                    >
                      <Copy size={12} />
                      Copy address
                    </button>
                  )}
                </div>
              </div>

              <div className="consumer-detail-item">
                <ArrowRightLeft size={17} />
                <div>
                  <span>Transfer Status</span>
                  <strong>
                    {getStatusLabel(
                      Number(batch.transferStatus),
                      transferStatuses
                    )}
                  </strong>
                </div>
              </div>

            </div>

            <div className="consumer-product-footer">
              <span>Current Product Status</span>

              <span className={`consumer-product-status consumer-product-status-${Number(batch.status)}`}>
                {getStatusLabel(Number(batch.status), productStatuses)}
              </span>
            </div>

          </section>

          {/* Halal Certification */}
          {certification && (
            <section className="consumer-result-card">

              <div className="consumer-section-heading">
                <div className="consumer-section-icon">
                  <AwardIcon />
                </div>

                <div>
                  <h3>Halal Certification</h3>
                  <p>Certification information recorded on the blockchain.</p>
                </div>
              </div>

              <div className={`consumer-certification-banner ${
                certification.isValid
                  ? "consumer-cert-valid"
                  : "consumer-cert-expired"
              }`}>
                <div className="consumer-cert-status-icon">
                  {certification.isValid ? (
                    <ShieldCheck size={27} />
                  ) : (
                    <ShieldAlert size={27} />
                  )}
                </div>

                <div>
                  <span>CERTIFICATION VALIDITY</span>
                  <h3>
                    {certification.isValid
                      ? "Valid Certification"
                      : "Expired Certification"}
                  </h3>
                  <p>
                    {certification.isValid
                      ? "The recorded certification is currently marked as valid."
                      : "The recorded certification is marked as expired."}
                  </p>
                </div>
              </div>

              <div className="consumer-details-grid">

                <div className="consumer-detail-item">
                  <FileCheck2 size={17} />
                  <div>
                    <span>Certificate ID</span>
                    <strong>{certification.certificateId}</strong>
                  </div>
                </div>

                <div className="consumer-detail-item">
                  <Wallet size={17} />
                  <div>
                    <span>Issuing Authority</span>
                    <strong>{shortenAddress(certification.authority)}</strong>

                    {certification.authority && (
                      <button
                        className="consumer-copy-button"
                        onClick={() => copyAddress(certification.authority)}
                      >
                        <Copy size={12} />
                        Copy address
                      </button>
                    )}
                  </div>
                </div>

                <div className="consumer-detail-item">
                  <CalendarDays size={17} />
                  <div>
                    <span>Issue Date</span>
                    <strong>{formatDate(certification.issueDate)}</strong>
                  </div>
                </div>

                <div className="consumer-detail-item">
                  <CalendarDays size={17} />
                  <div>
                    <span>Expiry Date</span>
                    <strong>{formatDate(certification.expiryDate)}</strong>
                  </div>
                </div>

              </div>

            </section>
          )}

          {/* Supply Chain Journey */}
          <section className="consumer-result-card">

            <div className="consumer-section-heading">
              <div className="consumer-section-icon">
                <Truck size={21} />
              </div>

              <div>
                <h3>Supply Chain Journey</h3>
                <p>Recorded events throughout the product's journey.</p>
              </div>

              <span className="consumer-history-count">
                {history.length} {history.length === 1 ? "Record" : "Records"}
              </span>
            </div>

            {history.length === 0 ? (
              <div className="consumer-empty-history">
                <Clock size={25} />
                <h4>No Tracking History</h4>
                <p>No supply chain tracking records are currently available.</p>
              </div>
            ) : (
              <div className="consumer-timeline">

                {history.map((record, index) => {
                  const statusIndex = Number(record.status);
                  const StatusIcon = getStatusIcon(statusIndex);

                  return (
                    <div className="consumer-timeline-item" key={index}>

                      <div className="consumer-timeline-marker">
                        <div className="consumer-timeline-icon">
                          <StatusIcon size={18} />
                        </div>

                        {index !== history.length - 1 && (
                          <div className="consumer-timeline-line" />
                        )}
                      </div>

                      <div className="consumer-timeline-card">

                        <div className="consumer-timeline-header">
                          <div>
                            <span className="consumer-event-number">
                              SUPPLY CHAIN EVENT {index + 1}
                            </span>

                            <h4>
                              {getStatusLabel(statusIndex, productStatuses)}
                            </h4>
                          </div>

                          <span className="consumer-event-badge">
                            Recorded
                          </span>
                        </div>

                        <div className="consumer-timeline-details">

                          <div>
                            <span>Participant</span>
                            <strong>
                              {shortenAddress(record.participant)}
                            </strong>

                            {record.participant && (
                              <button
                                className="consumer-copy-button"
                                onClick={() => copyAddress(record.participant)}
                              >
                                <Copy size={12} />
                                Copy address
                              </button>
                            )}
                          </div>

                          <div>
                            <span>Location</span>
                            <strong>{record.location}</strong>
                          </div>

                          <div>
                            <span>Remarks</span>
                            <strong>{record.remarks || "No remarks provided"}</strong>
                          </div>

                          <div>
                            <span>Date & Time</span>
                            <strong>{formatDate(record.timestamp)}</strong>
                          </div>

                        </div>

                      </div>
                    </div>
                  );
                })}

              </div>
            )}

          </section>

          {/* Verification Disclaimer */}
          <div className="consumer-disclaimer">
            <div className="consumer-disclaimer-icon">
              <Info size={21} />
            </div>

            <div>
              <h4>Important Verification Notice</h4>

              <p>
                This platform provides blockchain-based verification of
                recorded product information, halal certification details
                and supply chain activities.
              </p>

              <p>
                Blockchain technology helps protect the integrity of
                recorded information. However, it does not independently
                verify the physical condition or halal status of the
                product. Consumers should refer to the relevant issuing
                authority for official certification confirmation.
              </p>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}

// Small icon component for the certification heading.
function AwardIcon() {
  return <FileCheck2 size={21} />;
}

export default ConsumerVerification;
