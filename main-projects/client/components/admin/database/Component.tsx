"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { fetchTableRowsAction } from "./actions";
import {
    BsArrowLeft,
    BsDatabase,
    BsTable,
    BsChevronLeft,
    BsChevronRight,
    BsArrowClockwise,
    BsExclamationTriangle,
    BsX,
    BsClipboard,
    BsCheck2,
    BsCodeSlash,
    BsEye
} from "react-icons/bs";

interface TableSummary {
    name: string;
    label: string;
    rowCount: number;
}

interface TableRows {
    name: string;
    label: string;
    columns: string[];
    rows: Record<string, any>[];
    totalRows: number;
    page: number;
    size: number;
}

interface DatabaseManagementProps {
    user: any;
    initialLang?: "en" | "id";
    initialTables?: TableSummary[];
}

const TRANSLATIONS = {
    id: {
        back: "Kembali ke Dashboard Admin",
        title: "Manajemen Database",
        subtitle: "Browser data read-only - lihat isi tabel database secara langsung. Tidak ada perubahan yang bisa dilakukan dari sini.",
        rows: "baris",
        empty: "Tabel ini masih kosong.",
        loadFailed: "Gagal memuat data tabel.",
        backToOverview: "Kembali ke Daftar Tabel",
        page: "Halaman",
        of: "dari",
        prev: "Sebelumnya",
        next: "Berikutnya",
        refresh: "Muat Ulang",
        loading: "Memuat...",
        na: "N/A (tabel belum tersedia)",
        clickHint: "Klik baris mana pun untuk melihat detail lengkap dalam pop-up tabel.",
        detailTitle: "Detail Baris",
        rowNumber: "Baris",
        column: "Kolom",
        value: "Nilai",
        copyJson: "Salin JSON",
        copied: "Tersalin!",
        rawJson: "JSON Mentah",
        tableView: "Tampilan Tabel",
        close: "Tutup",
        emptyArray: "(array kosong)",
        emptyObject: "(objek kosong)"
    },
    en: {
        back: "Back to Admin Dashboard",
        title: "Database Management",
        subtitle: "Read-only data browser - inspect raw database table contents directly. No changes can be made from here.",
        rows: "rows",
        empty: "This table is currently empty.",
        loadFailed: "Failed to load table data.",
        backToOverview: "Back to Table List",
        page: "Page",
        of: "of",
        prev: "Previous",
        next: "Next",
        refresh: "Refresh",
        loading: "Loading...",
        na: "N/A (table not available)",
        clickHint: "Click any row to inspect the full record in a table pop-up.",
        detailTitle: "Row Details",
        rowNumber: "Row",
        column: "Column",
        value: "Value",
        copyJson: "Copy JSON",
        copied: "Copied!",
        rawJson: "Raw JSON",
        tableView: "Table View",
        close: "Close",
        emptyArray: "(empty array)",
        emptyObject: "(empty object)"
    }
};

/** Render 1 cell tabel - value JSONB/array/object di-stringify (dipotong kalau kepanjangan), null ditampilin sebagai teks "null". */
function formatCellValue(value: any): string {
    if (value === null || value === undefined) return "null";
    if (typeof value === "object") {
        const json = JSON.stringify(value);
        return json.length > 120 ? json.slice(0, 120) + "…" : json;
    }
    const str = String(value);
    return str.length > 120 ? str.slice(0, 120) + "…" : str;
}

/** Parse nilai jika berupa objek/array langsung atau string JSON valid (objek/array). */
function parseStructuredValue(value: any): any {
    if (value !== null && typeof value === "object") return value;
    if (typeof value === "string") {
        const trimmed = value.trim();
        if ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
            try {
                const parsed = JSON.parse(trimmed);
                if (parsed !== null && typeof parsed === "object") return parsed;
            } catch {
                // Bukan JSON valid, tampilkan sebagai string biasa.
            }
        }
    }
    return value;
}

