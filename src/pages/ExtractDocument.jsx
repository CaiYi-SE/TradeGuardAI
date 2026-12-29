import React, { useState, useMemo, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  FileText,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Printer,
  Download,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  ScanText,
  Loader2,
} from "lucide-react";

const toFieldList = (data) => {
  if (Array.isArray(data)) {
    return data.map((item, index) => ({
      id: `${Date.now()}-${index}`,
      fieldName: String(item.fieldName ?? ""),
      fieldValue: String(item.fieldValue ?? ""),
      bbox: item.bbox || null,
    }));
  }
  if (data && typeof data === "object") {
    return Object.entries(data).map(([fieldName, fieldValue], index) => ({
      id: `${Date.now()}-${index}`,
      fieldName: String(fieldName ?? ""),
      fieldValue: String(fieldValue ?? ""),
      bbox: null,
    }));
  }
  return [];
};

const toFieldMap = (list) => {
  const result = {};
  (Array.isArray(list) ? list : []).forEach((item) => {
    const key = String(item.fieldName ?? "").trim();
    if (key) {
      result[key] = String(item.fieldValue ?? "").trim();
    }
  });
  return result;
};

const readErrorMessage = async (res, fallback) => {
  const text = await res.text().catch(() => "");
  if (!text) return `${fallback} (HTTP ${res.status})`;
  try {
    const json = JSON.parse(text);
    const detail = json.message || json.detail || json.error;
    return detail
      ? `${detail} (HTTP ${res.status})`
      : `${fallback} (HTTP ${res.status})`;
  } catch {
    return `${fallback} (HTTP ${res.status})`;
  }
};

