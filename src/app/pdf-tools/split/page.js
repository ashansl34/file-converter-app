"use client";

import React, { useState, useRef } from "react";
import Header from "@/components/Header";
import DownloadModal from "@/components/DownloadModal";

export default function SplitPdfPage() {
  const [file, setFile] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [startPage, setStartPage] = useState(1);
  const [endPage, setEndPage] = useState(1);
  
  const [isSplitting, setIsSplitting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeDownloadFile, setActiveDownloadFile] = useState(null);

  const fileInputRef = useRef(null);

  // Load PDFjs to count pages
  const loadPdfJs = () => {
    return new Promise((resolve, reject) => {
      if (typeof window === "undefined") return reject(new Error("Browser required"));
      if (window.pdfjsLib) return resolve(window.pdfjsLib);
      
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
      script.onload = () => {
        const pdfjs = window["pdfjs-dist/build/pdf"] || window.pdfjsLib;
        if (pdfjs) {
          pdfjs.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
          window.pdfjsLib = pdfjs;
          resolve(pdfjs);
        } else {
          reject(new Error("PDF.js not found"));
        }
      };
      script.onerror = () => reject(new Error("Failed to load PDF.js CDN"));
      document.head.appendChild(script);
    });
  };

  // Handle PDF file upload
  const handleFileChange = async (e) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (selectedFile.type !== "application/pdf" && !selectedFile.name.endsWith(".pdf")) {
      alert("Please upload a valid PDF file.");
      return;
    }

    setFile(selectedFile);

    try {
      const pdfjsLib = await loadPdfJs();
      const arrayBuffer = await selectedFile.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const loadedPdf = await loadingTask.promise;
      
      setNumPages(loadedPdf.numPages);
      setStartPage(1);
      setEndPage(loadedPdf.numPages);
    } catch (err) {
      console.error("PDF load error:", err);
      alert("Failed to load PDF pages count.");
    }
  };

  // Split PDF client side
  const handleSplitPdf = async () => {
    if (!file) return;
    if (startPage < 1 || endPage > numPages || startPage > endPage) {
      alert("Invalid page range specified.");
      return;
    }
    setIsSplitting(true);

    try {
      const { PDFDocument } = await import("pdf-lib");
      const arrayBuffer = await file.arrayBuffer();
      const srcPdf = await PDFDocument.load(arrayBuffer);
      const newPdf = await PDFDocument.create();

      // Convert 1-indexed selection to 0-indexed page indices
      const pageIndices = [];
      for (let i = startPage; i <= endPage; i++) {
        pageIndices.push(i - 1);
      }

      const copiedPages = await newPdf.copyPages(srcPdf, pageIndices);
      copiedPages.forEach((page) => newPdf.addPage(page));

      const splitPdfBytes = await newPdf.save();
      const pdfBlob = new Blob([splitPdfBytes], { type: "application/pdf" });
      const downloadUrl = URL.createObjectURL(pdfBlob);

      const originalBase = file.name.substring(0, file.name.lastIndexOf("."));
      const convertedName = `${originalBase}_pages_${startPage}_to_${endPage}.pdf`;

      setActiveDownloadFile({
        convertedName,
        downloadUrl,
      });
      setIsSplitting(false);
      setIsModalOpen(true);
    } catch (err) {
      console.error("PDF Splitting error:", err);
      setIsSplitting(false);
      alert("An error occurred during PDF splitting.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Header currentPage="tools" />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 flex flex-col items-center">
        {/* Page Title & Badge */}
        <div className="text-center max-w-2xl mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold uppercase tracking-wider mb-4 shadow-sm">
            <span>✨ 100% Client-Side PDF Splitter</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
            Split PDF Pages Range
          </h1>
          <p className="text-slate-600 text-sm">
            Extract specific pages or page ranges from a PDF document instantly without uploading to any server.
          </p>
        </div>

        {/* Workspace Card */}
        <div className="w-full bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xl shadow-slate-200/50 flex flex-col gap-6">
          {!file ? (
            <div
              className="border-2 border-dashed border-emerald-300 hover:border-emerald-500 rounded-2xl p-8 text-center transition-colors cursor-pointer flex flex-col items-center gap-3 bg-slate-50/50"
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".pdf,application/pdf"
                className="hidden"
              />
              <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center border border-emerald-100 shadow-inner">
                ✂️
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Select or Drop PDF File to Split
              </h3>
              <p className="text-xs text-slate-400">
                Select a PDF file. The splitting executes in local memory.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Selected File Badge */}
              <div className="p-4 bg-emerald-50/40 border border-emerald-200 rounded-2xl flex items-center justify-between text-xs font-medium text-slate-700">
                <div className="flex items-center gap-2 truncate">
                  <span>📄</span>
                  <span className="font-bold truncate text-slate-900">{file.name}</span>
                  <span className="text-slate-400">({numPages} pages)</span>
                </div>
                <button
                  onClick={() => setFile(null)}
                  className="text-rose-600 hover:text-rose-700 font-bold ml-4"
                >
                  Change File
                </button>
              </div>

              {/* Range Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-5 border border-slate-100 rounded-2xl bg-slate-50/50 text-xs">
                <div className="flex flex-col gap-2">
                  <label className="font-bold text-slate-600 uppercase tracking-wider">
                    Start Page
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={numPages}
                    value={startPage}
                    onChange={(e) => setStartPage(Math.min(numPages, Math.max(1, Number(e.target.value))))}
                    className="p-3 bg-white border border-slate-200 rounded-xl text-slate-800 font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="font-bold text-slate-600 uppercase tracking-wider">
                    End Page
                  </label>
                  <input
                    type="number"
                    min={startPage}
                    max={numPages}
                    value={endPage}
                    onChange={(e) => setEndPage(Math.min(numPages, Math.max(startPage, Number(e.target.value))))}
                    className="p-3 bg-white border border-slate-200 rounded-xl text-slate-800 font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Split Action */}
              <div className="flex justify-end pt-4 border-t border-slate-100">
                <button
                  onClick={handleSplitPdf}
                  disabled={isSplitting}
                  className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2 cursor-pointer"
                >
                  <span>✂️</span> {isSplitting ? "Splitting PDF..." : "Split PDF Range"}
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
          <p>© 2026 easy2convert.xyz - 100% Client-Side Private PDF Splitting.</p>
          <div className="flex items-center gap-4">
            <a href="/privacy-policy" className="hover:text-emerald-600 transition-colors">Privacy Policy</a>
            <a href="/contact" className="hover:text-emerald-600 transition-colors">Contact Us</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
