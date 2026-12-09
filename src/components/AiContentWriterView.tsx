import React, { useState } from 'react';
import { BookPlus, Check, FileEdit, Send, ShieldCheck, Trash2, Wand2 } from 'lucide-react';
import { WRITING_STYLES, WRITING_TASKS } from '../data/constants';
import { ArticleItem, MagazineProject, WritingStyle } from '../types/magazine';
import { uid } from '../utils/pageLayoutGenerator';

interface AiContentWriterViewProps {
  project: MagazineProject;
  aiAvailable: boolean;
  onUpdateProject: (updated: MagazineProject) => void;
  onInsertArticleToPage: (article: ArticleItem, pageId: string) => void;
}

export const AiContentWriterView: React.FC<AiContentWriterViewProps> = ({
  project,
  aiAvailable,
  onUpdateProject,
  onInsertArticleToPage,
}) => {
  const [task, setTask] = useState<string>(WRITING_TASKS[0]);
  const [style, setStyle] = useState<WritingStyle>('Edukatif');
  const [topic, setTopic] = useState<string>('');
  const [additionalFacts, setAdditionalFacts] = useState<string>('');
  const [sourceText, setSourceText] = useState<string>('');
  const [targetWords, setTargetWords] = useState<number>(220);
  const [useAiMode, setUseAiMode] = useState<boolean>(aiAvailable);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const [draftTitle, setDraftTitle] = useState<string>('');
  const [draftSubtitle, setDraftSubtitle] = useState<string>('');
  const [draftAuthor, setDraftAuthor] = useState<string>('Tim Redaksi Sekolah');
  const [draftBody, setDraftBody] = useState<string>('');
  const [editorialNote, setEditorialNote] = useState<string>('');
  const [targetPageId, setTargetPageId] = useState<string>(project.pages[0]?.id || '');
  const [savedFlag, setSavedFlag] = useState<boolean>(false);

  const countWords = (txt: string) => txt.trim().split(/\s+/).filter(Boolean).length;

  const generateOfflineTemplate = () => {
    const cleanTopic = topic.trim() || 'Kegiatan Sekolah';
    const title = `${task}: ${cleanTopic}`;
    const subtitle = `Gaya ${style} · ${project.schoolName}`;
    let body = '';

    if (sourceText.trim()) {
      // Preserve student/source text while cleaning double spaces and checking basic punctuation
      const cleaned = sourceText
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      body = `${cleaned}\n\n[Catatan Mode Tanpa AI: Naskah sumber dipertahankan keasliannya. Silakan tinjau kesesuaian ejaan EYD V dan panjang tulisan (${countWords(cleaned)} kata).]`;
    } else {
      body = `Paragraf Pembuka (${style}):\n${cleanTopic} merupakan bagian penting dari program ${project.schoolName} pada ${project.editionNumber}. ${additionalFacts ? `Fakta kunci: ${additionalFacts}.` : 'Lengkapi paragraf ini dengan tanggal, tempat, dan nama narasumber resmi sekolah.'}\n\nParagraf Inti:\nTuliskan rincian pelaksanaan kegiatan secara runtut agar pembaca memperoleh gambaran menyeluruh tanpa menambah data yang belum terverifikasi.\n\nPenutup:\nSampaikan harapan atau ajakan positif kepada peserta didik dan warga sekolah.`;
    }

    setDraftTitle(title);
    setDraftSubtitle(subtitle);
    setDraftBody(body);
    setEditorialNote(
      'Mode Tanpa AI aktif: Kerangka disusun secara deterministik. Pastikan seluruh nama, tanggal, dan angka diverifikasi sebelum layout.'
    );
  };

  const handleGenerate = async () => {
    setErrorMsg('');
    if (!useAiMode || !aiAvailable) {
      generateOfflineTemplate();
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/ai/write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task,
          style,
          topic,
          schoolName: project.schoolName,
          educationLevel: project.educationLevel,
          targetWords,
          sourceText,
          additionalFacts,
        }),
      });
      const rawText = await res.text();
      let data: { result?: { title?: string; subtitle?: string; body?: string; editorialNote?: string }; message?: string } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        data = {};
      }
      if (!res.ok) {
        setErrorMsg(data.message || 'Gagal menghasilkan naskah dari AI. Beralih ke Mode Tanpa AI tersedia.');
        return;
      }
      setDraftTitle(data.result?.title || topic || 'Artikel Sekolah');
      setDraftSubtitle(data.result?.subtitle || '');
      setDraftBody(data.result?.body || '');
      setEditorialNote(data.result?.editorialNote || '');
    } catch {
      setErrorMsg('Koneksi ke layanan AI gagal. Anda dapat menggunakan Mode Tanpa AI kapan saja.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToBank = () => {
    if (!draftTitle.trim() && !draftBody.trim()) return;
    const article: ArticleItem = {
      id: uid('art'),
      projectId: project.id,
      title: draftTitle.trim() || 'Tanpa Judul',
      subtitle: draftSubtitle.trim(),
      author: draftAuthor.trim() || 'Tim Redaksi',
      style,
      content: draftBody,
      wordCount: countWords(draftBody),
      status: 'Draf',
      editorialNote,
      updatedAt: new Date().toISOString(),
    };
    onUpdateProject({
      ...project,
      articles: [article, ...project.articles],
      updatedAt: new Date().toISOString(),
      revisions: [
        {
          id: uid('rev'),
          timestamp: new Date().toISOString(),
          module: 'Penulis Artikel',
          summary: `Menyimpan artikel "${article.title}" (${article.wordCount} kata).`,
        },
        ...project.revisions,
      ],
    });
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 2500);
  };

  const handleDeleteArticle = (id: string) => {
    onUpdateProject({
      ...project,
      articles: project.articles.filter((a) => a.id !== id),
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Writer Controls */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4 h-fit">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Asisten Penulisan Majalah</h2>
            <p className="text-xs text-slate-500">Mendukung Mode AI & Mode Tanpa AI (Offline)</p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
            <button
              type="button"
              onClick={() => setUseAiMode(true)}
              disabled={!aiAvailable}
              className={`px-2.5 py-1 rounded font-semibold cursor-pointer disabled:opacity-40 ${
                useAiMode && aiAvailable ? 'bg-blue-700 text-white' : 'text-slate-600'
              }`}
            >
              AI Aktif
            </button>
            <button
              type="button"
              onClick={() => setUseAiMode(false)}
              className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                !useAiMode || !aiAvailable ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              Tanpa AI
            </button>
          </div>
        </div>

        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <span>
            Prinsip Redaksi: Keaslian karya peserta didik tetap dijaga, dan AI dilarang mengarang data faktual sekolah.
          </span>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Tugas Penulisan</label>
            <select
              value={task}
              onChange={(e) => setTask(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {WRITING_TASKS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Gaya Bahasa</label>
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value as WritingStyle)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {WRITING_STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Panjang (kata)</label>
              <input
                type="number"
                min={40}
                max={1200}
                value={targetWords}
                onChange={(e) => setTargetWords(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Topik / Judul Kerja</label>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Contoh: Liputan Pekan Kreativitas Siswa 2026"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Fakta Sekolah Terverifikasi (Nama, Tanggal, Tempat)
            </label>
            <textarea
              rows={2}
              value={additionalFacts}
              onChange={(e) => setAdditionalFacts(e.target.value)}
              placeholder="Masukkan fakta asli agar AI tidak membuat asumsi..."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Teks Sumber / Draf Asli Siswa (Opsional — untuk disunting/diringkas)
            </label>
            <textarea
              rows={4}
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              placeholder="Tempelkan naskah asli siswa atau guru di sini..."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          {errorMsg && <p className="text-xs text-red-600">{errorMsg}</p>}

          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg cursor-pointer disabled:opacity-50"
          >
            <Wand2 className="w-4 h-4" />
            {loading
              ? 'Sedang Menyusun Naskah...'
              : useAiMode && aiAvailable
                ? 'Susun Naskah dengan Gemini AI'
                : 'Susun Kerangka (Mode Tanpa AI)'}
          </button>
        </div>
      </div>

      {/* Right: Editor & Article Bank */}
      <div className="lg:col-span-7 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">Meja Sunting Naskah</h3>
            <span className="text-xs font-mono-tabular text-slate-500">
              {countWords(draftBody)} kata
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Artikel</label>
              <input
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Penulis / Kontributor</label>
              <input
                value={draftAuthor}
                onChange={(e) => setDraftAuthor(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subjudul / Teras Singkat</label>
            <input
              value={draftSubtitle}
              onChange={(e) => setDraftSubtitle(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Isi Naskah Siap Tata Letak</label>
            <textarea
              rows={9}
              value={draftBody}
              onChange={(e) => setDraftBody(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-editorial-body leading-relaxed"
            />
          </div>

          {editorialNote && (
            <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
              Catatan Editorial: {editorialNote}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleSaveToBank}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              {savedFlag ? <Check className="w-4 h-4" /> : <BookPlus className="w-4 h-4" />}
              {savedFlag ? 'Disimpan ke Bank Artikel' : 'Simpan ke Bank Artikel'}
            </button>

            <div className="flex items-center gap-2">
              <select
                value={targetPageId}
                onChange={(e) => setTargetPageId(e.target.value)}
                className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {project.pages.map((p) => (
                  <option key={p.id} value={p.id}>
                    Hlm {p.pageNumber} — {p.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!draftBody.trim()}
                onClick={() =>
                  onInsertArticleToPage(
                    {
                      id: uid('art'),
                      projectId: project.id,
                      title: draftTitle || 'Artikel Baru',
                      subtitle: draftSubtitle,
                      author: draftAuthor,
                      style,
                      content: draftBody,
                      wordCount: countWords(draftBody),
                      status: 'Final',
                      updatedAt: new Date().toISOString(),
                    },
                    targetPageId
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" /> Masukkan ke Halaman
              </button>
            </div>
          </div>
        </div>

        {/* Saved Article Bank */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-base font-bold text-slate-900">
            Bank Artikel Proyek ({project.articles.length})
          </h3>
          <div className="divide-y divide-slate-100">
            {project.articles.map((art) => (
              <div key={art.id} className="py-3 flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-bold text-slate-900">{art.title}</p>
                  <p className="text-xs text-slate-500">
                    {art.author} · Gaya {art.style} · {art.wordCount} kata · Status: {art.status}
                  </p>
                  <p className="text-xs text-slate-600 line-clamp-2">{art.content}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => {
                      setDraftTitle(art.title);
                      setDraftSubtitle(art.subtitle);
                      setDraftAuthor(art.author);
                      setDraftBody(art.content);
                      setStyle(art.style);
                    }}
                    title="Muat ke Meja Sunting"
                    className="p-1.5 text-blue-700 hover:bg-blue-50 rounded cursor-pointer"
                  >
                    <FileEdit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteArticle(art.id)}
                    title="Hapus Artikel"
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