function ExtractDocument() {
  const location = useLocation();
  const navigate = useNavigate();

  const storedUser = localStorage.getItem("user");
  const currentUser = storedUser ? JSON.parse(storedUser) : null;
  const isManager =
    currentUser?.role === "Manager" || currentUser?.role === "CCM";
  const workspaceLabel = isManager ? "CCM WORKSPACE" : "CDE WORKSPACE";

  const shipment = location.state?.shipment || null;
  const doc = location.state?.document || null;

  const shipmentId = shipment?.shipmentId || "";
  const documentId = doc?.documentId || "";
  const fileName = doc?.fileName || "No document selected";
  const fileFormat = (
    doc?.fileFormat ||
    fileName.split(".").pop() ||
    "PDF"
  ).toUpperCase();
  const filePath = doc?.filePath || "";

  // Document viewer state
  const [zoom, setZoom] = useState(100);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [activeFieldId, setActiveFieldId] = useState(null);

  // Refs for click-document-to-edit and StrictMode-safe single auto-extraction
  const fieldInputRefs = useRef({});
  const autoAttemptedKeyRef = useRef("");
  const inFlightOcrRef = useRef(null);

  // Dynamic extracted fields state
  const [originalMap, setOriginalMap] = useState({});
  const [fields, setFields] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  const applyFieldList = (data, resetPage = false) => {
    const list = toFieldList(data);
    setFields(list);
    setOriginalMap(toFieldMap(list));

    const maxPage = list.reduce(
      (max, f) => Math.max(max, f.bbox?.page || 1),
      1
    );
    setTotalPages(Math.max(maxPage, 1));
    if (resetPage) setCurrentPage(1);
    return list;
  };

  // Load saved fields from MySQL; automatically run OCR once if none exist yet
  useEffect(() => {
    if (!shipmentId || !documentId) return;

    let cancelled = false;
    const docKey = `${shipmentId}::${documentId}`;

    const loadAndAutoExtract = async () => {
      try {
        setLoadingData(true);
        setExtracting(false);
        setErrorMsg("");

        const getRes = await fetch(
          `http://localhost:8080/api/shipments/${shipmentId}/documents/${documentId}/extract`
        );

        if (!getRes.ok) {
          const msg = await readErrorMessage(
            getRes,
            "Failed to load extracted data from server."
          );
          if (!cancelled) setErrorMsg(msg);
          return;
        }

        const savedData = await getRes.json();
        if (cancelled) return;

        const list = applyFieldList(savedData);
        setLoadingData(false);

        if (list.length > 0) return;

        // Reuse any in-flight OCR request (prevents duplicate calls in React StrictMode)
        let ocrPromise = null;
        if (inFlightOcrRef.current?.key === docKey) {
          ocrPromise = inFlightOcrRef.current.promise;
        } else if (autoAttemptedKeyRef.current !== docKey) {
          autoAttemptedKeyRef.current = docKey;
          const promise = (async () => {
            const ocrRes = await fetch(
              `http://localhost:8080/api/shipments/${shipmentId}/documents/${documentId}/extract/run`,
              { method: "POST" }
            );
            if (!ocrRes.ok) {
              throw new Error(
                await readErrorMessage(
                  ocrRes,
                  "Automatic OCR extraction failed."
                )
              );
            }
            return await ocrRes.json();
          })();

          inFlightOcrRef.current = { key: docKey, promise };
          promise
            .finally(() => {
              if (inFlightOcrRef.current?.promise === promise) {
                inFlightOcrRef.current = null;
              }
            })
            .catch(() => {});
          ocrPromise = promise;
        }

        if (ocrPromise) {
          setExtracting(true);
          const ocrData = await ocrPromise;
          if (cancelled) return;

          applyFieldList(ocrData, true);
          setSavedNotice(true);
          setTimeout(() => setSavedNotice(false), 3000);
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof TypeError) {
          setErrorMsg(
            "Cannot reach Spring Boot (http://localhost:8080). Make sure XAMPP (MySQL), Spring Boot, and FastAPI are running."
          );
        } else {
          setErrorMsg(
            err.message || "Could not load extracted data from server."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingData(false);
          setExtracting(false);
        }
      }
    };

    loadAndAutoExtract();

    return () => {
      cancelled = true;
    };
  }, [shipmentId, documentId]);

  const hasUnsavedChanges = useMemo(() => {
    const currentMap = toFieldMap(fields);
    const origKeys = Object.keys(originalMap);
    const currKeys = Object.keys(currentMap);
    if (origKeys.length !== currKeys.length) return true;
    return currKeys.some(
      (k) =>
        String(currentMap[k] ?? "").trim() !==
        String(originalMap[k] ?? "").trim()
    );
  }, [fields, originalMap]);

  const handleFieldValueChange = (id, value) => {
    setFields((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, fieldValue: value } : item
      )
    );
    if (savedNotice) setSavedNotice(false);
  };

  const handleFocusField = (item) => {
    setActiveFieldId(item.id);
    if (item.bbox?.page && item.bbox.page !== currentPage) {
      setCurrentPage(item.bbox.page);
    }
  };

  const handleSelectFieldFromDoc = (item) => {
    setActiveFieldId(item.id);
    const inputEl = fieldInputRefs.current[item.id];
    if (inputEl) {
      inputEl.scrollIntoView({ behavior: "smooth", block: "center" });
      inputEl.focus();
      inputEl.select();
    }
  };

  const handleSaveChanges = async () => {
    if (!shipmentId || !documentId) {
      setErrorMsg("Missing shipment or document information.");
      return;
    }

    const payload = fields
      .filter((f) => String(f.fieldName ?? "").trim())
      .map(({ fieldName, fieldValue, bbox }) => ({
        fieldName: String(fieldName ?? "").trim(),
        fieldValue: String(fieldValue ?? "").trim(),
        bbox: bbox || null,
      }));

    try {
      setSaving(true);
      setErrorMsg("");
      const res = await fetch(
        `http://localhost:8080/api/shipments/${shipmentId}/documents/${documentId}/extract`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      if (!res.ok) {
        const msg = await readErrorMessage(res, "Failed to save changes.");
        setErrorMsg(msg);
        return;
      }

      const data = await res.json();
      applyFieldList(data);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      setErrorMsg(
        "Cannot connect to server. Please make sure Spring Boot is running."
      );
    } finally {
      setSaving(false);
    }
  };

  const getEditedOverlays = () =>
    fields
      .filter((f) => {
        if (!f.bbox) return false;
        const curr = String(f.fieldValue ?? "").trim();
        const orig = String(originalMap[f.fieldName] ?? "").trim();
        return curr !== orig;
      })
      .map((f) => ({
        fieldValue: String(f.fieldValue ?? "").trim(),
        bbox: f.bbox,
      }));

  const fetchEditedPdfBlob = async () => {
    const res = await fetch("http://localhost:8000/export-pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fileUrl: filePath,
        overlays: getEditedOverlays(),
      }),
    });
    if (!res.ok) {
      throw new Error(
        await readErrorMessage(res, "Failed to generate edited PDF.")
      );
    }
    return await res.blob();
  };

  const handleDownloadPdf = async () => {
    if (!filePath) return;
    try {
      setExporting(true);
      setErrorMsg("");
      const blob = await fetchEditedPdfBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const baseName = fileName.replace(/\.[^/.]+$/, "");
      a.download = `${baseName}_edited.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrorMsg(
        err.message ||
          "Could not download edited PDF. Make sure FastAPI (localhost:8000) is running."
      );
    } finally {
      setExporting(false);
    }
  };

  const handlePrint = async () => {
    if (!filePath) return;
    try {
      setExporting(true);
      setErrorMsg("");
      const blob = await fetchEditedPdfBlob();
      const url = URL.createObjectURL(blob);
      const printWin = window.open(url, "_blank");
      if (printWin) {
        printWin.addEventListener("load", () => {
          printWin.focus();
          printWin.print();
        });
      }
    } catch (err) {
      setErrorMsg(
        err.message ||
          "Could not prepare document for printing. Make sure FastAPI (localhost:8000) is running."
      );
    } finally {
      setExporting(false);
    }
  };

  const renderBadge = (item) => {
    const val = String(item.fieldValue ?? "").trim();
    const origVal = originalMap[item.fieldName];
    if (!val) {
      return (
        <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FEF3E2] text-[#B45309] border border-[#FDE6C4]">
          Missing
        </span>
      );
    }
    if (origVal === undefined || val !== String(origVal ?? "").trim()) {
      return (
        <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E3F3EA] text-[#1D5E3A] border border-[#C6E7D4]">
          Edited
        </span>
      );
    }
    return null;
  };

  const activeField = fields.find((f) => f.id === activeFieldId);
  const activeBbox =
    activeField?.bbox && activeField.bbox.page === currentPage
      ? activeField.bbox
      : null;

  const pageHitboxes = fields.filter(
    (f) => f.bbox && f.bbox.page === currentPage
  );

  const pageOverlays = fields.filter((f) => {
    if (!f.bbox || f.bbox.page !== currentPage) return false;
    const curr = String(f.fieldValue ?? "").trim();
    const orig = String(originalMap[f.fieldName] ?? "").trim();
    return curr !== orig;
  });

  const previewUrl = filePath
    ? `http://localhost:8000/preview-page?fileUrl=${encodeURIComponent(
        filePath
      )}&page=${currentPage}`
    : "";

  return (
    <div className="w-full pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#2F6A4F] uppercase flex items-center gap-1.5 mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#2F6A4F]" />
            {workspaceLabel}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#111827] tracking-tight">
            Extract Document Information
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Shipment {shipmentId || "-"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/shipments")}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-[#1D3B2D] hover:text-white hover:border-[#1D3B2D] rounded-lg transition cursor-pointer self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Shipments</span>
        </button>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-5">
        {/* ================= LEFT: Original Document Viewer ================= */}
        <div className="lg:col-span-5 bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#1D3B2D]" />
              <h2 className="text-sm font-bold text-[#111827]">
                Original Document
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-[#1D3B2D] bg-[#E3EFE8] px-2.5 py-0.5 rounded-full">
              {fileFormat}
            </span>
          </div>

          <div className="px-4 py-2.5 border-b border-gray-100 flex items-center justify-between gap-2 bg-white">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(50, z - 25))}
                className="w-7 h-7 inline-flex items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50 transition cursor-pointer"
                title="Zoom out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-medium text-gray-700 w-10 text-center">
                {zoom}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(200, z + 25))}
                className="w-7 h-7 inline-flex items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50 transition cursor-pointer"
                title="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="w-7 h-7 inline-flex items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 transition cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs text-gray-600 px-1 whitespace-nowrap">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                className="w-7 h-7 inline-flex items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 transition cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 bg-[#F1F5F3] p-4 overflow-auto min-h-[460px] flex items-start justify-center">
            {previewUrl ? (
              <div
                className="relative inline-block transition-transform origin-top bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden"
                style={{ transform: `scale(${zoom / 100})` }}
              >
                <img
                  src={previewUrl}
                  alt={fileName}
                  className="block max-w-full h-auto select-none"
                />

                {/* Clickable hitboxes to jump straight to any field */}
                {pageHitboxes.map((item) => (
                  <button
                    key={`hitbox-${item.id}`}
                    type="button"
                    title={`${item.fieldName}: ${item.fieldValue || "(Missing)"}`}
                    onClick={() => handleSelectFieldFromDoc(item)}
                    className="absolute cursor-pointer rounded-sm border border-transparent hover:bg-emerald-400/25 hover:border-[#2F6A4F] transition-colors"
                    style={{
                      left: `${item.bbox.x}%`,
                      top: `${item.bbox.y}%`,
                      width: `${item.bbox.w}%`,
                      height: `${item.bbox.h}%`,
                    }}
                  />
                ))}

                {/* Live text overlays for edited fields */}
                {pageOverlays.map((item) => (
                  <div
                    key={`overlay-${item.id}`}
                    className="absolute pointer-events-none bg-white text-[#111827] font-medium flex items-center px-0.5 overflow-hidden whitespace-nowrap leading-none border border-[#2F6A4F]/40"
                    style={{
                      left: `${item.bbox.x}%`,
                      top: `${item.bbox.y}%`,
                      minWidth: `${item.bbox.w}%`,
                      height: `${item.bbox.h}%`,
                      fontSize: "10px",
                    }}
                  >
                    {item.fieldValue}
                  </div>
                ))}

                {/* Active field highlight box */}
                {activeBbox && (
                  <div
                    className="absolute pointer-events-none bg-yellow-300/35 border-2 border-amber-500 rounded-sm shadow-sm transition-all duration-150"
                    style={{
                      left: `${activeBbox.x}%`,
                      top: `${activeBbox.y}%`,
                      width: `${activeBbox.w}%`,
                      height: `${activeBbox.h}%`,
                    }}
                  />
                )}
              </div>
            ) : (
              <div className="w-full h-[460px] bg-white rounded-lg border border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-400 text-xs gap-2">
                <FileText className="w-8 h-8 text-gray-300" />
                <span>Document preview will appear here.</span>
              </div>
            )}
          </div>

          <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between text-xs bg-white">
            <span className="font-semibold text-[#111827] truncate pr-2">
              {fileName}
            </span>
            <span className="text-gray-400 whitespace-nowrap">
              {fileFormat} • {totalPages} {totalPages === 1 ? "page" : "pages"}
            </span>
          </div>
        </div>

        {/* ================= RIGHT: Dynamic Extracted Information Form ================= */}
        <div className="lg:col-span-7 bg-white border border-gray-200 rounded-2xl shadow-sm p-6 flex flex-col">
          <div className="pb-4 border-b border-gray-100 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#111827]">
                Extracted Information
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Fields are extracted automatically. Click any field or spot on
                the document to edit it.
              </p>
            </div>

            {extracting}
          </div>

          {!shipmentId || !documentId ? (
            <div className="py-16 text-center border border-dashed border-gray-200 rounded-xl bg-gray-50/50">
              <FileText className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-gray-700">
                No document selected
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Go back to Shipments, check a document, and click{" "}
                <span className="font-semibold">Edit Document</span>.
              </p>
            </div>
          ) : loadingData ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs text-gray-400">
              <Loader2 className="w-5 h-5 animate-spin text-[#2F6A4F]" />
              <span>Loading extracted document information...</span>
            </div>
          ) : extracting ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 border border-dashed border-[#C6E7D4] rounded-xl bg-[#F8FBF9]">
              <Loader2 className="w-6 h-6 animate-spin text-[#2F6A4F]" />
              <p className="text-sm font-semibold text-[#1D3B2D]">
                Extracting fields automatically...
              </p>
              <p className="text-xs text-gray-500">
                Reading document layout with PaddleOCR and Gemini.
              </p>
            </div>
          ) : fields.length === 0 ? (
            <div className="py-16 text-center border border-dashed border-gray-200 rounded-xl bg-gray-50/50">
              <ScanText className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-gray-700">
                {errorMsg
                  ? "Extraction could not complete"
                  : "No readable fields detected"}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {errorMsg
                  ? "Resolve the issue shown below and refresh the page to extract automatically."
                  : "This document did not return any readable text fields."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[540px] overflow-y-auto pr-1">
              {fields.map((item) => {
                const isLongValue = String(item.fieldValue ?? "").length > 60;
                const isEmpty = !String(item.fieldValue ?? "").trim();
                const isActive = activeFieldId === item.id;

                return (
                  <div
                    key={item.id}
                    onClick={() => handleFocusField(item)}
                    className={`p-3.5 rounded-xl border transition ${
                      isLongValue ? "sm:col-span-2" : ""
                    } ${
                      isActive
                        ? "border-[#1D3B2D] ring-1 ring-[#1D3B2D]/20 bg-[#F8FBF9]"
                        : isEmpty
                        ? "border-[#E6B87A] bg-[#FFFDF9]"
                        : "border-gray-200 bg-white"
                    }`}
                  >
                    <div className="flex items-center mb-2">
                      <span className="text-xs font-bold text-[#111827]">
                        {item.fieldName}
                      </span>
                      {renderBadge(item)}
                    </div>

                    {isLongValue ? (
                      <textarea
                        ref={(el) => (fieldInputRefs.current[item.id] = el)}
                        rows={3}
                        value={item.fieldValue}
                        onFocus={() => handleFocusField(item)}
                        onChange={(e) =>
                          handleFieldValueChange(item.id, e.target.value)
                        }
                        placeholder="Missing value — click to enter"
                        className="w-full px-3 py-2 text-sm text-[#111827] bg-gray-50/60 border border-gray-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D3B2D]"
                      />
                    ) : (
                      <input
                        ref={(el) => (fieldInputRefs.current[item.id] = el)}
                        type="text"
                        value={item.fieldValue}
                        onFocus={() => handleFocusField(item)}
                        onChange={(e) =>
                          handleFieldValueChange(item.id, e.target.value)
                        }
                        placeholder="Missing value — click to enter"
                        className="w-full px-3 py-2 text-sm text-[#111827] bg-gray-50/60 border border-gray-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D3B2D]"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div className="mb-4 p-3 text-xs text-[#B4534B] bg-red-50 border border-red-200 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ================= Bottom Action Bar ================= */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          {savedNotice ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-[#1D5E3A] shrink-0" />
              <div>
                <p className="text-xs font-bold text-[#1D5E3A]">
                  Changes saved
                </p>
                <p className="text-xs text-gray-500">
                  Your extracted document details have been updated.
                </p>
              </div>
            </>
          ) : hasUnsavedChanges ? (
            <>
              <span className="w-2 h-2 rounded-full bg-[#B45309] shrink-0" />
              <div>
                <p className="text-xs font-bold text-[#B45309]">
                  Unsaved changes
                </p>
                <p className="text-xs text-gray-500">
                  Save to keep your edits, or download/print the overlaid PDF.
                </p>
              </div>
            </>
          ) : (
            <>
              <span className="w-2 h-2 rounded-full bg-[#2F6A4F] shrink-0" />
              <div>
                <p className="text-xs font-bold text-[#111827]">
                  All changes saved
                </p>
                <p className="text-xs text-gray-500">
                  {fields.length} {fields.length === 1 ? "field" : "fields"}{" "}
                  extracted. Review and edit any field above if needed.
                </p>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          <button
            type="button"
            disabled={exporting || loadingData || extracting || !filePath}
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-[#1D3B2D] hover:text-white hover:border-[#1D3B2D] disabled:opacity-50 rounded-lg transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exporting ? "Preparing..." : "Download PDF"}</span>
          </button>
          <button
            type="button"
            disabled={exporting || loadingData || extracting || !filePath}
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-[#1D3B2D] hover:text-white hover:border-[#1D3B2D] disabled:opacity-50 rounded-lg transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
          <button
            type="button"
            disabled={saving || loadingData || extracting}
            onClick={handleSaveChanges}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#1D3B2D] hover:bg-[#162E23] disabled:opacity-60 rounded-lg transition cursor-pointer"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ExtractDocument;