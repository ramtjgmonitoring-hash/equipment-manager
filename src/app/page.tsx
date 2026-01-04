"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabaseClient";

export default function DashboardPage() {
  const [total, setTotal] = useState(0);
  const [aktif, setAktif] = useState(0);
  const [rusak, setRusak] = useState(0);

  async function loadDashboard() {
    // ambil semua equipment
    const { data, error } = await supabase
      .from("equipment")
      .select("status");

    if (error) {
      console.error(error);
      return;
    }

    const rows = data ?? [];
    setTotal(rows.length);
    setAktif(rows.filter((r) => r.status === "Aktif").length);
    setRusak(
      rows.filter(
        (r) => r.status === "Rusak" || r.status === "Maintenance"
      ).length
    );
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  return (
    <main className="min-h-screen p-6 bg-gray-50">
      <h1 className="text-2xl font-bold mb-1">Equipment Manager</h1>
      <p className="text-gray-600 mb-4">
        Dashboard (data dari Supabase)
      </p>

      {/* TOMBOL MENU */}
      <div className="mb-6">
        <Link
          href="/Equipment"
          className="inline-block px-4 py-2 bg-black text-white rounded hover:bg-gray-800"
        >
          Lihat Daftar Equipment →
        </Link>
      </div>

      {/* KARTU DASHBOARD */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded shadow p-4">
          <div className="text-gray-500 text-sm">Total Equipment</div>
          <div className="text-3xl font-bold">{total}</div>
        </div>

        <div className="bg-white rounded shadow p-4">
          <div className="text-gray-500 text-sm">Aktif</div>
          <div className="text-3xl font-bold">{aktif}</div>
        </div>

        <div className="bg-white rounded shadow p-4">
          <div className="text-gray-500 text-sm">
            Rusak / Maintenance
          </div>
          <div className="text-3xl font-bold">{rusak}</div>
        </div>
      </div>
    </main>
  );
}
