
import { useState } from "react";
import {
  Search,
  MapPin,
  Clock,
  Package,
  ShieldCheck,
  Truck,
  Store,
  CircleDot,
  LoaderCircle,
  History,
  FileText,
} from "lucide-react";

import { getTrackingHistory } from "../utils/contract";

function TrackingHistory() {
  const [batchId, setBatchId] = useState("");
  const [records, setRecords] = useState<any[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const productStatuses = [
    "Created",
    "Certified",
    "In Transit",
    "At Retailer",
  ];

  const statusIcons = [
    Package,
    ShieldCheck,
    Truck,
    Store,
  ];

  async function handleSearch() {
    try {
      setLoading(true);
      setMessage("");
      setRecords([]);

      if (!batchId.trim()) {
        setMessage("Please enter a Batch ID.");
        return;
      }

      const result = await getTrackingHistory(batchId.trim());

      setRecords([...result]);

      if (result.length === 0) {
        setMessage("No tracking history found.");
      }
    } catch (error) {
      console.error(error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to retrieve tracking history."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="tracking-history-page">

      <div className="page-heading">
        <div>
          <span className="page-eyebrow">SUPPLY CHAIN TRANSPARENCY</span>
          <h2>Product Tracking History</h2>
          <p>Follow the journey of products throughout the supply chain.</p>
        </div>
      </div>

      <div className="tracking-search-layout">

        <div className="tracking-search-card">
          <div className="section-heading">
            <div className="section-icon">
              <Search size={20} />
            </div>
            <div>
              <h3>Track Product Batch</h3>
              <p>Enter a Batch ID to view its tracking history.</p>
            </div>
          </div>

          <div className="form-field">
            <label>Batch ID</label>

            <div className="input-with-icon">
              <Package size={18} />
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
              Enter the registered product batch ID.
            </span>
          </div>

          <button
            className="tracking-search-button"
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
                View Tracking History
              </>
            )}
          </button>

          {message && (
            <div className="registration-message message-error">
              <CircleDot size={18} />
              <span>{message}</span>
            </div>
          )}
        </div>

        <div className="tracking-info-panel">
          <div className="tracking-info-icon">
            <History size={30} />
          </div>

          <h3>Complete Product Journey</h3>

          <p>
            View the recorded history of a product batch, including
            important supply chain events and participant information.
          </p>

          <div className="tracking-info-divider" />

          <div className="tracking-info-point">
            <Package size={18} />
            <span>Product registration</span>
          </div>

          <div className="tracking-info-point">
            <ShieldCheck size={18} />
            <span>Halal certification</span>
          </div>

          <div className="tracking-info-point">
            <Truck size={18} />
            <span>Supply chain transfers</span>
          </div>

          <div className="tracking-info-point">
            <Store size={18} />
            <span>Retailer handover</span>
          </div>
        </div>
      </div>

      {records.length > 0 && (
        <div className="tracking-results-card">

          <div className="tracking-results-header">
            <div className="section-heading">
              <div className="section-icon">
                <History size={20} />
              </div>

              <div>
                <h3>Product Journey</h3>
                <p>Tracking records for batch {batchId}</p>
              </div>
            </div>

            <span className="tracking-record-count">
              {records.length} {records.length === 1 ? "Record" : "Records"}
            </span>
          </div>

          <div className="tracking-timeline">

            {records.map((record, index) => {
              const statusIndex = Number(record.status);
              const status =
                productStatuses[statusIndex] ?? "Unknown Status";

              const StatusIcon =
                statusIcons[statusIndex] ?? CircleDot;

              const timestamp = Number(record.timestamp) * 1000;

              return (
                <div className="tracking-timeline-item" key={index}>

                  <div className="tracking-timeline-marker">
                    <div className="tracking-marker-icon">
                      <StatusIcon size={19} />
                    </div>

                    {index !== records.length - 1 && (
                      <div className="tracking-timeline-line" />
                    )}
                  </div>

                  <div className="tracking-event-card">

                    <div className="tracking-event-header">
                      <div>
                        <span className="tracking-event-label">
                          SUPPLY CHAIN EVENT {index + 1}
                        </span>

                        <h4>{status}</h4>
                      </div>

                      <span
                        className={`tracking-status-badge tracking-status-${statusIndex}`}
                      >
                        {status}
                      </span>
                    </div>

                    <div className="tracking-event-details">

                      <div className="tracking-event-detail">
                        <div className="tracking-detail-icon">
                          <Package size={16} />
                        </div>

                        <div>
                          <span>Participant</span>
                          <strong>{record.participant}</strong>
                        </div>
                      </div>

                      <div className="tracking-event-detail">
                        <div className="tracking-detail-icon">
                          <MapPin size={16} />
                        </div>

                        <div>
                          <span>Location</span>
                          <strong>{record.location}</strong>
                        </div>
                      </div>

                      <div className="tracking-event-detail">
                        <div className="tracking-detail-icon">
                          <Clock size={16} />
                        </div>

                        <div>
                          <span>Date & Time</span>
                          <strong>
                            {new Date(timestamp).toLocaleString()}
                          </strong>
                        </div>
                      </div>

                      <div className="tracking-event-detail">
                        <div className="tracking-detail-icon">
                          <FileText size={16} />
                        </div>

                        <div>
                          <span>Remarks</span>
                          <strong>{record.remarks || "No remarks provided"}</strong>
                        </div>
                      </div>

                    </div>
                  </div>
                </div>
              );
            })}

          </div>

          <div className="tracking-results-footer">
            <ShieldCheck size={17} />
            <span>
              Tracking records retrieved from the blockchain.
            </span>
          </div>

        </div>
      )}

    </div>
  );
}

export default TrackingHistory;
