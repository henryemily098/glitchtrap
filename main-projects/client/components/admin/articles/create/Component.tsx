"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { BlockType, ArticleBlock } from "@/data/dummy_articles";
import { createArticleAction } from "../../actions";
import { 
    BsArrowLeft, 
    BsJournalPlus, 
    BsImage, 
    BsTag, 
    BsCheck2Circle,
    BsTrash,
    BsArrowUp,
    BsArrowDown,
    BsTextParagraph,
    BsTypeH2,
    BsLink45Deg,
    BsUpload
} from "react-icons/bs";

interface CreateArticleProps {
    user: any;
    initialLang?: "en" | "id";
}

// Interface ekstensi agar TypeScript mengenal imageSourceType
interface ExtendedArticleBlock extends ArticleBlock {
    imageSourceType?: "url" | "upload";
}

export default function CreateArticlePage({ user, initialLang = "id" }: CreateArticleProps) {
    const router = useRouter();
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form Meta State
    const [titleEn, setTitleEn] = useState("");
    const [titleId, setTitleId] = useState("");
    const [summaryEn, setSummaryEn] = useState("");
    const [summaryId, setSummaryId] = useState("");
    const [category, setCategory] = useState<"announcement" | "update" | "event" | "guide">("update");
    const [versionBadge, setVersionBadge] = useState("");
    const [bannerImage, setBannerImage] = useState("");
    const [bannerFile, setBannerFile] = useState<File | null>(null); // File asli buat di-upload - bannerImage cuma buat preview blob: URL
    const [bannerSourceType, setBannerSourceType] = useState<"url" | "upload">("url");
    const [tagsInput, setTagsInput] = useState("");
    const [isFeatured, setIsFeatured] = useState(false);

    // State Blok Konten Modular (Inisialisasi selalu dengan string kosong, BUKAN undefined)
    const [blocks, setBlocks] = useState<ExtendedArticleBlock[]>([
        { id: crypto.randomUUID(), type: "heading", valueEn: "Main Feature Overview", valueId: "Ringkasan Fitur Utama" },
        { id: crypto.randomUUID(), type: "paragraph", valueEn: "Write your introduction paragraph here...", valueId: "Tulis paragraf pengantar di sini..." }
    ]);
    // File asli per block bertipe image - key-nya block.id, SAMA PERSIS pola bannerFile di atas.
    const [blockFiles, setBlockFiles] = useState<Record<string, File>>({});

    const onLanguageChange = (selectedLang: "en" | "id") => {
        setLang(selectedLang);
        document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
    };

    const handleBannerFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const localUrl = URL.createObjectURL(file);
            setBannerImage(localUrl);
            setBannerFile(file);
        }
    };

    // FIX 1: Pastikan nilai awal blok terdefinisi lengkap
    const addBlock = (type: BlockType) => {
        const newBlock: ExtendedArticleBlock = {
            id: crypto.randomUUID(),
            type,
            valueEn: "",
            valueId: "", // Always string
            imageSourceType: type === "image" ? "url" : "url"
        };
        setBlocks(prev => [...prev, newBlock]);
    };

    const removeBlock = (id: string) => {
        setBlocks(prev => prev.filter(b => b.id !== id));
    };

    // FIX 2: Mencegah nilai null/undefined masuk ke state
    const updateBlockValue = (id: string, langField: "valueEn" | "valueId", val: string) => {
        setBlocks(prev => prev.map(b => b.id === id ? { ...b, [langField]: val ?? "" } : b));
    };

    // FIX 3: Jangan reset valueEn/valueId menjadi undefined saat ganti mode gambar
    const updateBlockSourceType = (id: string, sourceType: "url" | "upload") => {
        setBlocks(prev => prev.map(b => b.id === id ? { ...b, imageSourceType: sourceType, valueEn: "", valueId: "" } : b));
        // Ganti balik ke mode "url" - file lama (kalau ada) udah nggak relevan lagi, dibuang dari tracking.
        if (sourceType === "url") {
            setBlockFiles(prev => {
                const next = { ...prev };
                delete next[id];
                return next;
            });
        }
    };

    const handleBlockFileUpload = (e: React.ChangeEvent<HTMLInputElement>, blockId: string) => {
        const file = e.target.files?.[0];
        if (file) {
            const localUrl = URL.createObjectURL(file);
            setBlocks(prev => prev.map(b => b.id === blockId ? { ...b, valueEn: localUrl, valueId: localUrl } : b));
            setBlockFiles(prev => ({ ...prev, [blockId]: file }));
        }
    };

    const moveBlock = (index: number, direction: "up" | "down") => {
        const targetIndex = direction === "up" ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= blocks.length) return;
        const updated = [...blocks];
        const temp = updated[index];
        updated[index] = updated[targetIndex];
        updated[targetIndex] = temp;
        setBlocks(updated);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting) return;

        if (!titleEn.trim() || !summaryEn.trim()) {
            alert("Judul (EN) dan Ringkasan (EN) wajib diisi.");
            return;
        }

        setIsSubmitting(true);
        (async () => {
            try {
                const tags = tagsInput.split(",").map(t => t.trim()).filter(Boolean);
                const formData = new FormData();

                formData.append("titleEn", titleEn);
                formData.append("titleId", titleId);
                formData.append("summaryEn", summaryEn);
                formData.append("summaryId", summaryId);
                formData.append("category", category);
                formData.append("authorName", user?.username || "Admin GlitchTrap");
                formData.append("authorAvatar", user?.avatar || "");
                formData.append("authorRole", "Core Administrator");
                formData.append("readTimeEn", "3 min read");
                formData.append("readTimeId", "3 mnt baca");
                formData.append("versionBadge", versionBadge);
                formData.append("featured", String(isFeatured));
                formData.append("tags", JSON.stringify(tags));

                // Banner: mode "upload" -> kirim File aslinya (bannerImage cuma
                // blob: URL preview, TIDAK dikirim sebagai teks). Mode "url" ->
                // kirim value teksnya apa adanya (link eksternal).
                if (bannerSourceType === "upload" && bannerFile) {
                    formData.append("bannerImageFile", bannerFile);
                    formData.append("bannerImage", "");
                } else {
                    formData.append("bannerImage", bannerImage);
                }

                // Content blocks: buang value blob: URL preview dari block
                // bertipe image+upload sebelum di-serialize ke JSON (backend
                // nggak butuh itu, file aslinya dikirim terpisah per block-id
                // di bawah) - biar nggak ada blob: URL palsu yang nyasar
                // kesimpen ke database kalau somehow file-nya gagal ke-attach.
                const blocksForSubmit = blocks.map((b) => {
                    if (b.type === "image" && b.imageSourceType === "upload") {
                        return { ...b, valueEn: "", valueId: "" };
                    }
                    return b;
                });
                formData.append("contentBlocks", JSON.stringify(blocksForSubmit));

                for (const block of blocks) {
                    if (block.type === "image" && block.imageSourceType === "upload" && blockFiles[block.id]) {
                        formData.append(`blockImage_${block.id}`, blockFiles[block.id]);
                    }
                }

                const result = await createArticleAction(formData);
                if (!result.success) {
                    alert(result.message || "Gagal membuat artikel.");
                    setIsSubmitting(false);
                    return;
                }

                alert("Artikel berhasil dipublikasikan!");
                router.push("/admin/articles");
            } catch (error) {
                alert("Gagal membuat artikel, coba lagi.");
                setIsSubmitting(false);
            }
        })();
    };

    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-purple-500 selection:text-black flex flex-col justify-between">
            <Navbar user={user} currentLang={lang} changeLang={onLanguageChange} />

            <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-24 space-y-8 flex-1 text-xs text-gray-300">
                <Link 
                    href="/admin/articles" 
                    className="inline-flex items-center gap-2 text-gray-400 hover:text-white text-xs font-medium transition-colors"
                >
                    <BsArrowLeft /> Kembali ke Dashboard Admin
                </Link>

                <div className="bg-[#0c0a0f] border border-neutral-800 p-6 md:p-8 rounded-2xl relative overflow-hidden space-y-2">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/80 border border-purple-500/40 text-purple-300 text-[11px] font-mono">
                        <BsJournalPlus className="text-purple-400" />
                        <span>MODULAR_BLOCK_EDITOR // CREATE</span>
                    </div>
                    <h1 className="text-2xl font-extrabold text-white tracking-tight">
                        Buat Artikel Baru (Sistem Blok)
                    </h1>
                    <p className="text-gray-400 text-xs">
                        Susun artikel dengan blok modular dan opsi gambar melalui Link URL atau Upload file langsung.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="bg-[#0c0a0f] border border-neutral-800 rounded-2xl p-6 md:p-8 space-y-6 shadow-xl">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <label className="text-white font-semibold">Kategori Artikel</label>
                            <select 
                                value={category}
                                onChange={(e: any) => setCategory(e.target.value)}
                                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-purple-500"
                            >
                                <option value="update">Update / Patch Notes</option>
                                <option value="announcement">Announcement</option>
                                <option value="event">Event</option>
                                <option value="guide">Guide</option>
                            </select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-white font-semibold">Version Badge (Opsional)</label>
                            <input 
                                type="text"
                                placeholder="Contoh: v2.1.0"
                                value={versionBadge}
                                onChange={(e) => setVersionBadge(e.target.value)}
                                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 text-white placeholder:text-gray-600 focus:outline-none focus:border-purple-500"
                            />
                        </div>

                        <div className="flex items-center pt-6">
                            <label className="flex items-center gap-2.5 cursor-pointer select-none">
                                <input 
                                    type="checkbox"
                                    checked={isFeatured}
                                    onChange={(e) => setIsFeatured(e.target.checked)}
                                    className="w-4 h-4 rounded bg-neutral-900 border-neutral-700 text-purple-600 focus:ring-purple-500"
                                />
                                <span className="text-white font-semibold">Featured Article (Hero)</span>
                            </label>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-white font-semibold">Judul (EN) <span className="text-purple-400">*</span></label>
                            <input 
                                type="text"
                                required
                                placeholder="Main Article Title"
                                value={titleEn}
                                onChange={(e) => setTitleEn(e.target.value)}
                                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-purple-500"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-white font-semibold">Judul (ID - Opsional)</label>
                            <input 
                                type="text"
                                placeholder="Judul Artikel Utama"
                                value={titleId}
                                onChange={(e) => setTitleId(e.target.value)}
                                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-purple-500"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-white font-semibold">Ringkasan / Summary (EN) <span className="text-purple-400">*</span></label>
                            <textarea 
                                rows={2}
                                required
                                placeholder="Short summary..."
                                value={summaryEn}
                                onChange={(e) => setSummaryEn(e.target.value)}
                                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-purple-500 resize-none"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-white font-semibold">Ringkasan / Summary (ID - Opsional)</label>
                            <textarea 
                                rows={2}
                                placeholder="Ringkasan singkat..."
                                value={summaryId}
                                onChange={(e) => setSummaryId(e.target.value)}
                                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-purple-500 resize-none"
                            />
                        </div>
                    </div>

                    <div className="space-y-3 bg-neutral-900/40 border border-neutral-800 p-4 rounded-xl">
                        <div className="flex items-center justify-between">
                            <label className="text-white font-semibold flex items-center gap-1.5"><BsImage /> Gambar Banner Utama</label>
                            <div className="flex items-center gap-1 bg-neutral-900 border border-neutral-800 rounded-lg p-0.5">
                                <button
                                    type="button"
                                    onClick={() => { setBannerSourceType("url"); setBannerImage(""); setBannerFile(null); }}
                                    className={`px-2.5 py-1 rounded-md text-[10px] font-medium transition-all ${bannerSourceType === "url" ? "bg-purple-600 text-white" : "text-gray-400 hover:text-white"}`}
                                >
                                    <BsLink45Deg className="inline mr-1" /> Link URL
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setBannerSourceType("upload")}
                                    className={`px-2.5 py-1 rounded-md text-[10px] font-medium transition-all ${bannerSourceType === "upload" ? "bg-purple-600 text-white" : "text-gray-400 hover:text-white"}`}
                                >
                                    <BsUpload className="inline mr-1" /> Upload File
                                </button>
                            </div>
                        </div>

                        {bannerSourceType === "url" ? (
                            <input 
                                key="banner-url-input"
                                type="url"
                                placeholder="https://images.unsplash.com/..."
                                value={bannerImage}
                                onChange={(e) => setBannerImage(e.target.value)}
                                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-white focus:outline-none focus:border-purple-500"
                            />
                        ) : (
                            <input 
                                key="banner-file-input"
                                type="file"
                                accept="image/*"
                                onChange={handleBannerFileUpload}
                                className="w-full text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-purple-950 file:text-purple-300 hover:file:bg-purple-900 cursor-pointer"
                            />
                        )}

                        {bannerImage && (
                            <div className="mt-2 h-32 rounded-lg overflow-hidden border border-neutral-800 bg-neutral-950">
                                <img src={bannerImage} alt="Banner Preview" className="w-full h-full object-cover" />
                            </div>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label className="text-white font-semibold flex items-center gap-1.5"><BsTag /> Tags (Pisahkan dengan koma)</label>
                        <input 
                            type="text"
                            placeholder="Update, Patch, Feature"
                            value={tagsInput}
                            onChange={(e) => setTagsInput(e.target.value)}
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-purple-500"
                        />
                    </div>

                    <div className="space-y-4 pt-4 border-t border-neutral-800">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-bold text-white">Susunan Blok Konten Artikel</h3>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => addBlock("heading")}
                                    className="px-3 py-1.5 bg-neutral-900 border border-neutral-700 hover:border-purple-500 text-white rounded-lg font-medium flex items-center gap-1.5 transition-all cursor-pointer"
                                >
                                    <BsTypeH2 /> + Judul Bagian
                                </button>
                                <button
                                    type="button"
                                    onClick={() => addBlock("paragraph")}
                                    className="px-3 py-1.5 bg-neutral-900 border border-neutral-700 hover:border-purple-500 text-white rounded-lg font-medium flex items-center gap-1.5 transition-all cursor-pointer"
                                >
                                    <BsTextParagraph /> + Paragraf
                                </button>
                                <button
                                    type="button"
                                    onClick={() => addBlock("image")}
                                    className="px-3 py-1.5 bg-neutral-900 border border-neutral-700 hover:border-purple-500 text-white rounded-lg font-medium flex items-center gap-1.5 transition-all cursor-pointer"
                                >
                                    <BsImage /> + Gambar
                                </button>
                            </div>
                        </div>

                        <div className="space-y-3">
                            {blocks.map((block: ExtendedArticleBlock, index: number) => (
                                <div key={block.id} className="bg-neutral-900/60 border border-neutral-800 rounded-xl p-4 space-y-3 relative group">
                                    <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
                                        <div className="flex items-center gap-2 font-mono text-[10px] text-purple-400">
                                            <span>#{index + 1}</span>
                                            <span className="uppercase bg-purple-950/80 px-2 py-0.5 rounded border border-purple-500/30">
                                                Blok {block.type}
                                            </span>
                                        </div>

                                        <div className="flex items-center gap-1">
                                            <button 
                                                type="button" 
                                                disabled={index === 0} 
                                                onClick={() => moveBlock(index, "up")}
                                                className="p-1.5 bg-neutral-800 hover:bg-neutral-700 text-gray-300 rounded disabled:opacity-30 cursor-pointer"
                                            >
                                                <BsArrowUp />
                                            </button>
                                            <button 
                                                type="button" 
                                                disabled={index === blocks.length - 1} 
                                                onClick={() => moveBlock(index, "down")}
                                                className="p-1.5 bg-neutral-800 hover:bg-neutral-700 text-gray-300 rounded disabled:opacity-30 cursor-pointer"
                                            >
                                                <BsArrowDown />
                                            </button>
                                            <button 
                                                type="button" 
                                                onClick={() => removeBlock(block.id)}
                                                className="p-1.5 bg-red-950/80 hover:bg-red-900 text-red-300 rounded border border-red-500/30 cursor-pointer ml-2"
                                            >
                                                <BsTrash />
                                            </button>
                                        </div>
                                    </div>

                                    {block.type === "image" ? (
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between">
                                                <label className="text-[11px] text-gray-400">Sumber Gambar Blok</label>
                                                <div className="flex items-center gap-1 bg-neutral-950 border border-neutral-800 rounded-lg p-0.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => updateBlockSourceType(block.id, "url")}
                                                        className={`px-2 py-0.5 rounded text-[10px] font-medium transition-all ${block.imageSourceType !== "upload" ? "bg-purple-600 text-white" : "text-gray-400 hover:text-white"}`}
                                                    >
                                                        Link URL
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => updateBlockSourceType(block.id, "upload")}
                                                        className={`px-2 py-0.5 rounded text-[10px] font-medium transition-all ${block.imageSourceType === "upload" ? "bg-purple-600 text-white" : "text-gray-400 hover:text-white"}`}
                                                    >
                                                        Upload File
                                                    </button>
                                                </div>
                                            </div>

                                            {block.imageSourceType === "upload" ? (
                                                <input 
                                                    key="block-file-input"
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={(e) => handleBlockFileUpload(e, block.id)}
                                                    className="w-full text-gray-400 file:mr-4 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-purple-950 file:text-purple-300 hover:file:bg-purple-900 cursor-pointer"
                                                />
                                            ) : (
                                                <input 
                                                    key="block-url-input"
                                                    type="url"
                                                    required
                                                    placeholder="https://images.unsplash.com/..."
                                                    value={block.valueEn ?? ""} // FIX 4: Selalu gunakan fallback ?? ""
                                                    onChange={(e) => {
                                                        updateBlockValue(block.id, "valueEn", e.target.value);
                                                        updateBlockValue(block.id, "valueId", e.target.value);
                                                    }}
                                                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2 text-white focus:outline-none focus:border-purple-500"
                                                />
                                            )}

                                            {block.valueEn && (
                                                <div className="h-28 rounded-lg overflow-hidden border border-neutral-800 bg-neutral-950">
                                                    <img src={block.valueEn} alt="Block Preview" className="w-full h-full object-cover" />
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            <div className="space-y-1">
                                                <label className="text-[10px] text-gray-400">Bahasa Inggris (EN)</label>
                                                {block.type === "heading" ? (
                                                    <input 
                                                        type="text"
                                                        required
                                                        placeholder="Heading text..."
                                                        value={block.valueEn ?? ""} // FIX 4
                                                        onChange={(e) => updateBlockValue(block.id, "valueEn", e.target.value)}
                                                        className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2 text-white focus:outline-none focus:border-purple-500 text-xs font-bold"
                                                    />
                                                ) : (
                                                    <textarea 
                                                        rows={3}
                                                        required
                                                        placeholder="Paragraph text..."
                                                        value={block.valueEn ?? ""} // FIX 4
                                                        onChange={(e) => updateBlockValue(block.id, "valueEn", e.target.value)}
                                                        className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2 text-white focus:outline-none focus:border-purple-500 resize-none text-xs"
                                                    />
                                                )}
                                            </div>

                                            <div className="space-y-1">
                                                <label className="text-[10px] text-gray-400">Bahasa Indonesia (ID - Opsional)</label>
                                                {block.type === "heading" ? (
                                                    <input 
                                                        type="text"
                                                        placeholder="Teks judul bagian..."
                                                        value={block.valueId ?? ""} // FIX 4
                                                        onChange={(e) => updateBlockValue(block.id, "valueId", e.target.value)}
                                                        className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2 text-white focus:outline-none focus:border-purple-500 text-xs font-bold"
                                                    />
                                                ) : (
                                                    <textarea 
                                                        rows={3}
                                                        placeholder="Teks paragraf..."
                                                        value={block.valueId ?? ""} // FIX 4
                                                        onChange={(e) => updateBlockValue(block.id, "valueId", e.target.value)}
                                                        className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2 text-white focus:outline-none focus:border-purple-500 resize-none text-xs"
                                                    />
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="pt-4 border-t border-neutral-800 flex justify-end gap-3">
                        <Link 
                            href="/admin"
                            className="px-5 py-2.5 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-gray-300 rounded-xl font-semibold transition-colors"
                        >
                            Batal
                        </Link>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-6 py-2.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl font-semibold flex items-center gap-2 transition-all shadow-lg shadow-purple-600/20 cursor-pointer"
                        >
                            <BsCheck2Circle className="text-sm" /> {isSubmitting ? "Menyimpan..." : "Publikasikan Artikel Modular"}
                        </button>
                    </div>
                </form>
            </main>

            <Footer currentLang={lang} />
        </div>
    );
}