"use client";

import React, { useState, useRef } from "react";
import Header from "@/components/Header";
import DownloadModal from "@/components/DownloadModal";

const DEFAULT_HTML = `<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: sans-serif; color: #333; padding: 20px; }
    h1 { color: #059669; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; }
    p { line-height: 1.6; }
    ul { padding-left: 20px; }
    li { margin-bottom: 6px; }
  </style>
</head>
<body>
  <h1>Invoice Summary</h1>
  <p>Thank you for your purchase with easy2convert.xyz. Below is the transaction log details:</p>
  <ul>
    <li><strong>Transaction ID:</strong> #982348234</li>
    <li><strong>Date:</strong> July 23, 2026</li>
    <li><strong>Services:</strong> 3-Month Premium Sandbox Access (Free Campaign Special)</li>
    <li><strong>Total Amount:</strong> $0.00 (Promo Applied)</li>
  </ul>
  <p>If you have any questions, please reach out to us at <em>propose2025123@gmail.com</em>.</p>
</body>
</html>`;

export default function HtmlToPdfPage() {
  const [htmlCode, setHtmlCode] = useState(DEFAULT_HTML);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeDownloadFile, setActiveDownloadFile] = useState(null);

  const previewFrameRef = useRef(null);

  // Render HTML code to PDF Client-Side
  const handleHtmlToPdf = async () => {
    if (!htmlCode.trim()) return;
    setIsProcessing(true);

    try {
      const jsPDFLib = (await import("jspdf")).jsPDF;
      const doc = new jsPDFLib({
        orientation: "portrait",
        unit: "pt",
        format: "a4",
      });

      // Render the HTML string inside jsPDF parser directly
      await doc.html(htmlCode, {
        callback: function (pdfDoc) {
          const pdfBlob = pdfDoc.output("blob");
          const downloadUrl = URL.createObjectURL(pdfBlob);
          const convertedName = `rendered_html_document_${Date.now().toString().slice(-4)}.pdf`;

          setActiveDownloadFile({
            convertedName,
            downloadUrl,
          });
          setIsProcessing(false);
          setIsModalOpen(true);
        },
        x: 40,
        y: 40,
        width: 515, // A4 printable page width (595pt A4 width - 80pt margins)
        windowWidth: 700,
      });
    } catch (err) {
      console.error("HTML to PDF conversion error:", err);
      setIsProcessing(false);
      alert("Failed to render HTML. Please ensure the code does not contain external styling script locks.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Header currentPage="tools" />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 flex flex-col items-center">
        {/* Page Title & Badge */}
        <div className="text-center max-w-2xl mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold uppercase tracking-wider mb-4 shadow-sm">
            <span>✨ 100% Client-Side HTML Renderer</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
            HTML to PDF Converter
          </h1>
          <p className="text-slate-600 text-sm">
            Render raw HTML templates, structures, or inline codes into beautifully formatted vector PDF files in real time.
          </p>
        </div>

        {/* Editor Grid Layout */}
        <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-6 bg-white border border-slate-200 rounded-3xl p-6 shadow-xl shadow-slate-200/50">
          {/* HTML Code Editor */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Write or Paste HTML Code
              </span>
              <button
                onClick={() => setHtmlCode("")}
                className="text-xs text-rose-600 hover:text-rose-700 font-bold"
              >
                Clear Editor
              </button>
            </div>
            <textarea
              value={htmlCode}
              onChange={(e) => setHtmlCode(e.target.value)}
              className="w-full h-[400px] p-4 bg-[#050b18] border border-slate-800 rounded-2xl text-slate-300 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 whitespace-pre"
              placeholder="Write your HTML code here..."
            />
          </div>

          {/* HTML Render Preview Panel */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Live Iframe Preview
              </span>
              <button
                onClick={handleHtmlToPdf}
                disabled={isProcessing || !htmlCode.trim()}
                className="px-4 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold rounded-lg shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-40"
              >
                {isProcessing ? "Rendering PDF..." : "Export to PDF"}
              </button>
            </div>

            {/* Interactive Preview Iframe */}
            <div className="w-full h-[400px] border border-slate-200 rounded-2xl bg-white overflow-hidden shadow-inner">
              <iframe
                title="HTML to PDF Live Preview"
                ref={previewFrameRef}
                srcDoc={htmlCode}
                className="w-full h-full border-none"
              />
            </div>
          </div>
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
          <p>© 2026 easy2convert.xyz - 100% Client-Side Private HTML to PDF Rendering.</p>
          <div className="flex items-center gap-4">
            <a href="/privacy-policy" className="hover:text-emerald-600 transition-colors">Privacy Policy</a>
            <a href="/contact" className="hover:text-emerald-600 transition-colors">Contact Us</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
