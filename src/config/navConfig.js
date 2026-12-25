import { Users, FolderKanban, FileCheck2, LayoutDashboard } from "lucide-react";

export const NAV_ITEMS_BY_ROLE = {
  "System Administrator": [
    { label: "User Management", path: "/admin/users", icon: Users },
  ],
  CDE: [
    { label: "Shipments", path: "/shipments", icon: FolderKanban },
    { label: "Document Analysis", path: "/cde/analysis", icon: FileCheck2 },
  ],
  CCM: [
    { label: "Shipments", path: "/shipments", icon: FolderKanban },
    { label: "Verifications", path: "/ccm/verifications", icon: FileCheck2 },
  ],
};