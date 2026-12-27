import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CloudUpload,
  Upload,
  Trash2,
  AlertCircle,
  Info,
  X,
} from "lucide-react";

const ALLOWED_EXTENSIONS = ["pdf", "png", "jpg", "jpeg"];

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileExtension(filename) {
  return filename.split(".").pop().toLowerCase();
}

function formatTodayDate() {
  return new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function CreateShipment() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const storedUser = localStorage.getItem("user");
  const currentUser = storedUser ? JSON.parse(storedUser) : null;

  const [shipmentType, setShipmentType] = useState("K1");
  const [nextId, setNextId] = useState("K1-2612-0001");
  const [shipmentReference, setShipmentReference] = useState("");
  const [shipmentDescription, setShipmentDescription] = useState("");
  const [files, setFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Re-fetch next Shipment ID whenever K1 / K2 changes
  useEffect(() => {
    fetch(`http://localhost:8080/api/shipments/next-id?type=${shipmentType}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.nextId) setNextId(data.nextId);
      })
      .catch(() => {});
  }, [shipmentType]);

  const addFiles = (fileList) => {
    const incoming = Array.from(fileList);
    const valid = [];
    let hasInvalid = false;

    incoming.forEach((file) => {
      const ext = getFileExtension(file.name);
      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        hasInvalid = true;
      } else {
        valid.push({
          id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
          file,
          name: file.name,
          size: formatFileSize(file.size),
          ext: ext.toUpperCase(),
        });
      }
    });

    if (hasInvalid) {
      setErrors((prev) => ({
        ...prev,
        files: "Only PDF, PNG, JPG, and JPEG files are supported.",
      }));
    } else {
      setErrors((prev) => ({ ...prev, files: "" }));
    }

    if (valid.length > 0) {
      setFiles((prev) => [...prev, ...valid]);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      addFiles(e.dataTransfer.files);
    }
  };

  const handleRemoveFile = (id) => {
    setFiles((prev) => prev.filter((item) => item.id !== id));
  };

  // Step 1: Validate inputs, then open confirmation modal
  const handleCreateClick = (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!shipmentReference.trim()) {
      newErrors.shipmentReference = "Shipment reference is required.";
    }
    if (shipmentDescription.trim().length > 300) {
      newErrors.shipmentDescription = "Maximum 300 characters allowed.";
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setShowConfirmModal(true);
  };

  // Step 2: Actually submit to backend after clicking Confirm
  const handleConfirmCreate = async () => {
    setShowConfirmModal(false);
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("userId", currentUser?.userId);
      formData.append("shipmentType", shipmentType);
      formData.append("shipmentReference", shipmentReference.trim());
      if (shipmentDescription.trim()) {
        formData.append("shipmentDescription", shipmentDescription.trim());
      }
      files.forEach((item) => {
        formData.append("files", item.file);
      });

      const response = await fetch(
        "http://localhost:8080/api/shipments/with-documents",
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setErrors({
          server: data.message || "Failed to create shipment and upload files.",
        });
        return;
      }

      navigate("/shipments");
    } catch (err) {
      setErrors({
        server:
          "Cannot connect to server. Please make sure Spring Boot is running.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleCreateClick} noValidate className="w-full">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#2F6A4F] uppercase flex items-center gap-1.5 mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#2F6A4F]" />
            Shipments
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#111827] tracking-tight">
            Create Shipment
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Upload trade documents to create a new shipment.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/shipments")}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition cursor-pointer self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Shipments</span>
        </button>
      </div>

      {/* ================= CARD 1: Shipment Information ================= */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 mb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-gray-100 mb-4">
          <h2 className="text-sm font-bold text-[#111827]">
            Shipment Information
          </h2>

          {/* Dedicated K1 / K2 Segmented Toggle */}
          <div className="inline-flex items-center p-1 bg-gray-100 rounded-lg self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setShipmentType("K1")}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition cursor-pointer ${
                shipmentType === "K1"
                  ? "bg-[#1D3B2D] text-white shadow-sm"
                  : "text-gray-600 hover:text-[#111827]"
              }`}
            >
              K1 — Import
            </button>
            <button
              type="button"
              onClick={() => setShipmentType("K2")}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition cursor-pointer ${
                shipmentType === "K2"
                  ? "bg-[#1D3B2D] text-white shadow-sm"
                  : "text-gray-600 hover:text-[#111827]"
              }`}
            >
              K2 — Export
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-5 items-start">
          {/* Shipment Id (Auto-generated Preview) */}
          <div className="lg:col-span-2">
            <p className="text-xs text-gray-500 mb-1.5">Shipment Id</p>
            <p className="text-sm font-bold text-[#1D3B2D] py-2 whitespace-nowrap">
              {nextId}
            </p>
          </div>

          {/* Creation Date (Auto) */}
          <div className="lg:col-span-2">
            <p className="text-xs text-gray-500 mb-1.5">Creation Date</p>
            <p className="text-sm font-bold text-[#111827] py-2">
              {formatTodayDate()}
            </p>
          </div>

          {/* Shipment Reference (REQUIRED) */}
          <div className="lg:col-span-3">
            <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
              <label
                htmlFor="shipmentReference"
                className="text-xs font-medium text-gray-600"
              >
                Shipment Reference <span className="text-[#B4534B]">*</span>
              </label>
              {errors.shipmentReference && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B4534B]">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  {errors.shipmentReference}
                </span>
              )}
            </div>
            <input
              id="shipmentReference"
              type="text"
              value={shipmentReference}
              onChange={(e) => {
                setShipmentReference(e.target.value);
                if (errors.shipmentReference) {
                  setErrors((prev) => ({ ...prev, shipmentReference: "" }));
                }
              }}
              placeholder="Enter shipment reference"
              className="w-full px-3.5 py-2 text-sm text-[#111827] placeholder-[#9CA3AF] bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D3B2D] transition"
            />
          </div>

          {/* Shipment Description (OPTIONAL, max 300 chars) */}
          <div className="lg:col-span-5">
            <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
              <label
                htmlFor="shipmentDescription"
                className="text-xs font-medium text-gray-600"
              >
                Shipment Description{" "}
                <span className="text-gray-400 font-normal">(Optional)</span>
              </label>
              {errors.shipmentDescription && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B4534B]">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  {errors.shipmentDescription}
                </span>
              )}
            </div>
            <input
              id="shipmentDescription"
              type="text"
              maxLength={300}
              value={shipmentDescription}
              onChange={(e) => {
                setShipmentDescription(e.target.value);
                if (errors.shipmentDescription) {
                  setErrors((prev) => ({ ...prev, shipmentDescription: "" }));
                }
              }}
              placeholder="Enter shipment description"
              className="w-full px-3.5 py-2 text-sm text-[#111827] placeholder-[#9CA3AF] bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D3B2D] transition"
            />
          </div>
        </div>
      </div>

      {/* ================= CARD 2: Upload Trade Documents ================= */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 mb-5">
        <h2 className="text-sm font-bold text-[#111827] pb-3.5 border-b border-gray-100 mb-4">
          Upload Trade Documents
        </h2>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center py-10 px-4 border-2 border-dashed rounded-xl transition ${
            isDragging
              ? "border-[#1D3B2D] bg-[#EFF6F2]"
              : "border-gray-200 bg-[#FAFBF9]"
          }`}
        >
          <CloudUpload className="w-8 h-8 text-[#1D3B2D] mb-2.5" />
          <p className="text-sm font-bold text-[#111827]">
            Drag and drop your trade documents here.
          </p>
          <p className="text-xs text-gray-500 mt-1 mb-4">
            Upload multiple files at once.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg"
            onChange={(e) => {
              if (e.target.files?.length) addFiles(e.target.files);
              e.target.value = "";
            }}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Browse Files</span>
          </button>

          <p className="text-[11px] text-gray-400 mt-3">
            Supported formats: PDF, PNG, JPG and JPEG
          </p>

          {errors.files && (
            <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#B4534B]">
              <AlertCircle className="w-3.5 h-3.5" />
              {errors.files}
            </p>
          )}
        </div>
      </div>

      {/* ================= CARD 3: Uploaded Documents ================= */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 mb-5">
        <div className="flex items-center justify-between pb-3.5 border-b border-gray-100 mb-4">
          <h2 className="text-sm font-bold text-[#111827]">
            Uploaded Documents
          </h2>
          <span className="text-xs font-semibold text-[#1D3B2D] bg-[#E3EFE8] px-3 py-1 rounded-full">
            {files.length} uploaded
          </span>
        </div>

        {files.length === 0 ? (
          <p className="text-xs text-gray-400 py-6 text-center">
            No documents selected yet.
          </p>
        ) : (
          <div className="divide-y divide-gray-100">
            {files.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 py-3.5"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#EFF6F2] border border-[#D4E7DC] flex items-center justify-center text-[11px] font-bold text-[#1D3B2D] shrink-0">
                    {item.ext}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#111827] truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-gray-400">{item.size}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-xs font-semibold text-[#1D5E3A] bg-[#E3F3EA] px-3 py-1 rounded-full">
                    Uploaded
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFile(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="p-2 text-gray-400 hover:text-[#B4534B] hover:bg-red-50 border border-gray-200 rounded-lg transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {errors.server && (
        <div className="mb-4 p-3 text-xs text-[#B4534B] bg-red-50 border border-red-200 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errors.server}</span>
        </div>
      )}

      {/* Footer Action Buttons */}
      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => navigate("/shipments")}
          className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1D3B2D] hover:bg-[#162E23] disabled:opacity-60 rounded-lg transition cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>{submitting ? "Creating..." : "Create Shipment"}</span>
        </button>
      </div>

      {/* ================= Review Shipment Information Confirmation Modal ================= */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 px-4">
          <div className="w-full max-w-lg bg-white border border-gray-200 rounded-2xl shadow-xl p-6">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 mb-2.5">
              <div className="flex items-center gap-2.5">
                <Info className="w-5 h-5 text-[#111827] shrink-0" />
                <h2 className="text-base font-bold text-[#111827]">
                  Review Shipment Information
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="text-gray-400 hover:text-gray-600 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Subtitle */}
            <p className="text-sm text-gray-600 leading-relaxed mb-5 pl-7">
              Please review all shipment information below carefully to ensure
              that the details are accurate and complete before confirming.
            </p>

            {/* Shipment Information Section */}
            <div className="pl-7 mb-4">
              <h3 className="text-sm font-bold text-[#111827] mb-1">
                Shipment Information
              </h3>
              <p className="text-sm text-gray-700 break-words">
                Shipment Reference: {shipmentReference || "-"}
              </p>
              <p className="text-sm text-gray-700 break-all whitespace-pre-wrap">
                Shipment Description: {shipmentDescription || "-"}
              </p>
            </div>

            {/* Trade Document Section */}
            <div className="pl-7 mb-6">
              <h3 className="text-sm font-bold text-[#111827] mb-1">
                Trade Document
              </h3>
              <p className="text-sm text-gray-700">
                Total: {files.length}{" "}
                {files.length === 1 ? "Document" : "Documents"}
              </p>
              <p className="text-sm text-gray-700 mt-0.5">
                Uploaded Documents:
              </p>
              {files.length === 0 ? (
                <p className="text-sm text-gray-400 mt-0.5">
                  No documents uploaded.
                </p>
              ) : (
                <ol className="list-decimal list-inside text-sm text-gray-700 mt-0.5 space-y-0.5 max-h-36 overflow-y-auto">
                  {files.map((item, idx) => (
                    <li key={item.id || idx} className="truncate">
                      {item.name}
                    </li>
                  ))}
                </ol>
              )}
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1D3B2D] hover:bg-[#162E23] rounded-lg transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmCreate}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1D3B2D] hover:bg-[#162E23] disabled:opacity-60 rounded-lg transition cursor-pointer"
              >
                {submitting ? "Creating..." : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}

export default CreateShipment;