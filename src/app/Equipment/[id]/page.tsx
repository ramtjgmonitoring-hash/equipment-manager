"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabase } from "../../../lib/supabaseClient";

type Equipment = {
  id: string;
  name: string;
  category: string;
  status: string;
  location: string | null;
  model: string | null;
  serial_number: string | null;
  install_date: string | null;
  last_maintenance_date: string | null;
  next_maintenance_date: string | null;
  created_at: string;
  updated_at: string;
};

type DocRow = {
  id: string;
  equipment_id: string;
  doc_type: string | null;
  file_name: string | null;
  file_path: string | null;
  public_url: string | null;
  created_at: string;
};

export default function EquipmentDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [row, setRow] = useState<Equipment | null>(null);
  const [docs, setDocs] = useState<DocRow[]>([]);
  const [loading, setLoading] = useState(true);

  // upload
  const [docType, setDocType] = useState("Foto");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const bucket = process.env.NEXT_PUBLIC_SUPABASE_BUCKET || "Equipment-files";

  async function loadDetail() {
    if (!id) return;
    setLoading(true);

    const { data, error } = await supabase
      .from("equipment")
      .select(
        "id,name,category,status,location,model,serial_number,install_date,last_maintenance_date,next_maintenance_date,created_at,updated_at"
      )
      .eq("id", id)
      .single();

    if (error) {
      console.error(error);
      alert("Gagal ambil detail: " + error.message);
      setLoading(false);
      return;
    }

    setRow(data as Equipment);
    setLoading(false);
  }

  async function loadDocs() {
    if (!id) return;

    const { data, error } = await supabase
      .from("equipment_documents")
      .select("id,equipment_id,doc_type,file_name,file_path,public_url,created_at")
      .eq("equipment_id", id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      alert("Gagal ambil daftar dokumen: " + error.message);
      return;
    }

    setDocs((data ?? []) as DocRow[]);
  }

  useEffect(() => {
    loadDetail();
    loadDocs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function safeFileName(name: string) {
    return name.replace(/[^\w.\-]+/g, "_");
  }

  function isImage(urlOrName: string) {
    const s = urlOrName.toLowerCase();
    return s.endsWith(".jpg") || s.endsWith(".jpeg") || s.endsWith(".png") || s.endsWith(".webp") || s.endsWith(".gif");
  }

  function isPdf(urlOrName: string) {
    return urlOrName.toLowerCase().endsWith(".pdf");
  }

  async function upload() {
    if (!id) return;
    if (!file) {
      alert("Pilih file dulu.");
      return;
    }

    // validasi sederhana
    const ok =
      file.type.startsWith("image/") ||
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!ok) {
      alert("Hanya boleh upload foto (image) atau PDF.");
      return;
    }

    setUploading(true);

    try {
      const ts = Date.now();
      const clean = safeFileName(file.name);
      const path = `equipment/${id}/${ts}-${clean}`;

      // 1) upload ke Storage
      const { error: upErr } = await supabase.storage
        .from(bucket)
        .upload(path, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type || undefined,
        });

      if (upErr) {
        console.error(upErr);
        alert("Upload gagal: " + upErr.message);
        return;
      }

      // 2) public url
      const { data: pub } = supabase.storage.from(bucket).getPublicUrl(path);
      const publicUrl = pub?.publicUrl ?? null;

      // 3) simpan metadata ke tabel
      const { error: insErr } = await supabase.from("equipment_documents").insert({
        equipment_id: id,
        doc_type: docType,
        file_name: file.name,
        file_path: path,
        public_url: publicUrl,
      });

      if (insErr) {
        console.error(insErr);
        alert("Simpan data dokumen gagal: " + insErr.message);
        return;
      }

      setFile(null);
      setDocType("Foto");
      await loadDocs();
      alert("Upload berhasil ✅");
    } finally {
      setUploading(false);
    }
  }

  async function removeDoc(d: DocRow) {
    const yes = confirm(`Hapus dokumen ini?\n\n${d.file_name ?? "-"}`);
    if (!yes) return;

    // 1) hapus dari storage dulu (kalau ada path)
    if (d.file_path) {
      const { error: stErr } = await supabase.storage.from(bucket).remove([d.file_path]);
      if (stErr) {
        console.error(stErr);
        alert("Gagal hapus file storage: " + stErr.message);
        return;
      }
    }

    // 2) hapus row tabel
    const { error: dbErr } = await supabase.from("equipment_documents").delete().eq("id", d.id);
    if (dbErr) {
      console.error(dbErr);
      alert("Gagal hapus data dokumen: " + dbErr.message);
      return;
    }

    await loadDocs();
    alert("Dokumen dihapus ✅");
  }

  const docsWithPreview = useMemo(() => {
    return docs.map((d) => {
      const url = d.public_url || "";
      const name = d.file_name || "";
      const img = url ? isImage(url) || isImage(name) : isImage(name);
      const pdf = url ? isPdf(url) || isPdf(name) : isPdf(name);
      return { ...d, _isImage: img, _isPdf: pdf };
    });
  }, [docs]);

  return (
    <main className="min-h-screen p-6 bg-gray-50">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold">Detail Equipment</h1>
          <p className="text-gray-600">ID: {id}</p>
        </div>
        <Link className="text-sm underline" href="/Equipment">
          ← Kembali ke daftar
        </Link>
      </div>

      {/* DETAIL */}
      <div className="bg-white rounded shadow p-4 mb-6">
        {loading ? (
          <div>Loading…</div>
        ) : !row ? (
          <div>Data tidak ditemukan.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Nama" value={row.name} />
            <Field label="Kategori" value={row.category} />
            <Field label="Status" value={row.status} />
            <Field label="Lokasi" value={row.location ?? "-"} />
            <Field label="Model" value={row.model ?? "-"} />
            <Field label="Serial Number" value={row.serial_number ?? "-"} />
            <Field label="Tanggal Install" value={row.install_date ?? "-"} />
            <Field label="Last Maintenance" value={row.last_maintenance_date ?? "-"} />
            <Field label="Next Maintenance" value={row.next_maintenance_date ?? "-"} />
          </div>
        )}
      </div>

      {/* UPLOAD */}
      <div className="bg-white rounded shadow p-4 mb-4">
        <div className="font-semibold mb-3">Upload Dokumen</div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="block">
            <div className="text-xs text-gray-500 mb-1">Jenis Dokumen</div>
            <select
              className="w-full border rounded px-3 py-2"
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
            >
              <option value="Foto">Foto</option>
              <option value="Manual PDF">Manual PDF</option>
              <option value="Laporan">Laporan</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </label>

          <label className="block sm:col-span-2">
            <div className="text-xs text-gray-500 mb-1">Pilih File (foto / PDF)</div>
            <input
              className="w-full border rounded px-3 py-2 bg-white"
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            {file ? (
              <div className="text-xs text-gray-600 mt-1">
                Dipilih: <b>{file.name}</b>
              </div>
            ) : null}
          </label>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            onClick={upload}
            disabled={uploading}
            className="px-4 py-2 rounded bg-black text-white disabled:opacity-60"
          >
            {uploading ? "Mengupload..." : "Upload"}
          </button>

          <button onClick={loadDocs} className="px-4 py-2 rounded border" type="button">
            Refresh Dokumen
          </button>

          <div className="ml-auto text-sm text-gray-600 self-center">
            Bucket: <b>{bucket}</b>
          </div>
        </div>
      </div>

      {/* LIST DOKUMEN */}
      <div className="bg-white rounded shadow p-4">
        <div className="font-semibold mb-3">Dokumen</div>

        {docsWithPreview.length === 0 ? (
          <div className="text-sm text-gray-600">Belum ada dokumen.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {docsWithPreview.map((d: any) => (
              <div key={d.id} className="border rounded p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium">
                      {d.file_name ?? "(tanpa nama)"}
                    </div>
                    <div className="text-xs text-gray-600">
                      Tipe: {d.doc_type ?? "-"} •{" "}
                      {new Date(d.created_at).toLocaleString()}
                    </div>
                    <div className="text-xs text-gray-500 break-all">
                      {d.file_path ?? "-"}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {d.public_url ? (
                      <a
                        className="underline text-sm"
                        href={d.public_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Buka
                      </a>
                    ) : null}

                    <button
                      className="underline text-sm text-red-600"
                      onClick={() => removeDoc(d)}
                      type="button"
                    >
                      Hapus
                    </button>
                  </div>
                </div>

                {/* PREVIEW */}
                {d.public_url && d._isImage ? (
                  <div className="mt-3">
                    <img
                      src={d.public_url}
                      alt={d.file_name ?? "preview"}
                      className="w-full max-h-64 object-contain rounded border"
                    />
                  </div>
                ) : null}

                {d.public_url && d._isPdf ? (
                  <div className="mt-3 text-xs text-gray-600">
                    File PDF — klik <b>Buka</b> untuk melihat.
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="text-xs text-gray-500 mt-4">
        Mode MVP (tanpa login). Jika nanti ada login, kita buat policy lebih aman.
      </p>
    </main>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-gray-500">{label}</div>
      <div className="font-medium">{value}</div>
    </div>
  );
}
