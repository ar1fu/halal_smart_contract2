
import { useState } from "react";
import {
  ArrowLeftRight,
  Hash,
  Wallet,
  ShieldCheck,
  CheckCircle2,
  CircleAlert,
  Loader2,
  Send,
  Package,
} from "lucide-react";

import { getContractWithSigner } from "../utils/contract";

type InitiateTransferProps = {
  onTransactionSuccess: () => void;
};

function InitiateTransfer({ onTransactionSuccess }: InitiateTransferProps) {
  const [batchId, setBatchId] = useState("");
  const [recipient, setRecipient] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleInitiateTransfer() {
    try {
      setLoading(true);
      setMessage("");

      if (!batchId.trim() || !recipient.trim()) {
        setMessage("Please fill in all fields.");
        return;
      }

      const contract = await getContractWithSigner();

      const transaction = await contract.initiateTransfer(
        batchId.trim(),
        recipient.trim()
      );

      setMessage("Transfer submitted. Waiting for confirmation...");

      await transaction.wait();

      setMessage("Transfer initiated successfully!");

      await onTransactionSuccess();

      setBatchId("");
      setRecipient("");
    } catch (error) {
      console.error(error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Failed to initiate transfer."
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
          <h2>Initiate Product Transfer</h2>
          <p>
            Transfer ownership of a product batch to the next participant.
          </p>
        </div>
      </div>

      <div className="transfer-layout">

        {/* Transfer Form */}
        <section className="transfer-form-card">

          <div className="section-heading">
            <div className="section-icon">
              <Send size={20} />
            </div>

            <div>
              <h3>Transfer Information</h3>
              <p>Provide the batch and recipient details.</p>
            </div>
          </div>

          <div className="transfer-form">

            <div className="form-field">
              <label htmlFor="transfer-batch-id">Batch ID</label>

              <div className="input-with-icon">
                <Hash size={17} />

                <input
                  id="transfer-batch-id"
                  type="text"
                  placeholder="e.g. KC-MY-001"
                  value={batchId}
                  onChange={(e) => setBatchId(e.target.value)}
                  disabled={loading}
                />
              </div>

              <span className="field-hint">
                Enter the ID of the product batch you want to transfer.
              </span>
            </div>

            <div className="form-field">
              <label htmlFor="transfer-recipient">
                Recipient Wallet Address
              </label>

              <div className="input-with-icon">
                <Wallet size={17} />

                <input
                  id="transfer-recipient"
                  type="text"
                  placeholder="Enter recipient wallet address"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  disabled={loading}
                />
              </div>

              <span className="field-hint">
                Enter the wallet address of the intended recipient.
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
            onClick={handleInitiateTransfer}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={18} className="loading-icon" />
                Processing Transaction...
              </>
            ) : (
              <>
                <ArrowLeftRight size={18} />
                Initiate Transfer
              </>
            )}
          </button>

        </section>

        {/* Information Panel */}
        <aside className="transfer-info-panel">

          <div className="transfer-info-icon">
            <ArrowLeftRight size={25} />
          </div>

          <h3>Product Ownership Transfer</h3>

          <p>
            Initiating a transfer creates a pending ownership request
            on the Ethereum Sepolia blockchain.
          </p>

          <div className="transfer-info-divider"></div>

          <h4>Transfer Process</h4>

          <div className="transfer-step">
            <span>01</span>
            <div>
              <strong>Select Product Batch</strong>
              <p>Identify the batch that you currently own.</p>
            </div>
          </div>

          <div className="transfer-step">
            <span>02</span>
            <div>
              <strong>Specify Recipient</strong>
              <p>Provide the intended participant's wallet address.</p>
            </div>
          </div>

          <div className="transfer-step">
            <span>03</span>
            <div>
              <strong>Await Acceptance</strong>
              <p>The recipient must accept the transfer to complete it.</p>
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

export default InitiateTransfer;
