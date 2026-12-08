import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AgentPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (role !== 'agent') return;
    let isMounted = true;

    const loadAgentData = async () => {
      setLoading(true);
      try {
        const [hubsData, parcelsData] = await Promise.all([
          apiRequest('/hubs'),
          apiRequest('/parcels', { token }),
        ]);
        if (isMounted) {
          setHubs(hubsData.hubs || []);
          setParcels(parcelsData.parcels || []);
        }
      } catch (err) {
        if (!isMounted) return;
        if (err.status === 401) {
          logout();
          navigate('/');
          return;
        }
        setError(err.message || 'Unable to load agent operations data.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadAgentData();
    return () => {
      isMounted = false;
    };
  }, [role, token, logout, navigate]);

  if (role !== 'agent') {
    return <Navigate to="/my-parcels" replace />;
  }

  const handleToggleHub = async (hubId) => {
    setMessage('');
    setError('');
    try {
      const data = await apiRequest(`/hubs/${hubId}`, {
        method: 'PATCH',
        token,
      });
      setHubs((prev) => prev.map((h) => (h._id === hubId ? data.hub : h)));
      setMessage(`Updated operational status for ${data.hub.name}.`);
    } catch (err) {
      setError(err.message || 'Failed to update hub.');
    }
  };

  const handleAdvanceStatus = async (parcelId) => {
    setMessage('');
    setError('');
    try {
      const data = await apiRequest(`/parcels/${parcelId}/status`, {
        method: 'PATCH',
        token,
      });
      setParcels((prev) =>
        prev.map((p) => (p._id === parcelId ? data.parcel : p))
      );
      setMessage(
        `Parcel ${data.parcel.trackingId} moved to "${data.parcel.status}".`
      );
    } catch (err) {
      setError(err.message || 'Failed to update parcel status.');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Agent Operations Panel</h1>
        <p>
          Status updates workspace: advance parcel delivery stages and toggle
          hub availability.
        </p>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading-state">
          <span className="spinner" />
          <span>Loading agent workspace...</span>
        </div>
      ) : (
        <div className="agent-sections">
          <section className="card">
            <h2>Parcel Status Updates</h2>
            {parcels.length === 0 ? (
              <p className="muted-text">
                Status update queue placeholder — no active parcels found yet.
              </p>
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Tracking ID</th>
                      <th>Destination</th>
                      <th>Service</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parcels.map((parcel) => (
                      <tr key={parcel._id}>
                        <td>{parcel.trackingId}</td>
                        <td>{parcel.destinationCity}</td>
                        <td>{parcel.serviceType}</td>
                        <td>{parcel.status}</td>
                        <td>
                          {['booked', 'in-transit', 'out-for-delivery'].includes(
                            parcel.status
                          ) ? (
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={() => handleAdvanceStatus(parcel._id)}
                            >
                              Advance Status
                            </button>
                          ) : (
                            <span className="muted-text">Final</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="card">
            <h2>Hub Operational Controls</h2>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Hub Name</th>
                    <th>City</th>
                    <th>Pincode</th>
                    <th>Operational</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {hubs.map((hub) => (
                    <tr key={hub._id}>
                      <td>{hub.name}</td>
                      <td>{hub.city}</td>
                      <td>{hub.pincode}</td>
                      <td>{hub.isOperational ? 'Active' : 'Inactive'}</td>
                      <td>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => handleToggleHub(hub._id)}
                        >
                          Toggle Status
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
