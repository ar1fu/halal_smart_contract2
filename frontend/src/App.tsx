
import { useState, useEffect, useCallback } from "react";

import "./App.css";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";

import AssignRole from "./components/AssignRole";
import RegisterBatch from "./components/RegisterBatch";
import ViewBatch from "./components/ViewBatch";
import CertifyBatch from "./components/CertifyBatch";
import InitiateTransfer from "./components/InitiateTransfer";
import AcceptTransfer from "./components/AcceptTransfer";
import TrackingHistory from "./components/TrackingHistory";
import CertificationDetails from "./components/CertificationDetails";
import ConsumerVerification from "./components/ConsumerVerification";
import ProducerDashboard from "./components/ProducerDashboard";
import AuthorityDashboard from "./components/AuthorityDashboard";
import DistributorDashboard from "./components/DistributorDashboard";
import RetailerDashboard from "./components/RetailerDashboard";
import AdminDashboard from "./components/AdminDashboard";

import {
  connectWallet,
  getConnectedWallet,
} from "./utils/wallet";
import {
  getParticipantRole,
} from "./utils/contract";
import {
  getDashboardData,
} from "./utils/contract";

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


function App() {
  const [walletAddress, setWalletAddress] = useState("");
  const [networkStatus, setNetworkStatus] = useState("");
  const [error, setError] = useState("");
  const [role, setRole] = useState(0);
  const [walletChecked, setWalletChecked] = useState(false);
  const [activePage, setActivePage] = useState("Dashboard");

  const roleNames = [
    "Unregistered",
    "Admin",
    "Producer",
    "Halal Authority",
    "Distributor",
    "Retailer",
  ];

  const syncWalletState = useCallback(async () => {
    try {
      const wallet = await getConnectedWallet();

      // No authorised wallet account
      if (!wallet) {
        setWalletAddress("");
        setRole(0);
        setNetworkStatus("");
        setError("");
        setActivePage("Dashboard");
        return;
      }

      setWalletAddress(wallet.address);

      // Check Sepolia network
      if (wallet.chainId !== 11155111) {
        setRole(0);
        setNetworkStatus(
          `Wrong network (Chain ID: ${wallet.chainId})`
        );
        setActivePage("Dashboard");
        return;
      }

      setNetworkStatus("Connected to Sepolia");

      // Retrieve participant role
      const participantRole = await getParticipantRole(
        wallet.address
      );

      setRole(participantRole);
      setActivePage("Dashboard");
      setError("");

    } catch (err) {
      console.error(err);
      setError("Unable to synchronise wallet information.");
    }
  }, []);

  async function handleConnectWallet() {
    try {
      setError("");

      // Request MetaMask connection
      await connectWallet();

      // Synchronise wallet, network and role
      await syncWalletState();

    } catch (err) {
      console.error(err);
      setError("Unable to synchronise wallet information.");
    } finally {
      setWalletChecked(true);
    }
  }

  useEffect(() => {
    if (!window.ethereum) return;

    // Check wallet when application loads
    syncWalletState();

    // Listen for MetaMask account changes
    window.ethereum.on(
      "accountsChanged",
      syncWalletState
    );

    // Listen for network changes
    window.ethereum.on(
      "chainChanged",
      syncWalletState
    );

    // Remove listeners when component unmounts
    return () => {
      window.ethereum.removeListener(
        "accountsChanged",
        syncWalletState
      );

      window.ethereum.removeListener(
        "chainChanged",
        syncWalletState
      );
    };
  }, [syncWalletState]);

  const [dashboardStats, setDashboardStats] = useState({
    totalBatches: 0,
    certifiedBatches: 0,
    pendingTransfers: 0,
  });

  const [recentActivities, setRecentActivities] = useState<any[]>([]);

  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");

  const loadDashboardStats = useCallback(async () => {
    try {
      setDashboardLoading(true);
      setDashboardError("");

      const result = await getDashboardData();

      setDashboardStats(result.stats);
      setRecentActivities(result.activities);

    } catch (err) {
      console.error("Failed to load dashboard data:", err);

      setDashboardError(
        "Unable to load dashboard data. Please try again."
      );

    } finally {
      setDashboardLoading(false);
    }
  }, []);

  useEffect(() => {
    if (walletChecked && role === 0) {
      loadDashboardStats();
    }
  }, [loadDashboardStats, walletChecked, role]);

  return (
    <div className="app">
      <Sidebar
        role={role}
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <main className="main-content">
        <Header
          walletAddress={walletAddress}
          networkStatus={networkStatus}
          error={error}
          roleName={walletAddress ? roleNames[role] : ""}
          onConnect={handleConnectWallet}
        />

        {activePage === "Dashboard" && (
          role === 1 ? (
            <AdminDashboard />
          ) : role === 2 ? (
            <ProducerDashboard walletAddress={walletAddress} />
          ) : role === 3 ? (
            <AuthorityDashboard walletAddress={walletAddress} />
          ) : role === 4 ? (
            <DistributorDashboard walletAddress={walletAddress} />
          ) : role === 5 ? (
            <RetailerDashboard walletAddress={walletAddress} />
          ) : (
            <>
            <section className="welcome">
              <h2>Welcome to HalalTrack</h2>
              <p>
                Monitor and manage halal product movement
                throughout the supply chain.
              </p>
            </section>

            {dashboardLoading ? (
              <p>Loading dashboard statistics...</p>
            ) : dashboardError ? (
              <p className="dashboard-error">{dashboardError}</p>
            ) : (
              <section className="dashboard-cards">
                <div className="card">
                  <h3>Total Batches</h3>
                  <p>{dashboardStats.totalBatches}</p>
                </div>

                <div className="card">
                  <h3>Certified Batches</h3>
                  <p>{dashboardStats.certifiedBatches}</p>
                </div>

                <div className="card">
                  <h3>Pending Transfers</h3>
                  <p>{dashboardStats.pendingTransfers}</p>
                </div>
              </section>
            )}

            <section className="recent-activity">
              <h2>Recent Activity</h2>

              {dashboardLoading ? (
                <p>Loading recent activity...</p>

              ) : dashboardError ? (
                <div className="activity-error">
                  <p>Unable to load recent activity.</p>

                  <button onClick={loadDashboardStats}>
                    Try Again
                  </button>
                </div>

              ) : recentActivities.length === 0 ? (
                <p>No recent activity available.</p>

              ) : (
                <div className="activity-list">
                  {recentActivities.map((activity, index) => (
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
          )
        )}

        {activePage === "Assign Roles" && role === 1 && (
          <AssignRole />
        )}

        {activePage === "Register Batch" && role === 2 && (
          <RegisterBatch onTransactionSuccess={loadDashboardStats} />
        )}

        {activePage === "View Batch" && role >= 2 && (
          <ViewBatch />
        )}

        {activePage === "Certification" && role === 3 && (
          <>
            <CertifyBatch onTransactionSuccess={loadDashboardStats} />
            <CertificationDetails />
          </>
        )}

        {activePage === "Transfers" && (
          <>
            {(role === 2 || role === 4) && (
              <InitiateTransfer onTransactionSuccess={loadDashboardStats} />
            )}

            {(role === 4 || role === 5) && (
              <AcceptTransfer onTransactionSuccess={loadDashboardStats} />
            )}
          </>
        )}

        {activePage === "Tracking" &&
          role >= 2 && role <= 5 && (
            <TrackingHistory />
          )}

        {activePage === "Consumer Verification" && (
          <ConsumerVerification />
        )}

      </main>
    </div>
  );
}

export default App;
