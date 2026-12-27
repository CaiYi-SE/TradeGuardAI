import {
  Users,
  FolderKanban,
  MessageSquareText,
  FolderSymlink,
} from "lucide-react";

export const NAV_ITEMS_BY_ROLE = {
  "System Administrator": [
    { label: "User Management", path: "/admin/users", icon: Users },
  ],
  CDE: [
    { label: "Shipments", path: "/shipments", icon: FolderKanban },
    { label: "Remarks", path: "/remarks", icon: MessageSquareText },
  ],
  CCM: [
    { label: "Shipments", path: "/shipments", icon: FolderKanban },
    { label: "Referred Cases", path: "/referred-cases", icon: FolderSymlink },
    { label: "Remarks", path: "/remarks", icon: MessageSquareText },
  ],
};