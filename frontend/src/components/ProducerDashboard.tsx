import { useEffect, useState } from "react";
import {
  getProducerStats,
  getProducerRecentActivity,
} from "../utils/contract";

type ProducerDashboardProps = {
  walletAddress: string;
};

function getActivityBadgeClass(type: string) {
  switch (type) {
    case "Batch Created":
      return "badge-created";

    case "Batch Certified":
      return "badge-certified";

    case "Transfer Initiated":
      return "badge-pending";

    case "Batch Transferred":
      return "badge-transferred";

    case "Tracking Updated":
      return "badge-tracking";

    default:
      return "badge-default";
  }
}

function ProducerDashboard({ walletAddress }: ProducerDashboardProps) {
  const [stats, setStats] = useState({
    batchesRegistered: 0,
    transfersInitiated: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activities, setActivities] = useState<any[]>([]);

  useEffect(() => {
    async function loadStats() {
      try {
        setLoading(true);
        setError("");

        const [result, recentActivities] = await Promise.all([
        getProducerStats(walletAddress),
        getProducerRecentActivity(walletAddress),
        ]);

        setStats(result);
        setActivities(recentActivities);
      } catch (err) {
        console.error("Failed to load producer statistics:", err);
        setError("Unable to load producer statistics.");
      } finally {
        setLoading(false);
      }
    }

    if (walletAddress) {
      loadStats();
    }
  }, [walletAddress]);

  if (loading) {
    return <p>Loading producer dashboard...</p>;
  }

  if (error) {
    return <p className="dashboard-error">{error}</p>;
  }

    return (
    <>
        <section className="producer-dashboard">
        <h2>Producer Overview</h2>

        <div className="dashboard-cards">
            <div className="card">
            <h3>Batches Registered</h3>
            <p>{stats.batchesRegistered}</p>
            </div>

            <div className="card">
            <h3>Transfers Initiated</h3>
            <p>{stats.transfersInitiated}</p>
            </div>
        </div>

        <p className="dashboard-description">
            Statistics based on your connected Producer wallet.
        </p>
        </section>

        <section className="recent-activity">
        <h2>Recent Activity</h2>

        {activities.length === 0 ? (
            <p>No recent activity available.</p>
        ) : (
            <div className="activity-list">
            {activities.map((activity, index) => (
                <div
                className="activity-item"
                key={`${activity.type}-${activity.timestamp}-${index}`}
                >
                <div className="activity-content">
                    <h3>
                    <span className={`activity-badge ${getActivityBadgeClass(activity.type)}`}>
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
                    {new Date(activity.timestamp * 1000).toLocaleString()}
                </div>
                </div>
            ))}
            </div>
        )}
        </section>
    </>
    );
}

export default ProducerDashboard;