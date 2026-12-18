
import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  FileSearch,
  Link2,
  MapPinned,
  Users as UsersIcon,
  LogOut,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Bell,
  Download,
  Eye
} from 'lucide-react';
import api from './api';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

function Login({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setErr('');

    try {
      const { data } = await api.post(`/auth/${mode}`, form);

      localStorage.setItem('cs_token', data.token);
      localStorage.setItem('cs_user', JSON.stringify(data.user));

      onLogin(data.user);
    } catch (e) {
      setErr(
        e.response?.data?.message ||
        'Unable to connect. Start the API and MongoDB.'
      );
    }
  };

  return (
    <div className="auth">
      <div className="auth-card">
        <div className="brand">
          <ShieldCheck /> CyberShield
        </div>

        <h1>
          {mode === 'login' ? 'Welcome back' : 'Create citizen account'}
        </h1>

        <p className="muted">
          Cyber fraud reporting & investigation
        </p>

        <form onSubmit={submit}>
          {mode === 'register' && (
            <input
              placeholder="Full name"
              required
              value={form.name}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
            />
          )}

          <input
            type="email"
            placeholder="Email address"
            required
            value={form.email}
            onChange={(e) =>
              setForm({ ...form, email: e.target.value })
            }
          />

          <input
            type="password"
            placeholder="Password (8+ characters)"
            required
            minLength="8"
            value={form.password}
            onChange={(e) =>
              setForm({ ...form, password: e.target.value })
            }
          />

          {err && <div className="error">{err}</div>}

          <button className="primary wide">
            {mode === 'login' ? 'Sign in' : 'Register'}
          </button>
        </form>

        <button
          className="linkbtn"
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login');
            setErr('');
          }}
        >
          {mode === 'login'
            ? 'Create a citizen account'
            : 'Already have an account? Sign in'}
        </button>

        <p className="hint">
          Admin demo: run <code>npm run seed:admin</code> in server,
          then use admin@cybershield.local / ChangeMe123!
        </p>
      </div>
    </div>
  );
}

