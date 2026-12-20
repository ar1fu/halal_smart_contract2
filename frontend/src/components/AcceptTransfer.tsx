
import { useState } from "react";
import {
  ArrowLeftRight,
  Hash,
  PackageCheck,
  ShieldCheck,
  CheckCircle2,
  CircleAlert,
  Loader2,
  Check,
} from "lucide-react";

import { getContractWithSigner } from "../utils/contract";

type AcceptTransferProps = {
  onTransactionSuccess: () => void;
};

function AcceptTransfer({ onTransactionSuccess }: AcceptTransferProps) {
  const [batchId, setBatchId] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleAcceptTransfer() {
    try {
      setLoading(true);
      setMessage("");

      if (!batchId.trim()) {
        setMessage("Please enter a Batch ID.");
        return;
      }

      const contract = await getContractWithSigner();

      const transaction = await contract.acceptTransfer(
        batchId.trim()
      );

      setMessage("Transfer submitted. Waiting for confirmation...");

      await transaction.wait();

      setMessage("Transfer accepted successfully!");

      await onTransactionSuccess();

      setBatchId("");
    } catch (error) {
      console.error(error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Failed to accept transfer."
      );
    } finally {
      setLoading(false);
    }
  }

  const isSuccess = message.includes("successfully!");
  const isWaiting = message.includes("Waiting for confirmation");

  return (
    <div className="transfer-page">

      <div className="page-heading">
        <div>
          <span className="page-eyebrow">SUPPLY CHAIN OPERATIONS</span>
          <h2>Accept Product Transfer</h2>
          <p>
            Confirm an incoming product batch transfer to become its new owner.
          </p>
        </div>
      </div>

      <div className="transfer-layout">

        {/* Acceptance Form */}
        <section className="transfer-form-card">

          <div className="section-heading">
            <div className="section-icon">
              <PackageCheck size={20} />
            </div>

            <div>
              <h3>Transfer Acceptance</h3>
              <p>Enter the batch ID to accept the pending transfer.</p>
            </div>
          </div>

          <div className="transfer-form">

            <div className="form-field">
              <label htmlFor="accept-batch-id">Batch ID</label>

              <div className="input-with-icon">
                <Hash size={17} />

                <input
                  id="accept-batch-id"
                  type="text"
                  placeholder="e.g. KC-MY-001"
                  value={batchId}
                  onChange={(e) => setBatchId(e.target.value)}
                  disabled={loading}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !loading) {
                      handleAcceptTransfer();
                    }
                  }}
                />
              </div>

              <span className="field-hint">
                Enter the ID of the batch being transferred to your wallet.
              </span>
            </div>

          </div>

          {message && (
            <div className={`registration-message ${
              isSuccess ? "message-success" :
              isWaiting ? "message-pending" :
              "message-error"
            }`}>
              {isSuccess ? (
                <CheckCircle2 size={19} />
              ) : isWaiting ? (
                <Loader2 size={19} className="loading-icon" />
              ) : (
                <CircleAlert size={19} />
              )}

              <span>{message}</span>
            </div>
          )}

          <button
            className="transfer-submit-button"
            onClick={handleAcceptTransfer}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={18} className="loading-icon" />
                Processing Transaction...
              </>
            ) : (
              <>
                <Check size={18} />
                Accept Transfer
              </>
            )}
          </button>

        </section>

        {/* Information Panel */}
        <aside className="transfer-info-panel">

          <div className="transfer-info-icon">
            <ShieldCheck size={25} />
          </div>

          <h3>Confirm Product Ownership</h3>

          <p>
            Accepting a pending transfer updates the product's ownership
            information on the blockchain.
          </p>

          <div className="transfer-info-divider"></div>

          <h4>Acceptance Process</h4>

          <div className="transfer-step">
            <span>01</span>
            <div>
              <strong>Enter Batch ID</strong>
              <p>Identify the product batch awaiting your acceptance.</p>
            </div>
          </div>

          <div className="transfer-step">
            <span>02</span>
            <div>
              <strong>Confirm Transaction</strong>
              <p>Submit the acceptance using your connected wallet.</p>
            </div>
          </div>

          <div className="transfer-step">
            <span>03</span>
            <div>
              <strong>Ownership Updated</strong>
              <p>Ownership changes after blockchain confirmation.</p>
            </div>
          </div>

          <div className="transfer-network">
            <span className="footer-status-dot"></span>
            Ethereum Sepolia Network
          </div>

        </aside>

      </div>
    </div>
  );
}

export default AcceptTransfer;
