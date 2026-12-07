"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Pagination from "@/components/Pagination";
import { useNotification } from "@/components/NotificationProvider";
import BackupDatabaseTab from "@/components/settings/BackupDatabaseTab";
import ProfilSekolahTab, { KepalaSekolahInfo } from "@/components/settings/ProfilSekolahTab";


export default function PengaturanPortalPage() {
  const { toast } = useNotification();
  const [activeTab, setActiveTab] = useState<"umum" | "profil" | "akun" | "backup">("umum");
  const [isLoading, setIsLoading] = useState(true);
  const [isForbidden, setIsForbidden] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  // State Konfigurasi Periode Akademik
  const [settings, setSettings] = useState({
    tahun_ajaran: "",
    semester_aktif: "ganjil",
  });
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // State Manajemen Akun, Role & Reset Password
  const [users, setUsers] = useState<any[]>([]);
  const [rolesList, setRolesList] = useState<{ id: number; nama_role: string }[]>([]);
  const [kepalaSekolah, setKepalaSekolah] = useState<KepalaSekolahInfo | null>(null);
  const [searchUser, setSearchUser] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [resetTarget, setResetTarget] = useState<any>(null);
  const [newPassword, setNewPassword] = useState("");
  const [isResetting, setIsResetting] = useState(false);
  const [roleTarget, setRoleTarget] = useState<any>(null);
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);
  const [isSavingRoles, setIsSavingRoles] = useState(false);
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    name: "",
    email: "",
    password: "",
    role_ids: [] as number[],
  });
  const [isCreatingUser, setIsCreatingUser] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const fetchSettings = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/settings`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        });

        if (res.status === 403) {
          if (!cancelled) setIsForbidden(true);
          return;
        }

        if (!res.ok) {
          throw new Error(`Gagal memuat pengaturan (HTTP ${res.status}).`);
        }

        const data = await res.json();
        if (cancelled) return;

        setSettings({
          tahun_ajaran: data.settings?.tahun_ajaran || "",
          semester_aktif: data.settings?.semester_aktif || "ganjil",
        });
        setUsers(data.users || []);
        setRolesList(data.roles || []);
        setKepalaSekolah(data.kepala_sekolah || null);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error && err.message.startsWith("Gagal memuat pengaturan")
              ? err.message
              : "Tidak dapat menghubungi server pengaturan. Silakan coba lagi."
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchSettings();

    return () => {
      cancelled = true;
    };
  }, [loadAttempt]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/settings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        body: JSON.stringify(settings),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal menyimpan pengaturan");

      toast.success(data.message || "Periode akademik berhasil disimpan.");
    } catch (err: any) {
      toast.error(err.message || "Terjadi kesalahan saat menyimpan pengaturan.");
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setIsResetting(true);

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/settings/users/${resetTarget.id}/reset-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          body: JSON.stringify({ new_password: newPassword }),
        }
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal mereset password");

      toast.success(data.message || "Password berhasil direset.");
      setResetTarget(null);
      setNewPassword("");
    } catch (err: any) {
      toast.error(err.message || "Terjadi kesalahan saat mereset password.");
    } finally {
      setIsResetting(false);
    }
  };

  const toggleRoleSelection = (roleId: number, currentIds: number[], setter: (ids: number[]) => void) => {
    setter(
      currentIds.includes(roleId)
        ? currentIds.filter((id) => id !== roleId)
        : [...currentIds, roleId]
    );
  };

  const handleSaveUserRoles = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleTarget) return;
    if (selectedRoleIds.length === 0) {
      toast.error("Minimal pilih 1 role untuk pengguna.");
      return;
    }

    setIsSavingRoles(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/settings/users/${roleTarget.id}/roles`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          body: JSON.stringify({ role_ids: selectedRoleIds }),
        }
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal memperbarui role pengguna");

      setUsers((prev) => prev.map((u) => (u.id === roleTarget.id ? data.user : u)));
      setKepalaSekolah(data.kepala_sekolah || null);
      toast.success(data.message || "Role pengguna berhasil diperbarui.");
      setRoleTarget(null);
    } catch (err: any) {
      toast.error(err.message || "Terjadi kesalahan saat memperbarui role.");
    } finally {
      setIsSavingRoles(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newUserForm.role_ids.length === 0) {
      toast.error("Minimal pilih 1 role untuk akun baru.");
      return;
    }

    setIsCreatingUser(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/settings/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        body: JSON.stringify(newUserForm),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal membuat akun pengguna");

      setUsers((prev) => [...prev, data.user].sort((a, b) => a.name.localeCompare(b.name)));
      setKepalaSekolah(data.kepala_sekolah || null);
      toast.success(data.message || "Akun pengguna berhasil dibuat.");
      setShowCreateUser(false);
      setNewUserForm({ name: "", email: "", password: "", role_ids: [] });
    } catch (err: any) {
      toast.error(err.message || "Terjadi kesalahan saat membuat akun.");
    } finally {
      setIsCreatingUser(false);
    }
  };

  if (isLoading) {
    return <div className="p-6 text-sm text-slate-500">Memuat pengaturan portal...</div>;
  }

  if (isForbidden) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        <p className="font-bold">Akses Ditolak</p>
        <p className="mt-1">Halaman pengaturan hanya dapat diakses oleh Administrator.</p>
        <Link href="/dashboard" className="mt-4 inline-block font-semibold underline">
          &larr; Kembali ke Beranda
        </Link>
      </div>
    );
  }

  if (loadError) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900"
      >
        <p className="font-semibold">Pengaturan belum dapat dimuat</p>
        <p className="mt-1">{loadError}</p>
        <button
          type="button"
          onClick={() => {
            setLoadError("");
            setIsLoading(true);
            setLoadAttempt((attempt) => attempt + 1);
          }}
          className="mt-4 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(searchUser.toLowerCase()) ||
      u.email.toLowerCase().includes(searchUser.toLowerCase())
  );

  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Pengaturan Portal SSO</h1>
        <p className="text-sm text-slate-500">
          Kelola periode tahun ajaran, profil &amp; KOP sekolah, reset kata sandi akun, dan backup database.
        </p>
      </div>

      {/* Tab Navigasi */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("umum")}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
            activeTab === "umum"
              ? "bg-brand-600 text-white"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          Periode Akademik
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("profil")}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
            activeTab === "profil"
              ? "bg-brand-600 text-white"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          Profil &amp; KOP Sekolah
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("akun")}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
            activeTab === "akun"
              ? "bg-brand-600 text-white"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          Manajemen Akun, Role &amp; Password
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("backup")}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
            activeTab === "backup"
              ? "bg-brand-600 text-white"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          Backup Database
        </button>
      </div>

      {/* TAB 1: PERIODE AKADEMIK */}
      {activeTab === "umum" && (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-2xl space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Tahun Ajaran Aktif
              </label>
              <input
                type="text"
                required
                value={settings.tahun_ajaran}
                onChange={(e) => setSettings({ ...settings, tahun_ajaran: e.target.value })}
                placeholder="2026/2027"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Semester Aktif
              </label>
              <select
                value={settings.semester_aktif}
                onChange={(e) => setSettings({ ...settings, semester_aktif: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
              >
                <option value="ganjil">Ganjil</option>
                <option value="genap">Genap</option>
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800">
            <strong>Perhatian:</strong> Mengubah Tahun Ajaran atau Semester aktif akan otomatis memfilter data operasional yang tampil di seluruh aplikasi (Mutaba&apos;ah, Kamar Asrama, dan Perizinan).
          </div>

          <div className="pt-1">
            <button
              type="submit"
              disabled={isSavingSettings}
              className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {isSavingSettings ? "Menyimpan..." : "Simpan Periode Akademik"}
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: PROFIL & KOP SEKOLAH */}
      {activeTab === "profil" && (
        <ProfilSekolahTab
          kepalaSekolah={kepalaSekolah}
          onManageAccounts={() => setActiveTab("akun")}
        />
      )}

      {/* TAB 3: MANAJEMEN AKUN, ROLE & RESET PASSWORD */}
      {activeTab === "akun" && (
        <div className="space-y-6">
          {/* Status Kepala Sekolah Aktif */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Identitas Kepala Sekolah Aktif
              </p>
              {kepalaSekolah ? (
                <p className="mt-0.5 text-sm text-slate-700">
                  <strong className="text-slate-900">{kepalaSekolah.nama}</strong>
                  {kepalaSekolah.nip ? ` (NIP. ${kepalaSekolah.nip})` : ""} &bull;{" "}
                  <span className="text-slate-500">{kepalaSekolah.email}</span>
                </p>
              ) : (
                <p className="mt-0.5 text-sm text-amber-700">
                  Belum ditentukan. Beri role <strong>Kepala Sekolah</strong> pada akun yang ada atau buat akun baru.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                const kepalaRole = rolesList.find((r) => r.nama_role === "Kepala Sekolah");
                setShowCreateUser(true);
                setRoleTarget(null);
                setResetTarget(null);
                setNewUserForm({
                  name: "",
                  email: "",
                  password: "",
                  role_ids: kepalaRole ? [kepalaRole.id] : [],
                });
              }}
              className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-brand-700"
            >
              + Tambah Akun Pengguna
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <h2 className="font-semibold text-slate-800">Daftar Akun Pengguna SSO</h2>
                <input
                  type="text"
                  placeholder="Cari nama atau email..."
                  value={searchUser}
                  onChange={(e) => {
                    setSearchUser(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-600">
                    <thead className="border-b border-slate-200 bg-slate-50 text-slate-800">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Nama Pengguna</th>
                        <th className="px-5 py-3 font-semibold">Email Login</th>
                        <th className="px-5 py-3 font-semibold">Role</th>
                        <th className="px-5 py-3 font-semibold">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-5 py-6 text-center text-slate-500">
                            Akun tidak ditemukan.
                          </td>
                        </tr>
                      ) : (
                        paginatedUsers.map((u) => (
                          <tr
                            key={u.id}
                            className={`hover:bg-slate-50 ${
                              resetTarget?.id === u.id || roleTarget?.id === u.id
                                ? "bg-brand-50/60"
                                : ""
                            }`}
                          >
                            <td className="px-5 py-3 font-medium text-slate-800">
                              <p>{u.name}</p>
                              {u.guru?.nip && (
                                <p className="text-[11px] font-normal text-slate-400">
                                  NIP. {u.guru.nip}
                                </p>
                              )}
                            </td>
                            <td className="px-5 py-3 text-slate-500">{u.email}</td>
                            <td className="px-5 py-3">
                              <div className="flex flex-wrap gap-1">
                                {u.roles?.map((r: any) => (
                                  <span
                                    key={r.id}
                                    className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                                      r.nama_role === "Kepala Sekolah"
                                        ? "bg-brand-100 text-brand-800"
                                        : "bg-slate-100 text-slate-700"
                                    }`}
                                  >
                                    {r.nama_role}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="px-5 py-3">
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRoleTarget(u);
                                    setSelectedRoleIds(u.roles?.map((r: any) => r.id) || []);
                                    setResetTarget(null);
                                    setShowCreateUser(false);
                                  }}
                                  className="rounded-md border border-brand-300 px-3 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50"
                                >
                                  Atur Role
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setResetTarget(u);
                                    setNewPassword("");
                                    setRoleTarget(null);
                                    setShowCreateUser(false);
                                  }}
                                  className="rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                >
                                  Reset Password
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <Pagination
                  currentPage={currentPage}
                  totalItems={filteredUsers.length}
                  itemsPerPage={itemsPerPage}
                  onPageChange={setCurrentPage}
                  onItemsPerPageChange={setItemsPerPage}
                />
              </div>
            </div>

            {/* Panel Samping: Tambah Akun / Atur Role / Reset Password */}
            <div className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              {showCreateUser ? (
                <form onSubmit={handleCreateUser} className="space-y-4">
                  <div className="border-b border-slate-100 pb-3">
                    <p className="text-xs text-slate-400">Buat Akun Baru</p>
                    <h3 className="text-base font-bold text-slate-800">Tambah Pengguna SSO</h3>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Nama Lengkap &amp; Gelar
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Dr. H. Ahmad Fauzi, M.Pd."
                      value={newUserForm.name}
                      onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Email Login
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="kepsek@sekolah.com"
                      value={newUserForm.email}
                      onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Password Awal (Minimal 6 karakter)
                    </label>
                    <input
                      type="text"
                      required
                      minLength={6}
                      placeholder="Minimal 6 karakter..."
                      value={newUserForm.password}
                      onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Pilih Role Akun
                    </label>
                    <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3">
                      {rolesList.map((role) => (
                        <label key={role.id} className="flex items-center gap-2 text-sm text-slate-700">
                          <input
                            type="checkbox"
                            checked={newUserForm.role_ids.includes(role.id)}
                            onChange={() =>
                              toggleRoleSelection(role.id, newUserForm.role_ids, (ids) =>
                                setNewUserForm({ ...newUserForm, role_ids: ids })
                              )
                            }
                            className="h-4 w-4 rounded border-slate-300 text-brand-600"
                          />
                          <span>{role.nama_role}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={isCreatingUser}
                      className="flex-1 rounded-lg bg-brand-600 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
                    >
                      {isCreatingUser ? "Menyimpan..." : "Buat Akun"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCreateUser(false)}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              ) : roleTarget ? (
                <form onSubmit={handleSaveUserRoles} className="space-y-4">
                  <div className="border-b border-slate-100 pb-3">
                    <p className="text-xs text-slate-400">Pengaturan Role Akun</p>
                    <h3 className="text-base font-bold text-slate-800">{roleTarget.name}</h3>
                    <p className="text-xs text-slate-500">{roleTarget.email}</p>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Hak Akses / Role Pengguna
                    </label>
                    <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                      {rolesList.map((role) => (
                        <label key={role.id} className="flex items-center gap-2.5 text-sm text-slate-700">
                          <input
                            type="checkbox"
                            checked={selectedRoleIds.includes(role.id)}
                            onChange={() =>
                              toggleRoleSelection(role.id, selectedRoleIds, setSelectedRoleIds)
                            }
                            className="h-4 w-4 rounded border-slate-300 text-brand-600"
                          />
                          <span>{role.nama_role}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={isSavingRoles}
                      className="flex-1 rounded-lg bg-brand-600 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
                    >
                      {isSavingRoles ? "Menyimpan..." : "Simpan Role"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoleTarget(null)}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              ) : !resetTarget ? (
                <div className="py-10 text-center text-sm text-slate-400">
                  Klik <strong>Atur Role</strong> untuk menetapkan jabatan (termasuk{" "}
                  <strong>Kepala Sekolah</strong>), klik <strong>Reset Password</strong> untuk mengubah kata sandi, atau klik <strong>+ Tambah Akun Pengguna</strong>.
                </div>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div className="border-b border-slate-100 pb-3">
                    <p className="text-xs text-slate-400">Reset Password Akun</p>
                    <h3 className="text-base font-bold text-slate-800">{resetTarget.name}</h3>
                    <p className="text-xs text-slate-500">{resetTarget.email}</p>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Password Baru (Minimal 6 karakter)
                    </label>
                    <input
                      type="text"
                      required
                      minLength={6}
                      placeholder="Masukkan password baru..."
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={isResetting}
                      className="flex-1 rounded-lg bg-brand-600 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
                    >
                      {isResetting ? "Memproses..." : "Simpan Password"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setResetTarget(null)}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: BACKUP DATABASE */}
      {activeTab === "backup" && <BackupDatabaseTab />}
    </div>
  );
}