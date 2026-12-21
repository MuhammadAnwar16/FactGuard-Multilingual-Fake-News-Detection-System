import React, { useEffect, useState } from "react";
import { 
  Trash2, Clock, Search, History as HistoryIcon, 
  CheckCircle, XCircle, AlertTriangle, FileText, Activity, Filter 
} from "lucide-react";

export default function History() {
  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState("");
  
  // New State: Controls which category is currently being shown ('All', 'True', 'False')
  const [activeFilter, setActiveFilter] = useState("All");

  useEffect(() => {
    fetch("http://127.0.0.1:8000/history/")
      .then((res) => res.json())
      .then((data) => setHistory(data))
      .catch((err) => console.error("Error fetching history:", err));
  }, []);

  const deleteItem = async (id) => {
    if (!confirm("Are you sure you want to delete this log?")) return;
    try {
      await fetch(`http://127.0.0.1:8000/history/${id}/`, { method: "DELETE" });
      setHistory((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      console.error("Error deleting item:", err);
    }
  };

  // Updated Filter Logic: Combines Search Text + Active Category
  const filtered = history.filter((item) => {
    const matchesSearch = item.headline?.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = activeFilter === "All" 
      ? true 
      : item.verdict === activeFilter;
    
    return matchesSearch && matchesCategory;
  });

  // Derived Analytics
  const total = history.length;
  const verified = history.filter(h => h.verdict === "True").length;
  const detectedFake = history.filter(h => h.verdict === "False").length;

  // Configuration for the stats cards to make them dynamic
  const statCards = [
    { 
      id: "All",
      label: "Total Queries", 
      val: total, 
      icon: Activity, 
      color: "text-electricTeal", 
      baseBorder: "border-electricTeal/30",
      activeBorder: "border-electricTeal bg-electricTeal/10 shadow-[0_0_15px_-3px_rgba(20,184,166,0.2)]"
    },
    { 
      id: "True",
      label: "Verified Real", 
      val: verified, 
      icon: CheckCircle, 
      color: "text-success", 
      baseBorder: "border-success/30",
      activeBorder: "border-success bg-success/10 shadow-[0_0_15px_-3px_rgba(34,197,94,0.2)]"
    },
    { 
      id: "False",
      label: "Detected Fake", 
      val: detectedFake, 
      icon: AlertTriangle, 
      color: "text-danger", 
      baseBorder: "border-danger/30",
      activeBorder: "border-danger bg-danger/10 shadow-[0_0_15px_-3px_rgba(239,68,68,0.2)]"
    }
  ];

  return (
    <div className="min-h-screen bg-background text-text font-inter relative overflow-hidden selection:bg-electricTeal/30 selection:text-white">
      
      {/* Background Ambience */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-10">
         <div className="absolute top-0 right-0 w-[500px] h-[500px]  rounded-full mix-blend-screen" />
         <div className="absolute bottom-0 left-0 w-[500px] h-[500px] rounded-full mix-blend-screen" />
         <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:32px_32px]" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-end mb-10 gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-electricTeal/10 border border-electricTeal/20 text-electricTeal text-xs font-mono mb-4">
              <HistoryIcon size={14} />
              ARCHIVE LOGS
            </div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-electricTeal via-royalPurple to-electricTeal bg-clip-text text-transparent">
              Analysis History
            </h1>
            <p className="text-muted mt-2">Track and manage past fact-check requests.</p>
          </div>
        </div>

        {/* Stats Grid (Now Interactive) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          {statCards.map((stat) => {
            const isActive = activeFilter === stat.id;
            return (
              <button
                key={stat.id}
                onClick={() => setActiveFilter(stat.id)}
                className={`
                  relative p-5 rounded-2xl flex items-center justify-between text-left transition-all duration-300 group
                  backdrop-blur-md border
                  ${isActive ? stat.activeBorder : `bg-surface/50 hover:bg-surface ${stat.baseBorder}`}
                `}
              >
                <div>
                  <p className={`text-xs uppercase tracking-wider font-semibold mb-1 transition-colors ${isActive ? 'text-text' : 'text-muted'}`}>
                    {stat.label}
                  </p>
                  <p className="text-3xl font-mono font-bold text-text">{stat.val}</p>
                </div>
                <div className={`p-3 rounded-xl border transition-transform ${isActive ? 'bg-background scale-110 border-transparent' : 'bg-background border-border group-hover:scale-110'} ${stat.color}`}>
                  <stat.icon size={24} />
                </div>
                
                {/* Active Indicator Dot */}
                {isActive && (
                  <div className={`absolute top-3 right-3 w-2 h-2 rounded-full ${stat.color.replace('text-', 'bg-')} animate-pulse`} />
                )}
              </button>
            );
          })}
        </div>

        {/* Search Bar & Active Filter Label */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="relative flex-1 group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-muted group-focus-within:text-electricTeal transition-colors" />
            </div>
            <input
              type="text"
              placeholder={`Search ${activeFilter === 'All' ? '' : activeFilter + ' '}logs...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-surface/30 backdrop-blur-sm border border-border text-text placeholder:text-muted/50 rounded-xl py-4 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-electricTeal/50 focus:border-electricTeal transition-all shadow-lg"
            />
          </div>
          
          {/* Active Filter Badge */}
          {activeFilter !== "All" && (
             <div className="flex items-center px-4 py-2 bg-surface border border-border rounded-xl">
                <Filter className="w-4 h-4 text-muted mr-2" />
                <span className="text-sm text-muted mr-2">Filtering by:</span>
                <span className={`text-sm font-bold ${activeFilter === "True" ? "text-success" : "text-danger"}`}>
                  {activeFilter === "True" ? "Real News" : "Fake News"}
                </span>
                <button 
                  onClick={() => setActiveFilter("All")}
                  className="ml-3 text-xs text-muted hover:text-text underline"
                >
                  Clear
                </button>
             </div>
          )}
        </div>

        {/* Desktop Data Grid */}
        <div className="hidden md:block bg-surface border border-border rounded-2xl overflow-hidden shadow-2xl transition-all">
          <div className="grid grid-cols-12 gap-4 p-4 border-b border-border bg-white/5 text-xs font-semibold text-muted uppercase tracking-wider">
            <div className="col-span-6 pl-2">Headline Query</div>
            <div className="col-span-2 text-center">Verdict</div>
            <div className="col-span-2 text-center">Credibility</div>
            <div className="col-span-2 text-right pr-2">Actions</div>
          </div>
          
          <div className="divide-y divide-border">
            {filtered.length > 0 ? (
              filtered.map((item) => (
                <div key={item.id} className="grid grid-cols-12 gap-4 p-4 items-center hover:bg-white/5 transition-colors group">
                  {/* Headline */}
                  <div className="col-span-6 pl-2">
                    <div className="font-medium text-text truncate pr-4" title={item.headline}>
                      {item.headline}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <Clock size={12} className="text-muted" />
                      <span className="text-xs text-muted font-mono">
                        {new Date(item.created_at).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Verdict Badge */}
                  <div className="col-span-2 flex justify-center">
                    <span className={`
                      inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border
                      ${item.verdict === "True" ? "bg-success/10 text-success border-success/20" : 
                        item.verdict === "False" ? "bg-danger/10 text-danger border-danger/20" : 
                        "bg-muted/10 text-muted border-muted/20"}
                    `}>
                      {item.verdict === "True" ? <CheckCircle size={12} /> : 
                       item.verdict === "False" ? <XCircle size={12} /> : 
                       <Activity size={12} />}
                      {item.verdict || "Unknown"}
                    </span>
                  </div>

                  {/* Credibility Score */}
                  <div className="col-span-2 flex justify-center">
                    <div className="text-sm font-mono font-medium text-electricTeal">
                      {item.credibility}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="col-span-2 flex justify-end pr-2">
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteItem(item.id); }}
                      className="p-2 text-muted hover:text-danger hover:bg-danger/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                      title="Delete Log"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-12 text-center text-muted">
                <FileText size={48} className="mx-auto mb-4 opacity-20" />
                <p>No records match your search criteria.</p>
                {activeFilter !== "All" && (
                  <button onClick={() => setActiveFilter("All")} className="text-electricTeal hover:underline mt-2 text-sm">
                    View all logs
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden space-y-4">
          {filtered.map((item) => (
            <div key={item.id} className="bg-surface border border-border rounded-xl p-5 relative overflow-hidden">
              <div className={`absolute left-0 top-0 bottom-0 w-1 ${item.verdict === "True" ? "bg-success" : item.verdict === "False" ? "bg-danger" : "bg-muted"}`} />
              
              <div className="flex justify-between items-start mb-3">
                <span className={`
                  text-xs font-bold px-2 py-1 rounded border
                  ${item.verdict === "True" ? "bg-success/10 text-success border-success/20" : 
                    item.verdict === "False" ? "bg-danger/10 text-danger border-danger/20" : 
                    "bg-muted/10 text-muted border-muted/20"}
                `}>
                  {item.verdict}
                </span>
                <span className="text-xs text-muted font-mono">
                   {new Date(item.created_at).toLocaleDateString()}
                </span>
              </div>
              
              <h3 className="font-semibold text-text mb-4 leading-snug">
                {item.headline}
              </h3>
              
              <div className="flex items-center justify-between pt-4 border-t border-border">
                 <div className="text-xs text-muted">
                    Credibility: <span className="text-electricTeal font-mono">{item.credibility}</span>
                 </div>
                 <button 
                   onClick={() => deleteItem(item.id)}
                   className="flex items-center gap-1 text-xs text-danger hover:underline"
                 >
                   <Trash2 size={12} /> Delete
                 </button>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="text-center py-10 text-muted">No logs found.</div>
          )}
        </div>

      </div>
    </div>
  );
}