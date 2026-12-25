import { useState } from "react";
import axios from "axios";
import { FiTrash2 } from "react-icons/fi";

export default function DeleteModal({ complaint, onClose, onDeleted }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const handleDelete = async () => {
    setDeleting(true);
    setError("");

    try {
      await axios.delete(`/api/reports/${complaint.report_id}`, {
        withCredentials: true,
      });
      onDeleted(complaint.report_id);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to delete complaint.");
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-title"
    >
      <div className="w-full max-w-sm rounded-xl bg-white p-6 text-center shadow-xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
          <FiTrash2 className="h-6 w-6 text-red-600" />
        </div>

        <h2 id="delete-title" className="mb-2 text-lg font-semibold text-slate-900">
          Delete complaint?
        </h2>
        <p className="mb-5 break-words text-sm text-slate-600">
          "{complaint.title}" will be permanently deleted. This cannot be undone.
        </p>

        {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="flex-1 cursor-pointer rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="flex-1 cursor-pointer rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}