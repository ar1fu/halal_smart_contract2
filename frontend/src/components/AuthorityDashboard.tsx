
import { useEffect, useState } from "react";
import {
  getAuthorityStats,
  getAuthorityRecentActivity,
} from "../utils/contract";

type AuthorityDashboardProps = {
  walletAddress: string;
};

function AuthorityDashboard({ walletAddress }: AuthorityDashboardProps) {
  const [stats, setStats] = useState({
    batchesCertified: 0,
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
          getAuthorityStats(walletAddress),
          getAuthorityRecentActivity(walletAddress),
        ]);

        setStats(result);
        setActivities(recentActivities);
      } catch (err) {
        console.error("Failed to load authority statistics:", err);
        setError("Unable to load authority statistics.");
      } finally {
        setLoading(false);
      }
    }

    if (walletAddress) {
      loadStats();
    }
  }, [walletAddress]);

  if (loading) {
    return <p>Loading authority dashboard...</p>;
  }

  if (error) {
    return <p className="dashboard-error">{error}</p>;
  }

  return (
    <>
      <section className="authority-dashboard">
        <h2>Halal Authority Overview</h2>

        <div className="dashboard-cards">
          <div className="card">
            <h3>Batches Certified</h3>
            <p>{stats.batchesCertified}</p>
          </div>
        </div>

        <p className="dashboard-description">
          Statistics based on your connected Halal Authority wallet.
        </p>
      </section>

      <section className="recent-activity">
        <h2>Recent Certification Activity</h2>

        {activities.length === 0 ? (
          <p>No certification activity available.</p>
        ) : (
          <div className="activity-list">
            {activities.map((activity, index) => (
              <div
                className="activity-item"
                key={`${activity.type}-${activity.timestamp}-${index}`}
              >
                <div className="activity-content">
                  <h3>
                    <span className="activity-badge activity-certified">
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
                    Authority:{" "}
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

export default AuthorityDashboard;
