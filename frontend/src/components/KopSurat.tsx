"use client";

import { useEffect, useRef } from "react";

export interface SchoolProfile {
  nama_yayasan?: string;
  nama_sekolah: string;
  alamat_sekolah?: string;
  telepon_sekolah?: string;
  email_sekolah?: string;
  website_sekolah?: string;
  logo_sekolah_url?: string | null;
  logo_instansi_url?: string | null;
}

function estimateFitCqw(text?: string): number {
  const len = text?.trim().length || 0;
  if (len === 0) return 10;
  return Number(Math.min(10, 92 / (len * 0.56)).toFixed(2));
}

export default function KopSurat({ profile }: { profile: SchoolProfile }) {
  const addressRef = useRef<HTMLParagraphElement>(null);
  const estimatedCqw = estimateFitCqw(profile.alamat_sekolah);

  useEffect(() => {
    const text = profile.alamat_sekolah?.trim();
    const el = addressRef.current;
    if (!text || !el) return;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const computed = window.getComputedStyle(el);
    ctx.font = `${computed.fontWeight} 100px ${computed.fontFamily}`;
    const measuredAt100Px = ctx.measureText(text).width;

    if (measuredAt100Px > 0) {
      // Skala cqw agar teks alamat (dengan margin aman 96%) selalu muat dalam 1 baris
      const exactCqw = Number(((96 * 100) / measuredAt100Px).toFixed(2));
      el.style.fontSize = `clamp(4px, ${exactCqw}cqw, 11px)`;
    }
  }, [profile.alamat_sekolah]);

  const kontakParts = [
    profile.telepon_sekolah ? `Telp. ${profile.telepon_sekolah}` : "",
    profile.email_sekolah ? `Email: ${profile.email_sekolah}` : "",
    profile.website_sekolah ? `Website: ${profile.website_sekolah}` : "",
  ].filter(Boolean);

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between gap-4 pb-3">
        {/* Logo Kiri (Sekolah) */}
        <div className="flex h-20 w-20 shrink-0 items-center justify-center">
          {profile.logo_sekolah_url && (
            <img
              src={profile.logo_sekolah_url}
              alt="Logo Sekolah"
              className="max-h-20 max-w-20 object-contain"
            />
          )}
        </div>

        {/* Teks Tengah */}
        <div
          className="min-w-0 flex-1 text-center leading-tight"
          style={{ containerType: "inline-size" }}
        >
          {profile.nama_yayasan && (
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-800 sm:text-sm">
              {profile.nama_yayasan}
            </p>
          )}
          <h1 className="mt-0.5 text-base font-extrabold uppercase tracking-wide text-slate-900 sm:text-xl">
            {profile.nama_sekolah}
          </h1>
          {profile.alamat_sekolah && (
            <p
              ref={addressRef}
              className="mt-1 whitespace-nowrap text-slate-700"
              style={{ fontSize: `clamp(4px, ${estimatedCqw}cqw, 11px)` }}
            >
              {profile.alamat_sekolah}
            </p>
          )}
          {kontakParts.length > 0 && (
            <p className="mt-0.5 text-[11px] text-slate-700">{kontakParts.join("  ")}</p>
          )}
        </div>

        {/* Logo Kanan (Instansi / Pemprov - Opsional) */}
        <div className="flex h-20 w-20 shrink-0 items-center justify-center">
          {profile.logo_instansi_url && (
            <img
              src={profile.logo_instansi_url}
              alt="Logo Instansi"
              className="max-h-20 max-w-20 object-contain"
            />
          )}
        </div>
      </div>

      {/* Garis Ganda Tebal-Tipis khas KOP Surat Resmi */}
      <div className="border-b-[3px] border-slate-900"></div>
      <div className="mt-[2px] border-b border-slate-900"></div>
    </div>
  );
}