function Shell({ user, onLogout, children }) {
  const nav = [
    ['Dashboard', '/', LayoutDashboard],
    ['Reports', '/reports', FileSearch],
    ['Phishing Check', '/phishing', ShieldCheck],
    ['Crypto Tracker', '/crypto', Link2],
    ['Cybercrime Map', '/analytics', MapPinned]
  ];

  if (user.role === 'admin') nav.push(['Manage Users', '/users', UsersIcon]);

  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationError, setNotificationError] = useState('');

  const loadNotifications = async () => {
    try {
      const response = await api.get('/reports/notifications');
      const payload = response.data?.notifications ??
        response.data?.items ?? response.data?.reports ?? response.data;

      if (!Array.isArray(payload)) {
        setNotifications([]);
        return;
      }

      const flattened = payload.flatMap((item) =>
        Array.isArray(item.notifications)
          ? item.notifications.map((notification) => ({
              ...notification,
              reportId: notification.reportId || notification.report?._id || item._id,
              reportReference: notification.reportReference ||
                notification.referenceId || item.referenceId
            }))
          : [item]
      );

      setNotifications(flattened);
      setNotificationError('');
    } catch (e) {
      setNotificationError(
        e.response?.data?.message || 'Could not load notifications'
      );
    }
  };

  useEffect(() => {
    loadNotifications();
    const timer = window.setInterval(loadNotifications, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const unreadCount = notifications.filter((item) => !item.read).length;

  const markNotificationRead = async (item) => {
    if (item.read) return;
    const reportId = item.reportId || item.report?._id || item.parentReportId;
    const notificationId = item.notificationId || item._id;

    if (!reportId || !notificationId) {
      setNotificationError('Notification is missing its report or notification ID.');
      return;
    }

    try {
      await api.patch(
        `/reports/${reportId}/notifications/${notificationId}/read`
      );
      setNotifications((previous) =>
        previous.map((notification) =>
          (notification.notificationId || notification._id) === notificationId
            ? { ...notification, read: true }
            : notification
        )
      );
      setNotificationError('');
    } catch (e) {
      setNotificationError(
        e.response?.data?.message || 'Could not mark notification as read'
      );
    }
  };

  return (
    <div className="layout">
      <aside>
        <div className="brand"><ShieldCheck /> CyberShield</div>
        <div className="navlabel">WORKSPACE</div>
        {nav.map(([n, p, I]) => (
          <Link key={p} to={p} className="nav"><I size={18} />{n}</Link>
        ))}
        <div className="sidebottom">
          <div className="userchip">
            <div className="avatar">{user.name?.[0]}</div>
            <div><b>{user.name}</b><small>{user.role}</small></div>
          </div>
          <button className="logout" onClick={onLogout}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <main>
        <header>
          <div><span className="muted">CyberShield / </span>{user.role}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  setShowNotifications((value) => !value);
                  if (!showNotifications) loadNotifications();
                }}
                aria-label="Notifications"
              >
                <Bell size={17} /> Notifications
                {unreadCount > 0 && (
                  <span style={{
                    marginLeft: 5, minWidth: 19, height: 19,
                    display: 'inline-flex', alignItems: 'center',
                    justifyContent: 'center', borderRadius: 20,
                    background: '#dc2626', color: '#fff',
                    fontSize: 11, padding: '0 5px'
                  }}>{unreadCount}</span>
                )}
              </button>

              {showNotifications && (
                <div className="panel" style={{
                  position: 'absolute', right: 0, top: 'calc(100% + 8px)',
                  width: 340, maxWidth: '85vw', maxHeight: 380,
                  overflowY: 'auto', zIndex: 1000,
                  boxShadow: '0 12px 30px rgba(0,0,0,.18)'
                }}>
                  <div style={{
                    display: 'flex', justifyContent: 'space-between',
                    alignItems: 'center', gap: 8
                  }}>
                    <h3 style={{ margin: 0 }}>Notifications</h3>
                    <button className="tiny" type="button" onClick={loadNotifications}>
                      Refresh
                    </button>
                  </div>
                  {notificationError && <p className="error">{notificationError}</p>}
                  {!notifications.length ? (
                    <p className="hint">No notifications yet.</p>
                  ) : notifications.map((item, index) => (
                    <button
                      type="button"
                      key={item._id || item.notificationId || index}
                      onClick={() => markNotificationRead(item)}
                      style={{
                        display: 'block', width: '100%', textAlign: 'left',
                        padding: 10, marginTop: 8,
                        border: '1px solid #e5e7eb', borderRadius: 8,
                        background: item.read ? '#fff' : '#eff6ff',
                        cursor: item.read ? 'default' : 'pointer'
                      }}
                    >
                      <b>{item.title || item.message || 'Report update'}</b>
                      {item.title && item.message && <p>{item.message}</p>}
                      <small>
                        {item.reportReference ? `Report: ${item.reportReference} · ` : ''}
                        {item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}
                        {item.read ? ' · Read' : ' · Unread (click to mark read)'}
                      </small>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <span className="pill">{user.role.toUpperCase()}</span>
          </div>
        </header>
        <div className="content">{children}</div>
      </main>
    </div>
  );
}

function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [message, setMessage] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: ''
  });

  const [creating, setCreating] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    setErr('');

    try {
      const res = await api.get('/admin/users');
      setUsers(res.data.users || []);
    } catch (e) {
      setErr(e.response?.data?.message || 'Could not load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const createInvestigator = async (e) => {
    e.preventDefault();
    setErr('');
    setMessage('');
    setCreating(true);

    try {
      await api.post('/admin/investigators', form);

      setMessage('Investigator account created successfully!');
      setForm({ name: '', email: '', password: '' });

      await loadUsers();
    } catch (e) {
      setErr(
        e.response?.data?.message || 'Could not create investigator'
      );
    } finally {
      setCreating(false);
    }
  };

  const toggleUser = async (user) => {
    setErr('');
    setMessage('');

    try {
      const res = await api.patch(`/admin/users/${user._id}`, {
        active: !user.active
      });

      setUsers((prev) =>
        prev.map((u) =>
          u._id === user._id ? res.data.user : u
        )
      );

      setMessage(
        `${user.name} ${!user.active ? 'activated' : 'deactivated'} successfully.`
      );
    } catch (e) {
      setErr(e.response?.data?.message || 'Could not update user');
    }
  };

  return (
    <>
      <div className="pagehead">
        <div>
          <h1>Manage Users</h1>
          <p>Create investigators and manage registered accounts.</p>
        </div>

        <button className="secondary" onClick={loadUsers}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {err && <div className="error">{err}</div>}
      {message && <div className="notice">{message}</div>}

      <div className="panel narrow">
        <h2>Create Investigator</h2>

        <form onSubmit={createInvestigator}>
          <label>Full Name</label>
          <input
            value={form.name}
            onChange={(e) =>
              setForm({ ...form, name: e.target.value })
            }
            placeholder="Enter investigator name"
            required
          />

          <label>Email Address</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) =>
              setForm({ ...form, email: e.target.value })
            }
            placeholder="Enter email address"
            required
          />

          <label>Temporary Password</label>
          <input
            type="password"
            minLength={8}
            value={form.password}
            onChange={(e) =>
              setForm({ ...form, password: e.target.value })
            }
            placeholder="Minimum 8 characters"
            required
          />

          <button className="primary" disabled={creating}>
            {creating ? 'Creating...' : 'Create Investigator'}
          </button>
        </form>
      </div>

      <div className="stats">
        <Stat label="Total Users" value={users.length} icon={<UsersIcon />} />
        <Stat
          label="Active Users"
          value={users.filter((u) => u.active).length}
          icon={<CheckCircle />}
        />
        <Stat
          label="Inactive Users"
          value={users.filter((u) => !u.active).length}
          icon={<AlertTriangle />}
        />
      </div>

      <div className="panel">
        <h2>Registered Accounts</h2>

        {loading ? (
          <Empty text="Loading users..." />
        ) : users.length === 0 ? (
          <Empty text="No registered users found." />
        ) : (
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>{u.role}</td>
                    <td>
                      <span className="status">
                        {u.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      {u.createdAt
                        ? new Date(u.createdAt).toLocaleDateString()
                        : '—'}
                    </td>
                    <td>
                      <button
                        className={u.active ? 'secondary' : 'primary'}
                        disabled={u.role === 'admin'}
                        onClick={() => toggleUser(u)}
                      >
                        {u.active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

function Dashboard({ user }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');

  const load = () =>
    api.get('/intelligence/analytics')
      .then((r) => {
        setData(r.data);
        setErr('');
      })
      .catch((e) =>
        setErr(e.response?.data?.message || 'Unable to load dashboard')
      );

  useEffect(() => {
    load();
  }, []);

  return (
    <>
      <div className="pagehead">
        <div>
          <h1>Dashboard</h1>
          <p>
            Welcome, {user.name}. Here's your cyber-fraud overview.
          </p>
        </div>

        <button className="secondary" onClick={load}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {err && <div className="error">{err}</div>}

      <div className="stats">
        <Stat
          label="Total reports"
          value={data?.total ?? '—'}
          icon={<FileSearch />}
        />

        <Stat
          label="Categories"
          value={data?.byCategory?.length ?? '—'}
          icon={<ShieldCheck />}
        />

        <Stat
          label="Status types"
          value={data?.byStatus?.length ?? '—'}
          icon={<CheckCircle />}
        />

        <Stat
          label="Account role"
          value={user.role}
          icon={<UsersIcon />}
        />
      </div>

      <div className="panel">
        <h2>Recent reports</h2>

        {data?.recent?.length ? (
          <ReportTable reports={data.recent} />
        ) : (
          <Empty text="No reports yet. Citizen reports will appear here." />
        )}
      </div>

      <div className="notice">
        <AlertTriangle size={18} />
        Risk scores and blockchain indicators are informational and must be
        reviewed by an investigator.
      </div>
    </>
  );
}

function Stat({ label, value, icon }) {
  return (
    <div className="stat">
      <div className="staticon">{icon}</div>
      <div className="muted">{label}</div>
      <strong>{value}</strong>
    </div>
  );
}

function Empty({ text }) {
  return <div className="empty">{text}</div>;
}

function ReportTable({ reports }) {
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            <th>Reference</th>
            <th>Category</th>
            <th>Status</th>
            <th>Created</th>
          </tr>
        </thead>

        <tbody>
          {reports.map((r) => (
            <tr key={r._id || r.referenceId}>
              <td>{r.referenceId}</td>
              <td>{r.category}</td>
              <td>
                <span className="status">{r.status}</span>
              </td>
              <td>{new Date(r.createdAt).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Reports({ user }) {
  const categories = [
    'Phishing',
    'Crypto Fraud',
    'Investment Scam',
    'UPI/Payment Fraud',
    'Identity Impersonation',
    'Other'
  ];

  const [reports, setReports] = useState([]);
  const [err, setErr] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState('');
  const [publicUpdate, setPublicUpdate] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewName, setPreviewName] = useState('');
  const [previewType, setPreviewType] = useState('');
  const [evidenceBusy, setEvidenceBusy] = useState(false);
  const [investigators, setInvestigators] = useState([]);
  const [assigning, setAssigning] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [evidence, setEvidence] = useState([]);
  const [form, setForm] = useState({
    category: 'Phishing',
    title: '',
    description: '',
    suspiciousUrl: '',
    walletAddress: '',
    city: '',
    district: '',
    state: '',
    lat: '',
    lng: ''
  });

  const load = () =>
    api.get('/reports', { params: status ? { status } : {} })
      .then((r) => {
        setReports(r.data.reports || []);
        setErr('');
      })
      .catch((e) =>
        setErr(e.response?.data?.message || 'Could not load reports')
      );

  useEffect(() => {
    load();
  }, [status]);

  // Search is applied to the reports already loaded for the selected status.
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredReports = reports.filter((report) => {
    if (!normalizedSearch) return true;

    const searchableText = [
      report.referenceId,
      report.title,
      report.description,
      report.category,
      report.reporter?.name
    ].filter(Boolean).join(' ').toLowerCase();

    return searchableText.includes(normalizedSearch);
  });
  useEffect(() => {
  if (user.role !== 'admin') return;

  api.get('/admin/users')
    .then((r) => {
      setInvestigators(
        (r.data.users || []).filter(
          (u) => u.role === 'investigator' && u.active
        )
      );
    })
    .catch((e) => {
      setErr(
        e.response?.data?.message ||
        'Could not load investigators'
      );
    });
}, [user.role]);

  const changeForm = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const submitReport = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErr('');
    setMessage('');

    try {
      const body = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        if (value !== '') body.append(key, value);
      });
      Array.from(evidence).slice(0, 3).forEach((file) => {
        body.append('evidence', file);
      });

      await api.post('/reports', body);
      setMessage('Report submitted successfully.');
      setForm({
        category: 'Phishing', title: '', description: '', suspiciousUrl: '',
        walletAddress: '', city: '', district: '', state: '', lat: '', lng: ''
      });
      setEvidence([]);
      setShowForm(false);
      await load();
    } catch (e) {
      setErr(e.response?.data?.message || 'Could not submit report');
    } finally {
      setSubmitting(false);
    }
  };

  const update = async (id, s) => {
    await api.patch(`/reports/${id}/status`, { status: s });
    await load();
  };

  const openReport = async (report) => {
    setErr('');
    setMessage('');
    setPreviewUrl('');
    setPreviewName('');
    setPreviewType('');
    try {
      const response = await api.get(`/reports/${report._id}`);
      setSelected(response.data.report || response.data);
    } catch (e) {
      setErr(e.response?.data?.message || 'Could not load report details');
      setSelected(report);
    }
  };

  const refreshSelected = async () => {
    if (!selected?._id) return;
    const response = await api.get(`/reports/${selected._id}`);
    setSelected(response.data.report || response.data);
  };

  const addNote = async () => {
    if (!note.trim() || !selected) return;
    try {
      await api.post(`/reports/${selected._id}/notes`, { text: note.trim() });
      setNote('');
      setMessage('Private investigation note added.');
      await refreshSelected();
    } catch (e) {
      setErr(e.response?.data?.message || 'Could not save private note');
    }
  };

  const addPublicUpdate = async () => {
    if (!publicUpdate.trim() || !selected) return;
    try {
      await api.post(`/reports/${selected._id}/updates`, {
        text: publicUpdate.trim()
      });
      setPublicUpdate('');
      setMessage('Public update shared with the citizen.');
      await refreshSelected();
    } catch (e) {
      setErr(e.response?.data?.message || 'Could not post public update');
    }
  };

  const handleEvidence = async (file, mode) => {
    if (!selected?._id) return;
    const filename = file.filename || file.fileName || file.storedName || file.name;
    if (!filename) {
      setErr('Evidence filename is missing in the report data.');
      return;
    }

    setEvidenceBusy(true);
    setErr('');
    try {
      const response = await api.get(
        `/reports/${selected._id}/evidence/${encodeURIComponent(filename)}`,
        {
          responseType: 'blob',
          params: mode === 'download' ? { download: 'true' } : {}
        }
      );

      const blob = new Blob([response.data], {
        type: response.data?.type ||
          (file.mimetype === 'application/pdf'
            ? 'application/pdf'
            : file.mimetype || 'application/octet-stream')
      });
      const objectUrl = window.URL.createObjectURL(blob);

      if (mode === 'download') {
        const anchor = document.createElement('a');
        anchor.href = objectUrl;
        anchor.download = file.originalName || filename;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 1000);
      } else {
        setPreviewUrl((previous) => {
          if (previous) window.URL.revokeObjectURL(previous);
          return objectUrl;
        });
        setPreviewName(file.originalName || filename);
        setPreviewType(blob.type || file.mimetype || '');
      }
    } catch (e) {
      setErr(e.response?.data?.message || 'Could not open evidence file');
    } finally {
      setEvidenceBusy(false);
    }
  };

  useEffect(() => {
    return () => {
      if (previewUrl) window.URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const assignInvestigator = async (investigatorId) => {
  if (!selected || !investigatorId) return;

  setAssigning(true);
  setErr('');
  setMessage('');

  try {
    const response = await api.patch(
      `/admin/reports/${selected._id}/assign`,
      { investigatorId }
    );

    setSelected(response.data.report);
    setMessage('Report assigned to investigator successfully.');

    await load();
  } catch (e) {
    setErr(
      e.response?.data?.message ||
      'Could not assign investigator'
    );
  } finally {
    setAssigning(false);
  }
};

  return (
    <>
      <div className="pagehead">
        <div>
          <h1>Cybercrime Reports</h1>
          <p>Submit a cybercrime incident or review submitted reports.</p>
        </div>
        <button className="primary" onClick={() => {
          setShowForm(!showForm);
          setErr('');
          setMessage('');
        }}>
          {showForm ? 'Close form' : '＋ Create report'}
        </button>
      </div>

      {err && <div className="error">{err}</div>}
      {message && <div className="notice">{message}</div>}

      {showForm && (
        <div className="panel">
          <h2>Submit a cybercrime report</h2>
          <p className="hint">Enter accurate incident details. Add the location where the incident occurred, if known.</p>
          <form onSubmit={submitReport}>
            <label>Incident category</label>
            <select name="category" value={form.category} onChange={changeForm} required>
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>

            <label>Report title</label>
            <input name="title" value={form.title} onChange={changeForm} maxLength="120" placeholder="Short title of the incident" required />

            <label>Description</label>
            <textarea name="description" value={form.description} onChange={changeForm} maxLength="3000" rows="5" placeholder="Explain what happened, when it happened, and any relevant details" required />

            <label>Suspicious URL (optional)</label>
            <input name="suspiciousUrl" value={form.suspiciousUrl} onChange={changeForm} placeholder="https://..." />

            <label>Wallet address (optional)</label>
            <input name="walletAddress" value={form.walletAddress} onChange={changeForm} placeholder="Crypto wallet address" />

            <h3>Incident location (optional)</h3>
            <div className="grid2">
              <input name="city" value={form.city} onChange={changeForm} placeholder="City" />
              <input name="district" value={form.district} onChange={changeForm} placeholder="District" />
              <input name="state" value={form.state} onChange={changeForm} placeholder="State" />
              <input name="lat" type="number" step="any" value={form.lat} onChange={changeForm} placeholder="Latitude (optional)" />
              <input name="lng" type="number" step="any" value={form.lng} onChange={changeForm} placeholder="Longitude (optional)" />
            </div>
            <p className="hint">Only provide coordinates if you know the actual incident location. Do not guess.</p>

            <label>Evidence files (maximum 3)</label>
            <input type="file" multiple accept=".jpg,.jpeg,.png,.pdf,.txt" onChange={(e) => setEvidence(Array.from(e.target.files || []).slice(0, 3))} />
            <small className="hint">Selected files: {evidence.length}/3</small>

            <button className="primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit report'}
            </button>
          </form>
        </div>
      )}

      <div className="pagehead">
        <div><h2>Submitted reports</h2></div>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {['Submitted', 'Under Review', 'Investigation', 'Resolved', 'Closed'].map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
      </div>

      <div className="panel" style={{ marginBottom: 14 }}>
        <label htmlFor="report-search"><b>Search reports</b></label>
        <input
          id="report-search"
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by report title, reference ID, description, category or reporter..."
          aria-label="Search submitted reports"
        />
        <small className="hint">
          Showing {filteredReports.length} of {reports.length} reports.
        </small>
        {searchQuery && (
          <button
            type="button"
            className="tiny"
            onClick={() => setSearchQuery('')}
            style={{ marginTop: 8 }}
          >
            Clear search
          </button>
        )}
      </div>

      <div className="panel">
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>Reference</th>
                <th>Title</th>
                <th>Category</th>
                <th>Reporter</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredReports.map((r) => (
                <tr key={r._id}>
                  <td>{r.referenceId}</td>
                  <td>{r.title}</td>
                  <td>{r.category}</td>
                  <td>{r.reporter?.name || 'You'}</td>
                  <td><span className="status">{r.status}</span></td>
                  <td><button className="tiny" onClick={() => openReport(r)}>Open</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!reports.length && <Empty text="No reports found. Use Create report to submit an incident." />}
        {reports.length > 0 && filteredReports.length === 0 && (
          <Empty text="No reports match your search. Try a different title or reference ID." />
        )}
      </div>

      {selected && (
        <div className="modalback">
          <div className="modal">
            <button
              className="close"
              onClick={() => {
                setSelected(null);
                setPreviewUrl('');
                setPreviewName('');
                setPreviewType('');
                setNote('');
                setPublicUpdate('');
              }}
            >×</button>
            <h2>{selected.referenceId}</h2>
            <h3>{selected.title}</h3>
            <p>{selected.description}</p>
            <div className="citizen-updates">
              <h3>Public Investigation Updates</h3>
              {selected.publicUpdates?.length ? (
                selected.publicUpdates.map((item, index) => (
                  <div key={item._id || index} className="update-item">
                    <p>{item.text}</p>
                    <small>
                      {item.author?.name ? `${item.author.name} · ` : ''}
                      {item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}
                    </small>
                  </div>
                ))
              ) : <p className="hint">No public updates have been shared yet.</p>}
            </div>

            {user.role !== 'citizen' && (
              <div className="panel" style={{ marginTop: 14 }}>
                <h3>Private Investigation Notes</h3>
                <p className="hint">
                  These notes are visible only to authorized investigators and administrators.
                </p>
                {selected.notes?.length ? selected.notes.map((item, index) => (
                  <div className="update-item" key={item._id || index}>
                    <p>{item.text}</p>
                    <small>
                      {item.author?.name ? `${item.author.name} · ` : ''}
                      {item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}
                    </small>
                  </div>
                )) : <p className="hint">No private notes yet.</p>}
              </div>
            )}
            <p><b>Category:</b> {selected.category}</p>
            <p><b>URL:</b> {selected.suspiciousUrl || '—'}</p>
            <p><b>Wallet:</b> {selected.walletAddress || '—'}</p>
            <p><b>Location:</b> {[selected.location?.city, selected.location?.district, selected.location?.state].filter(Boolean).join(', ') || 'Not supplied'}</p>
            {selected.evidence?.length > 0 && (
              <div className="panel" style={{ marginTop: 14 }}>
                <h3>Attached Evidence</h3>
                {selected.evidence.map((file, index) => (
                  <div
                    key={file._id || file.filename || index}
                    className="update-item"
                    style={{
                      display: 'flex', alignItems: 'center',
                      justifyContent: 'space-between', flexWrap: 'wrap', gap: 10
                    }}
                  >
                    <span>{file.originalName || file.filename || `Evidence ${index + 1}`}</span>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="secondary"
                        disabled={evidenceBusy}
                        onClick={() => handleEvidence(file, 'preview')}
                      ><Eye size={15} /> Preview</button>
                      <button
                        type="button"
                        className="secondary"
                        disabled={evidenceBusy}
                        onClick={() => handleEvidence(file, 'download')}
                      ><Download size={15} /> Download</button>
                    </div>
                  </div>
                ))}
                {evidenceBusy && <p className="hint">Loading evidence...</p>}
                {previewUrl && (
                  <div style={{ marginTop: 14 }}>
                    <div style={{
                      display: 'flex', justifyContent: 'space-between',
                      alignItems: 'center', gap: 8
                    }}>
                      <b>Preview: {previewName}</b>
                      <button
                        type="button"
                        className="tiny"
                        onClick={() => {
                          setPreviewUrl('');
                          setPreviewName('');
                          setPreviewType('');
                        }}
                      >Close preview</button>
                    </div>
                    {previewType.startsWith('image/') ? (
                      <img
                        src={previewUrl}
                        alt={previewName}
                        style={{
                          display: 'block', maxWidth: '100%', maxHeight: 480,
                          objectFit: 'contain', marginTop: 10
                        }}
                      />
                    ) : previewType === 'application/pdf' ||
                      previewName.toLowerCase().endsWith('.pdf') ? (
                      <iframe
                        title={`Preview ${previewName}`}
                        src={previewUrl}
                        style={{
                          width: '100%', height: 480, border: '1px solid #ddd',
                          borderRadius: 8, marginTop: 10
                        }}
                      />
                    ) : (
                      <p className="hint">
                        This file type cannot be previewed in the browser. Use Download instead.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {user.role !== 'citizen' && (
              <>
                
<div className="report-actions">
  <div className="form-group">
    <label>Update Status</label>
    <select
      value={selected.status}
      onChange={(e) => {
        const nextStatus = e.target.value;
        update(selected._id, nextStatus)
          .then(() => setSelected({ ...selected, status: nextStatus }))
          .catch((e) =>
            setErr(e.response?.data?.message || 'Could not update status')
          );
      }}
    >
      {['Submitted', 'Under Review', 'Investigation', 'Resolved', 'Closed'].map((x) => (
        <option key={x} value={x}>{x}</option>
      ))}
    </select>
  </div>

  <div className="form-group">
    <label>Public Update (visible to the citizen)</label>
    <textarea
      value={publicUpdate}
      onChange={(e) => setPublicUpdate(e.target.value)}
      placeholder="Share a progress update with the report owner..."
    />
    <button
      type="button"
      className="secondary"
      onClick={addPublicUpdate}
      disabled={!publicUpdate.trim()}
    >
      Publish Update
    </button>
  </div>

  <div className="form-group">
    <label>Private Investigation Note</label>
    <textarea
      value={note}
      onChange={(e) => setNote(e.target.value)}
      placeholder="Add an internal note (not visible to the citizen)..."
    />
    {user.role === 'admin' && (
  <div className="assign-section">
    <label>Assign Investigator</label>

    <select
      value={selected.assignedTo?._id || ''}
      disabled={assigning || investigators.length === 0}
      onChange={(e) => assignInvestigator(e.target.value)}
    >
      <option value="">
        {investigators.length === 0
          ? 'No active investigators available'
          : 'Select an investigator'}
      </option>

      {investigators.map((investigator) => (
        <option key={investigator._id} value={investigator._id}>
          {investigator.name} ({investigator.email})
        </option>
      ))}
    </select>

    {assigning && <small>Assigning report...</small>}

    <p className="hint">
      Current assignment: {selected.assignedTo?.name || 'Not assigned'}
    </p>
  </div>
)}
    <button
      type="button"
      className="primary"
      onClick={addNote}
      disabled={!note.trim()}
    >
      Save Private Note
    </button>
  </div>
</div>

              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function Phishing() {
  const [url, setUrl] = useState('');
  const [result, setResult] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    setResult(null);

    try {
      const r = await api.post('/intelligence/url-check', { url });
      setResult(r.data);
    } catch (e) {
      setErr(e.response?.data?.message || 'Check failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="pagehead">
        <div>
          <h1>Phishing URL Check</h1>
          <p>Check a suspicious link against available threat intelligence.</p>
        </div>
      </div>

      <div className="panel narrow">
        <form onSubmit={run}>
          <label>Website URL</label>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com"
            required
          />

          <button className="primary" disabled={busy}>
            {busy ? 'Checking...' : 'Analyze URL'}
          </button>
        </form>

        {err && <div className="error">{err}</div>}

        {result && (
          <div className="result">
            <span className={`risk ${result.risk.toLowerCase()}`}>
              {result.risk} RISK
            </span>

            <h2>
              {result.malicious
                ? 'Threat indicator found'
                : 'No confirmed threat match'}
            </h2>

            <p>
              <b>Source:</b> {result.source} {result.demo ? '(DEMO)' : ''}
            </p>

            {result.reasons.map((x, i) => <p key={i}>• {x}</p>)}
            <small>{result.checkedUrl}</small>
          </div>
        )}

        <p className="hint">
          A clean result does not guarantee a website is safe. Never enter
          passwords or payment details on an untrusted site.
        </p>
      </div>
    </>
  );
}

function formatBaseUnits(rawValue, decimals, maxFractionDigits = 8) {
  if (rawValue === null || rawValue === undefined || rawValue === '') {
    return 'Not supplied';
  }

  try {
    const raw = BigInt(String(rawValue));
    const negative = raw < 0n;
    const absolute = negative ? -raw : raw;
    const divisor = 10n ** BigInt(decimals);
    const whole = absolute / divisor;
    const fraction = absolute % divisor;

    let fractionText = fraction
      .toString()
      .padStart(decimals, '0')
      .slice(0, maxFractionDigits)
      .replace(/0+$/, '');

    return `${negative ? '-' : ''}${whole.toString()}${
      fractionText ? `.${fractionText}` : ''
    }`;
  } catch {
    return String(rawValue);
  }
}

function formatLabel(value) {
  if (!value) return 'Unknown';

  return String(value)
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function Crypto() {
  const [address, setAddress] = useState('');
  const [chain, setChain] = useState('ethereum');
  const [result, setResult] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [prices, setPrices] = useState(null);
  const [priceErr, setPriceErr] = useState('');

  useEffect(() => {
    let active = true;

    const loadPrices = async () => {
      try {
        const response = await api.get('/intelligence/crypto-prices');

        if (active) {
          setPrices(response.data);
          setPriceErr('');
        }
      } catch (e) {
        if (active) {
          setPriceErr(
            e.response?.data?.message || 'Live price data is unavailable'
          );
        }
      }
    };

    loadPrices();

    return () => {
      active = false;
    };
  }, []);

  const run = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    setResult(null);

    try {
      const r = await api.post('/intelligence/wallet-check', {
        address: address.trim(),
        chain
      });
      setResult(r.data);
    } catch (e) {
      setErr(e.response?.data?.message || 'Lookup failed');
    } finally {
      setBusy(false);
    }
  };

  const selectedCoin = chain === 'bitcoin'
    ? prices?.prices?.bitcoin
    : prices?.prices?.ethereum;

  const balanceDecimals = chain === 'bitcoin' ? 8 : 18;
  const balanceUnit = chain === 'bitcoin' ? 'BTC' : 'ETH';

  const formattedBalance = result
    ? formatBaseUnits(result.balance, balanceDecimals)
    : null;

  const estimatedValue =
    formattedBalance &&
    selectedCoin?.price !== undefined &&
    formattedBalance !== 'Not supplied'
      ? Number(formattedBalance) * Number(selectedCoin.price)
      : null;

  const money = (value) => {
    if (
      value === null ||
      value === undefined ||
      !Number.isFinite(Number(value))
    ) {
      return 'Not available';
    }

    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: (prices?.currency || 'usd').toUpperCase(),
      maximumFractionDigits: 2
    }).format(Number(value));
  };

  return (
    <>
      <div className="pagehead">
        <div>
          <h1>Crypto Wallet Tracker</h1>
          <p>Inspect publicly available blockchain activity and live market prices.</p>
        </div>
      </div>

      <div className="panel">
        <h2>Live cryptocurrency prices</h2>

        {priceErr && <div className="error">{priceErr}</div>}

        {prices?.prices ? (
          <div className="stats">
            {[
              ['Bitcoin', prices.prices.bitcoin],
              ['Ethereum', prices.prices.ethereum]
            ].map(([name, coin]) => (
              <div className="stat" key={name}>
                <div className="muted">
                  {name} ({coin?.symbol || (name === 'Bitcoin' ? 'BTC' : 'ETH')})
                </div>

                <strong>{money(coin?.price)}</strong>

                <small>
                  24h change:{' '}
                  {coin?.change24h === null || coin?.change24h === undefined
                    ? 'Not available'
                    : `${Number(coin.change24h).toFixed(2)}%`}
                </small>
              </div>
            ))}
          </div>
        ) : (
          !priceErr && <p className="hint">Loading live prices...</p>
        )}

        <small className="hint">
          Price source: {prices?.source || 'CoinGecko'}.
        </small>
      </div>

      <div className="panel narrow">
        <form onSubmit={run}>
          <label>Blockchain</label>

          <select
            value={chain}
            onChange={(e) => {
              setChain(e.target.value);
              setResult(null);
              setErr('');
            }}
          >
            <option value="ethereum">Ethereum</option>
            <option value="bitcoin">Bitcoin</option>
          </select>

          <label>Wallet address</label>

          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Paste wallet address"
            required
          />

          <button className="primary" disabled={busy}>
            {busy ? 'Looking up...' : 'Track wallet'}
          </button>
        </form>

        {err && <div className="error">{err}</div>}

        {result && (
          <div className="result">
            <span className="risk medium">
              {result.demo ? 'DEMO DATA' : 'PUBLIC DATA'}
            </span>

            <h3>Wallet activity</h3>

            <p><b>Chain:</b> {result.chain}</p>
            <p className="break"><b>Address:</b> {result.address}</p>

            <p>
              <b>Balance:</b> {formattedBalance} {balanceUnit}
            </p>

            <p>
              <b>Estimated wallet value:</b>{' '}
              {estimatedValue === null
                ? 'Not available'
                : money(estimatedValue)}
            </p>

            <small className="hint">
              Balance is converted from {chain === 'bitcoin' ? 'satoshi' : 'wei'}.
              Estimated value uses the current market price and may change.
            </small>

            <h3>Recent transactions</h3>

            {result.transactions?.length ? (
              result.transactions.map((t, i) => (
                <div className="tx" key={t.hash || i}>
                  <b>Transaction {i + 1}</b>

                  <p className="break">{t.hash}</p>

                  <small>
                    <div>
                      Date: {t.timestamp
                        ? new Date(t.timestamp).toLocaleString()
                        : 'Timestamp unavailable'}
                    </div>

                    <div>
                      Amount: {t.amount !== null && t.amount !== undefined
                        ? `${formatBaseUnits(t.amount, balanceDecimals)} ${balanceUnit}`
                        : 'Amount unavailable'}
                    </div>

                    <div>
                      Direction: {formatLabel(t.direction)}
                    </div>

                    <div>
                      Status: {formatLabel(t.status)}
                    </div>
                  </small>

                  {t.explorerUrl && (
                    <p>
                      <a
                        href={t.explorerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View on Blockchain Explorer ↗
                      </a>
                    </p>
                  )}
                </div>
              ))
            ) : (
              <p className="hint">No transaction records were returned.</p>
            )}

            {result.note && <p className="hint">{result.note}</p>}
          </div>
        )}
      </div>
    </>
  );
}



function Analytics() {
  const [data, setData] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [locationSearch, setLocationSearch] = useState('');

  useEffect(() => {
    api.get('/intelligence/analytics')
      .then((r) => setData(r.data))
      .catch((e) => console.error('Analytics error:', e));
  }, []);

  const locations = (data?.locations || []).filter((r) => {
    const lat = Number(r.location?.lat);
    const lng = Number(r.location?.lng);

    return Number.isFinite(lat) && Number.isFinite(lng) &&
      lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
  });
  const filteredLocations = locations.filter((report) => {
  const categoryMatch =
    categoryFilter === 'All' || report.category === categoryFilter;

  const statusMatch =
    statusFilter === 'All' || report.status === statusFilter;

  const reportDate = report.createdAt
    ? new Date(report.createdAt)
    : null;

  const fromMatch =
    !dateFrom ||
    (reportDate && reportDate >= new Date(dateFrom));

  const toDate = dateTo ? new Date(dateTo + 'T23:59:59') : null;

  const toMatch =
    !dateTo ||
    (reportDate && reportDate <= toDate);
      const searchText = locationSearch.toLowerCase().trim();

const locationMatch =
  !searchText ||
  (report.location?.city || '').toLowerCase().includes(searchText) ||
  (report.location?.district || '').toLowerCase().includes(searchText);
  return categoryMatch && statusMatch && fromMatch && toMatch && locationMatch;
  });
  const densityGroups = Object.values(
  filteredLocations.reduce((groups, report) => {
      const lat = Number(report.location.lat);
      const lng = Number(report.location.lng);
      const key = `${lat.toFixed(3)},${lng.toFixed(3)}`;

      if (!groups[key]) {
        groups[key] = { lat, lng, count: 0, reports: [] };
      }

      groups[key].count++;
      groups[key].reports.push(report);
      return groups;
    }, {})
  );


  const center = filteredLocations.length
  ? [
      Number(filteredLocations[0].location.lat),
      Number(filteredLocations[0].location.lng)
    ]
  : [20.5937, 78.9629];

  return (
    <>
      <div className="pagehead">
        <div>
          <h1>Cybercrime Intelligence</h1>
          <p>Complaint patterns based on submitted reports.</p>
        </div>
      </div>

      <div className="grid2">
        <div className="panel">
          <h2>Reports by category</h2>
          {data?.byCategory?.length ? (
            data.byCategory.map((x) => (
              <div className="barrow" key={x._id}>
                <span>{x._id}</span>
                <div className="bar">
                  <i style={{
                    width: `${Math.max(4, x.count / Math.max(...data.byCategory.map(y => y.count)) * 100)}%`
                  }} />
                </div>
                <b>{x.count}</b>
              </div>
            ))
          ) : <Empty text="No category data yet." />}
        </div>

        <div className="panel">
          <h2>Reports by status</h2>
          {data?.byStatus?.length ? (
            data.byStatus.map((x) => (
              <div className="barrow" key={x._id}>
                <span>{x._id}</span>
                <div className="bar">
                  <i style={{
                    width: `${Math.max(4, x.count / Math.max(...data.byStatus.map(y => y.count)) * 100)}%`
                  }} />
                </div>
                <b>{x.count}</b>
              </div>
            ))
          ) : <Empty text="No status data yet." />}
        </div>
      </div>

      <div className="panel" style={{ marginTop: 20 }}>
        <h2>Cybercrime Geographical Map</h2>
        <p>Geographical distribution and density of reported incidents.</p>

  <div style={{ marginTop: 15, marginBottom: 15 }}>
    <label><strong>Filter by Category:</strong></label>

    <select
      value={categoryFilter}
      onChange={(e) => setCategoryFilter(e.target.value)}
      style={{
        marginLeft: 10,
        padding: 8,
        borderRadius: 6,
        border: '1px solid #ccc'
      }}
    >
      <option value="All">All Categories</option>
      <option value="Phishing">Phishing</option>
      <option value="Crypto Fraud">Crypto Fraud</option>
      <option value="Investment Scam">Investment Scam</option>
      <option value="UPI/Payment Fraud">UPI/Payment Fraud</option>
      <option value="Identity Impersonation">Identity Impersonation</option>
      <option value="Other">Other</option>
    </select>
    
  </div>
      {/* Date Filter */}
<div style={{ marginTop: 15, marginBottom: 15 }}>
  <label><strong>From Date:</strong></label>
  <input
    type="date"
    value={dateFrom}
    onChange={(e) => setDateFrom(e.target.value)}
    style={{ marginLeft: 10, padding: 8 }}
  />

  <label style={{ marginLeft: 20 }}>
    <strong>To Date:</strong>
  </label>
  <input
    type="date"
    value={dateTo}
    onChange={(e) => setDateTo(e.target.value)}
    style={{ marginLeft: 10, padding: 8 }}
  />
</div>
{/* City / District Search */}
<div style={{ marginTop: 15, marginBottom: 15 }}>
  <label><strong>Search City / District:</strong></label>
  <input
    type="text"
    placeholder="Enter city or district..."
    value={locationSearch}
    onChange={(e) => setLocationSearch(e.target.value)}
    style={{
      marginLeft: 10,
      padding: 8,
      borderRadius: 6,
      border: '1px solid #ccc'
    }}
  />
</div>
<div>
  <label>Filter by Status:</label>
  <select
    value={statusFilter}
    onChange={(e) => setStatusFilter(e.target.value)}
  >
    <option value="All">All</option>
    <option value="Submitted">Submitted</option>
    <option value="Under Review">Under Review</option>
    <option value="Investigation">Investigation</option>
    <option value="Resolved">Resolved</option>
    <option value="Closed">Closed</option>
  </select>
</div>

        {locations.length > 0 ? (
          <MapContainer
            center={center}
            zoom={locations.length === 1 ? 10 : 5}
            scrollWheelZoom={true}
            style={{
              height: '450px',
              width: '100%',
              borderRadius: '10px',
              marginTop: '15px'
            }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {densityGroups.map((group, index) => (
              <Circle
                key={`density-${index}`}
                center={[group.lat, group.lng]}
                radius={250 + group.count * 150}
                pathOptions={{
                  color: group.count >= 5 ? '#dc2626' :
                    group.count >= 3 ? '#ea580c' : '#eab308',
                  fillColor: group.count >= 5 ? '#ef4444' :
                    group.count >= 3 ? '#f97316' : '#facc15',
                  fillOpacity: 0.25,
                  weight: 2
                }}
              >
                <Popup>
                  <strong>Report Density</strong>
                  <br />
                  Reports in this area: {group.count}
                </Popup>
              </Circle>
            ))}

            {filteredLocations.map((report) => (
              <Marker
                key={report._id || report.referenceId}
                position={[
                  Number(report.location.lat),
                  Number(report.location.lng)
                ]}
              >
                <Popup>
                  <strong>{report.category}</strong>
                  <br />
                  Reference: {report.referenceId}
                  <br />
                  Status: {report.status}
                  <br />
                  Title: {report.title}
                  <br />
                  City: {report.location.city || 'Not provided'}
                  <br />
                  District: {report.location.district || 'Not provided'}
                  <br />
                  State: {report.location.state || 'Not provided'}
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        ) : (
          <Empty text="No reports with valid geographical coordinates yet." />
        )}

        <div style={{ marginTop: 15 }}>
          <h3>Map Legend</h3>
          <p>
            <span style={{ color: '#eab308' }}>●</span> Low density{' '}
            <span style={{ color: '#ea580c' }}>●</span> Medium density{' '}
            <span style={{ color: '#dc2626' }}>●</span> High density
          </p>
          <p><strong>Total reports with coordinates:</strong> {filteredLocations.length}</p>
          <p><strong>Distinct report areas:</strong> {densityGroups.length}</p>
        </div>
      </div>

      <div className="notice">
        Density circles group reports with nearby coordinates rounded to
        three decimal places. Individual markers show each report.
        Only submitted geographical coordinates are used.
      </div>
    </>
  );
}


export default function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cs_user'));
    } catch {
      return null;
    }
  });

  const logout = () => {
    localStorage.removeItem('cs_token');
    localStorage.removeItem('cs_user');
    setUser(null);
  };

  if (!user) {
    return <Login onLogin={setUser} />;
  }

  return (
    <Shell user={user} onLogout={logout}>
      <Routes>
        <Route path="/" element={<Dashboard user={user} />} />
        <Route path="/reports" element={<Reports user={user} />} />
        <Route path="/phishing" element={<Phishing />} />
        <Route path="/crypto" element={<Crypto />} />
        <Route path="/analytics" element={<Analytics />} />

        <Route
  path="/users"
  element={
    user.role === 'admin'
      ? <ManageUsers />
      : <Navigate to="/" />
  }
/>

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Shell>
  );
}
