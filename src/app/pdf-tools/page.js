"use client";

import React, { useState } from "react";
import Header from "@/components/Header";

const PDF_TOOLS = [
  // Category 1: Organize PDF
  {
    id: "merge",
    name: "Merge PDF",
    desc: "Combine multiple PDF files into a single, organized document in seconds.",
    category: "Organize PDF",
    icon: "➕",
    path: "/pdf-tools/merge",
    status: "active",
  },
  {
    id: "split",
    name: "Split PDF",
    desc: "Extract specific page ranges or split a PDF into separate files.",
    category: "Organize PDF",
    icon: "✂️",
    path: "/pdf-tools/split",
    status: "active",
  },
  {
    id: "remove-pages",
    name: "Remove pages",
    desc: "Delete unwanted pages from your PDF file and download the cleaned document.",
    category: "Organize PDF",
    icon: "🗑️",
    path: "/pdf-tools/remove-pages",
    status: "active",
  },
  {
    id: "extract-pages",
    name: "Extract pages",
    desc: "Extract specific pages from your PDF with high fidelity and selectable text.",
    category: "Organize PDF",
    icon: "📄",
    path: "/pdf-editor",
    status: "active",
  },
  {
    id: "organize",
    name: "Organize PDF",
    desc: "Rearrange, sort, or delete pages inside your PDF document visual layout.",
    category: "Organize PDF",
    icon: "🗂️",
    path: "/pdf-editor",
    status: "active",
  },

  // Category 2: Optimize PDF
  {
    id: "compress",
    name: "Compress PDF",
    desc: "Reduce PDF file size while keeping maximum layout and image quality.",
    category: "Optimize PDF",
    icon: "📉",
    path: "/pdf-tools/compress",
    status: "active",
  },
  {
    id: "ocr",
    name: "OCR PDF",
    desc: "Make scanned PDF documents searchable and selectable with OCR engine.",
    category: "Optimize PDF",
    icon: "🔍",
    path: "#",
    status: "coming_soon",
  },

  // Category 3: Convert to PDF
  {
    id: "word-to-pdf",
    name: "Word to PDF",
    desc: "Convert Microsoft Word .docx files into clean PDF documents.",
    category: "Convert to PDF",
    icon: "📘",
    path: "/#converter",
    status: "active",
  },
  {
    id: "jpg-to-pdf",
    name: "JPG to PDF",
    desc: "Convert JPG, PNG, and HEIC images into clean PDF slides.",
    category: "Convert to PDF",
    icon: "🖼️",
    path: "/#converter",
    status: "active",
  },
  {
    id: "html-to-pdf",
    name: "HTML to PDF",
    desc: "Convert web pages or HTML snippets directly into PDF files.",
    category: "Convert to PDF",
    icon: "🌐",
    path: "/pdf-tools/html-to-pdf",
    status: "active",
  },

  // Category 4: Convert from PDF
  {
    id: "pdf-to-word",
    name: "PDF to Word",
    desc: "Convert PDF files into native editable Microsoft Word (.docx) documents.",
    category: "Convert from PDF",
    icon: "📝",
    path: "/#converter",
    status: "active",
  },
  {
    id: "pdf-to-jpg",
    name: "PDF to JPG",
    desc: "Extract all PDF pages as high-definition JPG or PNG images.",
    category: "Convert from PDF",
    icon: "🖼️",
    path: "/pdf-tools/pdf-to-jpg",
    status: "active",
  },

  // Category 5: Edit PDF
  {
    id: "edit",
    name: "Edit PDF",
    desc: "Add text, write annotations, redact sections, and insert shapes onto PDF.",
    category: "Edit PDF",
    icon: "✏️",
    path: "/pdf-editor",
    status: "active",
  },
  {
    id: "rotate",
    name: "Rotate PDF",
    desc: "Rotate PDF pages clockwise or counter-clockwise and save permanently.",
    category: "Edit PDF",
    icon: "🔄",
    path: "/pdf-tools/rotate",
    status: "active",
  },
  {
    id: "watermark",
    name: "Add watermark",
    desc: "Stamp translucent text watermarks across all pages of your PDF document.",
    category: "Edit PDF",
    icon: "🖍️",
    path: "/pdf-tools/add-watermark",
    status: "active",
  },
  {
    id: "page-numbers",
    name: "Add page numbers",
    desc: "Automatically number pages in your PDF with customized fonts and positions.",
    category: "Edit PDF",
    icon: "🔢",
    path: "/pdf-tools/add-page-numbers",
    status: "active",
  },

  // Category 6: PDF Security
  {
    id: "protect",
    name: "Protect PDF",
    desc: "Encrypt and lock your PDF document with a strong access password.",
    category: "PDF Security",
    icon: "🔒",
    path: "/pdf-tools/protect",
    status: "active",
  },
  {
    id: "sign",
    name: "Sign PDF",
    desc: "Draw freehand signatures or upload signature images onto PDF pages.",
    category: "PDF Security",
    icon: "✍️",
    path: "/pdf-editor",
    status: "active",
  },
  {
    id: "redact",
    name: "Redact PDF",
    desc: "Permanently blackout highly confidential sections of text or images.",
    category: "PDF Security",
    icon: "⬛",
    path: "/pdf-editor",
    status: "active",
  },

  // Category 7: PDF Intelligence
  {
    id: "to-markdown",
    name: "PDF to Markdown",
    desc: "Extract text from PDF pages and transform it into clean Markdown code.",
    category: "PDF Intelligence",
    icon: "🔷",
    path: "/pdf-tools/pdf-to-markdown",
    status: "active",
  },
  {
    id: "ai-summarize",
    name: "AI Summarizer",
    desc: "Summarize entire PDF documents instantly using in-browser AI engine.",
    category: "PDF Intelligence",
    icon: "🤖",
    path: "/pdf-tools/ai-summarizer",
    status: "active",
  },
];

