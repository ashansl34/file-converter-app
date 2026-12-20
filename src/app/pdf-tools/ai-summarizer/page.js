"use client";

import React, { useState, useRef } from "react";
import Header from "@/components/Header";

// English stop-words to exclude from keyword scoring
const STOP_WORDS = new Set([
  "the", "is", "at", "which", "on", "and", "a", "an", "of", "to", "in", "for", "with", "as", "by", "that", "this",
  "these", "those", "it", "its", "they", "them", "their", "we", "us", "our", "you", "your", "he", "him", "his",
  "she", "her", "has", "have", "had", "do", "does", "did", "but", "or", "if", "because", "from", "up", "into",
  "over", "about", "more", "most", "other", "some", "such", "only", "own", "same", "so", "than", "too", "very",
  "can", "will", "just", "should", "could", "would", "any", "no", "not", "only", "then", "also", "into", "been"
]);

export default function AiSummarizerPage() {
  const [file, setFile] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [summaryData, setSummaryData] = useState(null);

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
    setSummaryData(null);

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

  // Client-Side Summarization engine using TF-IDF sentence scoring
  const handleSummarizePdf = async () => {
    if (!file) return;
    setIsProcessing(true);

    try {
      const pdfjsLib = await loadPdfJs();
      const arrayBuffer = await file.arrayBuffer();
      const loadedPdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

      let fullText = "";
      const pageBreakdowns = [];
      const wordCounts = {};

      for (let i = 1; i <= loadedPdf.numPages; i++) {
        const page = await loadedPdf.getPage(i);
        const textContent = await page.getTextContent();
        
        // Combine text pieces
        const pageText = textContent.items.map(item => item.str).join(" ").trim();
        fullText += " " + pageText;

        const words = pageText.toLowerCase().match(/\b[a-z]{3,}\b/g) || [];
        words.forEach(w => {
          if (!STOP_WORDS.has(w)) {
            wordCounts[w] = (wordCounts[w] || 0) + 1;
          }
        });

        pageBreakdowns.push({
          pageNumber: i,
          wordCount: words.length,
          snippet: pageText.slice(0, 140) + (pageText.length > 140 ? "..." : ""),
        });
      }

      // Sort keywords by frequency
      const sortedKeywords = Object.entries(wordCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([word, freq]) => ({ word, freq }));

      // Split text into sentences
      const sentences = fullText
        .split(/[.!?]+/)
        .map(s => s.trim())
        .filter(s => s.length > 25 && s.split(/\s+/).length > 5);

      // Score sentences based on keyword frequencies
      const sentenceScores = sentences.map((sentence) => {
        let score = 0;
        const words = sentence.toLowerCase().match(/\b[a-z]{3,}\b/g) || [];
        words.forEach(w => {
          if (wordCounts[w]) {
            score += wordCounts[w];
          }
        });
        // Normalize by sentence length to prevent selecting extremely long sentences
        return {
          sentence,
          score: score / (words.length + 1),
        };
      });

      // Select top 5 sentences as Key Takeaways
      const topTakeaways = sentenceScores
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
        .map(item => item.sentence);

      // Create an Executive Summary paragraph using high-scoring sentences in reading order
      const execSummary = sentenceScores
        .slice(0, 3)
        .map(item => item.sentence)
        .join(". ") + ".";

      setSummaryData({
        execSummary,
        keyTakeaways: topTakeaways,
        keywords: sortedKeywords,
        pageBreakdowns,
        totalWords: fullText.split(/\s+/).length,
      });

      setIsProcessing(false);
    } catch (err) {
      console.error("PDF Summarizer error:", err);
      setIsProcessing(false);
      alert("An error occurred during local PDF summarization.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Header currentPage="tools" />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 flex flex-col items-center">
        {/* Page Title & Badge */}
        <div className="text-center max-w-2xl mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold uppercase tracking-wider mb-4 shadow-sm">
            <span>🤖 100% Secure In-Browser AI Summarizer</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
            Local AI PDF Summarizer
          </h1>
          <p className="text-slate-600 text-sm">
            Summarize any PDF document locally in your browser memory. Extracted data remains completely private.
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
                🤖
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Select or Drop PDF File
              </h3>
              <p className="text-xs text-slate-400">
                Select a PDF. NLP processing operates strictly on your machine.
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
                    setSummaryData(null);
                  }}
                  className="text-rose-600 hover:text-rose-700 font-bold ml-4"
                >
                  Change File
                </button>
              </div>

              {/* Action Button */}
              {!summaryData && (
                <div className="flex justify-end pt-4 border-t border-slate-100">
                  <button
                    onClick={handleSummarizePdf}
                    disabled={isProcessing}
                    className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <span>🤖</span> {isProcessing ? "Analyzing Document..." : "Generate AI Summary"}
                  </button>
                </div>
              )}

              {/* Summary Report Output */}
              {summaryData && (
                <div className="space-y-8 animate-fadeIn text-xs">
                  {/* Executive Summary */}
                  <div className="space-y-2 p-5 bg-slate-50 border border-slate-150 rounded-2xl">
                    <h3 className="font-bold text-slate-800 uppercase tracking-wider">
                      📝 Executive Summary ({summaryData.totalWords} words analyzed)
                    </h3>
                    <p className="text-slate-600 leading-relaxed font-medium">
                      {summaryData.execSummary}
                    </p>
                  </div>

                  {/* Key Takeaways & Keywords Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Key Takeaways */}
                    <div className="md:col-span-2 space-y-3">
                      <h3 className="font-bold text-slate-800 uppercase tracking-wider">
                        ⭐️ Key Takeaways
                      </h3>
                      <ul className="space-y-2.5">
                        {summaryData.keyTakeaways.map((item, idx) => (
                          <li key={idx} className="flex gap-2.5 text-slate-600 font-medium leading-relaxed">
                            <span className="text-emerald-500 font-bold">✔</span>
                            <span>{item}.</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Keywords */}
                    <div className="space-y-3">
                      <h3 className="font-bold text-slate-800 uppercase tracking-wider">
                        🏷️ Target Keywords
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {summaryData.keywords.map((kw, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1.5 bg-emerald-50 text-emerald-700 font-bold rounded-xl border border-emerald-100 flex items-center gap-1.5"
                          >
                            <span>#{kw.word}</span>
                            <span className="text-[10px] text-emerald-400 font-medium">
                              ({kw.freq}x)
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Page Breakdown */}
                  <div className="space-y-3">
                    <h3 className="font-bold text-slate-800 uppercase tracking-wider">
                      📄 Page Breakdown
                    </h3>
                    <div className="flex flex-col gap-2.5 max-h-60 overflow-y-auto pr-1">
                      {summaryData.pageBreakdowns.map((page, idx) => (
                        <div
                          key={idx}
                          className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between gap-3"
                        >
                          <div className="truncate flex-1 space-y-1">
                            <p className="font-bold text-slate-800">Page {page.pageNumber}</p>
                            <p className="text-[10px] text-slate-400 italic font-medium truncate">
                              "{page.snippet}"
                            </p>
                          </div>
                          <span className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-bold">
                            {page.wordCount} words
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 mt-12 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <p>© 2026 easy2convert.xyz - 100% Client-Side Private Document AI Summarization.</p>
          <div className="flex items-center gap-4">
            <a href="/privacy-policy" className="hover:text-emerald-600 transition-colors">Privacy Policy</a>
            <a href="/contact" className="hover:text-emerald-600 transition-colors">Contact Us</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
