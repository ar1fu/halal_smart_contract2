
import { useState } from "react";
import {
  Search,
  Package,
  MapPin,
  User,
  Wallet,
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  CircleAlert,
} from "lucide-react";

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

  const productStatus =
    productStatuses[Number(batch?.status)] ?? "Unknown";

  const transferStatus =
    transferStatuses[Number(batch?.transferStatus)] ?? "Unknown";

  return (
    <div className="view-batch">

      {/* Page Heading */}
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">SUPPLY CHAIN</span>
          <h2>View Product Batch</h2>
          <p>
            Search and view product information recorded on the blockchain.
          </p>
        </div>
      </div>

      {/* Search Section */}
      <section className="batch-search-card">
        <div className="section-heading">
          <div className="section-icon">
            <Search size={20} />
          </div>

          <div>
            <h3>Find a Product Batch</h3>
            <p>Enter the batch ID to retrieve its details.</p>
          </div>
        </div>

        <div className="batch-search-form">
          <div className="batch-input-group">
            <label htmlFor="batchId">Batch ID</label>

            <input
              id="batchId"
              type="text"
              placeholder="e.g. KC-MY-002"
              value={batchId}
              onChange={(e) => setBatchId(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !loading) {
                  handleSearch();
                }
              }}
            />
          </div>

          <button
            className="batch-search-button"
            onClick={handleSearch}
            disabled={loading}
          >
            <Search size={17} />
            {loading ? "Searching..." : "Search Batch"}
          </button>
        </div>

        {message && (
          <div className="batch-message">
            <CircleAlert size={17} />
            <span>{message}</span>
          </div>
        )}
      </section>

      {/* Batch Details */}
      {batch && (
        <section className="batch-details">

          <div className="batch-details-header">
            <div className="batch-title">
              <div className="batch-title-icon">
                <Package size={23} />
              </div>

              <div>
                <span className="page-eyebrow">PRODUCT INFORMATION</span>
                <h3>{batch.productName}</h3>
                <p>Batch ID: <strong>{batch.batchId}</strong></p>
              </div>
            </div>

            <span className={`batch-exists ${batch.exists ? "exists" : "not-exists"}`}>
              {batch.exists ? (
                <CheckCircle2 size={15} />
              ) : (
                <CircleAlert size={15} />
              )}
              {batch.exists ? "Verified on-chain" : "Not found"}
            </span>
          </div>

          <div className="batch-information-grid">

            <div className="batch-information-item">
              <span className="information-label">
                <Package size={15} />
                Product Name
              </span>
              <strong>{batch.productName}</strong>
            </div>

            <div className="batch-information-item">
              <span className="information-label">
                <MapPin size={15} />
                Origin
              </span>
              <strong>{batch.origin}</strong>
            </div>

            <div className="batch-information-item">
              <span className="information-label">
                <User size={15} />
                Producer
              </span>
              <strong className="wallet-address">
                {batch.producer}
              </strong>
            </div>

            <div className="batch-information-item">
              <span className="information-label">
                <Wallet size={15} />
                Current Owner
              </span>
              <strong className="wallet-address">
                {batch.currentOwner}
              </strong>
            </div>

            <div className="batch-information-item full-width">
              <span className="information-label">
                <ArrowLeftRight size={15} />
                Pending Recipient
              </span>
              <strong className="wallet-address">
                {batch.pendingRecipient}
              </strong>
            </div>

          </div>

          {/* Status Section */}
          <div className="batch-status-section">
            <h4>Batch Status</h4>

            <div className="batch-status-grid">

              <div className="batch-status-card">
                <span className="information-label">
                  <Package size={16} />
                  Product Status
                </span>

                <span className={`status-badge status-${productStatus.toLowerCase().replace(/\s+/g, "-")}`}>
                  {productStatus}
                </span>
              </div>

              <div className="batch-status-card">
                <span className="information-label">
                  <Clock size={16} />
                  Transfer Status
                </span>

                <span className={`status-badge transfer-${transferStatus.toLowerCase()}`}>
                  {transferStatus}
                </span>
              </div>

            </div>
          </div>

        </section>
      )}

    </div>
  );
}

export default ViewBatch;
