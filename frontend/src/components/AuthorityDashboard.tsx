
import { useEffect, useState } from "react";
import {
  Award,
  ShieldCheck,
  Activity,
  Clock,
  Hash,
  Wallet,
  LoaderCircle,
  AlertCircle,
  FileCheck2,
} from "lucide-react";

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
    return (
      <div className="authority-state-card">
        <LoaderCircle size={30} className="loading-icon" />
        <h3>Loading Authority Dashboard</h3>
        <p>Retrieving your certification statistics and recent activity.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="authority-state-card authority-error-state">
        <AlertCircle size={30} />
        <h3>Unable to Load Dashboard</h3>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="authority-dashboard-page">

      {/* Page Heading */}
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">HALAL AUTHORITY PORTAL</span>
          <h2>Authority Dashboard</h2>
          <p>Monitor your halal certification activities and statistics.</p>
        </div>

        <div className="authority-wallet-badge">
          <Wallet size={16} />
          <span>
            {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
          </span>
        </div>
      </div>

      {/* Statistics */}
      <section className="authority-stats-section">

        <div className="authority-stat-card">
          <div className="authority-stat-top">
            <div>
              <span className="authority-stat-label">
                TOTAL CERTIFICATIONS
              </span>
              <h3>Batches Certified</h3>
            </div>

            <div className="authority-stat-icon">
              <Award size={23} />
            </div>
          </div>

          <div className="authority-stat-value">
            {stats.batchesCertified}
          </div>

          <div className="authority-stat-footer">
            <ShieldCheck size={15} />
            <span>Recorded certification activity</span>
          </div>
        </div>

        <div className="authority-overview-panel">
          <div className="authority-overview-icon">
            <ShieldCheck size={28} />
          </div>

          <div>
            <h3>Certification Overview</h3>
            <p>
              Review your certification records and monitor the
              product batches certified through your authority wallet.
            </p>
          </div>

          <div className="authority-overview-divider" />

          <div className="authority-overview-point">
            <FileCheck2 size={17} />
            <span>Blockchain-recorded certifications</span>
          </div>

          <div className="authority-overview-point">
            <Activity size={17} />
            <span>Recent certification activity</span>
          </div>
        </div>

      </section>

      {/* Recent Activity */}
      <section className="authority-activity-section">

        <div className="authority-activity-heading">
          <div className="section-heading">
            <div className="section-icon">
              <Activity size={20} />
            </div>

            <div>
              <h3>Recent Certification Activity</h3>
              <p>Latest certification events from your authority wallet.</p>
            </div>
          </div>

          <span className="authority-activity-count">
            {activities.length} {activities.length === 1 ? "Activity" : "Activities"}
          </span>
        </div>

        {activities.length === 0 ? (
          <div className="authority-empty-state">
            <div className="authority-empty-icon">
              <FileCheck2 size={26} />
            </div>

            <h3>No Certification Activity</h3>
            <p>
              Your recent certification records will appear here
              once you certify a product batch.
            </p>
          </div>
        ) : (
          <div className="authority-activity-list">

            {activities.map((activity, index) => (
              <div
                className="authority-activity-item"
                key={`${activity.type}-${activity.timestamp}-${index}`}
              >

                <div className="authority-activity-marker">
                  <ShieldCheck size={19} />
                </div>

                <div className="authority-activity-content">

                  <div className="authority-activity-top">
                    <span className="authority-activity-type">
                      {activity.type}
                    </span>

                    <span className="authority-activity-time">
                      <Clock size={14} />
                      {new Date(
                        activity.timestamp * 1000
                      ).toLocaleString()}
                    </span>
                  </div>

                  <div className="authority-activity-batch">
                    <Hash size={15} />
                    <span>Batch ID:</span>
                    <strong>{activity.batchId}</strong>
                  </div>

                  <p className="authority-activity-details">
                    {activity.details}
                  </p>

                  <div className="authority-activity-participant">
                    <Wallet size={14} />
                    <span>Authority:</span>
                    <strong>
                      {activity.participant.slice(0, 6)}...
                      {activity.participant.slice(-4)}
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

export default AuthorityDashboard;
