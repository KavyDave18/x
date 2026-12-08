import React from 'react';

const STATUS_COLOURS = {
  booked: { background: '#dbeafe', color: '#1d4ed8', border: '#93c5fd' },
  'in-transit': { background: '#ffedd5', color: '#c2410c', border: '#fdba74' },
  'out-for-delivery': { background: '#f3e8ff', color: '#7e22ce', border: '#d8b4fe' },
  delivered: { background: '#dcfce7', color: '#15803d', border: '#86efac' },
  cancelled: { background: '#f3f4f6', color: '#4b5563', border: '#d1d5db' },
};

/**
 * Presentational ParcelCard component.
 * Receives parcel details and an onCancel(trackingId) callback without calling the API directly.
 */
export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const badgeStyle = STATUS_COLOURS[status] || STATUS_COLOURS.cancelled;

  return (
    <div className="parcel-card">
      <div className="parcel-card-header">
        <div>
          <span className="parcel-tracking-label">Tracking ID</span>
          <h3 className="parcel-tracking-id">{trackingId}</h3>
        </div>
        <div className="parcel-badges">
          {serviceType === 'express' && (
            <span className="express-tag">EXPRESS</span>
          )}
          <span
            className="status-pill"
            style={{
              backgroundColor: badgeStyle.background,
              color: badgeStyle.color,
              borderColor: badgeStyle.border,
            }}
          >
            {status}
          </span>
        </div>
      </div>

      <div className="parcel-details-grid">
        <div className="detail-item">
          <span className="detail-label">Destination</span>
          <span className="detail-value">{destinationCity}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Weight</span>
          <span className="detail-value">{weightKg} kg</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Service</span>
          <span className="detail-value" style={{ textTransform: 'capitalize' }}>
            {serviceType}
          </span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Charge</span>
          <span className="detail-value price">₹{charge}</span>
        </div>
      </div>

      {status === 'booked' && (
        <div className="parcel-card-actions">
          <button
            type="button"
            className="btn-cancel"
            onClick={() => onCancel && onCancel(trackingId)}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
