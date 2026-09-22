import { useState, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { 
  ShieldCheck, 
  Clock, 
  EyeOff, 
  MessageSquare, 
  Search, 
  Send, 
  BarChart3, 
  LucideIcon, 
  X, 
  Maximize2, 
  Minimize2, 
  Menu,
  Download,
  MapPin,
  Calendar,
  Siren,
  CheckCircle2,
  Sparkles,
  PieChart as PieChartIcon,
  LogOut,
  KeyRound,
  Home
} from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

/* ---------------- DATE UTILITIES ---------------- */
const isSameCalendarDay = (dateString?: string) => {
  if (!dateString) return false;
  const created = new Date(dateString);
  const now = new Date();
  return (
    created.getDate() === now.getDate() &&
    created.getMonth() === now.getMonth() &&
    created.getFullYear() === now.getFullYear()
  );
};

const isSameCalendarWeek = (dateString?: string) => {
  if (!dateString) return false;
  const created = new Date(dateString);
  const now = new Date();
  const sevenDaysAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
  return created >= sevenDaysAgo && created <= now;
};

const isSameCalendarMonth = (dateString?: string) => {
  if (!dateString) return false;
  const created = new Date(dateString);
  const now = new Date();
  return (
    created.getMonth() === now.getMonth() &&
    created.getFullYear() === now.getFullYear()
  );
};

/* ---------------- SAFETY & PHYSICAL CASE CRITICAL DETECTOR ---------------- */
const SAFETY_PHYSICAL_KEYWORDS = [
  "assault", "physical", "weapon", "gun", "knife", "emergency", 
  "violence", "threat", "danger", "abuse", "harm", "kill", "fire", "attack", "fight"
];

const checkIsCritical = (item: any) => {
  if (!item) return false;
  const text = `${item.incident_type || ''} ${item.description || ''}`.toLowerCase();
  return SAFETY_PHYSICAL_KEYWORDS.some((kw) => text.includes(kw));
};

/* ---------------- FORMAT LOCATION ---------------- */
const formatLocationDisplay = (locStr: string) => {
  if (!locStr) return "Unspecified";
  if (locStr.toLowerCase().includes("gps:") || locStr.includes(",")) {
    const coords = locStr.replace(/gps:/i, '').split(',');
    if (coords.length === 2) {
      const lat = parseFloat(coords[0]);
      const lng = parseFloat(coords[1]);
      if (!isNaN(lat) && !isNaN(lng)) {
        return `GPS: ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      }
    }
  }
  return locStr;
};

/* ---------------- FEATURE CARD ---------------- */
interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  variant: "green" | "blue" | "amber" | "purple" | "red";
  active?: boolean;
  onClick?: () => void;
}

const variantStyles = {
  green: "bg-gradient-to-br from-emerald-400 via-emerald-500 to-emerald-600 shadow-emerald-500/40 text-white",
  blue: "bg-gradient-to-br from-sky-400 via-sky-500 to-sky-600 shadow-sky-500/40 text-white",
  amber: "bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 shadow-amber-500/40 text-white",
  purple: "bg-gradient-to-br from-violet-400 via-violet-500 to-violet-600 shadow-violet-500/40 text-white",
  red: "bg-gradient-to-br from-rose-400 via-rose-500 to-rose-600 shadow-rose-500/50 text-white animate-pulse",
};

const FeatureCard = ({ icon: Icon, title, description, variant, active, onClick }: FeatureCardProps) => (
  <div 
    onClick={onClick}
    className={`group relative flex flex-col items-center text-center p-4 md:p-5 rounded-3xl bg-white/95 backdrop-blur-xl border transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl flex-1 min-w-[140px] cursor-pointer ${
      active 
        ? "border-[#2A9D8F] ring-4 ring-teal-500/25 shadow-xl shadow-teal-500/15 bg-white scale-105" 
        : "border-slate-200/70 hover:border-slate-300 shadow-lg hover:shadow-2xl"
    }`}
  >
    <div className={`w-12 h-12 md:w-14 md:h-14 rounded-2xl ${variantStyles[variant]} flex items-center justify-center mb-3 shadow-2xl shrink-0 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6`}>
      <Icon className="w-6 h-6 md:w-7 md:h-7 drop-shadow-xl" strokeWidth={2.5} />
    </div>
    <h3 className="text-[11px] md:text-xs font-black text-slate-800 mb-1 uppercase tracking-wider truncate w-full">{title}</h3>
    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest leading-tight truncate w-full">{description}</p>
  </div>
);

/* ---------------- PIE CHART COMPONENT ---------------- */
interface PieChartProps {
  data: { label: string; count: number }[];
  colors: string[];
}

const SimplePieChart = ({ data, colors }: PieChartProps) => {
  const total = data.reduce((sum, item) => sum + item.count, 0);
  let currentAngle = 0;
  
  const getCoordinatesForPercent = (percent: number) => {
    const x = Math.cos(2 * Math.PI * percent);
    const y = Math.sin(2 * Math.PI * percent);
    return [x, y];
  };

  if (data.length === 0) {
    return (
      <div className="w-full h-48 flex items-center justify-center text-slate-400 text-xs font-semibold uppercase tracking-wider">
        No data available
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row items-center justify-center gap-6 w-full">
      <div className="relative w-40 h-40 md:w-48 md:h-48 flex-shrink-0">
        <svg viewBox="-1 -1 2 2" className="w-full h-full transform -rotate-90">
          {data.map((slice, index) => {
            const percent = slice.count / total;
            const [startX, startY] = getCoordinatesForPercent(currentAngle / (2 * Math.PI));
            currentAngle += percent * 2 * Math.PI;
            const [endX, endY] = getCoordinatesForPercent(currentAngle / (2 * Math.PI));
            const largeArcFlag = percent > 0.5 ? 1 : 0;
            const pathData = [
              `M ${startX} ${startY}`,
              `A 1 1 0 ${largeArcFlag} 1 ${endX} ${endY}`,
              `L 0 0`,
            ].join(' ');
            return (
              <path
                key={slice.label}
                d={pathData}
                fill={colors[index % colors.length]}
                className="transition-all duration-300 hover:opacity-80"
                stroke="white"
                strokeWidth="0.02"
              />
            );
          })}
          <circle cx="0" cy="0" r="0.5" fill="white" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center">
            <div className="text-lg md:text-xl font-black text-slate-800">{total}</div>
            <div className="text-[9px] md:text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total</div>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-2 md:gap-3 flex-1">
        {data.map((item, index) => (
          <div key={item.label} className="flex items-center gap-1.5 md:gap-2 bg-slate-50/80 px-2.5 py-1.5 md:px-3 md:py-2 rounded-xl border border-slate-200/60">
            <div 
              className="w-3 h-3 md:w-3.5 md:h-3.5 rounded-full shadow-md"
              style={{ backgroundColor: colors[index % colors.length] }}
            />
            <div className="text-center">
              <div className="text-[9px] md:text-[10px] font-black text-slate-700 uppercase tracking-tight line-clamp-1 max-w-[80px] md:max-w-[100px]">
                {item.label}
              </div>
              <div className="text-[10px] md:text-xs font-black text-[#2A9D8F]">{item.count}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------------- CHANGE PASSWORD MODAL ---------------- */
interface ChangePasswordModalProps {
  onClose: () => void;
}

const ChangePasswordModal = ({ onClose }: ChangePasswordModalProps) => {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSave = async () => {
    setError("");
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setIsSaving(true);
    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
    setIsSaving(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setSuccess(true);
    setTimeout(onClose, 1500);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md z-[60] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-7">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-black text-slate-800 uppercase tracking-wide flex items-center gap-2">
            <KeyRound size={18} className="text-[#2A9D8F]" strokeWidth={2.5} />
            Change Password
          </h3>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700">
            <X size={18} strokeWidth={2.5} />
          </button>
        </div>

        {success ? (
          <div className="flex items-center gap-2 text-emerald-600 font-bold text-sm py-4">
            <CheckCircle2 size={18} /> Password updated successfully.
          </div>
        ) : (
          <>
            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full mt-1 px-4 py-3 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-teal-500 text-sm"
                  placeholder="••••••••"
                />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Confirm New Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full mt-1 px-4 py-3 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-teal-500 text-sm"
                  placeholder="••••••••"
                />
              </div>
              {error && <p className="text-rose-600 text-xs font-semibold">{error}</p>}
            </div>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="w-full mt-5 bg-[#2A9D8F] hover:bg-[#238B7A] text-white font-black uppercase text-xs tracking-wider py-3.5 rounded-xl transition-all disabled:opacity-60"
            >
              {isSaving ? "Saving..." : "Update Password"}
            </button>
          </>
        )}
      </div>
    </div>
  );
};

/* ---------------- MAIN DASHBOARD (REUSABLE) ---------------- */
interface DashboardProps {
  // Which incident types this dashboard is allowed to show.
  // Pass null/undefined (the default) for full visibility — the Main Admin dashboard.
  allowedTypes?: string[] | null;
  dashboardTitle?: string;
  dashboardSubtitle?: string;
}

const AdminDashboard = ({
  allowedTypes = null,
  dashboardTitle = "Control Center",
  dashboardSubtitle = "Live Incident Stream",
}: DashboardProps) => {
  const navigate = useNavigate();
  const [reports, setReports] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [reply, setReply] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [timeframe, setTimeframe] = useState<"day" | "week" | "month" | "all">("all");
  const [showChangePassword, setShowChangePassword] = useState(false);

  useEffect(() => { 
    fetchData(); 
    const reportChannel = supabase.channel('reports-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, () => fetchData())
      .subscribe();
    const messageChannel = supabase.channel('messages-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => fetchMessages())
      .subscribe();
    return () => { 
      supabase.removeChannel(reportChannel); 
      supabase.removeChannel(messageChannel); 
    };
  }, []);

  const fetchData = async () => {
    const { data: rData } = await supabase.from("reports").select("*").order("created_at", { ascending: false });
    setReports(rData || []);
    fetchMessages();
  };

  const fetchMessages = async () => {
    const { data: mData } = await supabase.from("messages").select("*").order("created_at", { ascending: true });
    setMessages(mData || []);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const updateStatus = async (newStatus: "pending" | "in_review" | "resolved" | "dismissed") => {
    if (!selectedItem) return;
    const { error } = await supabase.from("reports").update({ status: newStatus }).eq("id", selectedItem.id);
    if (error) { alert("Error updating status: " + error.message); return; }
    setSelectedItem({ ...selectedItem, status: newStatus });
    fetchData();
  };

  const handleSendResponse = async () => {
    if (!selectedItem || !reply.trim()) return;
    const { error } = await supabase.from("messages").insert([{ content: reply, is_admin: true, report_id: selectedItem.id }]);
    if (!error) { setReply(""); fetchMessages(); }
  };

  /* Scope ALL reports down to what this dashboard is allowed to see.
     null/undefined allowedTypes = no restriction (the Main Admin dashboard). */
  const scopedReports = useMemo(() => {
    if (!allowedTypes) return reports;
    return reports.filter((r) => allowedTypes.includes(String(r.incident_type)));
  }, [reports, allowedTypes]);

  /* Filter Logic */
  const filteredByTimeframe = scopedReports.filter((r) => {
    if (timeframe === "day") return isSameCalendarDay(r.created_at);
    if (timeframe === "week") return isSameCalendarWeek(r.created_at);
    if (timeframe === "month") return isSameCalendarMonth(r.created_at);
    return true;
  });

  const dailyCount = scopedReports.filter(r => isSameCalendarDay(r.created_at)).length;
  const weeklyCount = scopedReports.filter(r => isSameCalendarWeek(r.created_at)).length;
  const monthlyCount = scopedReports.filter(r => isSameCalendarMonth(r.created_at)).length;
  const criticalCount = scopedReports.filter(r => checkIsCritical(r) && r.status !== 'resolved').length;

  const locationCounts = filteredByTimeframe.reduce((acc: Record<string, number>, report) => {
    if (report.location) {
      const loc = formatLocationDisplay(String(report.location).trim());
      acc[loc] = (acc[loc] || 0) + 1;
    }
    return acc;
  }, {});

  const hotspots = Object.entries(locationCounts)
    .map(([location, count]) => ({ location, count: Number(count) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const reportCounts = filteredByTimeframe.reduce((acc: Record<string, number>, report) => {
    const type = String(report.incident_type || "Other");
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {});

  const chartData = Object.keys(reportCounts).map(label => ({ label, count: reportCounts[label] }));
  const maxCount = Math.max(...chartData.map(d => d.count), 5);
  const pieChartColors = [
    '#2A9D8F', '#3CBFB0', '#5FD9C9', '#8AE8D9', '#B5F2E6',
    '#E63946', '#F4A261', '#E9C46A', '#264653', '#6A994E'
  ];

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredReports = scopedReports.filter((r) => {
    if (!normalizedQuery) return true;
    const idMatch = String(r.id || "").toLowerCase().includes(normalizedQuery);
    const anonymousIdMatch = String(r.anonymous_id || "").toLowerCase().includes(normalizedQuery);
    const locationMatch = String(r.location || "").toLowerCase().includes(normalizedQuery);
    const typeMatch = String(r.incident_type || "").toLowerCase().includes(normalizedQuery);
    return idMatch || anonymousIdMatch || locationMatch || typeMatch;
  });

  const exportPDFReport = () => {
    const doc = new jsPDF("p", "mm", "a4");
    const currentDate = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    
    doc.setFillColor(42, 157, 143);
    doc.rect(0, 0, 210, 28, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("SAFEVOICE " + dashboardTitle.toUpperCase(), 14, 18);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text("EXECUTIVE INCIDENT SUMMARY REPORT", 125, 18);
    
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(9);
    doc.text(`Generated: ${currentDate}`, 14, 36);
    doc.text(`Timeframe Filter: ${timeframe.toUpperCase()}`, 14, 41);
    doc.text(`Total Records: ${filteredByTimeframe.length}`, 14, 46);
    
    doc.setLineWidth(0.5);
    doc.setDrawColor(226, 232, 240);
    doc.line(14, 50, 196, 50);
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text("Top Incident Hotspots", 14, 58);
    
    const hotspotRows = hotspots.map((h) => [h.location, `${h.count} Reports`]);
    
    autoTable(doc, {
      startY: 62,
      head: [["Location / Sector", "Volume"]],
      body: hotspotRows.length > 0 ? hotspotRows : [["No location data available", "0"]],
      theme: "striped",
      headStyles: { fillColor: [42, 157, 143], textColor: 255, fontStyle: "bold" },
      styles: { fontSize: 9, cellPadding: 3 },
      margin: { left: 14, right: 14 },
    });

    const lastY = (doc as any).lastAutoTable?.finalY || 100;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text("Recent Incident Log", 14, lastY + 12);

    const reportRows = filteredByTimeframe.map((r) => [
      String(r.anonymous_id || r.id || "").slice(0, 8),
      r.status !== 'resolved' && checkIsCritical(r) ? `CRITICAL: ${r.incident_type}` : String(r.incident_type || "N/A"),
      formatLocationDisplay(String(r.location || "Unspecified")),
      String(r.status || "pending").toUpperCase(),
      new Date(r.created_at).toLocaleDateString(),
    ]);

    autoTable(doc, {
      startY: lastY + 16,
      head: [["Case ID", "Type", "Location", "Status", "Date"]],
      body: reportRows,
      theme: "grid",
      headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: "bold" },
      styles: { fontSize: 8, cellPadding: 2.5 },
      columnStyles: {
        0: { fontStyle: "bold", cellWidth: 28 },
        3: { fontStyle: "bold" },
      },
      margin: { left: 14, right: 14 },
    });

    // ===== FULL REPORT DETAILS — each student's complete written report =====
    const pageHeight = doc.internal.pageSize.height;
    const marginLeft = 14;
    const marginRight = 14;
    const usableWidth = 210 - marginLeft - marginRight;

    doc.addPage();
    let cursorY = 20;

    doc.setFillColor(30, 41, 59);
    doc.rect(0, 0, 210, 20, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("FULL REPORT DETAILS", 14, 13);
    cursorY = 30;

    filteredByTimeframe.forEach((r, idx) => {
      const caseId = String(r.anonymous_id || r.id || "").slice(0, 8);
      const type = String(r.incident_type || "N/A");
      const status = String(r.status || "pending").toUpperCase();
      const date = new Date(r.created_at).toLocaleDateString();
      const location = formatLocationDisplay(String(r.location || "Unspecified"));
      const description = String(r.description || "No description provided.");
      const isCritical = r.status !== 'resolved' && checkIsCritical(r);

      const descLines = doc.setFont("helvetica", "normal").setFontSize(10).splitTextToSize(description, usableWidth);
      const blockHeight = 8 + 5 + 5 + 5 + (descLines.length * 4.6) + 10; // header + 3 meta lines + description + spacing

      // Page-break check: start a fresh page if this block won't fit
      if (cursorY + blockHeight > pageHeight - 15) {
        doc.addPage();
        cursorY = 20;
      }

      // Case header bar
      doc.setFillColor(isCritical ? 254 : 240, isCritical ? 226 : 244, isCritical ? 226 : 246);
      doc.roundedRect(marginLeft, cursorY - 5, usableWidth, 8, 1, 1, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(isCritical ? 190 : 42, isCritical ? 30 : 157, isCritical ? 45 : 143);
      doc.text(`Case ${caseId}${isCritical ? "  —  CRITICAL" : ""}`, marginLeft + 2, cursorY);
      doc.setTextColor(100, 116, 139);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.text(`${type}  |  ${status}  |  ${date}`, marginLeft + usableWidth - 2, cursorY, { align: "right" });
      cursorY += 8;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text("Location:", marginLeft, cursorY);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(51, 65, 85);
      doc.text(location, marginLeft + 18, cursorY);
      cursorY += 6;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text("Description:", marginLeft, cursorY);
      cursorY += 5;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(30, 41, 59);
      doc.text(descLines, marginLeft, cursorY);
      cursorY += descLines.length * 4.6 + 4;

      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.line(marginLeft, cursorY, marginLeft + usableWidth, cursorY);
      cursorY += 8;
    });

    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(`Page ${i} of ${pageCount}`, 195, 285, { align: 'right' });
    }

    doc.save(`SafeVoice_${dashboardTitle.replace(/\s+/g, "_")}_Report.pdf`);
  };

  return (
    <div className="h-screen w-full bg-gradient-to-br from-slate-50 via-slate-100 to-teal-50/30 flex md:flex-row font-sans overflow-hidden relative selection:bg-teal-500 selection:text-white">
      <style>{`
        .custom-scroll::-webkit-scrollbar { width: 6px; height: 6px; }
        .custom-scroll::-webkit-scrollbar-track { background: transparent; }
        .custom-scroll::-webkit-scrollbar-thumb { background: linear-gradient(180deg, #2A9D8F44, #2A9D8F88); border-radius: 10px; }
        .custom-scroll::-webkit-scrollbar-thumb:hover { background: linear-gradient(180deg, #2A9D8F66, #2A9D8FAA); }
      `}</style>

      {showChangePassword && <ChangePasswordModal onClose={() => setShowChangePassword(false)} />}

      {/* MOBILE TOGGLE */}
      <button
        onClick={() => setIsSidebarOpen(true)}
        className="md:hidden fixed top-4 left-4 z-40 bg-gradient-to-br from-[#2A9D8F] via-[#238B7A] to-[#1D6F65] text-white p-3.5 rounded-2xl shadow-2xl shadow-teal-900/40 flex items-center gap-2.5 active:scale-95 transition-all border border-white/25"
      >
        <Menu size={20} strokeWidth={2.5} />
        <span className="text-[10px] font-black uppercase tracking-widest pr-1">Logs</span>
      </button>

      {/* MOBILE BACKDROP */}
      {isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          className="md:hidden fixed inset-0 bg-slate-900/70 backdrop-blur-md z-40 transition-opacity"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed md:static top-0 left-0 h-full w-[85%] max-w-sm md:w-[400px] md:max-w-none bg-white/95 backdrop-blur-xl border-r border-slate-200/70 flex flex-col shrink-0 z-40 transition-transform duration-300 ease-in-out shadow-2xl md:shadow-none
          ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0`}
      >
        <div className="p-8 bg-gradient-to-br from-[#2A9D8F] via-[#238B7A] to-[#1D6F65] text-white shadow-2xl shadow-teal-900/30 flex items-start justify-between relative overflow-hidden">
          <button
            onClick={() => navigate("/")}
            className="relative z-10 text-left"
            title="Go to homepage"
          >
            <div className="flex items-center gap-2.5 text-teal-100 mb-2">
              <Sparkles size={16} strokeWidth={2.5} />
              <span className="text-[10px] font-black uppercase tracking-[0.25em]">{dashboardSubtitle}</span>
            </div>
            <h2 className="text-2xl font-black uppercase tracking-tight italic drop-shadow-xl flex items-center gap-2 hover:opacity-90 transition-opacity">
              <Home size={20} strokeWidth={2.5} className="opacity-70" />
              {dashboardTitle}
            </h2>
          </button>
          <div className="flex items-center gap-2 relative z-10">
            <button
              onClick={() => setShowChangePassword(true)}
              className="p-2.5 text-white/90 hover:text-white rounded-full bg-white/15 hover:bg-white/25 transition-all backdrop-blur-sm border border-white/25"
              title="Change password"
            >
              <KeyRound size={18} strokeWidth={2.5} />
            </button>
            <button
              onClick={handleLogout}
              className="p-2.5 text-white/90 hover:text-white rounded-full bg-white/15 hover:bg-white/25 transition-all backdrop-blur-sm border border-white/25"
              title="Log out"
            >
              <LogOut size={18} strokeWidth={2.5} />
            </button>
            <button onClick={() => setIsSidebarOpen(false)} className="md:hidden p-2.5 text-white/90 hover:text-white rounded-full bg-white/20 hover:bg-white/30 transition-all backdrop-blur-sm border border-white/25">
              <X size={22} strokeWidth={2.5} />
            </button>
          </div>
        </div>

        <div className="p-4 border-b border-slate-200/70 bg-white/85 backdrop-blur-sm sticky top-0 z-10">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" strokeWidth={2.5} />
            <input 
              type="text" 
              placeholder="Filter by ID, Type or Location..." 
              className="w-full pl-12 pr-4 py-3.5 bg-slate-50/80 hover:bg-slate-100/80 focus:bg-white rounded-2xl text-xs font-medium border border-slate-200/70 focus:border-teal-500/60 outline-none transition-all shadow-md focus:shadow-xl" 
              onChange={(e) => setSearchQuery(e.target.value)} 
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gradient-to-b from-slate-50/60 to-transparent custom-scroll">
          {filteredReports.length === 0 && (
            <p className="text-center text-xs text-slate-400 font-semibold italic py-10">No reports in this queue yet.</p>
          )}
          {filteredReports.map((item) => {
            const isResolved = item.status === 'resolved';
            const isCritical = checkIsCritical(item);
            return (
              <div 
                key={item.id} 
                onClick={() => { setSelectedItem(item); setIsSidebarOpen(false); }} 
                className={`p-5 rounded-3xl cursor-pointer transition-all border relative overflow-hidden group ${
                  selectedItem?.id === item.id 
                    ? "bg-white border-[#2A9D8F] shadow-2xl shadow-teal-500/20 ring-2 ring-teal-500/25 scale-[1.02]" 
                    : isResolved
                    ? "bg-gradient-to-br from-emerald-50/60 to-white border-emerald-200/70 hover:border-emerald-300 hover:shadow-xl"
                    : isCritical 
                    ? "bg-gradient-to-br from-rose-50/70 to-white border-rose-200/70 hover:border-rose-400 shadow-lg hover:shadow-2xl" 
                    : "bg-white/85 backdrop-blur-sm border-slate-200/70 hover:border-slate-300 hover:shadow-xl hover:-translate-y-0.5"
                }`}
              >
                <div className="flex justify-between items-center mb-2.5 relative z-10">
                  <span className="text-[10px] font-black text-[#2A9D8F] uppercase tracking-wider bg-gradient-to-r from-teal-50 to-teal-100/60 px-3 py-1 rounded-full border border-teal-200/70 shadow-md">
                    ID: {String(item.anonymous_id || item.id || "").slice(0, 8)}
                  </span>
                  <div>
                    {isResolved ? (
                      <span className="flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-[8px] font-black rounded-full uppercase tracking-wider shadow-xl shadow-emerald-500/40">
                        <CheckCircle2 size={11} strokeWidth={3} /> Resolved
                      </span>
                    ) : isCritical ? (
                      <span className="flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-rose-500 to-rose-600 text-white text-[8px] font-black rounded-full uppercase tracking-wider animate-pulse shadow-xl shadow-rose-500/50">
                        <Siren size={11} strokeWidth={3} /> Critical
                      </span>
                    ) : (
                      <span className="text-[9px] font-black uppercase text-slate-500 bg-slate-100/80 px-2.5 py-1 rounded-full border border-slate-200/70">{String(item.status || 'pending')}</span>
                    )}
                  </div>
                </div>
                <p className="text-xs font-black text-slate-800 truncate uppercase tracking-tight mt-1.5">{String(item.incident_type || "")}</p>
                {item.location && <p className="text-[10px] text-slate-500 truncate font-semibold mt-1.5 flex items-center gap-1.5">
                  <MapPin size={11} strokeWidth={2.5} className="text-[#2A9D8F]" />
                  {formatLocationDisplay(String(item.location))}
                </p>}
              </div>
            );
          })}
        </div>
      </aside>

      {/* MAIN PANEL */}
      <main className="flex-1 flex flex-col h-full overflow-y-auto bg-transparent relative custom-scroll">
        <div className="sticky top-0 z-20 bg-gradient-to-b from-slate-50/95 via-slate-50/90 to-transparent backdrop-blur-md px-4 pt-20 pb-4 md:px-10 md:pt-8 md:pb-6 shrink-0">
          <div className="flex gap-3 md:gap-4 mb-6 overflow-x-auto custom-scroll pb-2">
            <FeatureCard icon={ShieldCheck} title="Total Logs" description={`${scopedReports.length} Total`} variant="green" />
            <FeatureCard icon={Siren} title="Critical Cases" description={`${criticalCount} Active`} variant="red" />
            <FeatureCard icon={Clock} title="Today" description={`${dailyCount} Logs`} variant="amber" active={timeframe === 'day'} onClick={() => setTimeframe(timeframe === 'day' ? 'all' : 'day')} />
            <FeatureCard icon={Calendar} title="This Week" description={`${weeklyCount} Logs`} variant="blue" active={timeframe === 'week'} onClick={() => setTimeframe(timeframe === 'week' ? 'all' : 'week')} />
            <FeatureCard icon={EyeOff} title="This Month" description={`${monthlyCount} Logs`} variant="purple" active={timeframe === 'month'} onClick={() => setTimeframe(timeframe === 'month' ? 'all' : 'month')} />
          </div>

          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 md:gap-0 bg-white/95 backdrop-blur-xl p-4 md:p-5 rounded-3xl border border-slate-200/70 shadow-2xl shadow-slate-200/60 mb-6">
            <div className="flex items-center gap-2 md:gap-3 flex-wrap">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Filter View:</span>
              {(['day', 'week', 'month', 'all'] as const).map((tf) => (
                <button
                  key={tf}
                  onClick={() => setTimeframe(tf)}
                  className={`px-4 py-2.5 rounded-2xl text-[10px] font-black uppercase transition-all shadow-lg ${
                    timeframe === tf 
                      ? "bg-gradient-to-r from-[#2A9D8F] via-[#238B7A] to-[#1D6F65] text-white shadow-xl shadow-teal-500/40 scale-105" 
                      : "bg-slate-100/80 text-slate-500 hover:bg-slate-200/80 hover:shadow-xl hover:-translate-y-0.5"
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
            <button
              onClick={exportPDFReport}
              className="flex items-center gap-2.5 bg-gradient-to-r from-slate-800 via-slate-900 to-black text-white px-5 py-3 rounded-2xl text-[10px] md:text-xs font-black uppercase tracking-wider hover:from-slate-900 hover:via-black hover:to-black transition-all shadow-2xl shadow-slate-900/40 active:scale-95 border border-white/15 group"
            >
              <Download size={16} strokeWidth={2.5} className="group-hover:animate-bounce" />
              Export PDF
            </button>
          </div>
        </div>

        {/* DASHBOARD ANALYTICS CONTAINER */}
        <div id="analytics-report-area" className="px-4 pb-6 md:px-10 md:pb-10 space-y-6">
          <div className="bg-white/95 backdrop-blur-xl p-6 md:p-10 rounded-[2.5rem] border border-slate-200/70 shadow-2xl shadow-slate-200/60">
            <div className="flex items-center gap-3 mb-6 md:mb-8 text-[#2A9D8F]">
              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 animate-ping shadow-xl shadow-emerald-500/60" />
              <BarChart3 size={24} strokeWidth={2.5} className="hidden md:block drop-shadow-xl" />
              <PieChartIcon size={24} strokeWidth={2.5} className="md:hidden drop-shadow-xl" />
              <h3 className="text-base font-black text-slate-800 uppercase tracking-tight">
                Incident Categories ({timeframe.toUpperCase()})
              </h3>
            </div>

            {/* Mobile Pie Chart */}
            <div className="md:hidden">
              <SimplePieChart data={chartData} colors={pieChartColors} />
            </div>

            {/* Desktop Bar Chart */}
            <div className="hidden md:flex items-end justify-start h-56 px-4 gap-10 overflow-x-auto custom-scroll pb-8">
              {chartData.length > 0 ? chartData.map((bar) => (
                <div key={bar.label} className="flex-1 min-w-[120px] flex flex-col items-center relative group">
                  <div className="w-full flex flex-col justify-end items-center h-32 relative">
                    <span className="absolute -top-7 font-black text-[#2A9D8F] text-[11px] bg-gradient-to-r from-teal-50 to-teal-100 px-3 py-1 rounded-xl border border-teal-200/70 z-10 shadow-xl shadow-teal-500/15 group-hover:scale-110 transition-transform">{bar.count}</span>
                    <div className="w-14 bg-gradient-to-t from-[#2A9D8F] via-[#3CBFB0] to-[#5FD9C9] rounded-t-2xl transition-all duration-500 shadow-2xl shadow-teal-500/25 group-hover:brightness-110 group-hover:shadow-2xl group-hover:shadow-teal-500/40" style={{ height: `${(bar.count / maxCount) * 100}%` }} />
                  </div>
                  <div className="absolute top-36 w-full text-center px-2">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-tight leading-tight line-clamp-2">{bar.label}</span>
                  </div>
                </div>
              )) : (
                <div className="w-full flex items-center justify-center h-32 text-slate-300 font-bold uppercase text-[10px] tracking-[0.2em]">No logs recorded for this timeframe</div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6">
            <div className="bg-white/95 backdrop-blur-xl p-6 md:p-8 rounded-[2.5rem] border border-slate-200/70 shadow-2xl shadow-slate-200/60">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-gradient-to-br from-rose-50 to-rose-100/60 text-rose-500 rounded-2xl border border-rose-200/70 shadow-xl shadow-rose-500/15">
                  <MapPin size={20} strokeWidth={2.5} />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">High Frequency Locations</h4>
                  <p className="text-[10px] text-slate-500 font-bold uppercase">Geographic Concentrations</p>
                </div>
              </div>

              <div className="space-y-3">
                {hotspots.length > 0 ? hotspots.map((spot, idx) => (
                  <div key={idx} className="flex items-center justify-between p-4 bg-gradient-to-r from-slate-50/80 to-slate-100/60 rounded-2xl hover:from-rose-50/60 hover:to-rose-100/40 hover:border-rose-200/50 transition-all border border-transparent group">
                    <div className="flex items-center gap-3">
                      <div className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-rose-400 to-rose-600 shadow-xl shadow-rose-500/60" />
                      <span className="text-xs font-bold text-slate-700 truncate pr-2">{spot.location}</span>
                    </div>
                    <span className="bg-gradient-to-r from-rose-100 to-rose-200/80 text-rose-700 px-4 py-1.5 rounded-xl text-[10px] font-black shrink-0 border border-rose-200/70 shadow-xl shadow-rose-500/15 group-hover:scale-105 transition-transform">
                      {spot.count} {spot.count === 1 ? 'Report' : 'Reports'}
                    </span>
                  </div>
                )) : (
                  <p className="text-xs text-slate-400 font-semibold italic py-6 text-center">No high frequency locations mapped.</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* CHAT / DETAIL MODAL */}
        {selectedItem && (
          <div className={`fixed inset-0 bg-slate-900/75 backdrop-blur-md z-50 flex items-center justify-center animate-in fade-in duration-200 ${isFullScreen ? 'p-0' : 'p-0 md:p-6 lg:p-10'}`}>
            <div className={`bg-white transition-all duration-300 flex flex-col overflow-hidden shadow-2xl w-full h-full ${isFullScreen ? '' : 'md:max-w-6xl md:h-[88vh] md:rounded-[3rem]'}`}>
              {/* Modal Header */}
              <div className="px-6 py-5 border-b border-slate-200/70 flex items-center justify-between bg-gradient-to-r from-white to-slate-50/60 shrink-0 flex-wrap gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-3.5 bg-gradient-to-br from-teal-50 to-teal-100/60 rounded-2xl text-[#2A9D8F] border border-teal-200/70 shadow-2xl shadow-teal-500/15"><MessageSquare size={22} strokeWidth={2.5} /></div>
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Case Reference</h4>
                      {selectedItem.status === 'resolved' ? (
                        <span className="px-3 py-1 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-[8px] font-black uppercase rounded-full tracking-wider shadow-xl shadow-emerald-500/40">
                          Resolved
                        </span>
                      ) : checkIsCritical(selectedItem) ? (
                        <span className="px-3 py-1 bg-gradient-to-r from-rose-500 to-rose-600 text-white text-[8px] font-black uppercase rounded-full tracking-wider animate-pulse shadow-xl shadow-rose-500/50">
                          Critical Priority
                        </span>
                      ) : null}
                    </div>
                    <p className="text-lg font-black text-slate-800 uppercase tracking-tight">{String(selectedItem.anonymous_id || selectedItem.id || "").slice(0, 8)}</p>
                  </div>
                </div>

                <div className="flex gap-3 items-center">
                  <button 
                    onClick={() => setIsFullScreen(!isFullScreen)}
                    className="hidden md:block p-3 hover:bg-slate-100/80 rounded-2xl transition-all text-slate-400 hover:text-slate-700 border border-transparent hover:border-slate-200/70"
                  >
                    {isFullScreen ? <Minimize2 size={20} strokeWidth={2.5} /> : <Maximize2 size={20} strokeWidth={2.5} />}
                  </button>
                  <div className="flex bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200/70 shadow-inner">
                    <button onClick={() => updateStatus("pending")} className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all shadow-lg ${selectedItem.status === "pending" ? "bg-gradient-to-r from-[#2A9D8F] via-[#238B7A] to-[#1D6F65] text-white shadow-xl shadow-teal-500/40" : "text-slate-500 hover:text-slate-700 hover:bg-white/70"}`}>Pending</button>
                    <button onClick={() => updateStatus("resolved")} className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all shadow-lg ${selectedItem.status === "resolved" ? "bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-xl shadow-emerald-500/40" : "text-slate-500 hover:text-slate-700 hover:bg-white/70"}`}>Resolved</button>
                  </div>
                  <button onClick={() => { setSelectedItem(null); setIsFullScreen(false); }} className="p-3 bg-slate-100/80 hover:bg-rose-50 text-slate-500 hover:text-rose-500 rounded-2xl transition-all border border-slate-200/70 hover:border-rose-200/70"><X size={20} strokeWidth={2.5} /></button>
                </div>
              </div>

              {/* Chat Content Body */}
              <div className={`flex-1 overflow-y-auto space-y-6 bg-gradient-to-b from-slate-50/60 to-white custom-scroll px-4 py-6 ${isFullScreen ? 'md:px-20 md:py-10' : 'md:px-10 md:py-8'}`}>
                <div className="flex justify-center mb-6">
                  <div className={`w-full bg-white p-6 md:p-8 rounded-[2rem] border shadow-2xl relative transition-all ${
                    selectedItem.status === 'resolved' 
                      ? 'border-emerald-200/70 bg-gradient-to-br from-emerald-50/40 to-white shadow-emerald-500/15'
                      : checkIsCritical(selectedItem) 
                      ? 'border-rose-200/70 bg-gradient-to-br from-rose-50/40 to-white shadow-rose-500/15' 
                      : 'border-slate-200/70 shadow-slate-200/60'
                  } ${isFullScreen ? 'max-w-4xl' : 'max-w-3xl'}`}>
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex gap-2.5 items-center">
                        <span className="px-3.5 py-1.5 bg-gradient-to-r from-[#2A9D8F] via-[#238B7A] to-[#1D6F65] text-white text-[9px] font-black uppercase rounded-full tracking-widest shadow-xl shadow-teal-500/40">
                          Original Submission
                        </span>
                      </div>
                      {selectedItem.location && (
                        <a 
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedItem.location)}`}
                          target="_blank" 
                          rel="noreferrer"
                          className="flex items-center gap-2 px-3.5 py-1.5 bg-gradient-to-r from-slate-100 to-slate-200/80 text-slate-700 rounded-xl text-[10px] font-black uppercase hover:from-teal-50 hover:to-teal-100/60 hover:text-[#2A9D8F] transition-all border border-slate-200/70 hover:border-teal-200/70 shadow-xl"
                        >
                          <MapPin size={13} strokeWidth={2.5} />
                          Map View
                        </a>
                      )}
                    </div>
                    <h5 className="text-slate-800 font-black uppercase text-xs mb-2.5">{String(selectedItem.incident_type || "")}</h5>
                    <p className="text-slate-700 font-medium leading-relaxed text-base mb-4 whitespace-pre-wrap break-words">"{String(selectedItem.description || "")}"</p>
                    {selectedItem.location && (
                      <div className="pt-3.5 mt-3.5 border-t border-slate-200/70 flex items-center gap-2.5">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Location:</span>
                        <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                          <MapPin size={12} strokeWidth={2.5} className="text-[#2A9D8F]" />
                          {formatLocationDisplay(String(selectedItem.location))}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Messages Feed */}
                {messages.filter(m => m.report_id === selectedItem.id).map((m, i) => (
                  <div key={m.id || i} className={`flex w-full ${m.is_admin ? "justify-end" : "justify-start"}`}>
                    <div className={`px-8 py-5.5 rounded-3xl transition-all ${isFullScreen ? 'max-w-[65%]' : 'max-w-[80%]'} ${
                      m.is_admin 
                        ? "bg-white text-slate-800 border border-slate-200/70 rounded-br-none shadow-lg shadow-slate-200/50" 
                        : "bg-[#2A9D8F] text-white rounded-bl-none shadow-xl shadow-teal-900/10"
                    }`}>
                      {/* Sender Tag */}
                      <div className={`text-[9px] font-black uppercase tracking-widest mb-2 ${m.is_admin ? "text-slate-400" : "text-white/70"}`}>
                        <span className="flex items-center gap-1.5">{m.is_admin ? "🛡️ Official Administrator" : "👤 Anonymous Sender"}</span>
                      </div>

                      {/* Image Evidence */}
                      {m.image_url && (
                        <div className="my-3">
                          <a href={m.image_url} target="_blank" rel="noreferrer" className="block relative overflow-hidden rounded-2xl border border-slate-200 shadow-xl group">
                            <img src={m.image_url} alt="Evidence Attached" className={`w-full h-auto object-contain bg-black/5 ${isFullScreen ? 'max-h-[500px]' : 'max-h-[350px]'}`} />
                          </a>
                        </div>
                      )}

                      {/* Message Content & Timestamp */}
                      <div className="flex items-end justify-between gap-4">
                        <p className="text-sm font-medium leading-relaxed whitespace-pre-wrap break-words">{String(m.content || "")}</p>
                        <span className={`text-[9px] font-bold shrink-0 self-end pb-0.5 ${m.is_admin ? "text-slate-400" : "text-white/80"}`}>
                          {new Date(m.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Chat Input Bar */}
              <div className="p-5 md:p-6 bg-gradient-to-r from-white via-slate-50/60 to-slate-50/80 border-t border-slate-200/70 shrink-0">
                <div className={`${isFullScreen ? 'max-w-4xl' : 'max-w-3xl'} mx-auto flex items-end gap-3`}>
                  <div className="flex-1 bg-white rounded-2xl border border-slate-200/70 shadow-2xl shadow-slate-200/50 focus-within:border-teal-500/60 focus-within:shadow-2xl focus-within:shadow-teal-500/20 transition-all overflow-hidden">
                    <textarea 
                      value={reply} 
                      onChange={(e) => setReply(e.target.value)} 
                      placeholder="Type your official response..." 
                      className="w-full bg-transparent border-none outline-none resize-none px-5 py-4 text-sm text-slate-700 h-16 md:h-20 font-medium" 
                    />
                  </div>
                 <button 
  type="button"
  onClick={handleSendResponse} 
  className="w-12 h-12 rounded-full bg-[#0eaa98] hover:bg-[#238B7A] text-white flex items-center justify-center shrink-0 shadow-md transition-all active:scale-95"
>
  <Send size={20} strokeWidth={2.5} />
</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;