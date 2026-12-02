import { Eye, Pencil, Trash2 } from 'lucide-react'
export default function RowActions({ onView, onEdit, onDelete, children, label = 'record' }) {
  return (
    <div className="row-actions">
      {onView && (
        <button
          className="icon-btn"
          aria-label={`View ${label}`}
          title="View details"
          onClick={onView}
        >
          <Eye size={16} />
        </button>
      )}
      {onEdit && (
        <button
          className="icon-btn"
          aria-label={`Edit ${label}`}
          title="Edit record"
          onClick={onEdit}
        >
          <Pencil size={15} />
        </button>
      )}
      {children}
      {onDelete && (
        <button
          className="icon-btn delete-action"
          aria-label={`Delete ${label}`}
          title="Delete record"
          onClick={onDelete}
        >
          <Trash2 size={15} />
        </button>
      )}
    </div>
  )
}
