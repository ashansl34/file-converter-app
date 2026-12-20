"use client";

import React, { useState, useRef, useEffect } from "react";
import Header from "@/components/Header";
import DownloadModal from "@/components/DownloadModal";

export default function PdfEditorPage() {
  const [pdfFile, setPdfFile] = useState(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoomScale, setZoomScale] = useState(1.2);
  
  // Active Tool: "text" | "whiteout" | "redact" | "draw" | "highlight" | "move" | "shape"
  const [activeTool, setActiveTool] = useState("text");
  const [selectedShapeType, setSelectedShapeType] = useState("rectangle");
  const [textColor, setTextColor] = useState("#2563eb");
  const [fontSize, setFontSize] = useState(18);
  
  // Annotations stored per page: { [pageNum]: [ { id, type, shapeType, x, y, width, height, text, color, fontSize, points, imgUrl } ] }
  const [annotations, setAnnotations] = useState({});
  const [selectedAnnoId, setSelectedAnnoId] = useState(null);
  const [showLayersPanel, setShowLayersPanel] = useState(false);
  const [showShapePicker, setShowShapePicker] = useState(false);
  
  // Page Extractor State
  const [showExtractModal, setShowExtractModal] = useState(false);
  const [selectedExtractPages, setSelectedExtractPages] = useState([]);

  // Dragging / Moving element state
  const [isMoving, setIsMoving] = useState(false);
  const [moveOffset, setMoveOffset] = useState({ x: 0, y: 0 });

  // Drag-to-draw Shape state
  const [shapeStartPos, setShapeStartPos] = useState(null);
  const [shapeCurrentRect, setShapeCurrentRect] = useState(null);

  // Freehand drawing state
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentDrawPath, setCurrentDrawPath] = useState([]);
  
  // Text input modal state
  const [textInputVal, setTextInputVal] = useState("");
  const [activeTextPos, setActiveTextPos] = useState(null);
  
  // Whiteout drag state
  const [whiteoutStartPos, setWhiteoutStartPos] = useState(null);
  const [whiteoutCurrentRect, setWhiteoutCurrentRect] = useState(null);

  // Status & Download Modal
  const [isExporting, setIsExporting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeDownloadFile, setActiveDownloadFile] = useState(null);

  const fileInputRef = useRef(null);
  const sigImageInputRef = useRef(null);
  const canvasRef = useRef(null);
  const overlayCanvasRef = useRef(null);

  // 10 Major Shape Definitions
  const MAJOR_SHAPES = [
    { id: "rectangle", name: "Rectangle", icon: "🟦" },
    { id: "circle", name: "Circle", icon: "⭕" },
    { id: "triangle", name: "Triangle", icon: "📐" },
    { id: "diamond", name: "Diamond", icon: "💎" },
    { id: "arrow_right", name: "Right Arrow", icon: "➡️" },
    { id: "arrow_up", name: "Up Arrow", icon: "⬆️" },
    { id: "star", name: "5-Point Star", icon: "⭐️" },
    { id: "speech_bubble", name: "Speech Bubble", icon: "💬" },
    { id: "octagon", name: "Octagon Badge", icon: "🛑" },
    { id: "checkmark_badge", name: "Checkmark Badge", icon: "🛡️" },
  ];

  // Auto-detect user device screen size for responsive initial zoom
  useEffect(() => {
    const updateDeviceZoom = () => {
      if (typeof window !== "undefined") {
        if (window.innerWidth < 640) {
          setZoomScale(0.85);
        } else if (window.innerWidth < 1024) {
          setZoomScale(1.1);
        } else {
          setZoomScale(1.4);
        }
      }
    };
    updateDeviceZoom();
    window.addEventListener("resize", updateDeviceZoom);
    return () => window.removeEventListener("resize", updateDeviceZoom);
  }, []);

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
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf" && !file.name.endsWith(".pdf")) {
      alert("Please upload a valid PDF file.");
      return;
    }

    setPdfFile(file);
    setAnnotations({});
    setCurrentPage(1);
    setSelectedAnnoId(null);

    try {
      const pdfjsLib = await loadPdfJs();
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const loadedPdf = await loadingTask.promise;
      
      setPdfDoc(loadedPdf);
      setNumPages(loadedPdf.numPages);
      
      // Default select all pages for extraction
      const allPageNums = Array.from({ length: loadedPdf.numPages }, (_, i) => i + 1);
      setSelectedExtractPages(allPageNums);
    } catch (err) {
      console.error("PDF Loading error:", err);
      alert("Failed to load PDF file. Please try another PDF.");
    }
  };

  // Render PDF Page onto base canvas
  useEffect(() => {
    if (!pdfDoc) return;

    let isMounted = true;
    const renderPage = async () => {
      const page = await pdfDoc.getPage(currentPage);
      const viewport = page.getViewport({ scale: zoomScale });

      const canvas = canvasRef.current;
      const overlayCanvas = overlayCanvasRef.current;
      if (!canvas || !overlayCanvas) return;

      canvas.width = viewport.width;
      canvas.height = viewport.height;
      overlayCanvas.width = viewport.width;
      overlayCanvas.height = viewport.height;

      const ctx = canvas.getContext("2d");
      await page.render({ canvasContext: ctx, viewport }).promise;

      if (isMounted) {
        redrawOverlay();
      }
    };

    renderPage();
    return () => {
      isMounted = false;
    };
  }, [pdfDoc, currentPage, zoomScale, annotations, selectedAnnoId]);

  // Helper to draw 10 major shapes onto canvas context
  const renderShapeOnCtx = (ctx, anno, scale = 1) => {
    const x = anno.x * scale;
    const y = anno.y * scale;
    const w = (anno.width || 80) * scale;
    const h = (anno.height || 60) * scale;
    const color = anno.color || textColor;

    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2 * scale;

    const shape = anno.shapeType || "rectangle";

    if (shape === "rectangle") {
      ctx.fillRect(x, y, w, h);
    } else if (shape === "circle") {
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (shape === "triangle") {
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      ctx.fill();
    } else if (shape === "diamond") {
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y);
      ctx.lineTo(x + w, y + h / 2);
      ctx.lineTo(x + w / 2, y + h);
      ctx.lineTo(x, y + h / 2);
      ctx.closePath();
      ctx.fill();
    } else if (shape === "arrow_right") {
      ctx.beginPath();
      ctx.moveTo(x, y + h * 0.3);
      ctx.lineTo(x + w * 0.6, y + h * 0.3);
      ctx.lineTo(x + w * 0.6, y);
      ctx.lineTo(x + w, y + h * 0.5);
      ctx.lineTo(x + w * 0.6, y + h);
      ctx.lineTo(x + w * 0.6, y + h * 0.7);
      ctx.lineTo(x, y + h * 0.7);
      ctx.closePath();
      ctx.fill();
    } else if (shape === "arrow_up") {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.5, y);
      ctx.lineTo(x + w, y + h * 0.4);
      ctx.lineTo(x + w * 0.7, y + h * 0.4);
      ctx.lineTo(x + w * 0.7, y + h);
      ctx.lineTo(x + w * 0.3, y + h);
      ctx.lineTo(x + w * 0.3, y + h * 0.4);
      ctx.lineTo(x, y + h * 0.4);
      ctx.closePath();
      ctx.fill();
    } else if (shape === "star") {
      ctx.beginPath();
      const cx = x + w / 2;
      const cy = y + h / 2;
      const outerR = Math.min(Math.abs(w), Math.abs(h)) / 2;
      const innerR = outerR / 2.2;
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const px = cx + r * Math.cos(a);
        const py = cy + r * Math.sin(a);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    } else if (shape === "speech_bubble") {
      ctx.beginPath();
      const r = 10 * scale;
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h * 0.7 - r);
      ctx.quadraticCurveTo(x + w, y + h * 0.7, x + w - r, y + h * 0.7);
      ctx.lineTo(x + w * 0.4, y + h * 0.7);
      ctx.lineTo(x + w * 0.2, y + h);
      ctx.lineTo(x + w * 0.25, y + h * 0.7);
      ctx.lineTo(x + r, y + h * 0.7);
      ctx.quadraticCurveTo(x, y + h * 0.7, x, y + h * 0.7 - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
      ctx.fill();
    } else if (shape === "octagon") {
      ctx.beginPath();
      const offset = Math.min(Math.abs(w), Math.abs(h)) * 0.3;
      ctx.moveTo(x + offset, y);
      ctx.lineTo(x + w - offset, y);
      ctx.lineTo(x + w, y + offset);
      ctx.lineTo(x + w, y + h - offset);
      ctx.lineTo(x + w - offset, y + h);
      ctx.lineTo(x + offset, y + h);
      ctx.lineTo(x, y + h - offset);
      ctx.lineTo(x, y + offset);
      ctx.closePath();
      ctx.fill();
    } else if (shape === "checkmark_badge") {
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, Math.min(Math.abs(w), Math.abs(h)) / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 4 * scale;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.3, y + h * 0.5);
      ctx.lineTo(x + w * 0.45, y + h * 0.65);
      ctx.lineTo(x + w * 0.7, y + h * 0.35);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Redraw overlay elements
  const redrawOverlay = () => {
    const overlay = overlayCanvasRef.current;
    if (!overlay) return;
    const ctx = overlay.getContext("2d");
    ctx.clearRect(0, 0, overlay.width, overlay.height);

    const pageAnno = annotations[currentPage] || [];

    pageAnno.forEach((anno) => {
      ctx.save();
      if (anno.type === "whiteout") {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(anno.x, anno.y, anno.width, anno.height);
      } else if (anno.type === "redact") {
        ctx.fillStyle = "#000000";
        ctx.fillRect(anno.x, anno.y, anno.width, anno.height);
      } else if (anno.type === "shape") {
        renderShapeOnCtx(ctx, anno, 1);
      } else if (anno.type === "text") {
        ctx.fillStyle = anno.color || textColor;
        ctx.font = `${anno.fontSize || fontSize}px Arial, sans-serif`;
        ctx.textBaseline = "top";
        ctx.fillText(anno.text, anno.x, anno.y);
      } else if (anno.type === "image" && anno.imgObj) {
        ctx.drawImage(anno.imgObj, anno.x, anno.y, anno.width, anno.height);
      } else if (anno.type === "draw" && anno.points && anno.points.length > 0) {
        ctx.beginPath();
        ctx.strokeStyle = anno.color || textColor;
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.moveTo(anno.points[0].x, anno.points[0].y);
        for (let i = 1; i < anno.points.length; i++) {
          ctx.lineTo(anno.points[i].x, anno.points[i].y);
        }
        ctx.stroke();
      } else if (anno.type === "highlight") {
        ctx.fillStyle = "rgba(254, 240, 138, 0.45)";
        ctx.fillRect(anno.x, anno.y, anno.width, anno.height);
      }

      // Draw active bounding box if selected
      if (anno.id === selectedAnnoId) {
        ctx.strokeStyle = "#3b82f6";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        const b = getAnnoBounds(anno);
        ctx.strokeRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8);
        ctx.setLineDash([]);
      }
      ctx.restore();
    });

    // Draw active in-progress shape being dragged
    if (shapeCurrentRect) {
      renderShapeOnCtx(ctx, {
        type: "shape",
        shapeType: selectedShapeType,
        x: shapeCurrentRect.x,
        y: shapeCurrentRect.y,
        width: shapeCurrentRect.width,
        height: shapeCurrentRect.height,
        color: textColor,
      }, 1);

      ctx.strokeStyle = "#3b82f6";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(
        shapeCurrentRect.x,
        shapeCurrentRect.y,
        shapeCurrentRect.width,
        shapeCurrentRect.height
      );
      ctx.setLineDash([]);
    }

    // Draw active in-progress whiteout/redact rectangle
    if (whiteoutCurrentRect) {
      ctx.fillStyle = activeTool === "redact" ? "#000000" : "#FFFFFF";
      ctx.fillRect(
        whiteoutCurrentRect.x,
        whiteoutCurrentRect.y,
        whiteoutCurrentRect.width,
        whiteoutCurrentRect.height
      );
      ctx.strokeStyle = "#3b82f6";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(
        whiteoutCurrentRect.x,
        whiteoutCurrentRect.y,
        whiteoutCurrentRect.width,
        whiteoutCurrentRect.height
      );
      ctx.setLineDash([]);
    }

    // Draw active freehand path
    if (currentDrawPath.length > 0) {
      ctx.beginPath();
      ctx.strokeStyle = textColor;
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.moveTo(currentDrawPath[0].x, currentDrawPath[0].y);
      for (let i = 1; i < currentDrawPath.length; i++) {
        ctx.lineTo(currentDrawPath[i].x, currentDrawPath[i].y);
      }
      ctx.stroke();
    }
  };

  // Helper to get bounding box for annotations
  const getAnnoBounds = (anno) => {
    if (anno.width && anno.height) {
      return { x: anno.x, y: anno.y, w: anno.width, h: anno.height };
    }
    if (anno.type === "text") {
      const overlay = overlayCanvasRef.current;
      const ctx = overlay?.getContext("2d");
      let w = 100;
      if (ctx) {
        ctx.font = `${anno.fontSize || 18}px Arial, sans-serif`;
        w = ctx.measureText(anno.text).width;
      }
      return { x: anno.x, y: anno.y, w: Math.max(w, 20), h: (anno.fontSize || 18) * 1.3 };
    }
    if (anno.type === "draw" && anno.points && anno.points.length > 0) {
      let minX = anno.points[0].x, maxX = anno.points[0].x;
      let minY = anno.points[0].y, maxY = anno.points[0].y;
      anno.points.forEach(p => {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      });
      return { x: minX, y: minY, w: Math.max(maxX - minX, 10), h: Math.max(maxY - minY, 10) };
    }
    return { x: anno.x || 0, y: anno.y || 0, w: 80, h: 60 };
  };

  // Extract pointer coordinates (Mouse or Touch Event for Mobile)
  const getPointerCoords = (e) => {
    const rect = overlayCanvasRef.current.getBoundingClientRect();
    let clientX = e.clientX;
    let clientY = e.clientY;

    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else if (e.changedTouches && e.changedTouches.length > 0) {
      clientX = e.changedTouches[0].clientX;
      clientY = e.changedTouches[0].clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  // Change Color of Selected Item or Active Tool
  const handleColorChange = (newColor) => {
    setTextColor(newColor);
    if (selectedAnnoId) {
      setAnnotations((prev) => {
        const pageList = prev[currentPage] || [];
        const updated = pageList.map((anno) => {
          if (anno.id === selectedAnnoId) {
            return { ...anno, color: newColor };
          }
          return anno;
        });
        return { ...prev, [currentPage]: updated };
      });
    }
  };

  // Change Font Size of Selected Item or Active Tool
  const handleFontSizeChange = (newSize) => {
    setFontSize(newSize);
    if (selectedAnnoId) {
      setAnnotations((prev) => {
        const pageList = prev[currentPage] || [];
        const updated = pageList.map((anno) => {
          if (anno.id === selectedAnnoId) {
            return { ...anno, fontSize: newSize };
          }
          return anno;
        });
        return { ...prev, [currentPage]: updated };
      });
    }
  };

  // Change Dimensions (Width / Height) of Selected Shape / Image Item
  const handleScaleShape = (factor) => {
    if (!selectedAnnoId) return;
    setAnnotations((prev) => {
      const pageList = prev[currentPage] || [];
      const updated = pageList.map((anno) => {
        if (anno.id === selectedAnnoId && (anno.width || anno.type === "shape" || anno.type === "image")) {
          const w = Math.max(20, Math.round((anno.width || 80) * factor));
          const h = Math.max(20, Math.round((anno.height || 60) * factor));
          return { ...anno, width: w, height: h };
        }
        return anno;
      });
      return { ...prev, [currentPage]: updated };
    });
  };

  // Mouse & Touch Pointer Down Handler
  const handlePointerDown = (e) => {
    const { x, y } = getPointerCoords(e);
    const pageAnno = annotations[currentPage] || [];

    if (activeTool === "move") {
      const clicked = [...pageAnno].reverse().find((anno) => {
        const b = getAnnoBounds(anno);
        return x >= b.x - 8 && x <= b.x + b.w + 8 && y >= b.y - 8 && y <= b.y + b.h + 8;
      });

      if (clicked) {
        setSelectedAnnoId(clicked.id);
        if (clicked.color) setTextColor(clicked.color);
        if (clicked.fontSize) setFontSize(clicked.fontSize);
        setIsMoving(true);
        setMoveOffset({ x: x - clicked.x, y: y - clicked.y });
      } else {
        setSelectedAnnoId(null);
      }
      return;
    }

    if (activeTool === "shape") {
      setShapeStartPos({ x, y });
      setShapeCurrentRect({ x, y, width: 0, height: 0 });
      return;
    }

    if (activeTool === "text") {
      setActiveTextPos({ x, y });
      setTextInputVal("");
    } else if (activeTool === "whiteout" || activeTool === "redact" || activeTool === "highlight") {
      setWhiteoutStartPos({ x, y });
      setWhiteoutCurrentRect({ x, y, width: 0, height: 0 });
    } else if (activeTool === "draw") {
      setIsDrawing(true);
      setCurrentDrawPath([{ x, y }]);
    }
  };

  // Mouse & Touch Pointer Move Handler
  const handlePointerMove = (e) => {
    const { x, y } = getPointerCoords(e);

    if (isMoving && selectedAnnoId) {
      const newX = x - moveOffset.x;
      const newY = y - moveOffset.y;

      setAnnotations((prev) => {
        const pageList = prev[currentPage] || [];
        const updated = pageList.map((anno) => {
          if (anno.id === selectedAnnoId) {
            if (anno.type === "draw" && anno.points) {
              const dx = newX - anno.x;
              const dy = newY - anno.y;
              return {
                ...anno,
                x: newX,
                y: newY,
                points: anno.points.map((p) => ({ x: p.x + dx, y: p.y + dy })),
              };
            }
            return { ...anno, x: newX, y: newY };
          }
          return anno;
        });
        return { ...prev, [currentPage]: updated };
      });
      return;
    }

    if (shapeStartPos) {
      const width = x - shapeStartPos.x;
      const height = y - shapeStartPos.y;
      setShapeCurrentRect({
        x: width < 0 ? x : shapeStartPos.x,
        y: height < 0 ? y : shapeStartPos.y,
        width: Math.abs(width),
        height: Math.abs(height),
      });
      redrawOverlay();
      return;
    }

    if (whiteoutStartPos) {
      const width = x - whiteoutStartPos.x;
      const height = y - whiteoutStartPos.y;
      setWhiteoutCurrentRect({
        x: width < 0 ? x : whiteoutStartPos.x,
        y: height < 0 ? y : whiteoutStartPos.y,
        width: Math.abs(width),
        height: Math.abs(height),
      });
      redrawOverlay();
      return;
    } else if (isDrawing) {
      setCurrentDrawPath((prev) => [...prev, { x, y }]);
      redrawOverlay();
    }
  };

  // Mouse & Touch Pointer Up Handler
  const handlePointerUp = () => {
    if (isMoving) {
      setIsMoving(false);
    }

    if (shapeCurrentRect) {
      const w = Math.max(shapeCurrentRect.width, 25);
      const h = Math.max(shapeCurrentRect.height, 25);
      const newId = Date.now().toString();
      addAnnotation({
        id: newId,
        type: "shape",
        shapeType: selectedShapeType,
        x: shapeCurrentRect.x,
        y: shapeCurrentRect.y,
        width: w,
        height: h,
        color: textColor,
      });
      setSelectedAnnoId(newId);
      setShapeStartPos(null);
      setShapeCurrentRect(null);
      setActiveTool("move");
      return;
    }

    if (whiteoutCurrentRect && whiteoutCurrentRect.width > 2 && whiteoutCurrentRect.height > 2) {
      const type = activeTool === "highlight" ? "highlight" : activeTool === "redact" ? "redact" : "whiteout";
      addAnnotation({
        id: Date.now().toString(),
        type,
        x: whiteoutCurrentRect.x,
        y: whiteoutCurrentRect.y,
        width: whiteoutCurrentRect.width,
        height: whiteoutCurrentRect.height,
      });
    }
    setWhiteoutStartPos(null);
    setWhiteoutCurrentRect(null);

    if (isDrawing && currentDrawPath.length > 0) {
      addAnnotation({
        id: Date.now().toString(),
        type: "draw",
        x: currentDrawPath[0].x,
        y: currentDrawPath[0].y,
        points: currentDrawPath,
        color: textColor,
      });
      setIsDrawing(false);
      setCurrentDrawPath([]);
    }
  };

  const addAnnotation = (anno) => {
    setAnnotations((prev) => ({
      ...prev,
      [currentPage]: [...(prev[currentPage] || []), anno],
    }));
  };

  // Add text annotation
  const handleAddText = () => {
    if (!activeTextPos || !textInputVal.trim()) {
      setActiveTextPos(null);
      return;
    }

    addAnnotation({
      id: Date.now().toString(),
      type: "text",
      x: activeTextPos.x,
      y: activeTextPos.y,
      text: textInputVal.trim(),
      color: textColor,
      fontSize: fontSize,
    });

    setActiveTextPos(null);
    setTextInputVal("");
  };

  // Upload Signature Image (JPG/PNG)
  const handleSignatureImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const aspect = img.width / img.height;
        const targetW = 150;
        const targetH = Math.round(targetW / aspect);

        const newId = Date.now().toString();
        addAnnotation({
          id: newId,
          type: "image",
          x: 50,
          y: 50,
          width: targetW,
          height: targetH,
          imgObj: img,
          imgUrl: event.target.result,
        });
        setSelectedAnnoId(newId);
        setActiveTool("move");
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // Toggle Page Selection for Extractor
  const togglePageExtractSelection = (pageNum) => {
    setSelectedExtractPages((prev) =>
      prev.includes(pageNum) ? prev.filter((p) => p !== pageNum) : [...prev, pageNum].sort((a, b) => a - b)
    );
  };

  // Native Vector PDF Page Extraction using pdf-lib
  const handleNativeExtractPages = async () => {
    if (!pdfFile || selectedExtractPages.length === 0) {
      alert("Please select at least 1 page to extract.");
      return;
    }
    setIsExporting(true);

    try {
      const { PDFDocument } = await import("pdf-lib");
      const arrayBuffer = await pdfFile.arrayBuffer();
      const srcPdf = await PDFDocument.load(arrayBuffer);
      const newPdf = await PDFDocument.create();

      // Convert 1-indexed selected pages to 0-indexed page indexes
      const pageIndexes = selectedExtractPages.map((p) => p - 1);
      const copiedPages = await newPdf.copyPages(srcPdf, pageIndexes);
      copiedPages.forEach((page) => newPdf.addPage(page));

      const pdfBytes = await newPdf.save();
      const pdfBlob = new Blob([pdfBytes], { type: "application/pdf" });
      const downloadUrl = URL.createObjectURL(pdfBlob);

      const originalBase = pdfFile.name.substring(0, pdfFile.name.lastIndexOf("."));
      const convertedName = `${originalBase}_native_vector_extracted.pdf`;

      setActiveDownloadFile({
        convertedName,
        downloadUrl,
      });
      setIsExporting(false);
      setShowExtractModal(false);
      setIsModalOpen(true);
    } catch (err) {
      console.error("Native PDF Extract error:", err);
      // Fallback to Canvas Extractor if native pdf-lib copy fails
      handleExportPdf(true);
    }
  };

  // Export / Extract PDF Pages Engine (Canvas Fallback)
  const handleExportPdf = async (extractSpecificPages = false) => {
    if (!pdfDoc) return;
    setIsExporting(true);

    try {
      const jsPDFLib = (await import("jspdf")).jsPDF;
      const pdfjsLib = await loadPdfJs();
      const arrayBuffer = await pdfFile.arrayBuffer();
      const loadedPdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

      let doc;
      const pagesToProcess = extractSpecificPages
        ? selectedExtractPages
        : Array.from({ length: loadedPdf.numPages }, (_, i) => i + 1);

      if (pagesToProcess.length === 0) {
        alert("Please select at least 1 page to extract.");
        setIsExporting(false);
        return;
      }

      for (let index = 0; index < pagesToProcess.length; index++) {
        const i = pagesToProcess[index];
        const page = await loadedPdf.getPage(i);
        const viewport = page.getViewport({ scale: 2.0 });

        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext("2d");

        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({ canvasContext: ctx, viewport }).promise;

        const pageAnno = annotations[i] || [];
        const scaleFactor = 2.0 / zoomScale;

        pageAnno.forEach((anno) => {
          if (anno.type === "whiteout") {
            ctx.fillStyle = "#FFFFFF";
            ctx.fillRect(
              anno.x * scaleFactor,
              anno.y * scaleFactor,
              anno.width * scaleFactor,
              anno.height * scaleFactor
            );
          } else if (anno.type === "redact") {
            ctx.fillStyle = "#000000";
            ctx.fillRect(
              anno.x * scaleFactor,
              anno.y * scaleFactor,
              anno.width * scaleFactor,
              anno.height * scaleFactor
            );
          } else if (anno.type === "shape") {
            renderShapeOnCtx(ctx, anno, scaleFactor);
          } else if (anno.type === "text") {
            ctx.fillStyle = anno.color || textColor;
            ctx.font = `${(anno.fontSize || fontSize) * scaleFactor}px Arial, sans-serif`;
            ctx.textBaseline = "top";
            ctx.fillText(anno.text, anno.x * scaleFactor, anno.y * scaleFactor);
          } else if (anno.type === "image" && anno.imgObj) {
            ctx.drawImage(
              anno.imgObj,
              anno.x * scaleFactor,
              anno.y * scaleFactor,
              anno.width * scaleFactor,
              anno.height * scaleFactor
            );
          } else if (anno.type === "draw" && anno.points && anno.points.length > 0) {
            ctx.beginPath();
            ctx.strokeStyle = anno.color || "#000000";
            ctx.lineWidth = 3 * scaleFactor;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.moveTo(anno.points[0].x * scaleFactor, anno.points[0].y * scaleFactor);
            for (let p = 1; p < anno.points.length; p++) {
              ctx.lineTo(anno.points[p].x * scaleFactor, anno.points[p].y * scaleFactor);
            }
            ctx.stroke();
          } else if (anno.type === "highlight") {
            ctx.fillStyle = "rgba(254, 240, 138, 0.45)";
            ctx.fillRect(
              anno.x * scaleFactor,
              anno.y * scaleFactor,
              anno.width * scaleFactor,
              anno.height * scaleFactor
            );
          }
        });

        const imgData = canvas.toDataURL("image/jpeg", 0.92);

        if (index === 0) {
          const orientation = viewport.width > viewport.height ? "landscape" : "portrait";
          doc = new jsPDFLib({
            orientation,
            unit: "pt",
            format: [viewport.width / 2.0, viewport.height / 2.0],
          });
          doc.addImage(imgData, "JPEG", 0, 0, viewport.width / 2.0, viewport.height / 2.0);
        } else {
          const orientation = viewport.width > viewport.height ? "landscape" : "portrait";
          doc.addPage([viewport.width / 2.0, viewport.height / 2.0], orientation);
          doc.addImage(imgData, "JPEG", 0, 0, viewport.width / 2.0, viewport.height / 2.0);
        }
      }

      const pdfBlob = doc.output("blob");
      const downloadUrl = URL.createObjectURL(pdfBlob);
      const originalBase = pdfFile.name.substring(0, pdfFile.name.lastIndexOf("."));
      const convertedName = extractSpecificPages
        ? `${originalBase}_extracted_pages.pdf`
        : `${originalBase}_edited.pdf`;

      setActiveDownloadFile({
        convertedName,
        downloadUrl,
      });
      setIsExporting(false);
      setShowExtractModal(false);
      setIsModalOpen(true);

    } catch (err) {
      console.error("PDF Export error:", err);
      setIsExporting(false);
      alert("Failed to export PDF pages.");
    }
  };

  // Delete specific annotation layer
  const handleDeleteAnno = (idToDelete) => {
    setAnnotations((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] || []).filter((anno) => anno.id !== idToDelete),
    }));
    if (selectedAnnoId === idToDelete) {
      setSelectedAnnoId(null);
    }
  };

  // Undo last annotation on current page
  const handleUndo = () => {
    setAnnotations((prev) => {
      const currentList = prev[currentPage] || [];
      if (currentList.length === 0) return prev;
      return {
        ...prev,
        [currentPage]: currentList.slice(0, -1),
      };
    });
  };

  // Clear all annotations on current page
  const handleClearPage = () => {
    setAnnotations((prev) => ({
      ...prev,
      [currentPage]: [],
    }));
    setSelectedAnnoId(null);
  };

  const currentPageAnnoList = annotations[currentPage] || [];
  const selectedAnno = currentPageAnnoList.find(a => a.id === selectedAnnoId);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans overflow-x-hidden">
      <Header currentPage="tools" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-4 py-4 sm:py-8 flex flex-col items-center">
        {/* Page Title & Badges */}
        <div className="text-center max-w-3xl mb-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] sm:text-xs font-semibold uppercase tracking-wider mb-3 shadow-sm">
            <span>✨ PDF Editor & Native Vector Extractor Suite</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-2">
            In-Browser Interactive PDF Editor & Native Page Extractor
          </h1>
          <p className="text-slate-600 text-xs sm:text-base leading-relaxed px-2">
            Extract native vector PDF pages with selectable text, drag custom shapes, erase text, insert text & signature images, move elements, manage layers, and export modified PDFs 100% locally.
          </p>
        </div>

        {!pdfFile ? (
          /* Dropzone */
          <div
            className="w-full max-w-xl bg-white border-2 border-dashed border-emerald-300 hover:border-emerald-500 rounded-3xl p-6 sm:p-10 text-center transition-all duration-300 shadow-xl shadow-slate-200/50 flex flex-col items-center cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".pdf,application/pdf"
              className="hidden"
            />
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mb-4 border border-emerald-100 shadow-inner">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" className="w-8 h-8 sm:w-10 sm:h-10">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
              </svg>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 mb-1.5">
              Select or Drop PDF File to Edit / Extract
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md">
              Upload any PDF file. Extract native vector PDF pages with real selectable text, erase text, insert shapes or signature images without server uploads.
            </p>
          </div>
        ) : (
          /* PDF Editor Workspace */
          <div className="w-full flex flex-col items-center gap-4 sm:gap-6">
            {/* Top Toolbar */}
            <div className="w-full bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 shadow-md flex flex-col gap-3 sticky top-16 sm:top-20 z-30">
              {/* Tool Selection Row */}
              <div className="w-full overflow-x-auto no-scrollbar flex items-center gap-2 py-0.5">
                <button
                  onClick={() => setActiveTool("move")}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 min-h-[38px] ${
                    activeTool === "move"
                      ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                  title="Click or touch to move elements"
                >
                  <span>✋</span> Select & Move
                </button>

                {/* ✂️ Extract PDF Pages Button */}
                <button
                  onClick={() => setShowExtractModal(true)}
                  className="px-3.5 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-bold rounded-xl transition-all whitespace-nowrap flex items-center gap-1.5 min-h-[38px] shadow-md shadow-indigo-600/20 cursor-pointer hover:scale-[1.02]"
                >
                  <span>✂️</span> Extract Vector Pages ({selectedExtractPages.length}/{numPages})
                </button>

                <button
                  onClick={() => {
                    setActiveTool("text");
                    setSelectedAnnoId(null);
                  }}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 min-h-[38px] ${
                    activeTool === "text"
                      ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <span>🔤</span> Add Text
                </button>

                {/* 10 Major Shapes Button & Dropdown Picker */}
                <div className="relative">
                  <button
                    onClick={() => {
                      setActiveTool("shape");
                      setShowShapePicker(!showShapePicker);
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 min-h-[38px] ${
                      activeTool === "shape"
                        ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    <span>📐</span> Shapes ({MAJOR_SHAPES.find(s => s.id === selectedShapeType)?.name})
                  </button>

                  {/* Shapes Picker Dropdown Popover */}
                  {showShapePicker && (
                    <div className="absolute left-0 top-full mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-2xl p-2 z-50 grid grid-cols-2 gap-1.5 max-h-72 overflow-y-auto">
                      {MAJOR_SHAPES.map((shape) => (
                        <button
                          key={shape.id}
                          onClick={() => {
                            setSelectedShapeType(shape.id);
                            setActiveTool("shape");
                            setShowShapePicker(false);
                          }}
                          className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-2 hover:bg-slate-100 transition-colors ${
                            selectedShapeType === shape.id ? "bg-emerald-50 text-emerald-700 font-bold border border-emerald-200" : "text-slate-700"
                          }`}
                        >
                          <span className="text-base">{shape.icon}</span>
                          <span className="truncate">{shape.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => setActiveTool("whiteout")}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 min-h-[38px] ${
                    activeTool === "whiteout"
                      ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <span>🧼</span> Whiteout
                </button>

                <button
                  onClick={() => setActiveTool("redact")}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 min-h-[38px] ${
                    activeTool === "redact"
                      ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <span>⬛</span> Redact
                </button>

                <button
                  onClick={() => setActiveTool("draw")}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 min-h-[38px] ${
                    activeTool === "draw"
                      ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <span>✍️</span> Signature Pen
                </button>

                {/* Upload Image Signature Button */}
                <button
                  onClick={() => sigImageInputRef.current?.click()}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer min-h-[38px]"
                  title="Upload JPG/PNG Signature image"
                >
                  <span>🖼️</span> Upload Signature
                </button>
                <input
                  type="file"
                  ref={sigImageInputRef}
                  onChange={handleSignatureImageUpload}
                  accept="image/png,image/jpeg,image/jpg"
                  className="hidden"
                />

                <button
                  onClick={() => setActiveTool("highlight")}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 min-h-[38px] ${
                    activeTool === "highlight"
                      ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <span>🖍️</span> Highlight
                </button>
              </div>

              {/* Second Row: Styling & Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-2.5">
                {/* Text & Shape Color & Resizing Styling Controls */}
                {(activeTool === "text" || activeTool === "shape" || activeTool === "draw" || selectedAnno) && (
                  <div className="flex items-center gap-2 sm:gap-3 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 overflow-x-auto no-scrollbar">
                    {activeTool === "text" && (
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase">Size:</span>
                        <select
                          value={selectedAnno?.fontSize || fontSize}
                          onChange={(e) => handleFontSizeChange(Number(e.target.value))}
                          className="text-xs font-bold border border-slate-300 rounded-lg px-2 py-1 bg-white text-slate-800 focus:outline-none"
                        >
                          <option value={14}>14px</option>
                          <option value={18}>18px</option>
                          <option value={24}>24px</option>
                          <option value={32}>32px</option>
                        </select>
                      </div>
                    )}

                    {/* Resizing Buttons */}
                    {selectedAnno && (selectedAnno.type === "shape" || selectedAnno.type === "image") && (
                      <div className="flex items-center gap-1 border-r border-slate-200 pr-2">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Resize:</span>
                        <button
                          onClick={() => handleScaleShape(1.2)}
                          className="px-2 py-0.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100"
                        >
                          🔍 +
                        </button>
                        <button
                          onClick={() => handleScaleShape(0.8)}
                          className="px-2 py-0.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100"
                        >
                          🔍 -
                        </button>
                      </div>
                    )}

                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase">Color:</span>
                      {["#2563eb", "#dc2626", "#059669", "#7c3aed", "#d97706", "#1e293b"].map((color) => (
                        <button
                          key={color}
                          onClick={() => handleColorChange(color)}
                          className={`w-5 h-5 rounded-full border border-slate-300 transition-transform ${
                            (selectedAnno?.color || textColor) === color ? "scale-125 ring-2 ring-emerald-500" : ""
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Mobile Viewport Zoom Controls & Export Actions */}
                <div className="flex items-center gap-2 ml-auto">
                  {/* Mobile Canvas Zoom Selector */}
                  <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                    <button
                      onClick={() => setZoomScale((z) => Math.max(0.6, z - 0.2))}
                      className="px-2 py-1 text-xs font-bold text-slate-700 hover:bg-white rounded-lg transition-colors"
                      title="Zoom Out"
                    >
                      🔍-
                    </button>
                    <span className="text-[10px] font-bold px-1.5 text-slate-600">
                      {Math.round(zoomScale * 100)}%
                    </span>
                    <button
                      onClick={() => setZoomScale((z) => Math.min(2.5, z + 0.2))}
                      className="px-2 py-1 text-xs font-bold text-slate-700 hover:bg-white rounded-lg transition-colors"
                      title="Zoom In"
                    >
                      🔍+
                    </button>
                  </div>

                  <button
                    onClick={() => setShowLayersPanel(!showLayersPanel)}
                    className={`px-3 py-2 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer min-h-[36px] ${
                      showLayersPanel
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    <span>📋</span> Layers ({currentPageAnnoList.length})
                  </button>

                  <button
                    onClick={handleUndo}
                    className="px-2.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer min-h-[36px]"
                    title="Undo last edit on this page"
                  >
                    ↩️
                  </button>

                  <button
                    onClick={handleClearPage}
                    className="px-2.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl transition-colors cursor-pointer min-h-[36px]"
                    title="Clear all edits on this page"
                  >
                    🗑️
                  </button>

                  <button
                    onClick={() => handleExportPdf(false)}
                    disabled={isExporting}
                    className="px-3.5 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer flex items-center gap-1.5 min-h-[36px]"
                  >
                    <span>💾</span> {isExporting ? "Exporting..." : "Export Full PDF"}
                  </button>
                </div>
              </div>
            </div>

            {/* Main Editor Body Layout (Canvas + Layers Panel) */}
            <div className="w-full flex flex-col lg:flex-row items-start justify-center gap-6">
              {/* Page Navigation & Canvas Workspace */}
              <div className="flex flex-col items-center gap-3 w-full flex-1">
                {/* Page Navigation Bar */}
                <div className="flex items-center justify-between w-full max-w-3xl bg-white px-3 sm:px-4 py-2 rounded-xl border border-slate-200 shadow-sm text-xs font-medium text-slate-700">
                  <button
                    disabled={currentPage <= 1}
                    onClick={() => {
                      setCurrentPage((p) => Math.max(1, p - 1));
                      setSelectedAnnoId(null);
                    }}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg font-bold cursor-pointer"
                  >
                    ◀ Prev
                  </button>

                  <span>
                    Page <strong className="text-slate-900 font-bold">{currentPage}</strong> of <strong className="text-slate-900 font-bold">{numPages}</strong>
                  </span>

                  <button
                    disabled={currentPage >= numPages}
                    onClick={() => {
                      setCurrentPage((p) => Math.min(numPages, p + 1));
                      setSelectedAnnoId(null);
                    }}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg font-bold cursor-pointer"
                  >
                    Next ▶
                  </button>
                </div>

                {/* Touch-Enabled Canvas Container */}
                <div className="relative max-w-full border border-slate-300 rounded-xl overflow-auto shadow-xl bg-white touch-pan-x touch-pan-y">
                  <canvas ref={canvasRef} className="block max-w-none" />
                  <canvas
                    ref={overlayCanvasRef}
                    onMouseDown={handlePointerDown}
                    onMouseMove={handlePointerMove}
                    onMouseUp={handlePointerUp}
                    onTouchStart={(e) => {
                      if (activeTool !== "move" || isMoving) {
                        e.preventDefault();
                      }
                      handlePointerDown(e);
                    }}
                    onTouchMove={(e) => {
                      if (activeTool !== "move" || isMoving) {
                        e.preventDefault();
                      }
                      handlePointerMove(e);
                    }}
                    onTouchEnd={(e) => {
                      handlePointerUp(e);
                    }}
                    className={`absolute inset-0 max-w-none touch-none ${
                      activeTool === "move" ? "cursor-move" : "cursor-crosshair"
                    }`}
                  />

                  {/* Active Floating Text Box Input */}
                  {activeTextPos && (
                    <div
                      className="absolute bg-white border border-emerald-400 p-2 rounded-xl shadow-xl z-40 flex items-center gap-2"
                      style={{ top: activeTextPos.y, left: activeTextPos.x }}
                    >
                      <input
                        type="text"
                        autoFocus
                        placeholder="Type text here..."
                        value={textInputVal}
                        onChange={(e) => setTextInputVal(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleAddText();
                        }}
                        className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-none focus:border-emerald-500 w-40 font-medium text-slate-900"
                      />
                      <button
                        onClick={handleAddText}
                        className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-lg shadow-sm hover:bg-emerald-700"
                      >
                        Add
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Show Edited Layers Side Panel */}
              {showLayersPanel && (
                <div className="w-full lg:w-80 bg-white border border-slate-200 rounded-2xl p-4 shadow-xl flex flex-col gap-3 sticky top-36">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <span>📋</span> Edited Layers (Page {currentPage})
                    </h3>
                    <button
                      onClick={() => setShowLayersPanel(false)}
                      className="text-slate-400 hover:text-slate-600 text-xs font-bold"
                    >
                      ✕ Close
                    </button>
                  </div>

                  {currentPageAnnoList.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-6">
                      No edits applied to Page {currentPage} yet. Use tools above to erase, type text, drag custom shapes, or upload signature images.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2 max-h-96 overflow-y-auto pr-1">
                      {currentPageAnnoList.map((anno, idx) => (
                        <div
                          key={anno.id || idx}
                          onClick={() => {
                            setSelectedAnnoId(anno.id);
                            if (anno.color) setTextColor(anno.color);
                            if (anno.fontSize) setFontSize(anno.fontSize);
                            setActiveTool("move");
                          }}
                          className={`p-3 rounded-xl border text-xs flex flex-col gap-2 cursor-pointer transition-all ${
                            selectedAnnoId === anno.id
                              ? "bg-emerald-50 border-emerald-300 ring-2 ring-emerald-400"
                              : "bg-slate-50 border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 truncate">
                            <div className="flex items-center gap-2 truncate">
                              <span className="text-sm">
                                {anno.type === "text"
                                  ? "🔤"
                                  : anno.type === "shape"
                                  ? "📐"
                                  : anno.type === "image"
                                  ? "🖼️"
                                  : anno.type === "whiteout"
                                  ? "🧼"
                                  : anno.type === "redact"
                                  ? "⬛"
                                  : anno.type === "highlight"
                                  ? "🖍️"
                                  : "✍️"}
                              </span>
                              <div className="truncate">
                                <p className="font-bold text-slate-800 truncate">
                                  {anno.type === "text"
                                    ? `Text: "${anno.text}"`
                                    : anno.type === "shape"
                                    ? `Shape (${MAJOR_SHAPES.find(s => s.id === anno.shapeType)?.name || "Shape"})`
                                    : anno.type === "image"
                                    ? "Image Signature"
                                    : anno.type === "whiteout"
                                    ? "Whiteout Eraser"
                                    : anno.type === "redact"
                                    ? "Blackout Redact"
                                    : anno.type === "highlight"
                                    ? "Highlight Overlay"
                                    : "Freehand Signature"}
                                </p>
                              </div>
                            </div>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteAnno(anno.id);
                              }}
                              className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                              title="Delete this layer"
                            >
                              🗑️
                            </button>
                          </div>

                          {/* Inline Color & Resizing Controls for Selected Item */}
                          {selectedAnnoId === anno.id && (
                            <div className="flex items-center justify-between pt-2 border-t border-emerald-200/60" onClick={(e) => e.stopPropagation()}>
                              {(anno.type === "text" || anno.type === "shape" || anno.type === "draw") && (
                                <div className="flex items-center gap-1">
                                  <span className="text-[10px] font-bold text-slate-500">Color:</span>
                                  {["#2563eb", "#dc2626", "#059669", "#7c3aed", "#d97706", "#1e293b"].map((c) => (
                                    <button
                                      key={c}
                                      onClick={() => handleColorChange(c)}
                                      className={`w-3.5 h-3.5 rounded-full border border-slate-300 ${
                                        anno.color === c ? "ring-2 ring-emerald-500 scale-110" : ""
                                      }`}
                                      style={{ backgroundColor: c }}
                                    />
                                  ))}
                                </div>
                              )}

                              {(anno.type === "shape" || anno.type === "image") && (
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => handleScaleShape(1.2)}
                                    className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[10px] font-bold text-slate-700 hover:bg-slate-100"
                                  >
                                    +
                                  </button>
                                  <button
                                    onClick={() => handleScaleShape(0.8)}
                                    className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[10px] font-bold text-slate-700 hover:bg-slate-100"
                                  >
                                    -
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Extract PDF Pages Modal */}
      {showExtractModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 max-w-xl w-full shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span>✂️</span> Select Native Vector PDF Pages to Extract
              </h3>
              <button
                onClick={() => setShowExtractModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕ Close
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Check specific pages to extract. Pages are exported as 100% native vector PDF pages with real selectable text, original fonts, and ultra-crisp resolution.
            </p>

            {/* Selection Quick Buttons */}
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <button
                onClick={() =>
                  setSelectedExtractPages(Array.from({ length: numPages }, (_, i) => i + 1))
                }
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 font-bold rounded-lg text-slate-700"
              >
                Select All ({numPages})
              </button>
              <button
                onClick={() => setSelectedExtractPages([])}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 font-bold rounded-lg text-slate-700"
              >
                Deselect All
              </button>
              <button
                onClick={() => setSelectedExtractPages([currentPage])}
                className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 font-bold rounded-lg text-emerald-700 border border-emerald-200"
              >
                Select Only Current Page ({currentPage})
              </button>
            </div>

            {/* Pages Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-h-64 overflow-y-auto p-1 border border-slate-200 rounded-2xl bg-slate-50">
              {Array.from({ length: numPages }, (_, i) => i + 1).map((pageNum) => {
                const isSelected = selectedExtractPages.includes(pageNum);
                return (
                  <button
                    key={pageNum}
                    onClick={() => togglePageExtractSelection(pageNum)}
                    className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all ${
                      isSelected
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20"
                        : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <span className="text-base">{isSelected ? "☑️" : "⬜"}</span>
                    <span>Page {pageNum}</span>
                  </button>
                );
              })}
            </div>

            {/* Footer Extract Download Action */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="text-xs text-slate-500 font-medium">
                Selected: <strong className="text-indigo-600">{selectedExtractPages.length}</strong> / {numPages} pages
              </span>

              <button
                onClick={handleNativeExtractPages}
                disabled={isExporting || selectedExtractPages.length === 0}
                className="px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/20 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <span>⚡</span> {isExporting ? "Extracting..." : "Download Native Vector PDF"}
              </button>
            </div>
          </div>
        </div>
      )}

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

      {/* Footer Privacy Note */}
      <footer className="border-t border-slate-200 bg-white py-6 mt-12 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <p>© 2026 easy2convert.xyz - 100% Client-Side Private PDF Editing & Native Extraction Engine.</p>
          <div className="flex items-center gap-4">
            <a href="/privacy-policy" className="hover:text-emerald-600 transition-colors">Privacy Policy</a>
            <a href="/contact" className="hover:text-emerald-600 transition-colors">Contact Us</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
