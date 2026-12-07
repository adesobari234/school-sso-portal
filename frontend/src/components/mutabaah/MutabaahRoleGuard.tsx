"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

interface MutabaahDashboardData {
  user: {
    roles: string[];
  };
  siswa?: { id: number } | null;
  orang_tua?: {
    siswa?: { id: number; nama_lengkap: string; nisn: string | number }[];
  } | null;
  is_musyrif?: boolean;
}

const MutabaahSessionContext = createContext<MutabaahDashboardData | null>(null);

export function useMutabaahSession() {
  const session = useContext(MutabaahSessionContext);
  if (!session) {
    throw new Error("Sesi Mutaba'ah belum tersedia.");
  }
  return session;
}

export default function MutabaahRoleGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<MutabaahDashboardData | null>(null);
  const [isAllowed, setIsAllowed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const verifyModuleAccess = async () => {
      setIsLoading(true);
      setLoadError("");
      setIsAllowed(false);

      try {
        const token = localStorage.getItem("token");
        if (!token) {
          const currentUrl = window.location.pathname + window.location.search;
          router.replace(`/login?redirect=${encodeURIComponent(currentUrl)}`);
          return;
        }

        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/dashboard`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        });

        if (res.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          const currentUrl = window.location.pathname + window.location.search;
          router.replace(`/login?redirect=${encodeURIComponent(currentUrl)}`);
          return;
        }

        if (res.status === 403) {
          router.replace("/dashboard");
          return;
        }

        if (!res.ok) {
          throw new Error(`Gagal memuat sesi Mutaba'ah (HTTP ${res.status}).`);
        }

        const data: MutabaahDashboardData = await res.json();
        const roles: string[] = data?.user?.roles || [];
        const isAdmin = roles.includes("Admin");
        const isGuru = roles.includes("Guru");
        const isKepalaSekolah = roles.includes("Kepala Sekolah");
        const isSiswa = roles.includes("Siswa");
        const isOrangTua = roles.includes("Orang Tua");
        const isMusyrif = Boolean(data?.is_musyrif);

        const canAccessApp =
          isAdmin || isKepalaSekolah || isSiswa || isOrangTua || (isGuru && isMusyrif);
        if (!canAccessApp) {
          router.replace("/dashboard");
          return;
        }

        const adminOnlyPaths = [
          "/mutabaah/indikator",
          "/mutabaah/plotting",
          "/mutabaah/pengaturan",
        ];
        if (!isAdmin && adminOnlyPaths.some((path) => pathname.startsWith(path))) {
          router.replace("/mutabaah");
          return;
        }

        if (!cancelled) {
          setSession(data);
          setIsAllowed(true);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error && err.message.startsWith("Gagal memuat sesi Mutaba'ah")
              ? err.message
              : "Tidak dapat menghubungi server Mutaba'ah. Silakan coba lagi."
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    verifyModuleAccess();

    return () => {
      cancelled = true;
    };
  }, [loadAttempt, pathname, router]);

  if (loadError) {
    return (
      <div
        role="alert"
        className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 p-6 text-center text-sm text-slate-700"
      >
        <p className="font-semibold">Sesi Sistem Mutaba&apos;ah belum dapat dimuat.</p>
        <p>{loadError}</p>
        <button
          type="button"
          onClick={() => {
            setIsLoading(true);
            setLoadError("");
            setLoadAttempt((attempt) => attempt + 1);
          }}
          className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  if (isLoading || !isAllowed || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Memeriksa hak akses Sistem Mutaba&apos;ah...
      </div>
    );
  }

  return (
    <MutabaahSessionContext.Provider value={session}>
      {children}
    </MutabaahSessionContext.Provider>
  );
}
