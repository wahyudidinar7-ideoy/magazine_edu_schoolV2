import React, { useState } from 'react';
import { Check, Copy, Database, Download, Eye, FolderTree, Globe, Server } from 'lucide-react';
import {
  BLOGGER_EMBED_HTML,
  GOOGLE_APPS_SCRIPT_CODE,
  SHEETS_SCHEMA,
} from '../utils/gasAndBloggerBundle';

type KitTab = 'architecture' | 'sheets' | 'drive' | 'gas' | 'blogger' | 'guide';

export const DeploymentGuideView: React.FC = () => {
  const [tab, setTab] = useState<KitTab>('architecture');
  const [copiedKey, setCopiedKey] = useState<string>('');
  const [bloggerPreview, setBloggerPreview] = useState<boolean>(true);

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 2500);
  };

  const handleDownload = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Kit Implementasi Blogger + Google Apps Script + Sheets + Drive (Tanpa Firebase)
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Seluruh kode produksi siap pasang: Arsitektur Sistem, 16 Tabel Google Sheets, Struktur Folder Drive, Backend `Code.gs`, Frontend Blogger HTML/CSS/JS, dan Panduan Langkah demi Langkah.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleDownload('Code.gs', GOOGLE_APPS_SCRIPT_CODE, 'text/plain')}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Unduh Code.gs
            </button>
            <button
              onClick={() => handleDownload('blogger-magazine-studio.html', BLOGGER_EMBED_HTML, 'text/html')}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Unduh Blogger HTML
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {(
            [
              ['architecture', '1. Arsitektur & Alur Sistem'],
              ['sheets', '2. Struktur 16 Google Sheets'],
              ['drive', '3. Struktur Folder Drive'],
              ['gas', '4. Kode Google Apps Script'],
              ['blogger', '5. Kode HTML/CSS/JS Blogger'],
              ['guide', '6. Panduan Pemasangan'],
            ] as Array<[KitTab, string]>
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                tab === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'architecture' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <h3 className="text-base font-bold text-slate-900">Arsitektur & Diagram Alur Sistem (Zero-Firebase)</h3>

          {/* Clean System Flow Diagram */}
          <div className="overflow-x-auto border border-slate-200 rounded-xl p-6 bg-slate-50">
            <svg viewBox="0 0 960 280" className="w-full min-w-[760px] h-auto">
              {/* Frontend */}
              <rect x="20" y="70" width="200" height="130" rx="10" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2" />
              <text x="120" y="102" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#0F172A">1. FRONTEND</text>
              <text x="120" y="124" textAnchor="middle" fontSize="11" fill="#475569">Blogger / Studio Web</text>
              <text x="120" y="144" textAnchor="middle" fontSize="10" fill="#64748B">HTML5 · CSS3 · JS Murni</text>
              <text x="120" y="162" textAnchor="middle" fontSize="10" fill="#64748B">Visual Editor & jsPDF</text>
              <text x="120" y="180" textAnchor="middle" fontSize="10" fill="#047857">Autosave Lokal + JSON</text>

              {/* Arrow 1 -> 2 */}
              <line x1="220" y1="135" x2="290" y2="135" stroke="#334155" strokeWidth="2" />
              <polygon points="290,130 302,135 290,140" fill="#334155" />
              <text x="260" y="122" textAnchor="middle" fontSize="9.5" fill="#475569">doGet / doPost</text>

              {/* Backend GAS */}
              <rect x="302" y="70" width="210" height="130" rx="10" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
              <text x="407" y="102" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#0F172A">2. BACKEND API</text>
              <text x="407" y="124" textAnchor="middle" fontSize="11" fill="#475569">Google Apps Script</text>
              <text x="407" y="144" textAnchor="middle" fontSize="10" fill="#64748B">LockService Anti-Konflik</text>
              <text x="407" y="162" textAnchor="middle" fontSize="10" fill="#64748B">Validasi & Manajemen File</text>
              <text x="407" y="180" textAnchor="middle" fontSize="10" fill="#1D4ED8">Script Properties (AI Key)</text>

              {/* Arrows 2 -> 3 & 4 */}
              <line x1="512" y1="105" x2="600" y2="65" stroke="#334155" strokeWidth="2" />
              <polygon points="598,60 610,61 602,70" fill="#334155" />
              <line x1="512" y1="165" x2="600" y2="205" stroke="#334155" strokeWidth="2" />
              <polygon points="602,200 610,209 598,210" fill="#334155" />

              {/* Google Sheets */}
              <rect x="610" y="20" width="320" height="96" rx="10" fill="#FFFFFF" stroke="#047857" strokeWidth="2" />
              <text x="770" y="48" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#064E3B">3. DATABASE: GOOGLE SHEETS</text>
              <text x="770" y="68" textAnchor="middle" fontSize="10.5" fill="#334155">16 Tabel Relasional (Projects s.d. Settings)</text>
              <text x="770" y="88" textAnchor="middle" fontSize="10" fill="#64748B">ID Unik · Timestamp · Riwayat Revisi · Backup</text>

              {/* Google Drive */}
              <rect x="610" y="156" width="320" height="104" rx="10" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2" />
              <text x="770" y="184" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#0C4A6E">4. STORAGE: GOOGLE DRIVE</text>
              <text x="770" y="204" textAnchor="middle" fontSize="10.5" fill="#334155">Folder Otomatis: Tahun / Edisi / 01..08</text>
              <text x="770" y="224" textAnchor="middle" fontSize="10" fill="#64748B">Foto · Ilustrasi · PDF Proof · PDF Final Print</text>
              <text x="770" y="242" textAnchor="middle" fontSize="10" fill="#64748B">Templates · Backup JSON</text>
            </svg>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 border border-slate-200 rounded-lg space-y-1.5">
              <p className="font-bold text-slate-900 flex items-center gap-1.5"><Globe className="w-4 h-4 text-blue-700" /> Tanpa Firebase & Tanpa Akun Pembaca</p>
              <p className="text-slate-600">Seluruh data milik pribadi sekolah disimpan di akun Google Workspace/Drive pribadi melalui Apps Script.</p>
            </div>
            <div className="p-4 border border-slate-200 rounded-lg space-y-1.5">
              <p className="font-bold text-slate-900 flex items-center gap-1.5"><Server className="w-4 h-4 text-emerald-700" /> Kestabilan LockService</p>
              <p className="text-slate-600">Setiap penulisan data ke Google Sheets dilindungi `LockService.getScriptLock()` agar tidak terjadi bentrokan data.</p>
            </div>
            <div className="p-4 border border-slate-200 rounded-lg space-y-1.5">
              <p className="font-bold text-slate-900 flex items-center gap-1.5"><Database className="w-4 h-4 text-slate-700" /> Fokus Produksi Cetak Fisik</p>
              <p className="text-slate-600">Menghasilkan PDF halaman tunggal, proof, booklet imposisi, final print, dan laporan biaya.</p>
            </div>
          </div>
        </div>
      )}

      {tab === 'sheets' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900">Struktur Database 16 Sheet Google Sheets</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SHEETS_SCHEMA.map((s, idx) => (
              <div key={s.name} className="border border-slate-200 rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-slate-900">
                    {String(idx + 1).padStart(2, '0')}. {s.name}
                  </p>
                  <span className="text-xs font-mono-tabular text-slate-500">{s.columns.length} kolom</span>
                </div>
                <p className="text-xs text-slate-600">{s.purpose}</p>
                <p className="text-[11px] font-mono-tabular text-slate-500 bg-slate-50 p-2 rounded border border-slate-100 break-words">
                  {s.columns.join(', ')}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'drive' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FolderTree className="w-4 h-4 text-blue-700" /> Struktur Folder Otomatis Google Drive
          </h3>
          <pre className="bg-slate-900 text-slate-100 p-5 rounded-xl text-xs font-mono-tabular leading-relaxed overflow-x-auto">
{`MAGAZINE EDU SCHOOL/
├── 2026/
│   └── Edisi 01/
│       ├── 01_Identitas/      (Logo sekolah, surat tugas, profil redaksi)
│       ├── 02_Artikel/        (Naskah artikel, sambutan, karya siswa & guru)
│       ├── 03_Foto/           (Foto dokumentasi kegiatan sekolah resolusi penuh)
│       ├── 04_Ilustrasi/      (Ilustrasi pendukung & gambar karya anak)
│       ├── 05_Desain/         (Snapshot layout JSON & aset halaman)
│       ├── 06_Proof/          (PDF Print Proof untuk pemeriksaan redaksi)
│       ├── 07_Final_Print/    (PDF Final Print & PDF Booklet siap percetakan)
│       └── 08_Laporan/        (Laporan produksi & rincian biaya cetak)
├── 2027/
├── Templates/                 (Template majalah reusable lintas edisi)
└── Backup/                    (Backup JSON otomatis seluruh 16 tabel Sheets)`}
          </pre>
        </div>
      )}

      {tab === 'gas' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Kode Google Apps Script Lengkap (Code.gs)</h3>
            <button
              onClick={() => handleCopy('gas', GOOGLE_APPS_SCRIPT_CODE)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              {copiedKey === 'gas' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'gas' ? 'Tersalin!' : 'Salin Code.gs'}
            </button>
          </div>
          <pre className="bg-slate-900 text-slate-100 p-4 rounded-xl text-xs font-mono-tabular max-h-[520px] overflow-auto">
            {GOOGLE_APPS_SCRIPT_CODE}
          </pre>
        </div>
      )}

      {tab === 'blogger' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-bold text-slate-900">Kode & Pratinjau Langsung Antarmuka Blogger</h3>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
                <button
                  onClick={() => setBloggerPreview(true)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-semibold cursor-pointer ${
                    bloggerPreview ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" /> Pratinjau Langsung
                </button>
                <button
                  onClick={() => setBloggerPreview(false)}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                    !bloggerPreview ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Kode Sumber HTML
                </button>
              </div>
              <button
                onClick={() => handleCopy('blogger', BLOGGER_EMBED_HTML)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                {copiedKey === 'blogger' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'blogger' ? 'Tersalin!' : 'Salin HTML Blogger'}
              </button>
            </div>
          </div>
          {bloggerPreview ? (
            <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-100 p-3">
              <iframe
                title="Pratinjau Halaman Blogger MAGAZINE EDU SCHOOL"
                srcDoc={BLOGGER_EMBED_HTML}
                className="w-full h-[680px] bg-white rounded-lg border border-slate-300"
              />
            </div>
          ) : (
            <pre className="bg-slate-900 text-slate-100 p-4 rounded-xl text-xs font-mono-tabular max-h-[520px] overflow-auto">
              {BLOGGER_EMBED_HTML}
            </pre>
          )}
        </div>
      )}

      {tab === 'guide' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6 text-sm text-slate-700 leading-relaxed">
          <div className="space-y-2">
            <h3 className="text-base font-bold text-slate-900">1. Panduan Pengaturan Google Sheets</h3>
            <ol className="list-decimal pl-5 space-y-1 text-xs">
              <li>Buka Google Drive Anda lalu buat Spreadsheet baru atau biarkan Apps Script membuatnya otomatis.</li>
              <li>Buka menu <strong>Ekstensi → Apps Script</strong> dari Google Sheets tersebut.</li>
              <li>Tempelkan kode <strong>Code.gs</strong> dari tab 4 di atas lalu simpan proyek dengan nama <em>MAGAZINE EDU SCHOOL Backend</em>.</li>
              <li>Pilih fungsi <strong>setupStudioEnvironment</strong> di toolbar editor Apps Script lalu klik <strong>Jalankan (Run)</strong>.</li>
              <li>Berikan izin akses Google Sheets & Google Drive. Secara otomatis ke-16 tabel (`Projects` hingga `Settings`) dan folder induk `MAGAZINE EDU SCHOOL` di Google Drive akan terbuat lengkap.</li>
            </ol>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-slate-900">2. Panduan Deployment Google Apps Script & API AI Opsional</h3>
            <ol className="list-decimal pl-5 space-y-1 text-xs">
              <li>Opsional (untuk fitur Penulis AI di Apps Script): buka <strong>Project Settings → Script Properties</strong> di Apps Script, tambahkan properti `GEMINI_API_KEY` dengan API key Anda. Jangan menaruh key di kode frontend Blogger!</li>
              <li>Klik tombol <strong>Deploy → New deployment</strong> di kanan atas Apps Script.</li>
              <li>Pilih tipe <strong>Web app</strong>.</li>
              <li>Pada bagian <em>Execute as</em> pilih <strong>Me</strong> (akun Anda sendiri). Pada <em>Who has access</em> pilih <strong>Anyone</strong> (atau sesuai akses privat browser Anda; untuk pemakaian pribadi disarankan menjaga URL Web App rahasia dan tidak menautkannya di halaman publik blog).</li>
              <li>Salin URL Web App (`https://script.google.com/macros/s/.../exec`).</li>
            </ol>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-slate-900">3. Panduan Pemasangan pada Blogger</h3>
            <ol className="list-decimal pl-5 space-y-1 text-xs">
              <li>Masuk ke dasbor Blogger Anda → pilih menu <strong>Pages (Halaman) → New Page</strong> (atau buat blog privat khusus redaksi dengan visibilitas Admin/Private).</li>
              <li>Ubah mode editor dari <em>Compose view</em> ke <strong>HTML view</strong>.</li>
              <li>Tempelkan seluruh isi file <strong>blogger-magazine-studio.html</strong> dari tab 5 di atas.</li>
              <li>Publikasikan halaman, buka tab <strong>Koneksi Google Apps Script</strong>, tempelkan URL Web App yang sudah disalin, lalu klik <strong>Simpan & Uji Koneksi</strong>.</li>
              <li>Anda juga dapat menempelkan URL Web App tersebut pada menu <strong>Pengaturan</strong> di aplikasi Studio ini untuk menyinkronkan proyek 16 halaman ini langsung ke Google Sheets & Google Drive Anda!</li>
            </ol>
          </div>
        </div>
      )}
    </div>
  );
};
