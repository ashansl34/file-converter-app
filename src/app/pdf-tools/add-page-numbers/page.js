"use client";

import React, { useState, useRef } from "react";
import Header from "@/components/Header";
import DownloadModal from "@/components/DownloadModal";

export default function AddPageNumbersPage() {
  const [file, setFile] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [position, setPosition] = useState("bottom_center"); // "bottom_center" | "bottom_right" | "bottom_left" | "top_center"
  const [numberStyle, setNumberStyle] = useState("simple"); // "simple" (1,2) or "complex" (Page 1 of 10)
  const [textColor, setTextColor] = useState("#1e293b");

  const [isProcessing, setIsProcessing] = useState(false);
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
          reject(new Error("PDF.js global object not found"));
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
    } catch (err) {
      console.error("PDF load error:", err);
      alert("Failed to load PDF pages count.");
    }
  };

  const hexToRgb = (hex) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16) / 255,
      g: parseInt(result[2], 16) / 255,
      b: parseInt(result[3], 16) / 255
    } : { r: 0.1, g: 0.1, b: 0.1 };
  };

  // Add Page Numbers client side
  const handleAddPageNumbers = async () => {
    if (!file) return;
    setIsProcessing(true);

    try {
      const { PDFDocument, rgb, StandardFonts } = await import("pdf-lib");
      const arrayBuffer = await file.arrayBuffer();
      const pdfDocObj = await PDFDocument.load(arrayBuffer);
      const pages = pdfDocObj.getPages();
      const helveticaFont = await pdfDocObj.embedFont(StandardFonts.Helvetica);

      const colorRgb = hexToRgb(textColor);

      pages.forEach((page, index) => {
        const { width, height } = page.getSize();
        const pageNum = index + 1;
        const text = numberStyle === "simple" ? `${pageNum}` : `Page ${pageNum} of ${pages.length}`;

        // Compute alignment coordinates based on selection
        let x = width / 2 - 20;
        let y = 30; // bottom margin

        if (position === "bottom_right") {
          x = width - 80;
        } else if (position === "bottom_left") {
          x = 40;
        } else if (position === "top_center") {
          x = width / 2 - 20;
          y = height - 40;
        }

        page.drawText(text, {
          x,
          y,
          size: 11,
          font: helveticaFont,
          color: rgb(colorRgb.r, colorRgb.g, colorRgb.b),
        });
      });

      const numberedBytes = await pdfDocObj.save();
      const pdfBlob = new Blob([numberedBytes], { type: "application/pdf" });
      const downloadUrl = URL.createObjectURL(pdfBlob);

      const originalBase = file.name.substring(0, file.name.lastIndexOf("."));
      const convertedName = `${originalBase}_numbered.pdf`;

      setActiveDownloadFile({
        convertedName,
        downloadUrl,
      });
      setIsProcessing(false);
      setIsModalOpen(true);
    } catch (err) {
      console.error("PDF Page Numbering error:", err);
      setIsProcessing(false);
      alert("An error occurred while numbering pages.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Header currentPage="tools" />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 flex flex-col items-center">
        {/* Page Title & Badge */}
        <div className="text-center max-w-2xl mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold uppercase tracking-wider mb-4 shadow-sm">
            <span>✨ 100% Client-Side Page Numbering</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
            Add Page Numbers to PDF
          </h1>
          <p className="text-slate-600 text-sm">
            Automatically stamp page numbers on your PDF document. Choose positions, fonts, colors, and styles instantly.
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
                🔢
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Select or Drop PDF File
              </h3>
              <p className="text-xs text-slate-400">
                Select a PDF file. The page numbers are stamped locally.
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

              {/* Options Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 p-5 border border-slate-100 rounded-2xl bg-slate-50/50 text-xs">
                {/* Position */}
                <div className="flex flex-col gap-2">
                  <label className="font-bold text-slate-600 uppercase tracking-wider">
                    Position
                  </label>
                  <select
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    className="p-3 bg-white border border-slate-200 rounded-xl text-slate-800 font-bold focus:outline-none focus:border-emerald-500"
                  >
                    <option value="bottom_center">Bottom Center</option>
                    <option value="bottom_right">Bottom Right</option>
                    <option value="bottom_left">Bottom Left</option>
                    <option value="top_center">Top Center</option>
                  </select>
                </div>

                {/* Number Style */}
                <div className="flex flex-col gap-2">
                  <label className="font-bold text-slate-600 uppercase tracking-wider">
                    Number Style
                  </label>
                  <select
                    value={numberStyle}
                    onChange={(e) => setNumberStyle(e.target.value)}
                    className="p-3 bg-white border border-slate-200 rounded-xl text-slate-800 font-bold focus:outline-none focus:border-emerald-500"
                  >
                    <option value="simple">Simple Numbers (e.g. 1, 2, 3)</option>
                    <option value="complex">Complex Style (e.g. Page X of Y)</option>
                  </select>
                </div>

                {/* Color Selector */}
                <div className="flex flex-col gap-2">
                  <label className="font-bold text-slate-600 uppercase tracking-wider">
                    Font Color
                  </label>
                  <div className="flex items-center gap-2 h-10">
                    <input
                      type="color"
                      value={textColor}
                      onChange={(e) => setTextColor(e.target.value)}
                      className="w-10 h-10 border border-slate-300 rounded-xl cursor-pointer bg-transparent"
                    />
                    <span className="font-bold text-slate-700 uppercase">{textColor}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end pt-4 border-t border-slate-100">
                <button
                  onClick={handleAddPageNumbers}
                  disabled={isProcessing}
                  className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2 cursor-pointer"
                >
                  <span>🔢</span> {isProcessing ? "Adding Numbers..." : "Add Page Numbers"}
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
          <p>© 2026 easy2convert.xyz - 100% Client-Side Private PDF Page Numbering.</p>
          <div className="flex items-center gap-4">
            <a href="/privacy-policy" className="hover:text-emerald-600 transition-colors">Privacy Policy</a>
            <a href="/contact" className="hover:text-emerald-600 transition-colors">Contact Us</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
