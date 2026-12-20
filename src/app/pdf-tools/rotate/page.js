"use client";

import React, { useState, useRef } from "react";
import Header from "@/components/Header";
import DownloadModal from "@/components/DownloadModal";

export default function RotatePdfPage() {
  const [file, setFile] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [rotationDegrees, setRotationDegrees] = useState(90); // 90 | 180 | 270
  
  const [isRotating, setIsRotating] = useState(false);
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

  // Rotate PDF Pages Client-Side
  const handleRotatePdf = async () => {
    if (!file) return;
    setIsRotating(true);

    try {
      const { PDFDocument, degrees } = await import("pdf-lib");
      const arrayBuffer = await file.arrayBuffer();
      const pdfDocObj = await PDFDocument.load(arrayBuffer);
      const pages = pdfDocObj.getPages();

      // Rotate all pages by selected degrees
      pages.forEach((page) => {
        const currentRotation = page.getRotation().angle;
        page.setRotation(degrees((currentRotation + rotationDegrees) % 360));
      });

      const rotatedBytes = await pdfDocObj.save();
      const pdfBlob = new Blob([rotatedBytes], { type: "application/pdf" });
      const downloadUrl = URL.createObjectURL(pdfBlob);

      const originalBase = file.name.substring(0, file.name.lastIndexOf("."));
      const convertedName = `${originalBase}_rotated_${rotationDegrees}.pdf`;

      setActiveDownloadFile({
        convertedName,
        downloadUrl,
      });
      setIsRotating(false);
      setIsModalOpen(true);
    } catch (err) {
      console.error("PDF Rotation error:", err);
      setIsRotating(false);
      alert("An error occurred while rotating PDF pages.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Header currentPage="tools" />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 flex flex-col items-center">
        {/* Page Title & Badge */}
        <div className="text-center max-w-2xl mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold uppercase tracking-wider mb-4 shadow-sm">
            <span>✨ 100% Client-Side PDF Rotator</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
            Rotate PDF Pages
          </h1>
          <p className="text-slate-600 text-sm">
            Rotate all pages in your PDF document clockwise by 90, 180, or 270 degrees. Everything processes directly in your browser.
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
                🔄
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Select or Drop PDF File
              </h3>
              <p className="text-xs text-slate-400">
                Select a PDF. Page rotation runs locally.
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

              {/* Rotation Selection Row */}
              <div className="flex flex-col gap-2.5 text-xs">
                <label className="font-bold text-slate-500 uppercase tracking-wider">
                  Select Rotation Angle
                </label>
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { angle: 90, label: "90° Clockwise 🔄" },
                    { angle: 180, label: "180° Flip 🔄" },
                    { angle: 270, label: "270° Counter-Clockwise 🔄" },
                  ].map((item) => (
                    <button
                      key={item.angle}
                      onClick={() => setRotationDegrees(item.angle)}
                      className={`p-4 rounded-xl border text-xs font-bold transition-all ${
                        rotationDegrees === item.angle
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end pt-4 border-t border-slate-100">
                <button
                  onClick={handleRotatePdf}
                  disabled={isRotating}
                  className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2 cursor-pointer"
                >
                  <span>🔄</span> {isRotating ? "Rotating PDF..." : "Rotate PDF Pages"}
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
          <p>© 2026 easy2convert.xyz - 100% Client-Side Private PDF Rotation.</p>
          <div className="flex items-center gap-4">
            <a href="/privacy-policy" className="hover:text-emerald-600 transition-colors">Privacy Policy</a>
            <a href="/contact" className="hover:text-emerald-600 transition-colors">Contact Us</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
