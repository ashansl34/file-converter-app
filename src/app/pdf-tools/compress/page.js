"use client";

import React, { useState, useRef } from "react";
import Header from "@/components/Header";
import DownloadModal from "@/components/DownloadModal";

export default function CompressPdfPage() {
  const [file, setFile] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [compressionRatio, setCompressionRatio] = useState(0.6); // 0.3 (high) | 0.6 (medium) | 0.85 (low)
  const [isProcessing, setIsProcessing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeDownloadFile, setActiveDownloadFile] = useState(null);

  const fileInputRef = useRef(null);

  // Dynamic CDN loader for PDF.js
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

  // Compress PDF Client-Side using canvas re-rendering
  const handleCompressPdf = async () => {
    if (!file) return;
    setIsProcessing(true);

    try {
      const jsPDFLib = (await import("jspdf")).jsPDF;
      const pdfjsLib = await loadPdfJs();

      const arrayBuffer = await file.arrayBuffer();
      const loadedPdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      
      let doc;

      for (let i = 1; i <= loadedPdf.numPages; i++) {
        const page = await loadedPdf.getPage(i);
        
        // Scale down slightly for high compression rates (e.g. 1.25x scale is crisp enough for print)
        const scale = compressionRatio === 0.35 ? 1.0 : compressionRatio === 0.6 ? 1.4 : 1.8;
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext("2d");

        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({ canvasContext: ctx, viewport }).promise;

        // Compress image data via JPEG quality ratio settings
        const imgQuality = compressionRatio;
        const imgData = canvas.toDataURL("image/jpeg", imgQuality);

        if (i === 1) {
          const orientation = viewport.width > viewport.height ? "landscape" : "portrait";
          doc = new jsPDFLib({
            orientation,
            unit: "pt",
            format: [viewport.width / scale, viewport.height / scale],
          });
          doc.addImage(imgData, "JPEG", 0, 0, viewport.width / scale, viewport.height / scale);
        } else {
          const orientation = viewport.width > viewport.height ? "landscape" : "portrait";
          doc.addPage([viewport.width / scale, viewport.height / scale], orientation);
          doc.addImage(imgData, "JPEG", 0, 0, viewport.width / scale, viewport.height / scale);
        }
      }

      const compressedBlob = doc.output("blob");
      const downloadUrl = URL.createObjectURL(compressedBlob);

      const originalBase = file.name.substring(0, file.name.lastIndexOf("."));
      const convertedName = `${originalBase}_compressed.pdf`;

      setActiveDownloadFile({
        convertedName,
        downloadUrl,
      });
      setIsProcessing(false);
      setIsModalOpen(true);
    } catch (err) {
      console.error("PDF Compression error:", err);
      setIsProcessing(false);
      alert("An error occurred during PDF compression.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Header currentPage="tools" />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 flex flex-col items-center">
        {/* Page Title & Badge */}
        <div className="text-center max-w-2xl mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold uppercase tracking-wider mb-4 shadow-sm">
            <span>✨ 100% Client-Side PDF Compressor</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
            Compress PDF File Size
          </h1>
          <p className="text-slate-600 text-sm">
            Reduce the file size of your PDF documents while keeping maximum readable quality. Runs completely in your browser.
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
                📉
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Select or Drop PDF File
              </h3>
              <p className="text-xs text-slate-400">
                Upload a PDF. All compression is executed locally in memory.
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

              {/* Compression Configuration */}
              <div className="flex flex-col gap-3 p-5 border border-slate-100 rounded-2xl bg-slate-50/50 text-xs">
                <label className="font-bold text-slate-500 uppercase tracking-wider">
                  Select Compression Level
                </label>
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { ratio: 0.35, label: "Extreme Compression 📉", desc: "Low quality, smallest size" },
                    { ratio: 0.6, label: "Recommended Compression 📉", desc: "Good quality and size" },
                    { ratio: 0.85, label: "Less Compression 📉", desc: "High quality, larger size" },
                  ].map((item) => (
                    <button
                      key={item.ratio}
                      onClick={() => setCompressionRatio(item.ratio)}
                      className={`p-4 rounded-xl border text-xs font-bold transition-all flex flex-col items-center gap-1 text-center ${
                        compressionRatio === item.ratio
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <span>{item.label}</span>
                      <span className={`text-[10px] font-medium ${compressionRatio === item.ratio ? "text-emerald-100" : "text-slate-400"}`}>
                        {item.desc}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end pt-4 border-t border-slate-100">
                <button
                  onClick={handleCompressPdf}
                  disabled={isProcessing}
                  className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2 cursor-pointer"
                >
                  <span>📉</span> {isProcessing ? "Compressing PDF..." : "Compress PDF"}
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
          <p>© 2026 easy2convert.xyz - 100% Client-Side Private PDF Compression.</p>
          <div className="flex items-center gap-4">
            <a href="/privacy-policy" className="hover:text-emerald-600 transition-colors">Privacy Policy</a>
            <a href="/contact" className="hover:text-emerald-600 transition-colors">Contact Us</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
