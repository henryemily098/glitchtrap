"use client";

import { useState } from "react";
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
    BsExclamationTriangle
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
        na: "N/A (tabel belum tersedia)"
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
        na: "N/A (table not available)"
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

export default function DatabaseManagementPage({ user, initialLang = "id", initialTables = [] }: DatabaseManagementProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const t = TRANSLATIONS[lang];

    const [tables] = useState<TableSummary[]>(initialTables);
    const [selectedTable, setSelectedTable] = useState<string | null>(null);
    const [tableData, setTableData] = useState<TableRows | null>(null);
    const [page, setPage] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const PAGE_SIZE = 25;

    const loadTable = (tableName: string, targetPage: number) => {
        setIsLoading(true);
        setErrorMsg(null);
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
                                onClick={() => { setSelectedTable(null); setTableData(null); setErrorMsg(null); }}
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
                                <div className="px-5 py-4 border-b border-neutral-800 flex items-center justify-between">
                                    <div>
                                        <div className="text-sm font-bold text-white">{tableData.label}</div>
                                        <div className="text-[10px] text-gray-500 font-mono">{tableData.name}</div>
                                    </div>
                                    <span className="text-[11px] text-gray-500 font-mono">
                                        {tableData.totalRows.toLocaleString()} {t.rows}
                                    </span>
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
                                                    <tr key={idx} className="border-b border-neutral-900 hover:bg-neutral-900/30 transition-colors">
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

            <Footer currentLang={lang} />
        </div>
    );
}
