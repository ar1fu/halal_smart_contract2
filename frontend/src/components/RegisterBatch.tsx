
import { useState } from "react";
import {
  PackagePlus,
  Hash,
  Package,
  Globe,
  MapPin,
  CheckCircle2,
  CircleAlert,
  Loader2,
  ShieldCheck,
} from "lucide-react";

import { getContractWithSigner } from "../utils/contract";

type RegisterBatchProps = {
  onTransactionSuccess: () => void;
};

function RegisterBatch({ onTransactionSuccess }: RegisterBatchProps) {
  const [batchId, setBatchId] = useState("");
  const [productName, setProductName] = useState("Frozen King Crab");
  const [origin, setOrigin] = useState("Malaysia");
  const [location, setLocation] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegisterBatch() {
    try {
      setLoading(true);
      setMessage("");

      if (
        !batchId.trim() ||
        !productName.trim() ||
        !origin.trim() ||
        !location.trim()
      ) {
        setMessage("Please fill in all fields.");
        return;
      }

      const contract = await getContractWithSigner();

      const transaction = await contract.registerBatch(
        batchId.trim(),
        productName.trim(),
        origin.trim(),
        location.trim()
      );

      setMessage("Transaction submitted. Waiting for confirmation...");

      await transaction.wait();

      setMessage("Product batch registered successfully!");

      await onTransactionSuccess();

      setBatchId("");
      setLocation("");

    } catch (error) {
      console.error(error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Failed to register product batch."
      );
    } finally {
      setLoading(false);
    }
  }

  const isSuccess = message.includes("successfully!");
  const isWaiting = message.includes("Waiting for confirmation");
  const isError = message !== "" && !isSuccess && !isWaiting;

  return (
    <div className="register-batch">

      {/* Page Heading */}
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">PRODUCER WORKSPACE</span>
          <h2>Register Product Batch</h2>
          <p>
            Create a new product batch and record its information
            on the blockchain.
          </p>
        </div>
      </div>

      {/* Registration Layout */}
      <div className="registration-layout">

        {/* Registration Form */}
        <section className="registration-card">

          <div className="section-heading">
            <div className="section-icon">
              <PackagePlus size={20} />
            </div>

            <div>
              <h3>Batch Information</h3>
              <p>Enter the details of your product batch.</p>
            </div>
          </div>

          <div className="registration-form">

            <div className="form-field">
              <label htmlFor="register-batch-id">
                Batch ID
              </label>

              <div className="input-with-icon">
                <Hash size={17} />

                <input
                  id="register-batch-id"
                  type="text"
                  placeholder="e.g. KC-MY-001"
                  value={batchId}
                  onChange={(e) => setBatchId(e.target.value)}
                  disabled={loading}
                />
              </div>

              <span className="field-hint">
                Enter a unique identification number for this batch.
              </span>
            </div>

            <div className="form-field">
              <label htmlFor="register-product">
                Product Name
              </label>

              <div className="input-with-icon">
                <Package size={17} />

                <input
                  id="register-product"
                  type="text"
                  placeholder="Enter product name"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="register-origin">
                Country of Origin
              </label>

              <div className="input-with-icon">
                <Globe size={17} />

                <input
                  id="register-origin"
                  type="text"
                  placeholder="Enter country of origin"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="register-location">
                Current Location
              </label>

              <div className="input-with-icon">
                <MapPin size={17} />

                <input
                  id="register-location"
                  type="text"
                  placeholder="e.g. Port Klang"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  disabled={loading}
                />
              </div>

              <span className="field-hint">
                Specify where the product batch is currently located.
              </span>
            </div>

          </div>

          {/* Transaction Message */}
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

          {/* Submit Button */}
          <button
            className="register-submit-button"
            onClick={handleRegisterBatch}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={18} className="loading-icon" />
                Processing Transaction...
              </>
            ) : (
              <>
                <PackagePlus size={18} />
                Register Batch
              </>
            )}
          </button>

        </section>

        {/* Information Panel */}
        <aside className="registration-info">

          <div className="registration-info-icon">
            <ShieldCheck size={25} />
          </div>

          <h3>Blockchain Registration</h3>

          <p>
            Registering a product batch creates a permanent record
            on the Ethereum Sepolia blockchain.
          </p>

          <div className="registration-info-divider"></div>

          <h4>Registration Process</h4>

          <div className="registration-step">
            <span>01</span>
            <div>
              <strong>Enter Batch Details</strong>
              <p>Provide the product and location information.</p>
            </div>
          </div>

          <div className="registration-step">
            <span>02</span>
            <div>
              <strong>Submit Transaction</strong>
              <p>Approve the transaction using your connected wallet.</p>
            </div>
          </div>

          <div className="registration-step">
            <span>03</span>
            <div>
              <strong>Blockchain Confirmation</strong>
              <p>Your batch is registered after transaction confirmation.</p>
            </div>
          </div>

          <div className="registration-network">
            <span className="footer-status-dot"></span>
            Ethereum Sepolia Network
          </div>

        </aside>

      </div>
    </div>
  );
}

export default RegisterBatch;
