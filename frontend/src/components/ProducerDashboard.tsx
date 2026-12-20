
import { useEffect, useState } from "react";
import {
  getProducerStats,
  getProducerRecentActivity,
} from "../utils/contract";

import {
  Package,
  ArrowRightLeft,
  Activity,
  Clock,
  Wallet,
  Factory,
  CheckCircle2,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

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
    return (
      <div className="producer-state-card">
        <LoaderCircle size={25} className="loading-icon" />
        <h3>Loading Producer Dashboard</h3>
        <p>Retrieving your production statistics and recent activity.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="producer-state-card producer-error-state">
        <AlertCircle size={25} />
        <h3>Unable to Load Dashboard</h3>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="producer-dashboard-page">

      {/* Dashboard Heading */}
      <div className="producer-dashboard-heading">
        <div>
          <span className="producer-eyebrow">PRODUCER WORKSPACE</span>
          <h2>Producer Overview</h2>
          <p>
            Monitor your registered batches and supply chain activities.
          </p>
        </div>

        <div className="producer-wallet-badge">
          <Wallet size={15} />
          <span>
            {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
          </span>
        </div>
      </div>

      {/* Statistics */}
      <section className="producer-stats-grid">

        <div className="producer-stat-card">
          <div className="producer-stat-top">
            <div className="producer-stat-icon producer-icon-green">
              <Package size={21} />
            </div>
            <span className="producer-stat-label">PRODUCTION</span>
          </div>

          <h3>{stats.batchesRegistered}</h3>
          <p>Batches Registered</p>
          <div className="producer-stat-footer">
            <CheckCircle2 size={14} />
            <span>Total batches registered by you</span>
          </div>
        </div>

        <div className="producer-stat-card">
          <div className="producer-stat-top">
            <div className="producer-stat-icon producer-icon-orange">
              <ArrowRightLeft size={21} />
            </div>
            <span className="producer-stat-label">TRANSFERS</span>
          </div>

          <h3>{stats.transfersInitiated}</h3>
          <p>Transfers Initiated</p>
          <div className="producer-stat-footer">
            <Activity size={14} />
            <span>Total transfers initiated by you</span>
          </div>
        </div>

      </section>

      {/* Producer Information */}
      <section className="producer-overview-panel">
        <div className="producer-overview-icon">
          <Factory size={22} />
        </div>

        <div>
          <h3>Production Overview</h3>
          <p>
            As a registered producer, you can create product batches,
            submit them for halal certification and initiate transfers
            to other participants in the supply chain.
          </p>
        </div>
      </section>

      {/* Recent Activity */}
      <section className="producer-activity-section">

        <div className="producer-activity-heading">
          <div>
            <h3>Recent Activity</h3>
            <p>Latest recorded activities associated with your wallet.</p>
          </div>

          <div className="producer-activity-count">
            <Activity size={14} />
            {activities.length} Activities
          </div>
        </div>

        {activities.length === 0 ? (
          <div className="producer-empty-state">
            <div className="producer-empty-icon">
              <Clock size={25} />
            </div>
            <h4>No Recent Activity</h4>
            <p>
              Your production and supply chain activities will appear here.
            </p>
          </div>
        ) : (
          <div className="producer-activity-list">
            {activities.map((activity, index) => (
              <div
                className="producer-activity-item"
                key={`${activity.type}-${activity.timestamp}-${index}`}
              >
                <div className="producer-activity-marker">
                  <div className="producer-activity-dot" />
                </div>

                <div className="producer-activity-content">

                  <div className="producer-activity-top">
                    <span
                      className={`activity-badge ${getActivityBadgeClass(activity.type)}`}
                    >
                      {activity.type}
                    </span>

                    <span className="producer-activity-time">
                      <Clock size={13} />
                      {new Date(activity.timestamp * 1000).toLocaleString()}
                    </span>
                  </div>

                  <div className="producer-activity-batch">
                    Batch ID: <strong>{activity.batchId}</strong>
                  </div>

                  <p className="producer-activity-description">
                    {activity.details}
                  </p>

                  <div className="producer-activity-participant">
                    <Wallet size={13} />
                    <span>Participant:</span>
                    <strong>
                      {activity.participant
                        ? `${activity.participant.slice(0, 6)}...${activity.participant.slice(-4)}`
                        : "N/A"}
                    </strong>
                  </div>

                </div>
              </div>
            ))}
          </div>
        )}

      </section>

    </div>
  );
}

export default ProducerDashboard;
