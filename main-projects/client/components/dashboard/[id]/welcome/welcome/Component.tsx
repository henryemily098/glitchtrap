"use client";

import { useState, ChangeEvent, useTransition, useEffect } from "react";
import { 
    BsUpload, 
    BsEye, 
    BsSliders, 
    BsCheck2, 
    BsTrash, 
    BsPlusLg, 
    BsX, 
    BsCheckCircle, 
    BsExclamationTriangle 
} from "react-icons/bs";
import { saveWelcomeAction } from "./actions";

// Dictionary untuk lokalisasi teks UI
const translations = {
    id: {
        enableLabel: "Aktifkan Welcome",
        enableDesc: "Kalau dimatikan, pesan welcome TIDAK akan dikirim walau pengaturan di bawah masih tersimpan.",
        targetChannel: "Saluran Target",
        selectChannel: "-- Pilih Saluran --",
        messageContent: "Pesan Konten",
        messageContentHint: "(Teks biasa di luar Card/Embed - Maks 2000 Karakter)",
        contentPlaceholder: "Contoh: Selamat datang {user.mention} di server kami! Kamu member ke-{count} 👋",
        messageType: "Tipe Lampiran Pesan",
        cardOption: "Kartu Gambar Lampiran",
        embedOption: "Pesan Embed Discord",
        noneOption: "Tanpa Lampiran (Teks Saja)",
        removeImage: "Hapus Gambar",
        plainTextOnlyPreview: "Hanya pesan teks biasa yang akan dikirim (tanpa kartu gambar maupun embed).",
        cardCustomizer: "Kustomisasi Kartu Welcome",
        bgImage: "Gambar Latar Belakang",
        mainText: "Teks Utama",
        subtext: "Subteks",
        textColor: "Warna Teks Utama",
        subtextColor: "Warna Subteks",
        embedBuilder: "Pembuat Embed Welcome",
        color: "Warna Embed",
        authorName: "Nama Penulis (Author Name)",
        authorUrl: "Tautan Penulis (Author URL)",
        authorIcon: "Ikon Penulis (Author Icon)",
        title: "Judul",
        description: "Deskripsi",
        thumbnail: "Gambar Thumbnail (Kanan Atas)",
        image: "Gambar Utama Embed",
        footerText: "Teks Footer",
        footerIcon: "Ikon Footer",
        fieldsTitle: "Embed Fields (Maksimal 25)",
        fieldHeader: "Field",
        fieldName: "Nama Field",
        fieldValue: "Nilai Field",
        inlineField: "Sejajar (Inline)",
        addField: "Tambah Field",
        livePreview: "PRATINJAU LIVE DISCORD",
        saving: "MENYIMPAN SETTING WELCOME...",
        saved: "TERSIMPAN!",
        saveButton: "SIMPAN PENGATURAN WELCOME",
        fileTooLarge: "Ukuran file terlalu besar! Maksimal 1 MB.",
        fileLimitHint: "(Maksimal 1 MB - URL / Upload File)",
        toastSuccess: "Pengaturan Welcome berhasil disimpan!",
        toastFailed: "Gagal menyimpan pengaturan Welcome.",
        availablePlaceholders: "Placeholder tersedia:"
    },
    en: {
        enableLabel: "Enable Welcome",
        enableDesc: "When off, the welcome message will NOT be sent even if the settings below are still saved.",
        targetChannel: "Target Channel",
        selectChannel: "-- Select Channel --",
        messageContent: "Message Content",
        messageContentHint: "(Plain text outside Card/Embed - Max 2000 Chars)",
        contentPlaceholder: "Example: Welcome {user.mention} to our server! You are member #{count} 👋",
        messageType: "Message Attachment Type",
        cardOption: "Attachment Image Card",
        embedOption: "Discord Embed Message",
        noneOption: "Disabled (Text Only)",
        removeImage: "Remove Image",
        plainTextOnlyPreview: "Only the plain text message will be sent (no image card or embed).",
        cardCustomizer: "Welcome Card Customizer",
        bgImage: "Background Image",
        mainText: "Main Text",
        subtext: "Subtext",
        textColor: "Main Text Color",
        subtextColor: "Subtext Color",
        embedBuilder: "Welcome Embed Builder",
        color: "Embed Color",
        authorName: "Author Name",
        authorUrl: "Author Link (URL)",
        authorIcon: "Author Icon",
        title: "Title",
        description: "Description",
        thumbnail: "Thumbnail Image (Top Right)",
        image: "Main Embed Image",
        footerText: "Footer Text",
        footerIcon: "Footer Icon",
        fieldsTitle: "Embed Fields (Max 25)",
        fieldHeader: "Field",
        fieldName: "Field Name",
        fieldValue: "Field Value",
        inlineField: "Inline",
        addField: "Add Field",
        livePreview: "LIVE DISCORD PREVIEW",
        saving: "SAVING WELCOME...",
        saved: "SAVED!",
        saveButton: "SAVE WELCOME SETTINGS",
        fileTooLarge: "File size too large! Maximum 1 MB.",
        fileLimitHint: "(Max 1 MB - URL / Upload File)",
        toastSuccess: "Welcome settings updated successfully!",
        toastFailed: "Failed to save Welcome settings.",
        availablePlaceholders: "Available placeholders:"
    },
};