/** Komponen rekursif untuk merender nilai (termasuk JSON nested) dalam bentuk tabel rapi. */
function DetailValueView({
    value,
    emptyArrayLabel,
    emptyObjectLabel,
    depth = 0
}: {
    value: any;
    emptyArrayLabel: string;
    emptyObjectLabel: string;
    depth?: number;
}) {
    const parsed = parseStructuredValue(value);

    if (parsed === null || parsed === undefined) {
        return <span className="inline-block px-1.5 py-0.5 rounded bg-neutral-800 text-gray-500 italic text-[10px]">null</span>;
    }

    if (typeof parsed === "boolean") {
        return (
            <span
                className={`inline-block px-1.5 py-0.5 rounded border text-[10px] font-semibold ${
                    parsed
                        ? "bg-emerald-950/60 border-emerald-500/30 text-emerald-300"
                        : "bg-red-950/60 border-red-500/30 text-red-300"
                }`}
            >
                {String(parsed)}
            </span>
        );
    }

    if (typeof parsed === "number") {
        return <span className="text-amber-300">{parsed}</span>;
    }

    if (Array.isArray(parsed)) {
        if (parsed.length === 0) {
            return <span className="text-gray-500 italic">{emptyArrayLabel}</span>;
        }
        // Batasi kedalaman rekursi agar struktur sangat dalam tetap rapi.
        if (depth >= 4) {
            return <pre className="whitespace-pre-wrap break-all text-gray-300">{JSON.stringify(parsed, null, 2)}</pre>;
        }
        const allPlainObjects = parsed.every(
            (item) => item !== null && typeof item === "object" && !Array.isArray(item)
        );
        if (allPlainObjects) {
            const keys = Array.from(new Set(parsed.flatMap((obj) => Object.keys(obj))));
            return (
                <div className="overflow-x-auto rounded-lg border border-neutral-800 bg-neutral-950/60">
                    <table className="w-full text-[11px] font-mono">
                        <thead>
                            <tr className="bg-neutral-900/80 border-b border-neutral-800">
                                {keys.map((k) => (
                                    <th key={k} className="text-left px-3 py-1.5 text-purple-300 font-semibold whitespace-nowrap">
                                        {k}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {parsed.map((item, i) => (
                                <tr key={i} className="border-b border-neutral-900 last:border-b-0">
                                    {keys.map((k) => (
                                        <td key={k} className="px-3 py-1.5 align-top text-gray-200 break-words">
                                            <DetailValueView
                                                value={item[k]}
                                                emptyArrayLabel={emptyArrayLabel}
                                                emptyObjectLabel={emptyObjectLabel}
                                                depth={depth + 1}
                                            />
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            );
        }

        return (
            <div className="rounded-lg border border-neutral-800 bg-neutral-950/60 divide-y divide-neutral-900">
                {parsed.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-3 px-3 py-1.5">
                        <span className="text-gray-500 shrink-0 select-none">[{idx}]</span>
                        <div className="flex-1 min-w-0 break-words">
                            <DetailValueView
                                value={item}
                                emptyArrayLabel={emptyArrayLabel}
                                emptyObjectLabel={emptyObjectLabel}
                                depth={depth + 1}
                            />
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    if (typeof parsed === "object") {
        const entries = Object.entries(parsed);
        if (entries.length === 0) {
            return <span className="text-gray-500 italic">{emptyObjectLabel}</span>;
        }
        if (depth >= 4) {
            return <pre className="whitespace-pre-wrap break-all text-gray-300">{JSON.stringify(parsed, null, 2)}</pre>;
        }
        return (
            <div className="overflow-x-auto rounded-lg border border-neutral-800 bg-neutral-950/60">
                <table className="w-full text-[11px] font-mono">
                    <tbody className="divide-y divide-neutral-900">
                        {entries.map(([k, v]) => (
                            <tr key={k}>
                                <th className="text-left px-3 py-1.5 text-purple-300 font-semibold align-top whitespace-nowrap w-40 bg-neutral-900/50">
                                    {k}
                                </th>
                                <td className="px-3 py-1.5 align-top text-gray-200 break-words">
                                    <DetailValueView
                                        value={v}
                                        emptyArrayLabel={emptyArrayLabel}
                                        emptyObjectLabel={emptyObjectLabel}
                                        depth={depth + 1}
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    }

    return <span className="whitespace-pre-wrap break-words text-gray-200">{String(parsed)}</span>;
}

export default function DatabaseManagementPage({ user, initialLang = "id", initialTables = [] }: DatabaseManagementProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const t = TRANSLATIONS[lang];

    const [tables] = useState<TableSummary[]>(initialTables);
    const [selectedTable, setSelectedTable] = useState<string | null>(null);
    const [tableData, setTableData] = useState<TableRows | null>(null);
    const [page, setPage] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const [selectedRowIdx, setSelectedRowIdx] = useState<number | null>(null);
    const [showRawJson, setShowRawJson] = useState(false);
    const [copied, setCopied] = useState(false);

    const PAGE_SIZE = 25;

    useEffect(() => {
        if (selectedRowIdx === null) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setSelectedRowIdx(null);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [selectedRowIdx]);

    const loadTable = (tableName: string, targetPage: number) => {
        setIsLoading(true);
        setErrorMsg(null);
        setSelectedRowIdx(null);
        (async () => {
            const result = await fetchTableRowsAction(tableName, targetPage, PAGE_SIZE);
            if (!result.success) {
                setErrorMsg(result.message || t.loadFailed);
                setIsLoading(false);
                return;
            }
            setTableData(result.result);
            setSelectedTable(tableName);
            setPage(targetPage);
            setIsLoading(false);
        })();
    };

    const totalPages = tableData ? Math.max(1, Math.ceil(tableData.totalRows / tableData.size)) : 1;
    const selectedRow = tableData && selectedRowIdx !== null ? tableData.rows[selectedRowIdx] ?? null : null;

    const handleCopyRow = async () => {
        if (!selectedRow) return;
        try {
            await navigator.clipboard.writeText(JSON.stringify(selectedRow, null, 2));
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch {
            // Abaikan jika browser memblokir clipboard.
        }
    };

    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-purple-500 selection:text-black flex flex-col justify-between">
            <Navbar user={user} currentLang={lang} changeLang={setLang} />

            <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-24 space-y-8 flex-1 text-xs text-gray-300">
                <Link
                    href="/admin"
                    className="inline-flex items-center gap-2 text-gray-400 hover:text-white text-xs font-medium transition-colors"
                >
                    <BsArrowLeft /> {t.back}
                </Link>

                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-600/10 border border-purple-500/20 flex items-center justify-center">
                        <BsDatabase className="text-purple-400 text-lg" />
                    </div>
                    <div>
                        <h1 className="text-xl font-extrabold text-white">{t.title}</h1>
                        <p className="text-[11px] text-gray-500">{t.subtitle}</p>
                    </div>
                </div>

                {!selectedTable ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {tables.map((table) => (
                            <button
                                key={table.name}
                                onClick={() => loadTable(table.name, 0)}
                                className="text-left bg-[#111015] border border-neutral-800 hover:border-purple-500/40 p-5 rounded-xl transition-all group cursor-pointer"
                            >
                                <div className="flex items-center justify-between mb-3">
                                    <div className="w-8 h-8 rounded-lg bg-neutral-900 border border-neutral-800 flex items-center justify-center group-hover:border-purple-500/40 transition-colors">
                                        <BsTable className="text-gray-400 group-hover:text-purple-400 transition-colors text-sm" />
                                    </div>
                                    <span className="font-mono text-[10px] text-gray-600">{table.name}</span>
                                </div>
                                <div className="text-sm font-bold text-white mb-1">{table.label}</div>
                                <div className="text-[11px] text-gray-500 font-mono">
                                    {table.rowCount < 0 ? t.na : `${table.rowCount.toLocaleString()} ${t.rows}`}
                                </div>
                            </button>
                        ))}
                        {tables.length === 0 && (
                            <div className="col-span-full text-center py-12 text-gray-500">
                                <BsExclamationTriangle className="mx-auto text-2xl mb-2 text-amber-500/60" />
                                {t.loadFailed}
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between flex-wrap gap-3">
                            <button
                                onClick={() => { setSelectedTable(null); setTableData(null); setErrorMsg(null); setSelectedRowIdx(null); }}
                                className="inline-flex items-center gap-2 text-gray-400 hover:text-white text-[11px] font-medium transition-colors cursor-pointer"
                            >
                                <BsArrowLeft /> {t.backToOverview}
                            </button>
                            <button
                                onClick={() => loadTable(selectedTable, page)}
                                disabled={isLoading}
                                className="inline-flex items-center gap-2 text-gray-400 hover:text-white text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50"
                            >
                                <BsArrowClockwise className={isLoading ? "animate-spin" : ""} /> {t.refresh}
                            </button>
                        </div>

                        {errorMsg && (
                            <div className="bg-red-500/10 border border-red-500/30 text-red-300 text-[11px] p-4 rounded-xl flex items-center gap-2">
                                <BsExclamationTriangle /> {errorMsg}
                            </div>
                        )}

                        {isLoading && !tableData && (
                            <div className="text-center py-12 text-gray-500">{t.loading}</div>
                        )}

                        {tableData && (
                            <div className="bg-[#111015] border border-neutral-800 rounded-xl overflow-hidden">
                                <div className="px-5 py-4 border-b border-neutral-800 flex items-center justify-between flex-wrap gap-2">
                                    <div>
                                        <div className="text-sm font-bold text-white">{tableData.label}</div>
                                        <div className="text-[10px] text-gray-500 font-mono">{tableData.name}</div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        {tableData.rows.length > 0 && (
                                            <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] text-purple-300/80">
                                                <BsEye /> {t.clickHint}
                                            </span>
                                        )}
                                        <span className="text-[11px] text-gray-500 font-mono">
                                            {tableData.totalRows.toLocaleString()} {t.rows}
                                        </span>
                                    </div>
                                </div>

                                {tableData.rows.length === 0 ? (
                                    <div className="text-center py-12 text-gray-500 text-[11px]">{t.empty}</div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-[11px] font-mono">
                                            <thead>
                                                <tr className="bg-neutral-950/50 border-b border-neutral-800">
                                                    {tableData.columns.map((col) => (
                                                        <th key={col} className="text-left px-4 py-2.5 text-gray-400 font-semibold whitespace-nowrap">
                                                            {col}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {tableData.rows.map((row, idx) => (
                                                    <tr
                                                        key={idx}
                                                        onClick={() => { setSelectedRowIdx(idx); setShowRawJson(false); setCopied(false); }}
                                                        className="border-b border-neutral-900 hover:bg-purple-950/25 transition-colors cursor-pointer"
                                                    >
                                                        {tableData.columns.map((col) => (
                                                            <td key={col} className="px-4 py-2.5 text-gray-300 whitespace-nowrap max-w-xs overflow-hidden text-ellipsis">
                                                                {formatCellValue(row[col])}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}

                                <div className="px-5 py-3 border-t border-neutral-800 flex items-center justify-between">
                                    <span className="text-[10px] text-gray-500">
                                        {t.page} {page + 1} {t.of} {totalPages}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => loadTable(selectedTable, Math.max(0, page - 1))}
                                            disabled={page === 0 || isLoading}
                                            className="p-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-gray-400 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                        >
                                            <BsChevronLeft />
                                        </button>
                                        <button
                                            onClick={() => loadTable(selectedTable, page + 1)}
                                            disabled={page + 1 >= totalPages || isLoading}
                                            className="p-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-gray-400 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                        >
                                            <BsChevronRight />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </main>

            {/* Pop-up Detail Baris */}
            {tableData && selectedRow && selectedRowIdx !== null && (
                <div
                    className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
                    onClick={() => setSelectedRowIdx(null)}
                >
                    <div
                        className="w-full max-w-4xl max-h-[85vh] bg-[#111015] border border-neutral-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div className="px-5 py-4 border-b border-neutral-800 flex items-center justify-between gap-3 flex-wrap">
                            <div>
                                <div className="flex items-center gap-2">
                                    <h2 className="text-sm font-bold text-white">{t.detailTitle}</h2>
                                    <span className="px-2 py-0.5 rounded-full bg-purple-950/70 border border-purple-500/30 text-purple-300 font-mono text-[10px]">
                                        {t.rowNumber} #{page * PAGE_SIZE + selectedRowIdx + 1}
                                    </span>
                                </div>
                                <div className="text-[10px] text-gray-500 font-mono mt-0.5">
                                    {tableData.label} ({tableData.name})
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setShowRawJson((prev) => !prev)}
                                    className="px-2.5 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-gray-300 text-[11px] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                                >
                                    {showRawJson ? <BsTable /> : <BsCodeSlash />}
                                    {showRawJson ? t.tableView : t.rawJson}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleCopyRow}
                                    className="px-2.5 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-gray-300 text-[11px] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                                >
                                    {copied ? <BsCheck2 className="text-emerald-400" /> : <BsClipboard />}
                                    {copied ? t.copied : t.copyJson}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSelectedRowIdx(null)}
                                    className="p-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-gray-400 hover:text-white cursor-pointer transition-colors"
                                    aria-label={t.close}
                                >
                                    <BsX className="text-base" />
                                </button>
                            </div>
                        </div>

                        {/* Modal Body */}
                        <div className="flex-1 overflow-y-auto p-5">
                            {showRawJson ? (
                                <pre className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 text-[11px] font-mono text-gray-200 whitespace-pre-wrap break-words">
                                    {JSON.stringify(selectedRow, null, 2)}
                                </pre>
                            ) : (
                                <div className="rounded-xl border border-neutral-800 overflow-hidden">
                                    <table className="w-full text-[11px] font-mono border-collapse">
                                        <thead>
                                            <tr className="bg-neutral-950/70 border-b border-neutral-800">
                                                <th className="text-left px-4 py-2.5 text-gray-400 font-semibold w-48 whitespace-nowrap">
                                                    {t.column}
                                                </th>
                                                <th className="text-left px-4 py-2.5 text-gray-400 font-semibold">
                                                    {t.value}
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-neutral-900">
                                            {tableData.columns.map((col) => (
                                                <tr key={col} className="hover:bg-neutral-900/30">
                                                    <th className="text-left px-4 py-3 text-purple-300 font-semibold align-top whitespace-nowrap bg-neutral-950/30">
                                                        {col}
                                                    </th>
                                                    <td className="px-4 py-3 align-top text-gray-200 break-words">
                                                        <DetailValueView
                                                            value={selectedRow[col]}
                                                            emptyArrayLabel={t.emptyArray}
                                                            emptyObjectLabel={t.emptyObject}
                                                        />
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className="px-5 py-3 border-t border-neutral-800 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={selectedRowIdx === 0}
                                    onClick={() => { setSelectedRowIdx(Math.max(0, selectedRowIdx - 1)); setCopied(false); }}
                                    className="px-2.5 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-gray-300 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed text-[11px] inline-flex items-center gap-1 cursor-pointer"
                                >
                                    <BsChevronLeft /> {t.prev}
                                </button>
                                <button
                                    type="button"
                                    disabled={selectedRowIdx + 1 >= tableData.rows.length}
                                    onClick={() => { setSelectedRowIdx(Math.min(tableData.rows.length - 1, selectedRowIdx + 1)); setCopied(false); }}
                                    className="px-2.5 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-gray-300 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed text-[11px] inline-flex items-center gap-1 cursor-pointer"
                                >
                                    {t.next} <BsChevronRight />
                                </button>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedRowIdx(null)}
                                className="px-4 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-gray-200 text-[11px] font-medium cursor-pointer transition-colors"
                            >
                                {t.close}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Footer currentLang={lang} />
        </div>
    );
}
