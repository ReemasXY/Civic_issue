import { useState, useEffect } from "react";
import axios from "axios";
import ComplaintsFilters from "../../../components/ComplaintsFilter/ComplaintsFilters";
import ComplaintCard from "../../../components/ComplaintsFilter/ComplaintCard";
import DeleteModal from "../../../components/ComplaintsFilter/DeleteModal";
import EmptyState from "../../../components/ComplaintsFilter/EmptyState";
import ComplaintDetail from "./ComplaintDetail";

export default function MyComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [filteredComplaints, setFilteredComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [complaintToDelete, setComplaintToDelete] = useState(null);

  useEffect(() => {
    const fetchComplaints = async () => {
      try {
        const response = await axios.get("/api/reports/user", {
          withCredentials: true,
        });

        if (response.data.success) {
          setComplaints(response.data.reports);
          setFilteredComplaints(response.data.reports);
        }
      } catch (error) {
        console.error("Error fetching complaints:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchComplaints();
  }, []);

  useEffect(() => {
    let filtered = complaints;

    if (statusFilter !== "all") {
      filtered = filtered.filter((c) => c.status === statusFilter);
    }

    if (categoryFilter !== "all") {
      filtered = filtered.filter((c) => c.category === categoryFilter);
    }

    if (severityFilter !== "all") {
      filtered = filtered.filter(
        (c) => c.severity_level?.toLowerCase() === severityFilter
      );
    }

    setFilteredComplaints(filtered);
  }, [statusFilter, categoryFilter, severityFilter, complaints]);

  const handleViewDetails = (complaint) => {
    setSelectedComplaint(complaint);
    setShowDetail(true);
  };

  const handleBackToList = () => {
    setShowDetail(false);
    setSelectedComplaint(null);
  };

  // Remove the deleted complaint and close the popup
  const handleDeleted = (reportId) => {
    setComplaints((prev) => prev.filter((c) => c.report_id !== reportId));
    setComplaintToDelete(null);
    handleBackToList();
  };

  if (showDetail && selectedComplaint) {
    return (
            <ComplaintDetail
        complaint={selectedComplaint}
        onBack={handleBackToList}
        onDeleted={handleDeleted}
      />
    );
  }

  return (
    <div className="min-h-screen w-full bg-white p-6 lg:p-8 lg:px-10">
      {/* Header */}
      <div className="mb-8">
        <h1 className="mb-2 text-3xl font-bold text-slate-900">
          My Complaints
        </h1>
        <p className="text-slate-600">
          Track and manage all your reported civic issues.
        </p>
      </div>

      {/* Filters */}
      <ComplaintsFilters
        statusFilter={statusFilter}
        categoryFilter={categoryFilter}
        severityFilter={severityFilter}
        onStatusChange={setStatusFilter}
        onCategoryChange={setCategoryFilter}
        onSeverityChange={setSeverityFilter}
      />

      {/* Complaints Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="text-slate-500">Loading complaints...</div>
        </div>
      ) : filteredComplaints.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {filteredComplaints.map((complaint) => (
            <ComplaintCard
              key={complaint.report_id}
              complaint={complaint}
              onViewDetails={handleViewDetails}
              onDelete={setComplaintToDelete}
            />
          ))}
        </div>
      )}

      {/* Delete confirmation popup */}
      {complaintToDelete && (
        <DeleteModal
          complaint={complaintToDelete}
          onClose={() => setComplaintToDelete(null)}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  );
}