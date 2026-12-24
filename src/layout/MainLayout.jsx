
import React from "react";
import Header from "./Header";

const navigation = {
  ADMIN: [
    { name: "Dashboard", path: "/dashboard" },
    { name: "Manage Users", path: "/users" },
  ],

  CDE: [
    { name: "Dashboard", path: "/dashboard" },
    { name: "Shipments", path: "/shipments" },
    { name: "Remarks", path: "/remarks" },
  ],

  CCM: [
    { name: "Dashboard", path: "/dashboard" },
    { name: "Shipments", path: "/shipments" },
    { name: "Referred Cases", path: "/referred-cases" },
    { name: "Remarks", path: "/remarks" },
  ],
};

const MainLayout = ({ user, children }) => {
  const navItems = navigation[user.role] || [];

  return (
    <div className="min-h-screen bg-gray-100">
      <Header user={user} navItems={navItems} />

      <main className="p-8">
        {children}
      </main>
    </div>
  );
};

export default MainLayout;
