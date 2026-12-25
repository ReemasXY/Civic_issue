import { FiMapPin, FiTrash2 } from "react-icons/fi";

export default function RecentComplaintsList({
  complaints,
  allComplaints,
  getStatusStyles,
  onViewDetails,
  onDelete,
  title = "My Complaints",
}) {
  const findFull = (id) => allComplaints.find((c) => c.report_id === id);

  return (
    <section className="min-w-0 rounded-2xl border border-teal-50 bg-white p-4 sm:p-6 shadow-[0_6px_24px_rgba(15,118,110,0.07)]">
      <div className="mb-4 sm:mb-5 flex items-center justify-between gap-3">
        <h2 className="text-base sm:text-lg font-semibold text-slate-900">{title}</h2>

        <a
          href="#"
          className="flex-shrink-0 text-xs sm:text-sm font-medium text-teal-600 transition-colors hover:text-teal-700"
        >
          View All
        </a>
      </div>

      <div className="space-y-3 sm:space-y-4">
        {complaints.map((complaint) => (
          <div
            key={complaint.id}
            className="flex min-w-0 flex-col sm:flex-row gap-3 sm:gap-5 rounded-xl border border-teal-50 bg-white p-3 sm:p-5 shadow-[0_4px_16px_rgba(15,118,110,0.06)] transition-all duration-200 hover:border-teal-100 hover:shadow-[0_8px_22px_rgba(15,118,110,0.11)]"
          >
            <img
              src={complaint.imageUrl}
              alt={complaint.title}
              className="h-40 w-full sm:h-32 sm:w-32 flex-shrink-0 rounded-lg object-cover"
            />

            <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 sm:gap-3">
              <h3 className="truncate text-sm sm:text-base font-semibold text-slate-900">
                {complaint.title}
              </h3>

              <div className="flex min-w-0 items-center gap-1.5 text-xs sm:text-sm text-slate-500">
                <FiMapPin className="h-3.5 w-3.5 flex-shrink-0 text-teal-600" />
                <span className="truncate">{complaint.location}</span>
              </div>

              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span
                  className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ${getStatusStyles(
                    complaint.status
                  )}`}
                >
                  {complaint.statusLabel}
                </span>

                <span className="truncate text-xs text-slate-400">
                  Reported on {complaint.date}
                </span>
              </div>
            </div>

            <div className="flex sm:flex-col sm:flex-shrink-0 items-center justify-center gap-2">
               <button
                type="button"
                onClick={() => {
                  const full = findFull(complaint.id);
                  if (full) onViewDetails(full);
                }}
                className="flex-1 sm:flex-none cursor-pointer whitespace-nowrap rounded-lg border border-teal-100 bg-white px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-slate-900 shadow-[0_3px_10px_rgba(15,118,110,0.06)] transition-all duration-200 hover:border-teal-600 hover:bg-teal-600 hover:text-white"
              >
                View Details
              </button>
              {onDelete && complaint.status === "pending" && (
                <button
                  type="button"
                  onClick={() => {
                    const full = findFull(complaint.id);
                    if (full) onDelete(full);
                  }}
                  className="flex flex-1 sm:flex-none w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-red-600 transition-all hover:border-red-600 hover:bg-red-600 hover:text-white"
                >
                  <FiTrash2 className="h-4 w-4" />
                  Delete
                </button>
              )}

             
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}