
import { useState } from "react";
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
    <div className="tracking-history">
      <h2>Product Tracking History</h2>

      <label>Batch ID</label>
      <input
        type="text"
        placeholder="e.g. KC-MY-001"
        value={batchId}
        onChange={(e) => setBatchId(e.target.value)}
      />

      <button onClick={handleSearch} disabled={loading}>
        {loading ? "Searching..." : "View Tracking History"}
      </button>

      {message && <p>{message}</p>}

      {records.length > 0 && (
        <div className="tracking-records">
          <h3>Journey of {batchId}</h3>

          {records.map((record, index) => {
            const timestamp = Number(record.timestamp) * 1000;

            return (
              <div className="tracking-record" key={index}>
                <h4>
                  {productStatuses[Number(record.status)] ??
                    "Unknown Status"}
                </h4>

                <p>
                  <strong>Participant:</strong>{" "}
                  {record.participant}
                </p>

                <p>
                  <strong>Location:</strong>{" "}
                  {record.location}
                </p>

                <p>
                  <strong>Remarks:</strong>{" "}
                  {record.remarks}
                </p>

                <p>
                  <strong>Date:</strong>{" "}
                  {new Date(timestamp).toLocaleString()}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default TrackingHistory;
