import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  FileText,
  Upload,
  RefreshCw,
  Ban,
  Pencil,
  Sparkles,
  X,
  AlertCircle,
} from "lucide-react";

function Shipments() {
  const navigate = useNavigate();
  const storedUser = localStorage.getItem("user");
  const currentUser = storedUser ? JSON.parse(storedUser) : null;

  const [shipments, setShipments] = useState([]);
  const [selectedShipment, setSelectedShipment] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Create Shipment Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState({
    shipmentType: "K1",
    shipmentReference: "",
    shipmentDescription: "",
  });
  const [formErrors, setFormErrors] = useState({});
  const [creating, setCreating] = useState(false);

  const isManager =
    currentUser?.role === "Manager" || currentUser?.role === "CCM";
  const workspaceLabel = isManager ? "CCM WORKSPACE" : "CDE WORKSPACE";

  const fetchShipments = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await fetch("http://localhost:8080/api/shipments");
      if (!response.ok) {
        throw new Error("Failed to fetch shipments.");
      }
      const data = await response.json();
      setShipments(data);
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

  useEffect(() => {
    fetchShipments();
  }, []);

  const filteredShipments = shipments.filter((s) => {
    const q = searchTerm.toLowerCase();
    return (
      s.shipmentId?.toLowerCase().includes(q) ||
      s.shipmentReference?.toLowerCase().includes(q) ||
      s.shipmentDescription?.toLowerCase().includes(q)
    );
  });

  const formatDateTime = (isoString) => {
    if (!isoString) return "-";
    return isoString.replace("T", " ").substring(0, 19);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!formData.shipmentReference.trim()) {
      errors.shipmentReference = "Reference is required.";
    }
    if (!formData.shipmentDescription.trim()) {
      errors.shipmentDescription = "Description is required.";
    }
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setCreating(true);
    try {
      const response = await fetch("http://localhost:8080/api/shipments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: currentUser?.userId,
          shipmentType: formData.shipmentType,
          shipmentReference: formData.shipmentReference.trim(),
          shipmentDescription: formData.shipmentDescription.trim(),
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setFormErrors({
          server: data.message || "Failed to create shipment.",
        });
        return;
      }

      setShipments((prev) => [data, ...prev]);
      setSelectedShipment(data);
      setShowCreateModal(false);
      setFormData({
        shipmentType: "K1",
        shipmentReference: "",
        shipmentDescription: "",
      });
      setFormErrors({});
    } catch (err) {
      setFormErrors({
        server: "Cannot connect to server. Please try again.",
      });
    } finally {
      setCreating(false);
    }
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

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/70 border-b border-gray-200 text-xs font-semibold text-gray-500">
                <th className="py-3.5 px-6">Shipment Id</th>
                <th className="py-3.5 px-6">Shipment Reference</th>
                <th className="py-3.5 px-6">Shipment Description</th>
                <th className="py-3.5 px-6">Created By</th>
                <th className="py-3.5 px-6">Created At</th>
                <th className="py-3.5 px-6 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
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
                      className={`transition ${
                        isSelected
                          ? "bg-[#EFF6F2]"
                          : "hover:bg-gray-50/60"
                      }`}
                    >
                      <td className="py-4 px-6 font-semibold text-gray-900">
                        {shipment.shipmentId}
                      </td>
                      <td className="py-4 px-6 text-gray-700">
                        {shipment.shipmentReference}
                      </td>
                      <td className="py-4 px-6 text-gray-600">
                        {shipment.shipmentDescription || "-"}
                      </td>
                      <td className="py-4 px-6 text-gray-600">
                        {shipment.user?.fullName || "-"}
                      </td>
                      <td className="py-4 px-6 text-gray-600">
                        {formatDateTime(shipment.createdAt)}
                      </td>
                      <td className="py-4 px-6 text-center">
                        <button
                          onClick={() => setSelectedShipment(shipment)}
                          className="px-4 py-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:border-[#1D3B2D] hover:text-[#1D3B2D] rounded-lg transition cursor-pointer"
                        >
                          Open
                        </button>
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
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6">
          <h2 className="text-lg font-bold text-[#111827] pb-4 border-b border-gray-100 mb-5">
            Shipment {selectedShipment.shipmentId}
          </h2>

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
              <button className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition cursor-pointer">
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Document</span>
              </button>
              <button className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition cursor-pointer">
                <Ban className="w-3.5 h-3.5" />
                <span>Remove Documents</span>
              </button>
              <button className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition cursor-pointer">
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Replace Documents</span>
              </button>
              <button className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Documents</span>
              </button>
            </div>
          </div>

          {/* Placeholder Document Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-5">
            <div className="col-span-full py-6 px-4 text-center text-xs text-gray-400 border border-dashed border-gray-200 rounded-xl flex items-center justify-center gap-2">
              <FileText className="w-4 h-4 text-gray-300" />
              <span>
                No documents uploaded for {selectedShipment.shipmentId} yet.
              </span>
            </div>
          </div>

          <button className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1D3B2D] hover:bg-[#162E23] rounded-lg transition cursor-pointer">
            <Sparkles className="w-4 h-4" />
            <span>Analyse Documents</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default Shipments;