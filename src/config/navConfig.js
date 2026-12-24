import { Users, LayoutDashboard, FileCheck2, FolderKanban } from "lucide-react";

export const NAV_ITEMS_BY_ROLE = {
  "System Administrator": [
    { label: "User Management", path: "/admin/users", icon: Users },
  ],
  CDE: [
    { label: "Shipments", path: "/cde/shipments", icon: FolderKanban },
    { label: "Document Analysis", path: "/cde/analysis", icon: FileCheck2 },
  ],
  CCM: [
    { label: "Dashboard", path: "/ccm/dashboard", icon: LayoutDashboard },
    { label: "Shipments", path: "/ccm/shipments", icon: FolderKanban },
    { label: "Verifications", path: "/ccm/verifications", icon: FileCheck2 },
  ],
};