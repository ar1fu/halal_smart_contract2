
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

  return (
    <aside className="sidebar">
      <h2>HalalTrack</h2>

      <p className="sidebar-subtitle">
        Supply Chain System
      </p>

      <div className="sidebar-role">
        {roleNames[role] ?? "Consumer"}
      </div>

      <nav>
        {pages.map((page) => (
          <button
            key={page}
            className={
              activePage === page ? "active" : ""
            }
            onClick={() => onNavigate(page)}
          >
            {page}
          </button>
        ))}

        <button
          className={
            activePage === "Consumer Verification"
              ? "active"
              : ""
          }
          onClick={() => onNavigate("Consumer Verification")}
        >
          Consumer Verification
        </button>
      </nav>
    </aside>
  );
}

export default Sidebar;
