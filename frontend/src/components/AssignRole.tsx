
import { useState } from "react";
import {
  ShieldCheck,
  Wallet,
  Users,
  Factory,
  Award,
  Truck,
  Store,
  LoaderCircle,
  UserPlus,
  LockKeyhole,
} from "lucide-react";

import { getContractWithSigner } from "../utils/contract";

function AssignRole() {
  const [address, setAddress] = useState("");
  const [role, setRole] = useState("2");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const roleDetails: Record<string, { name: string; description: string }> = {
    "2": {
      name: "Producer",
      description: "Registers new product batches into the supply chain.",
    },
    "3": {
      name: "Halal Authority",
      description: "Reviews and issues halal certification for product batches.",
    },
    "4": {
      name: "Distributor",
      description: "Receives and transfers certified products.",
    },
    "5": {
      name: "Retailer",
      description: "Receives products for retail distribution.",
    },
  };

  async function handleAssignRole() {
    try {
      setLoading(true);
      setMessage("");

      if (!address.trim()) {
        setMessage("Please enter a participant wallet address.");
        return;
      }

      const contract = await getContractWithSigner();

      const transaction = await contract.addParticipant(
        address.trim(),
        Number(role)
      );

      setMessage("Transaction submitted. Waiting for confirmation...");

      await transaction.wait();

      setMessage("Participant role assigned successfully!");

      setAddress("");
    } catch (error) {
      console.error(error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Failed to assign participant role."
      );
    } finally {
      setLoading(false);
    }
  }

  const messageType = message.includes("successfully")
    ? "message-success"
    : message.includes("Waiting")
      ? "message-pending"
      : "message-error";

  const selectedRole = roleDetails[role];

  return (
    <div className="assign-role-page">

      <div className="page-heading">
        <div>
          <span className="page-eyebrow">ADMINISTRATION</span>
          <h2>Assign Participant Role</h2>
          <p>Manage participant access and permissions within the supply chain.</p>
        </div>
      </div>

      <div className="role-assignment-layout">

        {/* Assignment Form */}
        <div className="role-assignment-card">

          <div className="section-heading">
            <div className="section-icon">
              <UserPlus size={20} />
            </div>

            <div>
              <h3>Participant Information</h3>
              <p>Enter a wallet address and select its participant role.</p>
            </div>
          </div>

          <div className="role-assignment-form">

            <div className="form-field">
              <label>Wallet Address</label>

              <div className="input-with-icon">
                <Wallet size={18} />

                <input
                  type="text"
                  placeholder="Enter participant wallet address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <span className="field-hint">
                Enter the participant's Ethereum wallet address.
              </span>
            </div>

            <div className="form-field">
              <label>Participant Role</label>

              <div className="role-select-wrapper">
                <Users size={18} />

                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="2">Producer</option>
                  <option value="3">Halal Authority</option>
                  <option value="4">Distributor</option>
                  <option value="5">Retailer</option>
                </select>
              </div>
            </div>

            {selectedRole && (
              <div className="selected-role-info">
                <div className="selected-role-icon">
                  {role === "2" ? (
                    <Factory size={20} />
                  ) : role === "3" ? (
                    <Award size={20} />
                  ) : role === "4" ? (
                    <Truck size={20} />
                  ) : (
                    <Store size={20} />
                  )}
                </div>

                <div>
                  <span>Selected Participant Role</span>
                  <strong>{selectedRole.name}</strong>
                  <p>{selectedRole.description}</p>
                </div>
              </div>
            )}

            <button
              className="role-submit-button"
              onClick={handleAssignRole}
              disabled={loading}
            >
              {loading ? (
                <>
                  <LoaderCircle size={18} className="loading-icon" />
                  Processing...
                </>
              ) : (
                <>
                  <UserPlus size={18} />
                  Assign Participant Role
                </>
              )}
            </button>

            {message && (
              <div className={`registration-message ${messageType}`}>
                {messageType === "message-success" ? (
                  <ShieldCheck size={18} />
                ) : messageType === "message-pending" ? (
                  <LoaderCircle size={18} />
                ) : (
                  <LockKeyhole size={18} />
                )}

                <span>{message}</span>
              </div>
            )}

          </div>
        </div>

        {/* Information Panel */}
        <div className="role-info-panel">

          <div className="role-info-icon">
            <ShieldCheck size={30} />
          </div>

          <h3>Participant Access Control</h3>

          <p>
            The Admin manages participant roles through the blockchain.
            Each role determines which supply chain operations a wallet
            address is authorised to perform.
          </p>

          <div className="role-info-divider" />

          <div className="role-info-item">
            <Factory size={19} />
            <div>
              <strong>Producer</strong>
              <span>Registers product batches.</span>
            </div>
          </div>

          <div className="role-info-item">
            <Award size={19} />
            <div>
              <strong>Halal Authority</strong>
              <span>Certifies product batches.</span>
            </div>
          </div>

          <div className="role-info-item">
            <Truck size={19} />
            <div>
              <strong>Distributor</strong>
              <span>Handles product transfers.</span>
            </div>
          </div>

          <div className="role-info-item">
            <Store size={19} />
            <div>
              <strong>Retailer</strong>
              <span>Receives products for retail.</span>
            </div>
          </div>

          <div className="role-info-divider" />

          <div className="role-admin-note">
            <LockKeyhole size={17} />
            <span>Role assignment is restricted to the Admin wallet.</span>
          </div>

        </div>
      </div>
    </div>
  );
}

export default AssignRole;
