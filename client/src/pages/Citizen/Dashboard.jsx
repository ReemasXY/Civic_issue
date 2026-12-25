import { useState, useEffect } from "react";
import { FiClock, FiRefreshCw, FiCheckCircle, FiShield } from "react-icons/fi";
import axios from "axios";

import ComplaintDetail from "./MyComplaints/ComplaintDetail";
import DashboardHeader from "../../components/Dashboard/DashboardHeader";
import StatsCard from "../../components/Dashboard/StatsCard";
import RecentComplaintsList from "../../components/Dashboard/RecentComplaintsList";
import RecentNotifications from "../../components/Dashboard/RecentNotifications";
import DeleteModal from "../../components/ComplaintsFilter/DeleteModal";

const STAT_CARDS = [
  { key: "pending", label: "Pending", icon: FiClock },
  { key: "verified", label: "Verified", icon: FiShield },
  { key: "inProgress", label: "In Progress", icon: FiRefreshCw },
  { key: "resolved", label: "Resolved", icon: FiCheckCircle },
];

const STATUS_LABELS = {
  pending: "Pending",
  verified: "Verified",
  "in-progress": "In Progress",
  resolved: "Resolved",
};

const STATUS_STYLES = {
  "in-progress": "bg-orange-500 text-white",
  verified: "bg-blue-500 text-white",
  resolved: "bg-green-500 text-white",
  pending: "bg-yellow-500 text-white",
};

const formatDate = (dateString) =>
  new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

export default function Dashboard() {
  const username = localStorage.getItem("username") || "User";

  const [apiStats, setApiStats] = useState({});
  const [allComplaints, setAllComplaints] = useState([]);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [complaintToDelete, setComplaintToDelete] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Reloads after a delete, so the counts and list stay correct
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const response = await axios.get("/api/reports/dashboard", {
          withCredentials: true,
        });

        if (response.data.success) {
          setApiStats(response.data.stats);
          setAllComplaints(response.data.recentReports);
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      }
    };

    fetchDashboardData();
  }, [refreshKey]);

  const stats = STAT_CARDS.map(({ key, label, icon }) => ({
    label,
    icon,
    value: String(Number(apiStats[key]) || 0),
    iconColor: "text-teal-600",
  }));

  const recentComplaints = allComplaints.map((report) => ({
    id: report.report_id,
    title: report.title,
    location:
      report.location_short_label ||
      report.location_full_label ||
      "Location not specified",
    status: report.status,
    statusLabel: STATUS_LABELS[report.status] || report.status,
    date: formatDate(report.created_at),
    imageUrl: report.image_url,
  }));

  const getStatusStyles = (status) =>
    STATUS_STYLES[status] || "bg-gray-500 text-white";

  const handleDeleted = () => {
    setComplaintToDelete(null);
    setSelectedComplaint(null);
    setRefreshKey((key) => key + 1);
  };

  if (selectedComplaint) {
    return (
      <ComplaintDetail
        complaint={selectedComplaint}
        onBack={() => setSelectedComplaint(null)}
        onDeleted={handleDeleted}
      />
    );
  }

  return (
    <div className="min-h-screen w-full min-w-0 overflow-x-hidden bg-white p-4 sm:p-6 lg:p-8 lg:px-10">
      <DashboardHeader username={username} showNotifications={true} userRole="citizen" />

      <div className="mb-8 grid min-w-0 grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <StatsCard key={stat.label} stat={stat} />
        ))}
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)]">
        <RecentComplaintsList
          complaints={recentComplaints}
          allComplaints={allComplaints}
          getStatusStyles={getStatusStyles}
          onViewDetails={setSelectedComplaint}
          onDelete={setComplaintToDelete}
        />

        <RecentNotifications onViewComplaint={setSelectedComplaint} />
      </div>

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