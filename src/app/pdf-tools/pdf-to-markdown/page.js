"use client";

import React, { useState, useRef } from "react";
import Header from "@/components/Header";
import DownloadModal from "@/components/DownloadModal";

export default function PdfToMarkdownPage() {
  const [file, setFile] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [markdownOutput, setMarkdownOutput] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [copied, setCopied] = useState(false);
  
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
    setMarkdownOutput("");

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

  // Process PDF to Markdown Text
  const handlePdfToMarkdown = async () => {
    if (!file) return;
    setIsProcessing(true);

    try {
      const pdfjsLib = await loadPdfJs();
      const arrayBuffer = await file.arrayBuffer();
      const loadedPdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const originalBase = file.name.substring(0, file.name.lastIndexOf("."));

      let mdText = `# ${originalBase}\n\n`;

      for (let i = 1; i <= loadedPdf.numPages; i++) {
        const page = await loadedPdf.getPage(i);
        const textContent = await page.getTextContent();
        
        mdText += `## Page ${i}\n\n`;

        // Sort items by vertical position (transform[5]) descending, then horizontal (transform[4]) ascending
        const items = textContent.items.map(item => ({
          text: item.str,
          x: item.transform[4],
          y: item.transform[5],
        }));

        // Cluster items into lines
        const lines = {};
        items.forEach(item => {
          const key = Math.round(item.y / 5) * 5; // Group coordinates within 5px threshold
          if (!lines[key]) lines[key] = [];
          lines[key].push(item);
        });

        const sortedYKeys = Object.keys(lines).sort((a, b) => Number(b) - Number(a));

        sortedYKeys.forEach(yKey => {
          const lineItems = lines[yKey].sort((a, b) => a.x - b.x);
          const lineStr = lineItems.map(item => item.text).join(" ").trim();
          if (lineStr) {
            mdText += `${lineStr}  \n`; // Markdown line break
          }
        });

        mdText += `\n---\n\n`;
      }

      setMarkdownOutput(mdText.trim());

      const mdBlob = new Blob([mdText.trim()], { type: "text/markdown;charset=utf-8" });
      const downloadUrl = URL.createObjectURL(mdBlob);
      const convertedName = `${originalBase}_extracted.md`;

      setActiveDownloadFile({
        convertedName,
        downloadUrl,
      });
      setIsProcessing(false);
    } catch (err) {
      console.error("PDF to Markdown error:", err);
      setIsProcessing(false);
      alert("An error occurred during PDF text extraction.");
    }
  };

  const handleCopyCode = () => {
    if (!markdownOutput) return;
    navigator.clipboard.writeText(markdownOutput);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Header currentPage="tools" />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 flex flex-col items-center">
        {/* Page Title & Badge */}
        <div className="text-center max-w-2xl mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold uppercase tracking-wider mb-4 shadow-sm">
            <span>✨ 100% Client-Side PDF Intelligence</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
            Convert PDF to Markdown Text
          </h1>
          <p className="text-slate-600 text-sm">
            Extract native readable text from your PDF file and format it into clean Markdown code. Edit or download the results instantly.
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
                🔷
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Select or Drop PDF File
              </h3>
              <p className="text-xs text-slate-400">
                Upload a PDF. Text parser operates strictly client-side.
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
                  onClick={() => {
                    setFile(null);
                    setMarkdownOutput("");
                  }}
                  className="text-rose-600 hover:text-rose-700 font-bold ml-4"
                >
                  Change File
                </button>
              </div>

              {/* Action Rows */}
              {!markdownOutput && (
                <div className="flex justify-end pt-4 border-t border-slate-100">
                  <button
                    onClick={handlePdfToMarkdown}
                    disabled={isProcessing}
                    className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <span>🔷</span> {isProcessing ? "Extracting Text..." : "Extract Markdown Code"}
                  </button>
                </div>
              )}

              {/* Markdown Code Output */}
              {markdownOutput && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Extracted Markdown Code
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleCopyCode}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-colors cursor-pointer"
                      >
                        {copied ? "copied! ✅" : "📋 Copy Code"}
                      </button>
                      <button
                        onClick={() => setIsModalOpen(true)}
                        className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-lg border border-emerald-200 transition-colors cursor-pointer"
                      >
                        📥 Download MD File
                      </button>
                    </div>
                  </div>

                  {/* Code Block Wrapper */}
                  <div className="w-full bg-[#050b18] border border-slate-800 rounded-2xl p-4 shadow-inner max-h-96 overflow-y-auto font-mono text-xs text-slate-300 whitespace-pre-wrap">
                    {markdownOutput}
                  </div>
                </div>
              )}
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
          <p>© 2026 easy2convert.xyz - 100% Client-Side Private PDF text extraction.</p>
          <div className="flex items-center gap-4">
            <a href="/privacy-policy" className="hover:text-emerald-600 transition-colors">Privacy Policy</a>
            <a href="/contact" className="hover:text-emerald-600 transition-colors">Contact Us</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
