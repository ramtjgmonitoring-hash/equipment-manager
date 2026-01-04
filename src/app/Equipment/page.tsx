"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabaseClient";

type Equipment = {
  id: string;
  name: string;
  category: string;
  status: string;
  location: string | null;
  serial_number: string | null;
};

const CATEGORIES = ["Pompa", "Engine", "Generator", "Compressor", "Custom"];
const STATUSES = ["Aktif", "Standby", "Rusak", "Maintenance"];

export default function EquipmentPage() {
  const [rows, setRows] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);

  // tambah/edit form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Pompa");
  const [status, setStatus] = useState("Aktif");
  const [location, setLocation] = useState("");
  const [serial, setSerial] = useState("");
  const [saving, setSaving] = useState(false);

  // search & filter
  const [q, setQ] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterLocation, setFilterLocation] = useState("");

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from("equipment")
      .select("id,name,category,status,location,serial_number")
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      alert("Gagal ambil data: " + error.message);
      setRows([]);
      setLoading(false);
      return;
    }

    setRows((data ?? []) as Equipment[]);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  function resetForm() {
    setEditingId(null);
    setName("");
    setCategory("Pompa");
    setStatus("Aktif");
    setLocation("");
    setSerial("");
  }

  function startEdit(r: Equipment) {
    setEditingId(r.id);
    setName(r.name);
    setCategory(r.category);
    setStatus(r.status);
    setLocation(r.location ?? "");
    setSerial(r.serial_number ?? "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save() {
    if (!name.trim()) {
      alert("Nama equipment wajib diisi.");
      return;
    }

    const payload = {
      name: name.trim(),
      category,
      status,
      location: location.trim() ? location.trim() : null,
      serial_number: serial.trim() ? serial.trim() : null,
    };

    setSaving(true);

    const res = editingId
      ? await supabase.from("equipment").update(payload).eq("id", editingId)
      : await supabase.from("equipment").insert(payload);

    setSaving(false);

    if (res.error) {
      console.error(res.error);
      alert((editingId ? "Gagal update: " : "Gagal tambah: ") + res.error.message);
      return;
    }

    resetForm();
    await load();
  }

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();

    return rows.filter((r) => {
      const matchQ =
        !qq ||
        r.name.toLowerCase().includes(qq) ||
        (r.serial_number ?? "").toLowerCase().includes(qq);

      const matchCat = !filterCategory || r.category === filterCategory;
      const matchStatus = !filterStatus || r.status === filterStatus;
      const matchLoc =
        !filterLocation ||
        (r.location ?? "").toLowerCase().includes(filterLocation.toLowerCase());

      return matchQ && matchCat && matchStatus && matchLoc;
    });
  }, [rows, q, filterCategory, filterStatus, filterLocation]);

  return (
    <main className="min-h-screen p-6 bg-gray-50">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold">Daftar Equipment</h1>
          <p className="text-gray-600">Tambah, cari/filter, dan edit (tanpa hapus)</p>
        </div>
        <Link className="text-sm underline" href="/">
          ← Dashboard
        </Link>
      </div>

      {/* FORM */}
      <div className="bg-white rounded shadow p-4 mb-4">
        <div className="font-semibold mb-3">
          {editingId ? "Edit Equipment" : "Tambah Equipment"}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
          <label className="block sm:col-span-2">
            <div className="text-xs text-gray-500 mb-1">Nama *</div>
            <input
              className="w-full border rounded px-3 py-2"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Pompa 1"
            />
          </label>

          <label className="block">
            <div className="text-xs text-gray-500 mb-1">Kategori</div>
            <select
              className="w-full border rounded px-3 py-2"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <div className="text-xs text-gray-500 mb-1">Status</div>
            <select
              className="w-full border rounded px-3 py-2"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <div className="text-xs text-gray-500 mb-1">Lokasi</div>
            <input
              className="w-full border rounded px-3 py-2"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Contoh: Workshop"
            />
          </label>

          <label className="block">
            <div className="text-xs text-gray-500 mb-1">Serial</div>
            <input
              className="w-full border rounded px-3 py-2"
              value={serial}
              onChange={(e) => setSerial(e.target.value)}
              placeholder="Opsional"
            />
          </label>
        </div>

        <div className="flex gap-2 mt-4">
          <button
            onClick={save}
            disabled={saving}
            className="px-4 py-2 rounded bg-black text-white disabled:opacity-60"
          >
            {saving ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Tambah"}
          </button>

          <button onClick={resetForm} className="px-4 py-2 rounded border" type="button">
            Batal
          </button>

          <button onClick={load} className="px-4 py-2 rounded border" type="button">
            Refresh
          </button>

          <div className="ml-auto text-sm text-gray-600 self-center">
            Total: <b>{rows.length}</b> | Hasil: <b>{filtered.length}</b>
          </div>
        </div>
      </div>

      {/* SEARCH */}
      <div className="bg-white rounded shadow p-4 mb-4">
        <div className="font-semibold mb-3">Search & Filter</div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <label className="block">
            <div className="text-xs text-gray-500 mb-1">Search (nama/serial)</div>
            <input
              className="w-full border rounded px-3 py-2"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ketik nama atau serial…"
            />
          </label>

          <label className="block">
            <div className="text-xs text-gray-500 mb-1">Kategori</div>
            <select
              className="w-full border rounded px-3 py-2"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
            >
              <option value="">Semua</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <div className="text-xs text-gray-500 mb-1">Status</div>
            <select
              className="w-full border rounded px-3 py-2"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="">Semua</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <div className="text-xs text-gray-500 mb-1">Lokasi (contains)</div>
            <input
              className="w-full border rounded px-3 py-2"
              value={filterLocation}
              onChange={(e) => setFilterLocation(e.target.value)}
              placeholder="Contoh: workshop"
            />
          </label>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="text-left p-3 font-semibold">Nama</th>
              <th className="text-left p-3 font-semibold">Kategori</th>
              <th className="text-left p-3 font-semibold">Status</th>
              <th className="text-left p-3 font-semibold">Lokasi</th>
              <th className="text-left p-3 font-semibold">Serial</th>
              <th className="text-left p-3 font-semibold">Aksi</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td className="p-4" colSpan={6}>
                  Loading…
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td className="p-4" colSpan={6}>
                  Tidak ada data
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="p-3">
                    {/* PENTING: pakai /Equipment (huruf besar) */}
                    <Link className="underline text-blue-600" href={`/Equipment/${r.id}`}>
                      {r.name}
                    </Link>
                  </td>
                  <td className="p-3">{r.category}</td>
                  <td className="p-3">{r.status}</td>
                  <td className="p-3">{r.location ?? "-"}</td>
                  <td className="p-3">{r.serial_number ?? "-"}</td>
                  <td className="p-3">
                    <button className="underline" onClick={() => startEdit(r)}>
                      Edit
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-gray-500 mt-3">
        URL: <code>/Equipment</code>
      </p>
    </main>
  );
}
