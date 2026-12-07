"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname } from "next/navigation";

interface AuthenticatedUser {
  name?: string;
  email?: string;
}

function AuthGuardContent({
  children,
  onAuthenticated,
}: {
  children: React.ReactNode;
  onAuthenticated?: (user: AuthenticatedUser) => void;
}) {
  const pathname = usePathname();
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [authError, setAuthError] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      setAuthError(false);
      const token = localStorage.getItem("token");

      if (!token) {
        const currentUrl = window.location.pathname + window.location.search;
        window.location.replace(`/login?redirect=${encodeURIComponent(currentUrl)}`);
        return;
      }

      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/user`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        });

        if (res.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          const currentUrl = window.location.pathname + window.location.search;
          window.location.replace(`/login?redirect=${encodeURIComponent(currentUrl)}`);
          return;
        }

        if (!res.ok) {
          setAuthError(true);
          return;
        }

        const user = await res.json();
        onAuthenticated?.(user);
        setIsAuthorized(true);
      } catch {
        setAuthError(true);
      }
    };

    checkAuth();
  }, [onAuthenticated, pathname]);

  if (authError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 p-6 text-center text-sm text-slate-600">
        <p className="font-semibold text-slate-800">Gagal memverifikasi sesi SSO dengan server.</p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
          >
            Coba Lagi
          </button>
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem("token");
              window.location.replace("/login");
            }}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Ke Halaman Login
          </button>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Memverifikasi sesi SSO...
      </div>
    );
  }

  return <>{children}</>;
}

export default function AuthGuard({
  children,
  onAuthenticated,
}: {
  children: React.ReactNode;
  onAuthenticated?: (user: AuthenticatedUser) => void;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
          Memverifikasi sesi SSO...
        </div>
      }
    >
      <AuthGuardContent onAuthenticated={onAuthenticated}>{children}</AuthGuardContent>
    </Suspense>
  );
}