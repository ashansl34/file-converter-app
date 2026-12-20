"use client";

import React, { useState, useRef } from "react";
import Header from "@/components/Header";
import DownloadModal from "@/components/DownloadModal";

export default function MergePdfPage() {
  const [files, setFiles] = useState([]);
  const [isMerging, setIsMerging] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeDownloadFile, setActiveDownloadFile] = useState(null);
  
  const fileInputRef = useRef(null);

  // Handle uploading multiple PDFs
  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    const pdfs = selectedFiles.filter(f => f.type === "application/pdf" || f.name.endsWith(".pdf"));
    
    setFiles(prev => [
      ...prev,
      ...pdfs.map(file => ({
        id: Math.random().toString(),
        file,
        name: file.name,
        size: (file.size / 1024 / 1024).toFixed(2) + " MB",
      }))
    ]);
  };

  // Drag and Drop ordering functions
  const moveItem = (index, direction) => {
    const updated = [...files];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= files.length) return;
    
    // Swap
    const temp = updated[index];
    updated[index] = updated[targetIdx];
    updated[targetIdx] = temp;
    setFiles(updated);
  };

  // Remove a PDF from merge list
  const removeFile = (id) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  // Merge PDFs Client-Side
  const handleMergePdfs = async () => {
    if (files.length < 2) {
      alert("Please upload at least 2 PDF files to merge.");
      return;
    }
    setIsMerging(true);

    try {
      const { PDFDocument } = await import("pdf-lib");
      const mergedPdf = await PDFDocument.create();

      for (const item of files) {
        const arrayBuffer = await item.file.arrayBuffer();
        const srcPdf = await PDFDocument.load(arrayBuffer);
        const copiedPages = await mergedPdf.copyPages(
          srcPdf,
          Array.from({ length: srcPdf.getPageCount() }, (_, i) => i)
        );
        copiedPages.forEach((page) => mergedPdf.addPage(page));
      }

      const mergedPdfBytes = await mergedPdf.save();
      const pdfBlob = new Blob([mergedPdfBytes], { type: "application/pdf" });
      const downloadUrl = URL.createObjectURL(pdfBlob);
      const convertedName = `merged_document_${Date.now().toString().slice(-4)}.pdf`;

      setActiveDownloadFile({
        convertedName,
        downloadUrl,
      });
      setIsMerging(false);
      setIsModalOpen(true);
    } catch (err) {
      console.error("PDF Merging error:", err);
      setIsMerging(false);
      alert("An error occurred during PDF merging. Please ensure the files are not corrupt.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Header currentPage="tools" />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 flex flex-col items-center">
        {/* Page Title & Badge */}
        <div className="text-center max-w-2xl mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold uppercase tracking-wider mb-4 shadow-sm">
            <span>✨ 100% Client-Side PDF Merger</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
            Merge Multiple PDF Files
          </h1>
          <p className="text-slate-600 text-sm">
            Upload multiple PDF files, drag or reorder them, and merge them into a single PDF instantly inside your browser memory.
          </p>
        </div>

        {/* Dropzone / Upload Panel */}
        <div className="w-full bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xl shadow-slate-200/50 flex flex-col gap-6">
          <div
            className="border-2 border-dashed border-emerald-300 hover:border-emerald-500 rounded-2xl p-6 text-center transition-colors cursor-pointer flex flex-col items-center gap-3 bg-slate-50/50"
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".pdf,application/pdf"
              multiple
              className="hidden"
            />
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center border border-emerald-100 shadow-inner">
              ➕
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Select or Drop PDF Files to Merge
            </h3>
            <p className="text-xs text-slate-400">
              Upload multiple PDF files. Files do not leave your browser.
            </p>
          </div>

          {/* Files List & Ordering */}
          {files.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Files to Merge ({files.length})
                </span>
                <button
                  onClick={() => setFiles([])}
                  className="text-xs text-rose-600 hover:text-rose-700 font-bold"
                >
                  Clear All
                </button>
              </div>

              <div className="flex flex-col gap-2.5 max-h-96 overflow-y-auto pr-1">
                {files.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span className="text-base">📄</span>
                      <div className="truncate">
                        <p className="font-bold text-slate-800 truncate">{item.name}</p>
                        <p className="text-[10px] text-slate-400 font-semibold">{item.size}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {/* Move Up */}
                      <button
                        onClick={() => moveItem(idx, -1)}
                        disabled={idx === 0}
                        className="p-1 bg-white border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-40"
                        title="Move Up"
                      >
                        ▲
                      </button>
                      {/* Move Down */}
                      <button
                        onClick={() => moveItem(idx, 1)}
                        disabled={idx === files.length - 1}
                        className="p-1 bg-white border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-40"
                        title="Move Down"
                      >
                        ▼
                      </button>
                      {/* Remove */}
                      <button
                        onClick={() => removeFile(item.id)}
                        className="p-1 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-100 rounded ml-2"
                        title="Remove file"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Merge Actions */}
              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  onClick={handleMergePdfs}
                  disabled={isMerging || files.length < 2}
                  className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-500/20 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 transition-all flex items-center gap-2 cursor-pointer"
                >
                  <span>➕</span> {isMerging ? "Merging PDFs..." : "Merge PDFs"}
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Download Interstitial Modal */}
      {activeDownloadFile && (
        <DownloadModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onDownload={() => {
            const link = document.createElement("a");
            link.href = activeDownloadFile.downloadUrl;
            link.download = activeDownloadFile.convertedName;
            link.click();
          }}
          fileName={activeDownloadFile.convertedName}
        />
      )}

      <footer className="border-t border-slate-200 bg-white py-6 mt-12 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <p>© 2026 easy2convert.xyz - 100% Client-Side Private PDF Merging.</p>
          <div className="flex items-center gap-4">
            <a href="/privacy-policy" className="hover:text-emerald-600 transition-colors">Privacy Policy</a>
            <a href="/contact" className="hover:text-emerald-600 transition-colors">Contact Us</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
