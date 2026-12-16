import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowUpRight, Bell, Check, CheckCircle2,
  ChevronDown, ChevronRight, CircleAlert, Clock3, CookingPot, ExternalLink,
  FileClock, Filter, Flame, LayoutDashboard, LifeBuoy, LoaderCircle, MapPin,
  Plus, Search, Send, ShieldCheck, Snowflake, Store, TicketCheck,
  Wrench, X, Zap,
} from "lucide-react";

const API = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:5000/api" : "")
).trim().replace(/\/+$/, "");
const SUMMARY_FIELDS = ["open_count", "breached_count", "escalating_count", "resolved_count"];
const OUTLETS = [
  "Madhapur Kitchen", "Gachibowli Kitchen", "Kondapur Kitchen", "Banjara Hills Kitchen",
];
const EQUIPMENT = [
  "Chiller / Freezer", "Gas / Exhaust", "POS / Billing", "Plumbing / Electrical",
];
const STATUSES = ["Open", "Technician Assigned", "In Progress", "Resolved"];
const VENDORS = [
  "CoolTech Refrigeration", "SafeFlame Gas Works", "PosiFix IT Support", "QuickFix Facility Services",
];
const SLA_PREVIEW = {
  "Chiller / Freezer": { priority: "Critical", time: "2 hours", icon: Snowflake },
  "Gas / Exhaust": { priority: "Critical", time: "2 hours", icon: Flame },
  "POS / Billing": { priority: "High", time: "4 hours", icon: LayoutDashboard },
  "Plumbing / Electrical": { priority: "Standard", time: "24 hours", icon: Wrench },
};

function apiUrl(path) {
  return `${API}/${path.replace(/^\/+/, "")}`;
}

async function request(path, options = {}) {
  if (!API) {
    throw new Error("VITE_API_URL is missing. Set it to the Flask API URL ending in /api, then redeploy.");
  }
  if (!API.endsWith("/api") || (import.meta.env.PROD && !API.startsWith("https://"))) {
    throw new Error("VITE_API_URL must be the HTTPS Flask API base URL ending in /api.");
  }
  const response = await fetch(apiUrl(path), {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });
  let body;
  try {
    body = await response.json();
  } catch {
    if (!response.ok) throw new Error(`Request failed (${response.status})`);
    throw new Error("The Flask API returned a page instead of JSON. Check VITE_API_URL and redeploy.");
  }
  if (!response.ok) throw new Error(body?.error || `Request failed (${response.status})`);
  return body;
}

function requireTicketResponse(data) {
  if (
    !data ||
    !Array.isArray(data.tickets) ||
    !data.summary ||
    SUMMARY_FIELDS.some((field) => !Number.isFinite(data.summary[field]))
  ) {
    throw new Error("The API response is not a KitchenPulse ticket response. Check VITE_API_URL.");
  }
  return data;
}

