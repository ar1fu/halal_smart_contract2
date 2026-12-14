
import { useEffect, useState } from "react";
import {
  getDistributorStats,
  getDistributorRecentActivity,
} from "../utils/contract";

type DistributorDashboardProps = {
  walletAddress: string;
};

function DistributorDashboard({
  walletAddress,
}: DistributorDashboardProps) {
  const [stats, setStats] = useState({
    batchesOwned: 0,
    transfersReceived: 0,
  });

  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadStats() {
      try {
        setLoading(true);
        setError("");

        const [result, recentActivities] = await Promise.all([
          getDistributorStats(walletAddress),
          getDistributorRecentActivity(walletAddress),
        ]);

        setStats(result);
        setActivities(recentActivities);
      } catch (err) {
        console.error("Failed to load distributor statistics:", err);
        setError("Unable to load distributor statistics.");
      } finally {
        setLoading(false);
      }
    }

    if (walletAddress) {
      loadStats();
    }
  }, [walletAddress]);

  if (loading) {
    return <p>Loading distributor dashboard...</p>;
  }

  if (error) {
    return <p className="dashboard-error">{error}</p>;
  }

  return (
    <>
      <section className="distributor-dashboard">
        <h2>Distributor Overview</h2>

        <div className="dashboard-cards">
          <div className="card">
            <h3>Batches Currently Owned</h3>
            <p>{stats.batchesOwned}</p>
          </div>

          <div className="card">
            <h3>Transfers Received</h3>
            <p>{stats.transfersReceived}</p>
          </div>
        </div>

        <p className="dashboard-description">
          Statistics based on your connected Distributor wallet.
        </p>
      </section>

      <section className="recent-activity">
        <h2>Recent Transfer Activity</h2>

        {activities.length === 0 ? (
          <p>No transfer activity available.</p>
        ) : (
          <div className="activity-list">
            {activities.map((activity, index) => (
              <div
                className="activity-item"
                key={`${activity.type}-${activity.timestamp}-${index}`}
              >
                <div className="activity-content">
                  <h3>
                    <span className="activity-badge activity-transfer">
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

export default DistributorDashboard;
