
import {
  Wallet,
  ShieldCheck,
  CircleCheck,
  AlertCircle,
} from "lucide-react";

type HeaderProps = {
  walletAddress: string;
  networkStatus: string;
  error: string;
  roleName: string;
  onConnect: () => void;
};

function Header({
  walletAddress,
  networkStatus,
  error,
  roleName,
  onConnect,
}: HeaderProps) {

  return (
    <header className="topbar">

      <div className="header-heading">
        <h1>Dashboard</h1>
        <p>Manage and monitor your halal supply chain.</p>
      </div>

      <div className="header-actions">

        <div className="header-account-info">

          {networkStatus && (
            <div className="header-network">
              {networkStatus.includes("Sepolia") ? (
                <CircleCheck size={15} />
              ) : (
                <AlertCircle size={15} />
              )}

              <span>{networkStatus}</span>
            </div>
          )}

          {roleName && (
            <div className="header-role">
              <ShieldCheck size={15} />
              <span>{roleName}</span>
            </div>
          )}

          {error && (
            <div className="wallet-error">
              <AlertCircle size={15} />
              <span>{error}</span>
            </div>
          )}

        </div>

        <button
          className="connect-button"
          onClick={onConnect}
        >
          <Wallet size={17} />

          <span>
            {walletAddress
              ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`
              : "Connect Wallet"}
          </span>
        </button>

      </div>

    </header>
  );
}

export default Header;
