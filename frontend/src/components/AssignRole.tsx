
import { useState } from "react";
import { getContractWithSigner } from "../utils/contract";

function AssignRole() {
  const [address, setAddress] = useState("");
  const [role, setRole] = useState("2");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleAssignRole() {
    try {
      setLoading(true);
      setMessage("");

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

  return (
    <div className="assign-role">
      <h2>Assign Participant Role</h2>

      <label>Wallet Address</label>
      <input
        type="text"
        placeholder="Enter participant wallet address"
        value={address}
        onChange={(e) => setAddress(e.target.value)}
      />

      <label>Participant Role</label>
      <select
        value={role}
        onChange={(e) => setRole(e.target.value)}
      >
        <option value="2">Producer</option>
        <option value="3">Halal Authority</option>
        <option value="4">Distributor</option>
        <option value="5">Retailer</option>
      </select>

      <button onClick={handleAssignRole} disabled={loading}>
        {loading ? "Processing..." : "Assign Role"}
      </button>

      {message && <p>{message}</p>}
    </div>
  );
}

export default AssignRole;
