import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  // Derived charge during render (never stored in separate state)
  const numericWeight = parseFloat(weightKg);
  const estimatedCharge =
    Number.isFinite(numericWeight) && numericWeight > 0
      ? Math.round((50 + 20 * numericWeight) * (serviceType === 'express' ? 1.5 : 1))
      : 0;

  useEffect(() => {
    let isMounted = true;

    const loadHubs = async () => {
      try {
        const data = await apiRequest('/hubs');
        if (!isMounted) return;
        const hubList = data.hubs || [];
        setHubs(hubList);
        const firstOperational = hubList.find((h) => h.isOperational);
        if (firstOperational) {
          setOriginHubId(firstOperational._id);
        } else if (hubList.length > 0) {
          setOriginHubId(hubList[0]._id);
        }
      } catch (err) {
        if (isMounted) {
          setError('Failed to load courier hubs.');
        }
      } finally {
        if (isMounted) {
          setHubsLoading(false);
        }
      }
    };

    loadHubs();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedParcel(null);
    setSubmitting(true);

    try {
      const data = await apiRequest('/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId,
          destinationCity,
          weightKg: parseFloat(weightKg),
          serviceType,
        },
      });
      setBookedParcel(data.parcel);
      setDestinationCity('');
      setWeightKg('1');
      setServiceType('standard');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Unable to book parcel.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Book a Parcel</h1>
        <p>Schedule a pickup from any operational regional hub.</p>
      </div>

      <div className="card booking-card">
        {error && <div className="alert alert-error">{error}</div>}

        {bookedParcel && (
          <div className="alert alert-success">
            Parcel booked successfully! Tracking ID:{' '}
            <strong>{bookedParcel.trackingId}</strong> (Charge: ₹{bookedParcel.charge})
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-group">
            <label htmlFor="originHub">Origin Hub</label>
            {hubsLoading ? (
              <p className="muted-text">Loading hubs...</p>
            ) : (
              <select
                id="originHub"
                required
                value={originHubId}
                onChange={(e) => setOriginHubId(e.target.value)}
              >
                <option value="">Select an origin hub</option>
                {hubs.map((hub) => (
                  <option key={hub._id} value={hub._id}>
                    {hub.name} — {hub.city} ({hub.pincode}){' '}
                    {!hub.isOperational ? '[Inactive]' : ''}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="destinationCity">Destination City</label>
            <input
              id="destinationCity"
              type="text"
              required
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
              placeholder="e.g. Mumbai"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="weightKg">Weight (kg)</label>
              <input
                id="weightKg"
                type="number"
                step="0.1"
                min="0.1"
                max="30"
                required
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="serviceType">Service Type</label>
              <select
                id="serviceType"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
              >
                <option value="standard">Standard (₹50 + ₹20/kg)</option>
                <option value="express">Express (1.5× priority)</option>
              </select>
            </div>
          </div>

          <div className="estimate-banner">
            <span>Estimated charge: ₹{estimatedCharge}</span>
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={submitting || hubsLoading}
          >
            {submitting ? 'Booking Parcel...' : 'Confirm Booking'}
          </button>
        </form>
      </div>
    </div>
  );
}
