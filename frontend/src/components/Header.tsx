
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
      <div>
        <h1>Dashboard</h1>
        <p>Halal Supply Chain Tracking System</p>

        {networkStatus && (
          <p className="network-status">{networkStatus}</p>
        )}

        {roleName && (
          <p className="network-status">
            Account Role: {roleName}
          </p>
        )}

        {error && (
          <p className="wallet-error">{error}</p>
        )}
      </div>

      <button
        className="connect-button"
        onClick={onConnect}
      >
        {walletAddress
          ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`
          : "Connect Wallet"}
      </button>
    </header>
  );
}

export default Header;
