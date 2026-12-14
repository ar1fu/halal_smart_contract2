
import { useEffect, useState } from "react";
import {
  getDashboardStats,
  getRecentActivity,
} from "../utils/contract";

function AdminDashboard() {
  const [stats, setStats] = useState({
    totalBatches: 0,
    certifiedBatches: 0,
    pendingTransfers: 0,
  });

  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    try {
      setLoading(true);
      setError("");

      const [result, recentActivities] = await Promise.all([
        getDashboardStats(),
        getRecentActivity(),
      ]);

      setStats(result);
      setActivities(recentActivities);
    } catch (err) {
      console.error("Failed to load admin dashboard:", err);
      setError("Unable to load admin dashboard data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return <p>Loading admin dashboard...</p>;
  }

  if (error) {
    return (
      <div>
        <p className="dashboard-error">{error}</p>
        <button onClick={loadDashboard}>Retry</button>
      </div>
    );
  }

  function getActivityBadgeClass(type: string) {
    switch (type) {
      case "Batch Created":
        return "activity-created";
      case "Batch Certified":
        return "activity-certified";
      case "Transfer Initiated":
        return "activity-transfer";
      case "Batch Transferred":
        return "activity-transferred";
      case "Tracking Updated":
        return "activity-tracking";
      default:
        return "activity-transfer";
    }
  }

  return (
    <>
      <section className="admin-dashboard">
        <h2>System Overview</h2>

        <div className="dashboard-cards">
          <div className="card">
            <h3>Total Batches</h3>
            <p>{stats.totalBatches}</p>
          </div>

          <div className="card">
            <h3>Certified Batches</h3>
            <p>{stats.certifiedBatches}</p>
          </div>

          <div className="card">
            <h3>Pending Transfers</h3>
            <p>{stats.pendingTransfers}</p>
          </div>
        </div>

        <p className="dashboard-description">
          Overall statistics across the Halal Supply Chain Tracking System.
        </p>
      </section>

      <section className="recent-activity">
        <h2>Recent System Activity</h2>

        {activities.length === 0 ? (
          <p>No system activity available.</p>
        ) : (
          <div className="activity-list">
            {activities.map((activity, index) => (
              <div
                className="activity-item"
                key={`${activity.type}-${activity.timestamp}-${index}`}
              >
                <div className="activity-content">
                  <h3>
                    <span
                      className={`activity-badge ${getActivityBadgeClass(
                        activity.type
                      )}`}
                    >
                      {activity.type}
                    </span>
                  </h3>

                  <p className="activity-batch">
                    Batch ID: <strong>{activity.batchId}</strong>
                  </p>

                  <p className="activity-details">
                    {activity.details}
                  </p>

                  <p className="activity-participant">
                    Participant:{" "}
                    <span>
                      {activity.participant.slice(0, 6)}...
                      {activity.participant.slice(-4)}
                    </span>
                  </p>
                </div>

                <div className="activity-time">
                  {new Date(
                    activity.timestamp * 1000
                  ).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

export default AdminDashboard;