function formatRemaining(seconds) {
  if (seconds < 0) {
    const overdue = Math.floor(Math.abs(seconds) / 60);
    if (overdue < 1) return "Just breached";
    if (overdue < 60) return `Overdue by ${overdue}m`;
    return `Overdue by ${Math.floor(overdue / 60)}h ${overdue % 60}m`;
  }
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 1) return "<1m left";
  if (minutes < 60) return `${minutes}m left`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours}h ${remainder}m left` : `${hours}h left`;
}

function slaDisplay(ticket, now) {
  if (ticket.status === "Resolved") return { state: "RESOLVED", label: "Resolved", tone: "neutral" };
  const seconds = (new Date(ticket.sla_deadline).getTime() - now) / 1000;
  if (seconds < 0) return { state: "SLA BREACHED", label: formatRemaining(seconds), tone: "red" };
  if (seconds <= 1800) return { state: "ESCALATING SOON", label: formatRemaining(seconds), tone: "amber" };
  return { state: "ON TRACK", label: formatRemaining(seconds), tone: "green" };
}

function IconMark({ className = "" }) {
  return <span className={`icon-mark ${className}`}><CookingPot size={20} strokeWidth={2.2} /></span>;
}

function Badge({ children, tone = "neutral", dot = false }) {
  return <span className={`badge badge-${tone}`}>{dot && <i />}{children}</span>;
}

function SlaBadge({ ticket, now }) {
  const sla = slaDisplay(ticket, now);
  return <span className={`sla-chip sla-${sla.tone}`}><span className="sla-dot" />{sla.label}</span>;
}

function Priority({ value }) {
  const tone = value === "Critical" ? "critical" : value === "High" ? "high" : "standard";
  return <span className={`priority priority-${tone}`}><span />{value}</span>;
}

function StatusBadge({ status }) {
  const tone = status === "Resolved" ? "green" : status === "In Progress" ? "blue" : status === "Technician Assigned" ? "violet" : "neutral";
  return <Badge tone={tone} dot>{status}</Badge>;
}

function Header({ view, setView, onRefresh }) {
  return (
    <header className="topbar">
      <a className="brand" href="#" onClick={(event) => event.preventDefault()}>
        <IconMark /><span className="brand-name">kitchen<span>pulse</span></span>
        <span className="brand-divider" />
        <span className="brand-caption">FIELD OPERATIONS</span>
      </a>
      <nav className="main-tabs" aria-label="Main navigation">
        <button className={`tab-button ${view === "ops" ? "active" : ""}`} onClick={() => setView("ops")}>
          <LayoutDashboard size={16} />Ops command
        </button>
        <button className={`tab-button ${view === "portal" ? "active" : ""}`} onClick={() => setView("portal")}>
          <Store size={16} />Outlet portal
        </button>
      </nav>
      <div className="topbar-right">
        <span className="live-indicator"><i /> Live system</span>
        <button className="icon-button notification-button" aria-label="Notifications" onClick={onRefresh}>
          <Bell size={18} /><i className="notification-dot" />
        </button>
        <span className="avatar">OP</span>
        <div className="profile-label"><strong>Ops team</strong><small>Central operations</small></div>
      </div>
    </header>
  );
}

function PageHeading({ eyebrow, title, description, right }) {
  return (
    <div className="page-heading">
      <div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>
      {right && <div className="heading-actions">{right}</div>}
    </div>
  );
}

function KpiCard({ label, value, detail, tone, icon: Icon, trend }) {
  return (
    <article className={`kpi-card kpi-${tone}`}>
      <div className="kpi-top"><span className="kpi-icon"><Icon size={18} /></span><span className="kpi-trend">{trend}</span></div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-bottom"><strong>{label}</strong><span>{detail}</span></div>
    </article>
  );
}

function EmptyState({ title, message }) {
  return <div className="empty-state"><span><TicketCheck size={23} /></span><strong>{title}</strong><p>{message}</p></div>;
}

function TicketTable({ tickets, now, onManage }) {
  if (!tickets.length) return <EmptyState title="Nothing in this queue" message="Try changing your filters or check back when a ticket comes in." />;
  return (
    <>
      <div className="table-scroll">
        <table className="ticket-table">
          <thead><tr>
            <th>Ticket</th><th>Outlet</th><th>Equipment & issue</th><th>Priority</th><th>SLA status</th><th>Assigned vendor</th><th>Status</th><th />
          </tr></thead>
          <tbody>{tickets.map((ticket) => (
            <tr key={ticket.id}>
              <td><span className="ticket-code">{ticket.ticket_code}</span><small>{new Date(ticket.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</small></td>
              <td><span className="outlet-cell"><MapPin size={14} />{ticket.outlet_name.replace(" Kitchen", "")}</span></td>
              <td className="issue-cell"><strong>{ticket.equipment_category}</strong><span title={ticket.issue_summary}>{ticket.issue_summary}</span></td>
              <td><Priority value={ticket.priority} /></td>
              <td><SlaBadge ticket={ticket} now={now} /></td>
              <td className="vendor-cell">{ticket.assigned_vendor || <span className="unassigned">Unassigned</span>}</td>
              <td><StatusBadge status={ticket.status} /></td>
              <td><button className="manage-button" onClick={() => onManage(ticket)}>Manage<ChevronRight size={14} /></button></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div className="table-footer"><span>Showing <strong>{tickets.length}</strong> {tickets.length === 1 ? "ticket" : "tickets"}</span><span><i className="mini-live" /> Queue updates live</span></div>
    </>
  );
}

function OpsView({ tickets, summary, now, onManage, onReset, loading, resetting, filters, setFilters, error }) {
  const urgentCount = summary.breached_count + summary.escalating_count;
  return (
    <main className="page-shell">
      <PageHeading eyebrow={`${new Date(now).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })} · Hyderabad, IN`} title="Operations command" description="A clear view of every kitchen, every repair, and every SLA." right={
        <span className="coverage-pill"><Activity size={15} /> <strong>4</strong> outlets monitored</span>
      } />
      {error && <p className="api-status-note" role="status"><CircleAlert size={14} />{error}</p>}
      <section className="kpi-grid" aria-label="Ticket summary">
        <KpiCard label="Open tickets" value={summary.open_count ?? 0} detail="Across all outlets" tone="dark" icon={TicketCheck} trend={<ArrowUpRight size={15} />} />
        <KpiCard label="SLA breached" value={summary.breached_count ?? 0} detail={summary.breached_count ? "Needs immediate attention" : "All clear right now"} tone="red" icon={CircleAlert} trend={summary.breached_count ? "ACTION" : "CLEAR"} />
        <KpiCard label="Escalating < 30m" value={summary.escalating_count ?? 0} detail="Approaching their deadline" tone="amber" icon={Clock3} trend={urgentCount ? <ArrowUpRight size={15} /> : "CLEAR"} />
        <KpiCard label="Resolved" value={summary.resolved_count ?? 0} detail="Completed service calls" tone="green" icon={ShieldCheck} trend={<Check size={15} />} />
      </section>
      <section className="queue-section">
        <div className="section-heading">
          <div className="queue-title"><span className="section-icon"><Zap size={17} /></span><div><h2>Maintenance queue</h2><p>Sorted by SLA urgency <span className="separator-dot">·</span> {tickets.length} tickets</p></div></div>
          <button className="reset-button" onClick={onReset} disabled={resetting}><Activity size={14} />{resetting ? "Resetting…" : "Reset demo data"}</button>
        </div>
        <div className="filter-toolbar">
          <div className="filter-label"><Filter size={15} />Filters</div>
          <label className="filter-select"><span className="sr-only">Filter by status</span><select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option>All</option>{STATUSES.map((status) => <option key={status}>{status}</option>)}
          </select><ChevronDown size={14} /></label>
          <label className="filter-select"><span className="sr-only">Filter by outlet</span><select value={filters.outlet} onChange={(e) => setFilters({ ...filters, outlet: e.target.value })}>
            <option>All</option>{OUTLETS.map((outlet) => <option key={outlet}>{outlet}</option>)}
          </select><ChevronDown size={14} /></label>
          {(filters.status !== "All" || filters.outlet !== "All") && <button className="clear-filters" onClick={() => setFilters({ status: "All", outlet: "All" })}>Clear filters <X size={13} /></button>}
          <span className="queue-urgent">{urgentCount ? <><i />{urgentCount} need attention</> : <><CheckCircle2 size={14} />No urgent tickets</>}</span>
        </div>
        {loading ? <div className="loading-state"><LoaderCircle className="spin" size={22} />Loading maintenance queue…</div> : <TicketTable tickets={tickets} now={now} onManage={onManage} />}
      </section>
      <footer className="page-footer"><span>KitchenPulse <span className="footer-dot">·</span> Keeping every kitchen in service</span><span>Secure operations portal <ShieldCheck size={13} /></span></footer>
    </main>
  );
}

function Stepper({ status }) {
  const active = Math.max(0, STATUSES.indexOf(status));
  return <div className="stepper" aria-label={`Ticket status: ${status}`}>
    {STATUSES.map((step, index) => <div key={step} className={`step ${index <= active ? "step-done" : ""} ${index === active ? "step-current" : ""}`}>
      <span className="step-circle">{index < active ? <Check size={13} /> : index + 1}</span><span className="step-label">{step}</span>
    </div>)}
  </div>;
}

function PortalView({ tickets, now, onCreated, loading, apiError }) {
  const [form, setForm] = useState({ outlet_name: "", equipment_category: "", issue_summary: "", reported_by: "" });
  const [lookup, setLookup] = useState("");
  const [latest, setLatest] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const preview = form.equipment_category ? SLA_PREVIEW[form.equipment_category] : null;
  const PreviewIcon = preview?.icon;
  const displayedError = error || apiError;
  const visibleTickets = useMemo(() => {
    const query = lookup.trim().toLowerCase();
    return tickets.filter((ticket) => !query ||
      ticket.ticket_code.toLowerCase().includes(query) ||
      ticket.outlet_name.toLowerCase().includes(query) ||
      ticket.issue_summary.toLowerCase().includes(query));
  }, [tickets, lookup]);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const created = await request("/tickets", { method: "POST", body: JSON.stringify(form) });
      setLatest(created);
      setForm({ outlet_name: "", equipment_category: "", issue_summary: "", reported_by: "" });
      await onCreated(created);
    } catch (caught) {
      setError(caught.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-shell portal-shell">
      <PageHeading eyebrow="OUTLET MANAGER PORTAL" title="Keep your kitchen running." description="Raise a repair request and our central team will take it from here." right={<span className="portal-access"><ShieldCheck size={15} />No sign-in required</span>} />
      {displayedError && <div className="alert alert-error"><CircleAlert size={17} />{displayedError}</div>}
      <div className="portal-grid">
        <section className="form-card">
          <div className="form-card-heading"><span className="form-heading-icon"><Plus size={18} /></span><div><h2>Raise a maintenance ticket</h2><p>Tell us what needs attention at your outlet.</p></div></div>
          <form onSubmit={submit}>
            <label className="field-label">Your outlet <span>*</span>
              <span className="select-wrap"><select required value={form.outlet_name} onChange={(e) => setForm({ ...form, outlet_name: e.target.value })}>
                <option value="">Select your kitchen</option>{OUTLETS.map((outlet) => <option key={outlet}>{outlet}</option>)}
              </select><ChevronDown size={16} /></span>
            </label>
            <div className="field-label">Equipment category <span>*</span></div>
            <div className="equipment-options">
              {EQUIPMENT.map((equipment) => {
                const EquipmentIcon = SLA_PREVIEW[equipment].icon;
                return <button type="button" key={equipment} className={`equipment-option ${form.equipment_category === equipment ? "selected" : ""}`} onClick={() => setForm({ ...form, equipment_category: equipment })}>
                  <span className="equipment-icon"><EquipmentIcon size={18} /></span><span>{equipment}</span>{form.equipment_category === equipment && <Check size={15} className="equipment-check" />}
                </button>;
              })}
            </div>
            {preview && <div className="sla-preview"><span className="preview-icon">{PreviewIcon && <PreviewIcon size={16} />}</span><span><strong>{preview.priority} priority</strong><small>Response SLA: {preview.time}</small></span><Badge tone={preview.priority === "Critical" ? "red" : preview.priority === "High" ? "amber" : "green"}>{preview.time}</Badge></div>}
            <label className="field-label">What’s the issue? <span>*</span>
              <textarea required minLength="4" maxLength="500" rows="3" placeholder="Describe what’s happening and where…" value={form.issue_summary} onChange={(e) => setForm({ ...form, issue_summary: e.target.value })} />
              <span className="field-hint">Be specific so we can send the right technician. Max 500 characters.</span>
            </label>
            <label className="field-label">Your name <span>*</span>
              <input required maxLength="120" placeholder="e.g. Ananya Rao" value={form.reported_by} onChange={(e) => setForm({ ...form, reported_by: e.target.value })} />
            </label>
            <button type="submit" className="submit-button" disabled={submitting || !form.equipment_category}>
              {submitting ? <><LoaderCircle className="spin" size={17} />Sending request…</> : <>Submit maintenance request <Send size={16} /></>}
            </button>
            <p className="form-footnote"><ShieldCheck size={13} />Your request is routed securely to central operations.</p>
          </form>
        </section>
        <aside className="portal-aside">
          {latest ? <section className="confirmation-card">
            <div className="confirmation-top"><span className="confirmation-icon"><CheckCircle2 size={22} /></span><Badge tone="green" dot>Request received</Badge></div>
            <div className="confirmation-kicker">YOUR TICKET</div><div className="confirmation-id">{latest.ticket_code}</div>
            <p className="confirmation-issue">{latest.issue_summary}</p>
            <div className="confirmation-meta"><span><MapPin size={14} />{latest.outlet_name}</span><SlaBadge ticket={latest} now={now} /></div>
            <div className="confirmation-divider" /><div className="timeline-title"><span>Live status</span><span>Just now</span></div>
            <Stepper status={latest.status} />
            <p className="confirmation-note">We’ll notify your central operations team. Keep this ticket ID to track progress.</p>
          </section> : <section className="portal-note-card">
            <div className="portal-note-art"><div className="art-glow" /><div className="art-card art-card-back"><span /><span /><span /></div><div className="art-card art-card-front"><span className="art-check"><Check size={18} /></span><div><b>Service request</b><i>Routed to the right team</i></div><ChevronRight size={16} /></div><span className="art-spark art-spark-one">✳</span><span className="art-spark art-spark-two">✳</span></div>
            <div className="portal-note-content"><span className="eyebrow">BUILT FOR BUSY TEAMS</span><h3>One less thing to worry about.</h3><p>Your request is automatically prioritized and routed to a qualified service partner — no calls, no chasing.</p><div className="note-feature"><span><Clock3 size={15} /></span><div><strong>Auto-prioritized SLAs</strong><small>Urgent equipment gets help first</small></div></div><div className="note-feature"><span><FileClock size={15} /></span><div><strong>Every step accounted for</strong><small>Track updates from report to repair</small></div></div></div>
          </section>}
          <section className="help-card"><span className="help-icon"><LifeBuoy size={17} /></span><div><strong>Need urgent help?</strong><small>Call central operations for immediate assistance.</small></div><a href="tel:+914040001234" aria-label="Call central operations"><ExternalLink size={15} /></a></section>
        </aside>
      </div>
      <section className="quick-track">
        <div className="quick-heading"><div><div className="eyebrow">TICKET LOOKUP</div><h2>Quick track</h2><p>Check the latest status of a request from any outlet.</p></div><div className="quick-count"><strong>{visibleTickets.length}</strong><span>tickets</span></div></div>
        <label className="search-box"><Search size={17} /><input value={lookup} onChange={(e) => setLookup(e.target.value)} placeholder="Search by ticket ID, outlet, or issue…" /></label>
        {loading ? <div className="loading-state"><LoaderCircle className="spin" size={20} />Loading tickets…</div> :
          visibleTickets.length ? <div className="track-list">{visibleTickets.slice(0, 6).map((ticket) => <article className="track-row" key={ticket.id}>
            <span className="track-ticket-id">{ticket.ticket_code}</span><span className="track-issue"><strong>{ticket.issue_summary}</strong><small><MapPin size={12} />{ticket.outlet_name}</small></span><SlaBadge ticket={ticket} now={now} /><StatusBadge status={ticket.status} /><ChevronRight size={16} className="track-chevron" />
          </article>)}</div> : <EmptyState title="No matching tickets" message="Try a different ticket ID or outlet name." />}
      </section>
      <footer className="page-footer"><span>KitchenPulse <span className="footer-dot">·</span> Keeping every kitchen in service</span><span>Secure operations portal <ShieldCheck size={13} /></span></footer>
    </main>
  );
}

function TicketDrawer({ ticket, onClose, onUpdated, now }) {
  const [logs, setLogs] = useState([]);
  const [status, setStatus] = useState(ticket.status);
  const [vendor, setVendor] = useState(ticket.assigned_vendor || "");
  const [customVendor, setCustomVendor] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const selectedVendor = customVendor.trim() || vendor;

  const loadLogs = useCallback(async () => {
    try {
      setLogs(await request(`/tickets/${ticket.id}/logs`));
      setError("");
    } catch (caught) {
      setError(caught.message);
    }
  }, [ticket.id]);

  useEffect(() => {
    loadLogs();
    const onKeyDown = (event) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [loadLogs, onClose]);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSaved("");
    try {
      const updated = await request(`/tickets/${ticket.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status, assigned_vendor: selectedVendor || null, note }),
      });
      await onUpdated(updated);
      setNote("");
      setSaved("Changes saved and added to the audit timeline.");
      await loadLogs();
    } catch (caught) {
      setError(caught.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="drawer-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <aside className="ticket-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <div className="drawer-header"><div><div className="eyebrow">TICKET MANAGEMENT</div><h2 id="drawer-title">{ticket.ticket_code}</h2></div><button className="drawer-close" onClick={onClose} aria-label="Close ticket details"><X size={19} /></button></div>
        <div className="drawer-content">
          <div className="drawer-ticket-top"><Priority value={ticket.priority} /><SlaBadge ticket={ticket} now={now} /></div>
          <div className="drawer-issue"><h3>{ticket.issue_summary}</h3><p><MapPin size={14} />{ticket.outlet_name}<span>·</span>{ticket.equipment_category}</p></div>
          <div className="drawer-reported"><span className="avatar avatar-small">{ticket.reported_by.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase()}</span><div><small>Reported by</small><strong>{ticket.reported_by}</strong></div><span className="reported-time">{new Date(ticket.created_at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span></div>
          <form className="manage-form" onSubmit={save}>
            <div className="drawer-section-title"><Wrench size={15} />Dispatch & status</div>
            <label className="field-label">Assigned service partner
              <span className="select-wrap"><select value={VENDORS.includes(vendor) ? vendor : vendor ? "custom" : ""} onChange={(e) => {
                if (e.target.value === "custom") { setVendor(""); setCustomVendor(ticket.assigned_vendor && !VENDORS.includes(ticket.assigned_vendor) ? ticket.assigned_vendor : ""); }
                else { setVendor(e.target.value); setCustomVendor(""); }
              }}>
                <option value="">Unassigned</option>{VENDORS.map((item) => <option key={item}>{item}</option>)}<option value="custom">Other / custom vendor…</option>
              </select><ChevronDown size={16} /></span>
            </label>
            {(customVendor || (!VENDORS.includes(vendor) && vendor)) && <input className="custom-vendor" value={customVendor || vendor} onChange={(e) => { setCustomVendor(e.target.value); setVendor(""); }} placeholder="Enter service partner name" maxLength={160} />}
            <label className="field-label">Ticket status
              <span className="select-wrap"><select value={status} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={16} /></span>
            </label>
            <label className="field-label">Update note <span className="optional">(optional)</span>
              <textarea rows="2" maxLength="1000" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add context for the next person…" />
            </label>
            {error && <div className="alert alert-error drawer-alert"><CircleAlert size={16} />{error}</div>}
            {saved && <div className="alert alert-success"><CheckCircle2 size={16} />{saved}</div>}
            <button type="submit" className="save-button" disabled={saving}>{saving ? <><LoaderCircle className="spin" size={16} />Saving…</> : <>Save updates <ArrowUpRight size={15} /></>}</button>
          </form>
          <section className="audit-section">
            <div className="drawer-section-title"><FileClock size={15} />Audit timeline <span>{logs.length} events</span></div>
            {logs.length ? <div className="audit-timeline">{logs.map((log) => <article className="audit-item" key={log.id}>
              <span className={`audit-node ${log.status_to === "Resolved" ? "audit-resolved" : ""}`} />
              <div><div className="audit-status">{log.status_from && log.status_from !== log.status_to ? <><span>{log.status_from}</span><ChevronRight size={13} />{log.status_to}</> : log.status_to}</div>
                {log.note && <p>{log.note}</p>}<time>{new Date(log.updated_at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</time></div>
            </article>)}</div> : <div className="audit-loading"><LoaderCircle className="spin" size={16} />Loading activity…</div>}
          </section>
        </div>
        <div className="drawer-bottom"><span><ShieldCheck size={14} />Updates are recorded in the ticket history</span></div>
      </aside>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState("ops");
  const [tickets, setTickets] = useState([]);
  const [allTickets, setAllTickets] = useState([]);
  const [summary, setSummary] = useState({ open_count: 0, breached_count: 0, escalating_count: 0, resolved_count: 0 });
  const [filters, setFilters] = useState({ status: "All", outlet: "All" });
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const [resetting, setResetting] = useState(false);

  const refresh = useCallback(async (activeFilters = filters) => {
    try {
      const params = new URLSearchParams();
      if (activeFilters.status !== "All") params.set("status", activeFilters.status);
      if (activeFilters.outlet !== "All") params.set("outlet", activeFilters.outlet);
      const query = params.toString();
      const data = requireTicketResponse(await request(`/tickets${query ? `?${query}` : ""}`));
      const unfilteredData = query ? requireTicketResponse(await request("/tickets")) : data;
      setTickets(data.tickets);
      setAllTickets(unfilteredData.tickets);
      setSummary(data.summary);
      setError("");
      return data;
    } catch (caught) {
      setError(caught.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    const timer = window.setInterval(() => refresh(), 30000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  async function resetDemo() {
    if (!window.confirm("Reset all tickets to the original KitchenPulse demo data?")) return;
    setResetting(true);
    try {
      await request("/reset-demo", { method: "POST" });
      await refresh();
      setSelected(null);
    } catch (caught) {
      setError(caught.message);
    } finally {
      setResetting(false);
    }
  }

  async function saveTicket(updated) {
    setSelected(updated);
    await refresh();
  }

  return <>
    <Header view={view} setView={setView} onRefresh={() => refresh()} />
    {view === "ops"
      ? <OpsView tickets={tickets} summary={summary} now={now} onManage={setSelected} onReset={resetDemo} loading={loading || resetting} resetting={resetting} filters={filters} setFilters={setFilters} error={error} />
      : <PortalView tickets={allTickets} now={now} onCreated={async () => { await refresh(); }} loading={loading} apiError={error} />}
    {selected && <TicketDrawer key={selected.id} ticket={selected} now={now} onClose={() => setSelected(null)} onUpdated={saveTicket} />}
  </>;
}
