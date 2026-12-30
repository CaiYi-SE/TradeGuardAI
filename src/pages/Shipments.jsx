import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  FileText,
  Upload,
  CloudUpload,
  RefreshCw,
  Ban,
  Pencil,
  Sparkles,
  X,
  Trash2,
  AlertCircle,
  ExternalLink,
} from "lucide-react";

// Define the supported file formats for document uploads.
const ALLOWED_EXTENSIONS = ["pdf", "png", "jpg", "jpeg"];

// Convert file size from bytes into a human-readable format.
function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Extract the file extension and convert it to lowercase for validation.
function getFileExtension(filename) {
  return filename.split(".").pop().toLowerCase();
}

function Shipments() {
  // Initialize navigation and DOM references for page interactions.
  const navigate = useNavigate();
  const detailRef = useRef(null);
  const uploadInputRef = useRef(null);

  // Retrieve the currently logged-in user's information from local storage.
  const storedUser = localStorage.getItem("user");
  const currentUser = storedUser ? JSON.parse(storedUser) : null;

  // Shipment data and loading states
  const [shipments, setShipments] = useState([]);
  const [selectedShipment, setSelectedShipment] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Edit Shipment Modal states
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingShipment, setEditingShipment] = useState(null);
  const [editReference, setEditReference] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editError, setEditError] = useState("");
  const [editing, setEditing] = useState(false);

  // Documents for selected shipment
  const [documents, setDocuments] = useState([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [selectedDocIds, setSelectedDocIds] = useState([]);
  const [actionMessage, setActionMessage] = useState("");

  // Remove Documents Confirmation Modal
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [removing, setRemoving] = useState(false);

  // Upload Documents Modal (same UX as CreateShipment.jsx)
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadMode, setUploadMode] = useState("upload");
  const [stagedFiles, setStagedFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);

  const isManager =
    currentUser?.role === "Manager" || currentUser?.role === "CCM";
  const workspaceLabel = isManager ? "CCM WORKSPACE" : "CDE WORKSPACE";

  // Retrieve all shipment records from the Spring Boot backend.
  const fetchShipments = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await fetch("http://localhost:8080/api/shipments");

      // Check whether the server returned a successful HTTP response.
      if (!response.ok) throw new Error("Failed to fetch shipments.");
      const data = await response.json();
      setShipments(data);

      // Automatically select the first shipment when no shipment is selected.
      if (data.length > 0 && !selectedShipment) {
        setSelectedShipment(data[0]);
      }
    } catch (err) {
      setError(
        "Cannot connect to server. Please make sure Spring Boot is running."
      );
    } finally {
      setLoading(false);
    }
  };

  // Retrieve all documents associated with the selected shipment.
  const fetchDocuments = async (shipmentId) => {
    if (!shipmentId) return;
    try {
      setDocsLoading(true);
      setActionMessage("");
      const response = await fetch(
        `http://localhost:8080/api/shipments/${shipmentId}/documents`
      );
      if (!response.ok) {
        setDocuments([]);
        return;
      }
      const data = await response.json();
      setDocuments(data);
    } catch (err) {
      setDocuments([]);
    } finally {
      setDocsLoading(false);
    }
  };

  // Fetch shipment records when the component is first mounted.
  useEffect(() => {
    fetchShipments();
  }, []);

  // Fetch documents whenever the selected shipment changes.
  useEffect(() => {
    if (selectedShipment?.shipmentId) {
      setSelectedDocIds([]);
      fetchDocuments(selectedShipment.shipmentId);
    }
  }, [selectedShipment?.shipmentId]);

  // Select the shipment and smoothly scroll to its document details.
  const handleOpenShipment = (shipment) => {
    setSelectedShipment(shipment);
    setActionMessage("");
    setTimeout(() => {
      detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  // ================= Edit Shipment Modal Handlers =================
  // Open the Edit Shipment modal pre-filled with the selected shipment's details.
  const openEditModal = (shipment) => {
    setEditingShipment(shipment);
    setEditReference(shipment.shipmentReference || "");
    setEditDescription(shipment.shipmentDescription || "");
    setEditError("");
    setShowEditModal(true);
  };

  // Reset and close the Edit Shipment modal.
  const closeEditModal = () => {
    setShowEditModal(false);
    setEditingShipment(null);
    setEditReference("");
    setEditDescription("");
    setEditError("");
  };

  // Validate and send the updated shipment details to the backend.
  const handleEditShipmentSubmit = async (e) => {
    e.preventDefault();
    if (!editingShipment?.shipmentId) return;

    const cleanRef = editReference.trim();
    const cleanDesc = editDescription.trim();

    if (!cleanRef) {
      setEditError("Shipment reference is required.");
      return;
    }
    if (cleanDesc.length > 300) {
      setEditError("Shipment description must be 300 characters or fewer.");
      return;
    }

    setEditing(true);
    setEditError("");
    try {
      const response = await fetch(
        `http://localhost:8080/api/shipments/${editingShipment.shipmentId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            shipmentReference: cleanRef,
            shipmentDescription: cleanDesc || null,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setEditError(data.message || "Failed to update shipment.");
        return;
      }

      // Sync the updated shipment in both the table list and the detail card.
      setShipments((prev) =>
        prev.map((s) => (s.shipmentId === data.shipmentId ? data : s))
      );
      if (selectedShipment?.shipmentId === data.shipmentId) {
        setSelectedShipment(data);
      }

      closeEditModal();
    } catch (err) {
      setEditError("Cannot connect to server. Please try again.");
    } finally {
      setEditing(false);
    }
  };

  // Filter shipments by ID, reference number, or description.
  const filteredShipments = shipments.filter((s) => {
    const q = searchTerm.toLowerCase();
    return (
      s.shipmentId?.toLowerCase().includes(q) ||
      s.shipmentReference?.toLowerCase().includes(q) ||
      s.shipmentDescription?.toLowerCase().includes(q)
    );
  });

  // Format the ISO date-time string for display in the shipment table.
  const formatDateTime = (isoString) => {
    if (!isoString) return "-";
    return isoString.replace("T", " ").substring(0, 19);
  };

  // ================= Document Checkbox Toggle =================
  // Toggle the selection state of a document and clear previous action messages.
  const toggleDocSelection = (docId) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId)
        ? prev.filter((id) => id !== docId)
        : [...prev, docId]
    );
    setActionMessage("");
  };

  // ================= Upload Modal Handlers =================
  const addFiles = (fileList) => {
    const incoming = Array.from(fileList);
    const valid = [];
    let hasInvalid = false;
    // Validate file extensions and prepare supported files for upload.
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
      setUploadError("Only PDF, PNG, JPG, and JPEG files are supported.");
    } else {
      setUploadError("");
    }

    if (valid.length > 0) {
      setStagedFiles((prev) => [...prev, ...valid]);
    }
  };

  // Handle files dropped into the upload area.
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      addFiles(e.dataTransfer.files);
    }
  };

  const handleRemoveStagedFile = (id) => {
    setStagedFiles((prev) => prev.filter((item) => item.id !== id));
  };

  const closeUploadModal = () => {
    setShowUploadModal(false);
    setStagedFiles([]);
    setUploadError("");
    setUploadMode("upload");
  };

  const handleUploadSubmit = async () => {
    if (!selectedShipment?.shipmentId) return;

    // Validate the selected files before starting the upload or replacement process.
    if (uploadMode === "replace") {
      if (stagedFiles.length !== selectedDocIds.length) {
        setUploadError(
          `You selected ${selectedDocIds.length} document${
            selectedDocIds.length === 1 ? "" : "s"
          } to replace. Please upload exactly ${selectedDocIds.length} file${
            selectedDocIds.length === 1 ? "" : "s"
          } (${stagedFiles.length}/${selectedDocIds.length} selected).`
        );
        return;
      }
    } else if (stagedFiles.length === 0) {
      setUploadError("Please select at least one file to upload.");
      return;
    }

    setUploading(true);
    setUploadError("");
    try {
      // Create multipart form data to transfer files to the backend.
      const formData = new FormData();

      // Include document IDs when replacing existing documents.
      if (uploadMode === "replace") {
        selectedDocIds.forEach((id) => formData.append("documentIds", id));
      }

      // Append all staged files to the form data.
      stagedFiles.forEach((item) => {
        formData.append("files", item.file);
      });

      // Select the appropriate API endpoint based on the upload mode.
      const url =
        uploadMode === "replace"
          ? `http://localhost:8080/api/shipments/${selectedShipment.shipmentId}/documents/replace`
          : `http://localhost:8080/api/shipments/${selectedShipment.shipmentId}/documents`;

      const response = await fetch(url, {
        method: "POST",
        body: formData,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setUploadError(
          data.message ||
            (uploadMode === "replace"
              ? "Failed to replace documents."
              : "Failed to upload documents.")
        );
        return;
      }

      closeUploadModal();
      setSelectedDocIds([]);
      fetchDocuments(selectedShipment.shipmentId);
    } catch (err) {
      setUploadError("Cannot connect to server. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  // ================= Document Action Buttons =================
  // EDIT: Strictly ONE document only
  const handleEditDocument = () => {
    if (selectedDocIds.length === 0) {
      setActionMessage("Please check 1 document to edit.");
      return;
    }

    // Ensure that exactly one document is selected before opening the extraction page.
    if (selectedDocIds.length > 1) {
      setActionMessage(
        "You can only edit 1 document at a time. Please uncheck the others."
      );
      return;
    }
    const selectedDoc = documents.find(
      (doc) => doc.documentId === selectedDocIds[0]
    );

    // Navigate to the document extraction page with the selected shipment and document data.
    navigate("/documents/extract", {
      state: {
        shipment: selectedShipment,
        document: selectedDoc,
      },
    });
  };

  // REMOVE: Allows 1 OR MULTIPLE documents
  const handleRemoveDocumentClick = () => {
    if (selectedDocIds.length === 0) {
      setActionMessage("Please check at least 1 document to remove.");
      return;
    }
    setActionMessage("");
    setShowRemoveModal(true);
  };

  const confirmRemoveDocuments = async () => {
    if (!selectedShipment?.shipmentId || selectedDocIds.length === 0) return;

    setRemoving(true);
    try {
      // Send a DELETE request containing the selected document IDs.
      const response = await fetch(
        `http://localhost:8080/api/shipments/${selectedShipment.shipmentId}/documents`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(selectedDocIds),
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setActionMessage(data.message || "Failed to remove documents.");
        setShowRemoveModal(false);
        return;
      }

      setShowRemoveModal(false);
      setSelectedDocIds([]);
      fetchDocuments(selectedShipment.shipmentId);
    } catch (err) {
      setActionMessage("Cannot connect to server. Please try again.");
      setShowRemoveModal(false);
    } finally {
      setRemoving(false);
    }
  };

  // Prepare the upload modal for replacing the selected documents.
  const handleReplaceDocument = () => {
    if (selectedDocIds.length === 0) {
      setActionMessage("Please check at least 1 document to replace.");
      return;
    }
    setActionMessage("");
    setStagedFiles([]);
    setUploadError("");
    setUploadMode("replace");
    setShowUploadModal(true);
  };

  // Ensure that the shipment contains documents before starting document analysis.
  const handleAnalyseDocuments = () => {
    if (documents.length === 0) {
      setActionMessage(
        `Upload at least one document for ${selectedShipment.shipmentId} before running analysis.`
      );
      return;
    }
    // Navigate to the analysis page using the selected shipment ID.
    navigate("/document-analysis", {
      state: { shipmentId: selectedShipment.shipmentId },
    });
  };

  return (
    <div className="w-full">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#2F6A4F] uppercase flex items-center gap-1.5 mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#2F6A4F]" />
            {workspaceLabel}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#111827] tracking-tight">
            Shipments
          </h1>
        </div>

        <button
          onClick={() => navigate("/shipments/create")}
          className="inline-flex items-center justify-center gap-2 bg-[#1D3B2D] hover:bg-[#162E23] text-white text-sm font-medium px-5 py-2.5 rounded-lg transition cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Create Shipment</span>
        </button>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="mb-4 p-3 text-sm text-[#B4534B] bg-red-50 border border-red-200 rounded-xl">
          {error}
        </div>
      )}

      {/* Shipments Table Card */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden mb-6">
        <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100">
          <h2 className="text-lg font-bold text-[#111827]">Shipments</h2>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by id or reference"
              className="w-full pl-9 pr-3 py-2 text-xs text-gray-800 placeholder-gray-400 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D3B2D]"
            />
          </div>
        </div>

        <div className="max-h-[320px] overflow-y-auto overflow-x-hidden">
          <table className="w-full table-fixed text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-[#F9FAFB] shadow-xs">
              <tr className="border-b border-gray-200 text-xs font-semibold text-gray-500">
                <th className="py-3.5 px-4 w-[13%]">Shipment Id</th>
                <th className="py-3.5 px-4 w-[13%]">Shipment Reference</th>
                <th className="py-3.5 px-4 w-[25%]">Shipment Description</th>
                <th className="py-3.5 px-4 w-[14%]">Created By</th>
                <th className="py-3.5 px-4 w-[18%]">Created At</th>
                <th className="py-3.5 px-4 w-[17%] text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {/* Display loading, empty, or filtered shipment records based on the current state. */}
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-10 text-center text-gray-500">
                    Loading shipments...
                  </td>
                </tr>
              ) : filteredShipments.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-10 text-center text-gray-500">
                    No shipments found. Click &quot;Create Shipment&quot; to add one.
                  </td>
                </tr>
              ) : (
                filteredShipments.map((shipment) => {
                  const isSelected =
                    selectedShipment?.shipmentId === shipment.shipmentId;
                  return (
                    <tr
                      key={shipment.shipmentId}
                      className={`transition align-top ${
                        isSelected ? "bg-[#EFF6F2]" : "hover:bg-gray-50/60"
                      }`}
                    >
                      <td className="py-4 px-4 font-semibold text-gray-900 break-words">
                        {shipment.shipmentId}
                      </td>
                      <td className="py-4 px-4 text-gray-700 break-words">
                        {shipment.shipmentReference}
                      </td>
                      <td className="py-4 px-4 text-gray-600 break-all whitespace-pre-wrap">
                        {shipment.shipmentDescription || "-"}
                      </td>
                      <td className="py-4 px-4 text-gray-600 break-words">
                        {shipment.user?.fullName || "-"}
                      </td>
                      <td className="py-4 px-4 text-gray-600 break-words">
                        {formatDateTime(shipment.createdAt)}
                      </td>
                      <td className="py-4 px-3 text-center">
                        <div className="flex items-center justify-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleOpenShipment(shipment)}
                            className="px-3 py-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:border-[#1D3B2D] hover:text-[#1D3B2D] rounded-lg transition cursor-pointer"
                          >
                            Open
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(shipment)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-[#1D3B2D] hover:text-white hover:border-[#1D3B2D] rounded-lg transition cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-3 bg-white border-t border-gray-100 text-xs text-gray-500">
          Total {filteredShipments.length} shipment
          {filteredShipments.length === 1 ? "" : "s"}
        </div>
      </div>

      {/* Selected Shipment Detail Card */}
      {selectedShipment && (
        <div
          ref={detailRef}
          className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6"
        >
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-gray-100 mb-5">
            <h2 className="text-lg font-bold text-[#111827]">
              Shipment {selectedShipment.shipmentId}
            </h2>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="text-sm font-bold text-[#111827]">
                Uploaded Documents
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Upload PDF, PNG or JPG files.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleEditDocument}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 hover:bg-[#1D3B2D] hover:text-white hover:border-[#1D3B2D] rounded-lg transition cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Document</span>
              </button>
              <button
                type="button"
                onClick={handleRemoveDocumentClick}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 hover:bg-[#1D3B2D] hover:text-white hover:border-[#1D3B2D] rounded-lg transition cursor-pointer"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>Remove Documents</span>
              </button>
              <button
                type="button"
                onClick={handleReplaceDocument}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 hover:bg-[#1D3B2D] hover:text-white hover:border-[#1D3B2D] rounded-lg transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Replace Documents</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStagedFiles([]);
                  setUploadError("");
                  setUploadMode("upload");
                  setShowUploadModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 hover:bg-[#1D3B2D] hover:text-white hover:border-[#1D3B2D] rounded-lg transition cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Documents</span>
              </button>
            </div>
          </div>

          {actionMessage && (
            <div className="mb-4 p-2.5 text-xs text-[#1D3B2D] bg-[#EFF6F2] border border-[#D4E7DC] rounded-lg flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{actionMessage}</span>
            </div>
          )}

          {/* Document Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-5">
            {docsLoading ? (
              <div className="col-span-full py-6 px-4 text-center text-xs text-gray-400">
                Loading documents...
              </div>
            ) : documents.length === 0 ? (
              <div className="col-span-full py-6 px-4 text-center text-xs text-gray-400 border border-dashed border-gray-200 rounded-xl flex items-center justify-center gap-2">
                <FileText className="w-4 h-4 text-gray-300" />
                <span>
                  No documents uploaded for {selectedShipment.shipmentId} yet.
                </span>
              </div>
            ) : (
              documents.map((doc) => {
                const isDocSelected = selectedDocIds.includes(doc.documentId);
                return (
                  <div
                    key={doc.documentId}
                    onClick={() => toggleDocSelection(doc.documentId)}
                    className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition cursor-pointer ${
                      isDocSelected
                        ? "border-[#1D3B2D] bg-[#EFF6F2]"
                        : "border-gray-200 bg-white hover:border-gray-300"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#EFF6F2] border border-[#D4E7DC] flex items-center justify-center text-[10px] font-bold text-[#1D3B2D] shrink-0">
                        {doc.fileFormat || "DOC"}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111827] truncate">
                          {doc.fileName}
                        </p>
                        <p className="text-xs text-gray-400 truncate">
                          {formatFileSize(doc.fileSize)}
                          {doc.documentType &&
                          doc.documentType !== "Pending Classification"
                            ? ` • ${doc.documentType}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {doc.filePath && (
                        <a
                          href={doc.filePath}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          title="Open file"
                          className="p-1 text-gray-400 hover:text-[#1D3B2D] transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <input
                        type="checkbox"
                        checked={isDocSelected}
                        onChange={(e) => {
                          e.stopPropagation();
                          toggleDocSelection(doc.documentId);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-4 h-4 accent-[#1D3B2D] rounded cursor-pointer"
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <button
            type="button"
            onClick={handleAnalyseDocuments}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1D3B2D] hover:bg-[#162E23] rounded-lg transition cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Analyse Documents</span>
          </button>
        </div>
      )}

      {/* ================= Edit Shipment Modal ================= */}
      {showEditModal && editingShipment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 px-4">
          <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl shadow-xl p-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 className="text-lg font-bold text-[#111827]">
                  Edit Shipment
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Update the reference or description for{" "}
                  <span className="font-semibold text-[#111827]">
                    {editingShipment.shipmentId}
                  </span>
                  .
                </p>
              </div>
              <button
                type="button"
                disabled={editing}
                onClick={closeEditModal}
                className="text-gray-400 hover:text-gray-600 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditShipmentSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Shipment Id
                </label>
                <input
                  type="text"
                  value={editingShipment.shipmentId}
                  disabled
                  className="w-full px-3.5 py-2.5 text-sm text-gray-500 bg-gray-50 border border-gray-200 rounded-lg cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Shipment Reference <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={editReference}
                  onChange={(e) => {
                    setEditReference(e.target.value);
                    if (editError) setEditError("");
                  }}
                  placeholder="Enter shipment reference"
                  className="w-full px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D3B2D]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-gray-700">
                    Shipment Description{" "}
                    <span className="font-normal text-gray-400">
                      (optional)
                    </span>
                  </label>
                  <span className="text-[11px] text-gray-400">
                    {editDescription.length}/300
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={300}
                  value={editDescription}
                  onChange={(e) => {
                    setEditDescription(e.target.value);
                    if (editError) setEditError("");
                  }}
                  placeholder="Enter shipment description"
                  className="w-full px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D3B2D] resize-none"
                />
              </div>

              {editError && (
                <div className="p-2.5 text-xs text-[#B4534B] bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{editError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={editing}
                  onClick={closeEditModal}
                  className="px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 disabled:opacity-60 rounded-lg transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editing}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#1D3B2D] hover:bg-[#162E23] disabled:opacity-60 rounded-lg transition cursor-pointer"
                >
                  {editing ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= Remove Document(s) Confirmation Modal ================= */}
      {showRemoveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 px-4">
          <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl shadow-xl p-6">
            <div className="flex items-start justify-between gap-4 mb-3">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-5 h-5 text-[#111827] shrink-0" />
                <h2 className="text-base font-bold text-[#111827]">
                  {selectedDocIds.length === 1
                    ? "Remove Document?"
                    : `Remove ${selectedDocIds.length} Documents?`}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowRemoveModal(false)}
                className="text-gray-400 hover:text-gray-600 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-gray-600 leading-relaxed mb-6 pl-7">
              {selectedDocIds.length === 1
                ? "Are you sure you want to remove this document from the shipment? This action cannot be undone."
                : `Are you sure you want to remove these ${selectedDocIds.length} selected documents from the shipment? This action cannot be undone.`}
            </p>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={removing}
                onClick={() => setShowRemoveModal(false)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1D3B2D] hover:bg-[#162E23] rounded-lg transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={removing}
                onClick={confirmRemoveDocuments}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1D3B2D] hover:bg-[#162E23] disabled:opacity-60 rounded-lg transition cursor-pointer"
              >
                {removing ? "Removing..." : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= Upload Documents Modal ================= */}
      {showUploadModal && selectedShipment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 px-4">
          <div className="w-full max-w-lg bg-white border border-gray-200 rounded-2xl shadow-xl p-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 className="text-lg font-bold text-[#111827]">
                  {uploadMode === "replace"
                    ? `Replace ${selectedDocIds.length} Document${
                        selectedDocIds.length === 1 ? "" : "s"
                      }`
                    : "Upload Trade Documents"}
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {uploadMode === "replace"
                    ? `Please upload exactly ${selectedDocIds.length} file${
                        selectedDocIds.length === 1 ? "" : "s"
                      } to match your selection (${stagedFiles.length}/${
                        selectedDocIds.length
                      } added).`
                    : `Add files to shipment ${selectedShipment.shipmentId}.`}
                </p>
              </div>
              <button
                type="button"
                onClick={closeUploadModal}
                className="text-gray-400 hover:text-gray-600 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drag & Drop Zone (same as CreateShipment.jsx) */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center py-8 px-4 border-2 border-dashed rounded-xl transition mb-4 ${
                isDragging
                  ? "border-[#1D3B2D] bg-[#EFF6F2]"
                  : "border-gray-200 bg-[#FAFBF9]"
              }`}
            >
              <CloudUpload className="w-7 h-7 text-[#1D3B2D] mb-2" />
              <p className="text-sm font-bold text-[#111827]">
                Drag and drop your trade documents here.
              </p>
              <p className="text-xs text-gray-500 mt-1 mb-3">
                Upload multiple files at once.
              </p>

              <input
                ref={uploadInputRef}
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
                onClick={() => uploadInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Browse Files</span>
              </button>

              <p className="text-[11px] text-gray-400 mt-2.5">
                Supported formats: PDF, PNG, JPG and JPEG
              </p>
            </div>

            {/* Display the selected files before submission. */}
            {stagedFiles.length > 0 && (
              <div className="max-h-40 overflow-y-auto divide-y divide-gray-100 mb-4 border border-gray-100 rounded-xl px-3">
                {stagedFiles.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-md bg-[#EFF6F2] flex items-center justify-center text-[10px] font-bold text-[#1D3B2D] shrink-0">
                        {item.ext}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#111827] truncate">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-gray-400">{item.size}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveStagedFile(item.id)}
                      className="p-1.5 text-gray-400 hover:text-[#B4534B] transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Display file validation or upload errors. */}
            {uploadError && (
              <div className="mb-4 p-2.5 text-xs text-[#B4534B] bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={closeUploadModal}
                className="px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  uploading ||
                  (uploadMode === "replace" &&
                    stagedFiles.length !== selectedDocIds.length)
                }
                onClick={handleUploadSubmit}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D3B2D] hover:bg-[#162E23] disabled:opacity-60 rounded-lg transition cursor-pointer"
              >
                {uploadMode === "replace" ? (
                  <RefreshCw className="w-3.5 h-3.5" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>
                  {uploading
                    ? uploadMode === "replace"
                      ? "Replacing..."
                      : "Uploading..."
                    : uploadMode === "replace"
                    ? `Replace Documents (${stagedFiles.length}/${selectedDocIds.length})`
                    : "Upload Documents"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Shipments;