const CATEGORIES = [
  "Organize PDF",
  "Optimize PDF",
  "Convert to PDF",
  "Convert from PDF",
  "Edit PDF",
  "PDF Security",
  "PDF Intelligence",
];

export default function PdfToolsDashboard() {
  const [searchQuery, setSearchQuery] = useState("");

  // Filter tools based on query
  const filteredTools = PDF_TOOLS.filter((tool) =>
    tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    tool.desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
    tool.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Header currentPage="tools" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-10">
        {/* Banner Section */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold uppercase tracking-wider mb-4 shadow-sm">
            <span>✨ 100% Free Launch Campaign Special (No Limits!)</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900 tracking-tight mb-4">
            Unified Premium PDF Tools Suite
          </h1>
          <p className="text-slate-600 text-sm md:text-base leading-relaxed mb-8">
            Merge, split, rotate, watermark, number, edit, compress, protect, and summarize PDF documents. Everything runs locally in your browser memory — completely free and private.
          </p>

          {/* Live Search Bar */}
          <div className="max-w-xl mx-auto relative">
            <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400 text-lg">
              🔍
            </span>
            <input
              type="text"
              placeholder="Search for any PDF tool (e.g. Merge, Compress, Protect, Summarize)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3.5 bg-white border border-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200/50 rounded-2xl text-slate-800 placeholder-slate-400 font-medium shadow-md shadow-slate-100 transition-all text-sm"
            />
          </div>
        </div>

        {/* Categorized Grid Layout */}
        <div className="space-y-12">
          {CATEGORIES.map((category) => {
            const categoryTools = filteredTools.filter((t) => t.category === category);
            if (categoryTools.length === 0) return null;

            return (
              <div key={category} className="space-y-4">
                <div className="border-b border-slate-200 pb-2">
                  <h2 className="text-lg font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                    <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full" />
                    {category}
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {categoryTools.map((tool) => {
                    const isComingSoon = tool.status === "coming_soon";
                    return (
                      <a
                        key={tool.id}
                        href={tool.path}
                        className={`bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-emerald-300 transition-all duration-300 flex flex-col justify-between group ${
                          isComingSoon ? "opacity-60 cursor-not-allowed" : ""
                        }`}
                        onClick={(e) => {
                          if (isComingSoon) e.preventDefault();
                        }}
                      >
                        <div className="space-y-3">
                          <div className="w-11 h-11 bg-emerald-50 rounded-xl flex items-center justify-center border border-emerald-100 text-xl shadow-inner group-hover:scale-110 transition-transform">
                            {tool.icon}
                          </div>
                          <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-600 transition-colors flex items-center gap-2">
                            {tool.name}
                            {isComingSoon && (
                              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-700">
                                Coming Soon
                              </span>
                            )}
                          </h3>
                          <p className="text-xs text-slate-500 leading-relaxed font-medium">
                            {tool.desc}
                          </p>
                        </div>

                        {!isComingSoon && (
                          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-600 group-hover:text-emerald-700">
                            <span>Open Tool</span>
                            <span>→</span>
                          </div>
                        )}
                      </a>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 mt-16 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <p>© 2026 easy2convert.xyz - Premium In-Browser PDF Workspace Suite.</p>
          <div className="flex items-center gap-4">
            <a href="/privacy-policy" className="hover:text-emerald-600 transition-colors">Privacy Policy</a>
            <a href="/contact" className="hover:text-emerald-600 transition-colors">Contact Us</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
