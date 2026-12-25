import React from "react";
import { Outlet } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";

function MainLayout({ user }) {
  const storedUser = localStorage.getItem("user");
  const currentUser = user || (storedUser ? JSON.parse(storedUser) : null);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAF9]">
      <Header user={currentUser} />
      <main className="flex-1 w-full max-w-[1400px] mx-auto px-6 lg:px-12 py-8">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export default MainLayout;