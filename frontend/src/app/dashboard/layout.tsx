"use client";

import { useState } from "react";
import AuthGuard from "@/components/AuthGuard";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";

function DashboardShell({
  children,
  user,
}: {
  children: React.ReactNode;
  user: { name?: string; email?: string } | null;
}) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex flex-1 flex-col">
        <Navbar user={user} />
        
        <main className="relative flex-1 p-6">
          {children}
        </main>
        
      </div>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<{ name?: string; email?: string } | null>(null);

  return (
    <AuthGuard onAuthenticated={setUser}>
      <DashboardShell user={user}>{children}</DashboardShell>
    </AuthGuard>
  );
}
