
import {
  LayoutDashboard,
  Users,
  PackagePlus,
  PackageSearch,
  ShieldCheck,
  ArrowLeftRight,
  MapPin,
  ScanSearch,
  Leaf,
} from "lucide-react";

type SidebarProps = {
  role: number;
  activePage: string;
  onNavigate: (page: string) => void;
};

function Sidebar({
  role,
  activePage,
  onNavigate,
}: SidebarProps) {

  const roleNames = [
    "Consumer",
    "Admin",
    "Producer",
    "Halal Authority",
    "Distributor",
    "Retailer",
  ];

  const rolePages: Record<number, string[]> = {
    0: ["Dashboard"],
    1: ["Dashboard", "Assign Roles"],
    2: [
      "Dashboard",
      "Register Batch",
      "View Batch",
      "Transfers",
      "Tracking",
    ],
    3: [
      "Dashboard",
      "View Batch",
      "Certification",
      "Tracking",
    ],
    4: [
      "Dashboard",
      "View Batch",
      "Transfers",
      "Tracking",
    ],
    5: [
      "Dashboard",
      "View Batch",
      "Transfers",
      "Tracking",
    ],
  };

  const pages = rolePages[role] ?? ["Dashboard"];

  const pageIcons: Record<string, React.ReactNode> = {
    "Dashboard": <LayoutDashboard size={19} />,
    "Assign Roles": <Users size={19} />,
    "Register Batch": <PackagePlus size={19} />,
    "View Batch": <PackageSearch size={19} />,
    "Certification": <ShieldCheck size={19} />,
    "Transfers": <ArrowLeftRight size={19} />,
    "Tracking": <MapPin size={19} />,
    "Consumer Verification": <ScanSearch size={19} />,
  };

  return (
    <aside className="sidebar">

      <div className="sidebar-brand">
        <div className="brand-icon">
          <Leaf size={23} />
        </div>

        <div>
          <h2>HalalTrack</h2>
          <p>SUPPLY CHAIN PLATFORM</p>
        </div>
      </div>

      <div className="sidebar-profile">
        <span className="profile-label">
          CURRENT ROLE
        </span>

        <div className="sidebar-role">
          <span className="role-indicator"></span>
          {roleNames[role] ?? "Consumer"}
        </div>
      </div>

      <div className="sidebar-section-label">
        WORKSPACE
      </div>

      <nav className="sidebar-nav">
        {pages.map((page) => (
          <button
            key={page}
            className={
              activePage === page ? "active" : ""
            }
            onClick={() => onNavigate(page)}
          >
            <span className="nav-icon">
              {pageIcons[page]}
            </span>

            <span>{page}</span>

            {activePage === page && (
              <span className="nav-active-indicator"></span>
            )}
          </button>
        ))}
      </nav>

      <div className="sidebar-section-label verification-label">
        PUBLIC ACCESS
      </div>

      <nav className="sidebar-nav">
        <button
          className={
            activePage === "Consumer Verification"
              ? "active"
              : ""
          }
          onClick={() => onNavigate("Consumer Verification")}
        >
          <span className="nav-icon">
            {pageIcons["Consumer Verification"]}
          </span>

          <span>Consumer Verification</span>

          {activePage === "Consumer Verification" && (
            <span className="nav-active-indicator"></span>
          )}
        </button>
      </nav>

      <div className="sidebar-footer">
        <div className="footer-status-dot"></div>
        <span>Ethereum Sepolia Network</span>
      </div>

    </aside>
  );
}

export default Sidebar;