interface EmbedField {
    name: string;
    value: string;
    inline?: boolean;
}

interface WelcomeProps {
    serverId: string;
    channels: any[];
    user: any;
    initialSettings?: any;
    lang?: "id" | "en";
}

export default function Component({ serverId, channels, user, initialSettings, lang = "id" }: WelcomeProps) {
    const t = translations[lang] || translations.id;

    const [channel, setChannel] = useState<string>(initialSettings?.welcomeChannelId || "");
    const [messageType, setMessageType] = useState<"card" | "embed" | "none">(initialSettings?.welcomeMessageType || "card");
    const [content, setContent] = useState<string>(initialSettings?.welcomeContent || "");
    // undefined (belum pernah di-set/guild lama) dianggap enabled by default -
    // sama seperti default di sisi bot (welcomeHandler.js: `!== false`).
    const [welcomeEnabled, setWelcomeEnabled] = useState<boolean>(initialSettings?.welcomeEnabled !== false);

    // CARD STATES
    const [cardBg, setCardBg] = useState<string>(initialSettings?.welcomeCardBg || "");
    const [text, setText] = useState<string>(initialSettings?.welcomeText || "");
    const [subtext, setSubtext] = useState<string>(initialSettings?.welcomeSubtext || "");
    const [textColor, setTextColor] = useState<string>(initialSettings?.welcomeTextColor || "#ffffff");
    const [subtextColor, setSubtextColor] = useState<string>(initialSettings?.welcomeSubtextColor || "#c084fc");

    // EMBED STATES
    const [color, setColor] = useState<string>(initialSettings?.welcomeEmbedColor || "#5865F2");
    const [authorName, setAuthorName] = useState<string>(initialSettings?.welcomeEmbedAuthorName || "");
    const [authorUrl, setAuthorUrl] = useState<string>(initialSettings?.welcomeEmbedAuthorUrl || "");
    const [authorIcon, setAuthorIcon] = useState<string>(initialSettings?.welcomeEmbedAuthorIcon || "");
    const [title, setTitle] = useState<string>(initialSettings?.welcomeEmbedTitle || "");
    const [desc, setDesc] = useState<string>(initialSettings?.welcomeEmbedDesc || "");
    const [thumbnail, setThumbnail] = useState<string>(initialSettings?.welcomeEmbedThumbnail || "");
    const [embedImage, setEmbedImage] = useState<string>(initialSettings?.welcomeEmbedImage || "");
    const [footerText, setFooterText] = useState<string>(initialSettings?.welcomeEmbedFooterText || "");
    const [footerIcon, setFooterIcon] = useState<string>(initialSettings?.welcomeEmbedFooterIcon || "");
    const [fields, setFields] = useState<EmbedField[]>(initialSettings?.welcomeEmbedFields || []);

    const [uploadedFiles, setUploadedFiles] = useState<Record<string, File>>({});

    const [isPending, startTransition] = useTransition();
    const [savedSuccess, setSavedSuccess] = useState(false);

    // TOAST NOTIFICATION STATE
    const [toast, setToast] = useState<{ show: boolean; type: "success" | "error"; message: string }>({
        show: false,
        type: "success",
        message: ""
    });

    useEffect(() => {
        if (toast.show) {
            const timer = setTimeout(() => {
                setToast((prev) => ({ ...prev, show: false }));
            }, 4000);
            return () => clearTimeout(timer);
        }
    }, [toast.show]);

    const handleMediaChange = (
        key: string,
        file: File | undefined,
        setUrlState: (url: string) => void
    ) => {
        if (!file) return;
        if (file.size > 1 * 1024 * 1024) {
            setToast({
                show: true,
                type: "error",
                message: t.fileTooLarge
            });
            return;
        }

        setUploadedFiles((prev) => ({ ...prev, [key]: file }));
        setUrlState(URL.createObjectURL(file));
    };

    const handleAddField = () => {
        if (fields.length >= 25) return;
        setFields([...fields, { name: "", value: "", inline: false }]);
    };

    const handleUpdateField = (index: number, fieldKey: keyof EmbedField, value: any) => {
        const updated = [...fields];
        updated[index] = { ...updated[index], [fieldKey]: value };
        setFields(updated);
    };

    const handleRemoveField = (index: number) => {
        setFields(fields.filter((_, i) => i !== index));
    };

    // Replace Placeholder
    const replaceVariables = (str: string) => {
        if (!str) return "";
        return str
            .replaceAll("{user.username}", user?.username || "Username")
            .replaceAll("{user.mention}", `@${user?.username || "User"}`)
            .replaceAll("{count}", "#1,234");
    };

    const handleSave = () => {
        startTransition(async () => {
            const formData = new FormData();

            formData.append("welcomeChannelId", channel);
            formData.append("welcomeMessageType", messageType);
            formData.append("welcomeContent", content);
            formData.append("welcomeEnabled", String(welcomeEnabled));

            // Card settings
            formData.append("welcomeCardBg", cardBg);
            formData.append("welcomeText", text);
            formData.append("welcomeSubtext", subtext);
            formData.append("welcomeTextColor", textColor);
            formData.append("welcomeSubtextColor", subtextColor);

            // Embed settings
            formData.append("welcomeEmbedColor", color);
            formData.append("welcomeEmbedAuthorName", authorName);
            formData.append("welcomeEmbedAuthorUrl", authorUrl);
            formData.append("welcomeEmbedAuthorIcon", authorIcon);
            formData.append("welcomeEmbedTitle", title);
            formData.append("welcomeEmbedDesc", desc);
            formData.append("welcomeEmbedThumbnail", thumbnail);
            formData.append("welcomeEmbedImage", embedImage);
            formData.append("welcomeEmbedFooterText", footerText);
            formData.append("welcomeEmbedFooterIcon", footerIcon);
            formData.append("welcomeEmbedFields", JSON.stringify(fields));

            Object.entries(uploadedFiles).forEach(([key, file]) => {
                if (file) {
                    formData.append(key, file);
                }
            });

            const res = await saveWelcomeAction(serverId, formData);
            if (res.success) {
                setSavedSuccess(true);
                setToast({
                    show: true,
                    type: "success",
                    message: t.toastSuccess
                });
                setTimeout(() => setSavedSuccess(false), 3000);
            } else {
                setToast({
                    show: true,
                    type: "error",
                    message: res.message || t.toastFailed
                });
            }
        });
    };

    // Sengaja fungsi biasa, bukan komponen: komponen yang dideklarasikan di dalam
    // komponen lain di-mount ulang tiap render, sehingga input URL kehilangan
    // fokus setiap satu ketikan.
    const renderMediaInput = ({
        label,
        value,
        fieldKey,
        setValue,
    }: {
        label: string;
        value: string;
        fieldKey: string;
        setValue: (val: string) => void;
    }) => (
        <div>
            <div className="flex items-center justify-between mb-1">
                <span className="text-gray-400 block text-xs">{label}</span>
                <span className="text-[10px] text-purple-400/80 font-mono">{t.fileLimitHint}</span>
            </div>
            <div className="flex gap-2">
                <input
                    type="text"
                    value={value}
                    placeholder="https://..."
                    onChange={(e) => {
                        setValue(e.target.value);
                        setUploadedFiles((prev) => {
                            const newFiles = { ...prev };
                            delete newFiles[fieldKey];
                            return newFiles;
                        });
                    }}
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-1.5 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                />
                <label className="px-3 bg-neutral-800 hover:bg-neutral-700 rounded-lg text-white cursor-pointer flex items-center justify-center shrink-0 transition-colors" title="Upload File (Max 1 MB)">
                    <BsUpload className="w-3.5 h-3.5" />
                    <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                            handleMediaChange(fieldKey, e.target.files?.[0], setValue)
                        }
                    />
                </label>
                {value && (
                    <button
                        type="button"
                        onClick={() => {
                            setValue("");
                            setUploadedFiles((prev) => {
                                const newFiles = { ...prev };
                                delete newFiles[fieldKey];
                                return newFiles;
                            });
                        }}
                        className="px-3 bg-red-950/60 hover:bg-red-600 border border-red-500/30 rounded-lg text-red-300 hover:text-white cursor-pointer flex items-center justify-center shrink-0 transition-colors"
                        title={t.removeImage}
                        aria-label={t.removeImage}
                    >
                        <BsTrash className="w-3.5 h-3.5" />
                    </button>
                )}
            </div>
        </div>
    );

    return (
        <div className="space-y-6">
            {toast.show && (
                <div className="fixed bottom-5 right-5 z-50 animate-[slideIn_0.2s_ease-out] font-mono text-xs">
                    <div className={`p-4 rounded-xl border flex items-start gap-3 min-w-[320px] max-w-md backdrop-blur-md shadow-[0_0_30px_rgba(0,0,0,0.5)] transition-all ${
                        toast.type === "success" 
                            ? "bg-emerald-950/80 border-emerald-500/50 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.15)]" 
                            : "bg-red-950/80 border-red-500/50 text-red-300 shadow-[0_0_20px_rgba(239,68,68,0.15)]"
                    }`}>
                        {toast.type === "success" ? (
                            <BsCheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                            <BsExclamationTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                        )}
                        
                        <div className="flex-1 space-y-1">
                            <strong className="block text-white uppercase tracking-wider text-[10px]">
                                {toast.type === "success" ? "// WELCOME_SAVED" : "// CORE_ERROR"}
                            </strong>
                            <p className="leading-relaxed opacity-90 font-sans">{toast.message}</p>
                        </div>

                        <button 
                            type="button"
                            onClick={() => setToast((prev) => ({ ...prev, show: false }))}
                            className="text-gray-400 hover:text-white transition-colors cursor-pointer"
                        >
                            <BsX className="w-4 h-4" />
                        </button>
                    </div>
                    <div className={`h-1 rounded-b-xl animate-[progress_4s_linear] ${
                        toast.type === "success" ? "bg-emerald-500" : "bg-red-500"
                    }`} />
                </div>
            )}

            <style jsx global>{`
                @keyframes slideIn { from { transform: translateY(1rem); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                @keyframes progress { from { width: 100%; } to { width: 0%; } }
            `}</style>

            {/* SAKLAR LOKAL - independen dari saklar umum welcome_enabled di Configuration */}
            <div className="flex items-center justify-between p-3.5 bg-neutral-950/50 border border-neutral-900 rounded-xl">
                <div>
                    <span className="text-xs text-gray-200 tracking-wide font-sans block">{t.enableLabel}</span>
                    <span className="text-[11px] text-gray-500 font-sans">{t.enableDesc}</span>
                </div>
                <button
                    type="button"
                    onClick={() => setWelcomeEnabled((prev) => !prev)}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer shrink-0 ml-4 ${
                        welcomeEnabled ? "bg-purple-600 shadow-[0_0_10px_rgba(147,51,234,0.4)]" : "bg-neutral-800"
                    }`}
                >
                    <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                        welcomeEnabled ? "translate-x-5" : "translate-x-1"
                    }`} />
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-5">
                    {/* TARGET CHANNEL */}
                    <div className="bg-[#0c0a0f] border border-neutral-800 p-4 rounded-xl space-y-3">
                        <label className="font-bold text-white block">{t.targetChannel}</label>
                        <select
                            value={channel}
                            onChange={(e) => setChannel(e.target.value)}
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-purple-500 transition-all cursor-pointer text-xs"
                        >
                            <option value="">{t.selectChannel}</option>
                            {channels?.map((ch) => (
                                <option key={ch.id} value={ch.id}># {ch.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* INPUT MESSAGE CONTENT */}
                    <div className="bg-[#0c0a0f] border border-neutral-800 p-4 rounded-xl space-y-2">
                        <div className="flex justify-between items-center">
                            <label className="font-bold text-white block">
                                {t.messageContent} <span className="text-gray-400 text-xs font-normal">{t.messageContentHint}</span>
                            </label>
                            <span className="text-xs text-gray-500">{content.length}/2000</span>
                        </div>
                        <textarea
                            value={content}
                            maxLength={2000}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder={t.contentPlaceholder}
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-white h-20 resize-none focus:outline-none focus:border-purple-500 transition-all font-sans text-xs"
                        />
                        {/* HELPERTEXT RINGKAS UNTUK PLACEHOLDER */}
                        <div className="flex items-center gap-1.5 pt-1 text-[11px] text-gray-400 font-mono flex-wrap">
                            <span className="text-gray-500 font-sans">{t.availablePlaceholders}</span>
                            <code className="bg-neutral-900 border border-neutral-800 px-1.5 py-0.5 rounded text-purple-400">{`{user.username}`}</code>
                            <code className="bg-neutral-900 border border-neutral-800 px-1.5 py-0.5 rounded text-purple-400">{`{user.mention}`}</code>
                            <code className="bg-neutral-900 border border-neutral-800 px-1.5 py-0.5 rounded text-purple-400">{`{count}`}</code>
                        </div>
                    </div>

                    {/* MESSAGE TYPE SELECTOR */}
                    <div className="bg-[#0c0a0f] border border-neutral-800 p-4 rounded-xl space-y-3">
                        <label className="font-bold text-white block">{t.messageType}</label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <button
                                type="button"
                                onClick={() => setMessageType("card")}
                                className={`p-3 rounded-lg border text-center cursor-pointer transition-all text-xs ${
                                    messageType === "card"
                                        ? "border-purple-500 bg-purple-950/20 text-purple-400 font-bold"
                                        : "border-neutral-800 bg-neutral-900 text-gray-400 hover:border-neutral-700"
                                }`}
                            >
                                {t.cardOption}
                            </button>
                            <button
                                type="button"
                                onClick={() => setMessageType("embed")}
                                className={`p-3 rounded-lg border text-center cursor-pointer transition-all text-xs ${
                                    messageType === "embed"
                                        ? "border-purple-500 bg-purple-950/20 text-purple-400 font-bold"
                                        : "border-neutral-800 bg-neutral-900 text-gray-400 hover:border-neutral-700"
                                }`}
                            >
                                {t.embedOption}
                            </button>
                            <button
                                type="button"
                                onClick={() => setMessageType("none")}
                                className={`p-3 rounded-lg border text-center cursor-pointer transition-all text-xs ${
                                    messageType === "none"
                                        ? "border-purple-500 bg-purple-950/20 text-purple-400 font-bold"
                                        : "border-neutral-800 bg-neutral-900 text-gray-400 hover:border-neutral-700"
                                }`}
                            >
                                {t.noneOption}
                            </button>
                        </div>
                    </div>

                    {/* DYNAMIC FORM */}
                    {messageType === "card" ? (
                        <div className="bg-[#0c0a0f] border border-neutral-800 p-4 rounded-xl space-y-3">
                            <label className="font-bold text-white block">{t.cardCustomizer}</label>

                            {renderMediaInput({
                                label: t.bgImage,
                                value: cardBg,
                                fieldKey: "welcomeCardBg",
                                setValue: setCardBg,
                            })}

                            {/* MAIN TEXT */}
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-gray-400 block text-xs">{t.mainText}</span>
                                    <span className="text-[10px] text-gray-500">{text.length}/32</span>
                                </div>
                                <div className="flex gap-2">
                                    <input
                                        type="color"
                                        value={textColor}
                                        onChange={(e) => setTextColor(e.target.value)}
                                        className="w-10 h-9 bg-transparent cursor-pointer rounded border border-neutral-800 shrink-0"
                                        title={t.textColor}
                                    />
                                    <input
                                        type="text"
                                        maxLength={32}
                                        value={text}
                                        onChange={(e) => setText(e.target.value)}
                                        className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                                    />
                                </div>
                            </div>

                            {/* SUBTEXT */}
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-gray-400 block text-xs">{t.subtext}</span>
                                    <span className="text-[10px] text-gray-500">{subtext.length}/45</span>
                                </div>
                                <div className="flex gap-2">
                                    <input
                                        type="color"
                                        value={subtextColor}
                                        onChange={(e) => setSubtextColor(e.target.value)}
                                        className="w-10 h-9 bg-transparent cursor-pointer rounded border border-neutral-800 shrink-0"
                                        title={t.subtextColor}
                                    />
                                    <input
                                        type="text"
                                        maxLength={45}
                                        value={subtext}
                                        onChange={(e) => setSubtext(e.target.value)}
                                        className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                                    />
                                </div>
                            </div>
                        </div>
                    ) : messageType === "embed" ? (
                        <div className="bg-[#0c0a0f] border border-neutral-800 p-4 rounded-xl space-y-4">
                            <label className="font-bold text-white block">{t.embedBuilder}</label>

                            <div className="flex gap-2">
                                <div>
                                    <span className="text-gray-400 block mb-1 text-xs">{t.color}</span>
                                    <input
                                        type="color"
                                        value={color}
                                        onChange={(e) => setColor(e.target.value)}
                                        className="w-10 h-9 bg-transparent cursor-pointer rounded border border-neutral-800"
                                    />
                                </div>
                                <div className="flex-1">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-gray-400 block text-xs">{t.authorName}</span>
                                        <span className="text-[10px] text-gray-500">{authorName.length}/256</span>
                                    </div>
                                    <input
                                        type="text"
                                        maxLength={256}
                                        value={authorName}
                                        onChange={(e) => setAuthorName(e.target.value)}
                                        className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-1.5 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                                    />
                                </div>
                            </div>

                            <div>
                                <span className="text-gray-400 block mb-1 text-xs">{t.authorUrl}</span>
                                <input
                                    type="url"
                                    value={authorUrl}
                                    onChange={(e) => setAuthorUrl(e.target.value)}
                                    placeholder="https://..."
                                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-1.5 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                                />
                            </div>

                            {renderMediaInput({
                                label: t.authorIcon,
                                value: authorIcon,
                                fieldKey: "welcomeEmbedAuthorIcon",
                                setValue: setAuthorIcon,
                            })}

                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-gray-400 block text-xs">{t.title}</span>
                                    <span className="text-[10px] text-gray-500">{title.length}/256</span>
                                </div>
                                <input
                                    type="text"
                                    maxLength={256}
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-1.5 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                                />
                            </div>

                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-gray-400 block text-xs">{t.description}</span>
                                    <span className="text-[10px] text-gray-500">{desc.length}/4096</span>
                                </div>
                                <textarea
                                    value={desc}
                                    maxLength={4096}
                                    onChange={(e) => setDesc(e.target.value)}
                                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-1.5 text-white text-xs h-20 resize-none focus:outline-none focus:border-purple-500 transition-all font-sans"
                                />
                            </div>

                            {renderMediaInput({
                                label: t.thumbnail,
                                value: thumbnail,
                                fieldKey: "welcomeEmbedThumbnail",
                                setValue: setThumbnail,
                            })}

                            {renderMediaInput({
                                label: t.image,
                                value: embedImage,
                                fieldKey: "welcomeEmbedImage",
                                setValue: setEmbedImage,
                            })}

                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-gray-400 block text-xs">{t.footerText}</span>
                                    <span className="text-[10px] text-gray-500">{footerText.length}/2048</span>
                                </div>
                                <input
                                    type="text"
                                    maxLength={2048}
                                    value={footerText}
                                    onChange={(e) => setFooterText(e.target.value)}
                                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-1.5 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                                />
                            </div>

                            {renderMediaInput({
                                label: t.footerIcon,
                                value: footerIcon,
                                fieldKey: "welcomeEmbedFooterIcon",
                                setValue: setFooterIcon,
                            })}

                            <div className="pt-3 border-t border-neutral-800 space-y-3">
                                <div className="flex justify-between items-center">
                                    <span className="font-bold text-white text-sm">{t.fieldsTitle}</span>
                                    <span className="text-xs text-gray-400">{fields.length}/25</span>
                                </div>

                                {fields.map((field, idx) => (
                                    <div key={idx} className="bg-neutral-900 p-3 rounded-lg border border-neutral-800 space-y-3">
                                        <div className="flex items-center justify-between pb-2 border-b border-neutral-800/60">
                                            <span className="text-xs font-bold text-purple-400">
                                                {t.fieldHeader} #{idx + 1}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveField(idx)}
                                                className="text-neutral-500 hover:text-red-400 p-1 rounded transition-colors flex items-center gap-1 text-xs cursor-pointer"
                                            >
                                                <BsTrash className="w-3.5 h-3.5" />
                                            </button>
                                        </div>

                                        <div>
                                            <div className="flex justify-between items-center mb-1">
                                                <span className="text-gray-400 text-xs">{t.fieldName}</span>
                                                <span className="text-[10px] text-gray-500">{field.name.length}/256</span>
                                            </div>
                                            <input
                                                type="text"
                                                maxLength={256}
                                                value={field.name}
                                                onChange={(e) => handleUpdateField(idx, "name", e.target.value)}
                                                className="w-full bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500 transition-all"
                                            />
                                        </div>

                                        <div>
                                            <div className="flex justify-between items-center mb-1">
                                                <span className="text-gray-400 text-xs">{t.fieldValue}</span>
                                                <span className="text-[10px] text-gray-500">{field.value.length}/1024</span>
                                            </div>
                                            <textarea
                                                maxLength={1024}
                                                value={field.value}
                                                onChange={(e) => handleUpdateField(idx, "value", e.target.value)}
                                                className="w-full bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1.5 text-xs text-white h-14 resize-none focus:outline-none focus:border-purple-500 transition-all font-sans"
                                            />
                                        </div>

                                        <label className="flex items-center gap-2 text-xs text-gray-400 cursor-pointer pt-1">
                                            <input
                                                type="checkbox"
                                                checked={field.inline || false}
                                                onChange={(e) => handleUpdateField(idx, "inline", e.target.checked)}
                                                className="rounded bg-neutral-950 border-neutral-800 text-purple-600 focus:ring-0 cursor-pointer"
                                            />
                                            {t.inlineField}
                                        </label>
                                    </div>
                                ))}

                                {fields.length < 25 && (
                                    <button
                                        type="button"
                                        onClick={handleAddField}
                                        className="w-full py-2 bg-neutral-900 border border-dashed border-neutral-700 hover:border-purple-500 text-gray-300 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
                                    >
                                        <BsPlusLg /> {t.addField}
                                    </button>
                                )}
                            </div>
                        </div>
                    ) : null}
                </div>

                {/* DISCORD PREVIEW */}
                <div className="space-y-3">
                    <div className="flex items-center gap-2 text-gray-400 font-bold">
                        <BsEye /> {t.livePreview}
                    </div>
                    <div className="bg-[#313338] p-4 rounded-xl font-sans text-sm text-gray-200 border border-neutral-800 shadow-xl">
                        <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-full bg-purple-600 flex items-center justify-center font-bold text-white shrink-0">
                                BOT
                            </div>
                            <div className="w-full space-y-2">
                                <div className="flex items-center gap-2">
                                    <span className="font-bold text-white">GlitchTrap Bot</span>
                                    <span className="bg-purple-600 text-[9px] px-1 rounded text-white font-mono">BOT</span>
                                </div>

                                {content && (
                                    <p className="text-gray-200 text-xs whitespace-pre-wrap">
                                        {replaceVariables(content)}
                                    </p>
                                )}

                                {messageType === "card" ? (
                                    <div
                                        className="relative w-full h-44 rounded-xl overflow-hidden border border-neutral-700/50 bg-cover bg-center flex flex-col items-center justify-center text-center p-4 shadow-lg"
                                        style={{ backgroundImage: `url(${cardBg})` }}
                                    >
                                        <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" />
                                        <div className="relative z-10 space-y-1 w-full px-4 text-center">
                                            <h3
                                                className="font-extrabold text-base truncate max-w-full drop-shadow-md"
                                                style={{ color: textColor }}
                                                title={replaceVariables(text)}
                                            >
                                                {replaceVariables(text)}
                                            </h3>
                                            <p
                                                className="text-xs font-mono truncate max-w-full drop-shadow"
                                                style={{ color: subtextColor }}
                                                title={replaceVariables(subtext)}
                                            >
                                                {replaceVariables(subtext)}
                                            </p>
                                        </div>
                                    </div>
                                ) : messageType === "embed" ? (
                                    <div className="border-l-4 rounded-r-lg bg-[#2b2d31] p-3 space-y-2" style={{ borderColor: color }}>
                                        {(authorName || authorIcon) && (
                                            <div className="flex items-center gap-2">
                                                {authorIcon && (
                                                    <img src={authorIcon} alt="" className="w-5 h-5 rounded-full object-cover" />
                                                )}
                                                {authorUrl ? (
                                                    <a
                                                        href={authorUrl}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="text-xs font-semibold text-blue-400 hover:underline"
                                                    >
                                                        {replaceVariables(authorName) || "Author Link"}
                                                    </a>
                                                ) : (
                                                    <span className="text-xs font-semibold text-gray-300">
                                                        {replaceVariables(authorName)}
                                                    </span>
                                                )}
                                            </div>
                                        )}

                                        <div className="flex justify-between items-start gap-2">
                                            <div className="space-y-1">
                                                {title && (
                                                    <div className="font-bold text-white text-base">
                                                        {replaceVariables(title)}
                                                    </div>
                                                )}
                                                {desc && (
                                                    <div className="text-xs text-gray-300 whitespace-pre-wrap">
                                                        {replaceVariables(desc)}
                                                    </div>
                                                )}
                                            </div>
                                            {thumbnail && (
                                                <img src={thumbnail} alt="" className="w-16 h-16 rounded object-cover shrink-0" />
                                            )}
                                        </div>

                                        {fields.length > 0 && (
                                            <div className="grid grid-cols-12 gap-2 pt-1">
                                                {fields.map((f, i) => (
                                                    <div
                                                        key={i}
                                                        className={f.inline ? "col-span-4" : "col-span-12"}
                                                    >
                                                        <div className="text-xs font-bold text-white">
                                                            {replaceVariables(f.name) || "Field Name"}
                                                        </div>
                                                        <div className="text-xs text-gray-300 whitespace-pre-wrap">
                                                            {replaceVariables(f.value) || "Field Value"}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {embedImage && (
                                            <img src={embedImage} alt="" className="w-full rounded-lg max-h-48 object-cover mt-2" />
                                        )}

                                        {(footerText || footerIcon) && (
                                            <div className="flex items-center gap-2 pt-1 border-t border-neutral-700/50">
                                                {footerIcon && (
                                                    <img src={footerIcon} alt="" className="w-4 h-4 rounded-full object-cover" />
                                                )}
                                                <span className="text-[10px] text-gray-400">
                                                    {replaceVariables(footerText)}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="rounded-lg border border-dashed border-neutral-700 bg-neutral-900/40 px-3 py-2.5 text-[11px] text-gray-400 italic">
                                        {t.plainTextOnlyPreview}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="pt-4 border-t border-neutral-800 flex justify-end">
                <button
                    type="button"
                    onClick={handleSave}
                    disabled={isPending}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-500 disabled:bg-purple-950 text-white rounded-lg font-bold text-xs cursor-pointer shadow-[0_0_15px_rgba(147,51,234,0.3)] transition-all"
                >
                    {savedSuccess ? <BsCheck2 className="w-4 h-4 text-green-400" /> : <BsSliders className="w-4 h-4" />}
                    <span>{isPending ? t.saving : savedSuccess ? t.saved : t.saveButton}</span>
                </button>
            </div>
        </div>
    );
}