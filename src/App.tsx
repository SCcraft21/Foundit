import React, { useState, useEffect } from "react";
import {
  Search,
  Plus,
  CheckCircle,
  TrendingUp,
  FolderOpen,
  Bell,
  AlertTriangle,
  ChevronRight,
  ArrowRight,
  Upload,
  MapPin,
  Filter,
  Database,
  Cpu,
  Layers,
  Lock,
  Shield,
  Activity,
  Clock,
  ArrowLeft,
  Check,
  X,
  FileText,
  User,
  ExternalLink,
  Smartphone,
  CheckSquare
} from "lucide-react";
import { Item, Match, Claim, Notification, SystemAnalytics } from "./types";

export default function App() {
  const [activeView, setActiveView] = useState<"landing" | "dashboard" | "report_form" | "matches" | "claims" | "specs">("landing");
  
  // Data State
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [analytics, setAnalytics] = useState<SystemAnalytics | null>(null);
  
  // Interactive UI configurations
  const [selectedLostItem, setSelectedLostItem] = useState<string>("lost_1"); // Selected item to view matches
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [reportType, setReportType] = useState<"lost" | "found">("lost");
  
  // Multi-step report form states
  const [formStep, setFormStep] = useState(1);
  const [formCategory, setFormCategory] = useState("");
  const [formItemName, setFormItemName] = useState("");
  const [formBrand, setFormBrand] = useState("");
  const [formColor, setFormColor] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formDate, setFormDate] = useState("");
  const [formLocation, setFormLocation] = useState("");
  const [formLatitude, setFormLatitude] = useState(40.758);
  const [formLongitude, setFormLongitude] = useState(-73.985);
  const [formImage, setFormImage] = useState<string>("");
  const [submitSuccess, setSubmitSuccess] = useState(false);
  
  // Matching filters (Smart Matches tab)
  const [filterCategory, setFilterCategory] = useState<string>("All");
  const [filterRadius, setFilterRadius] = useState<number>(10);
  const [filterColor, setFilterColor] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Claim process modal states
  const [activeMatchForClaim, setActiveMatchForClaim] = useState<any | null>(null);
  const [claimSecurityAnswer, setClaimSecurityAnswer] = useState("");
  const [claimSuccess, setClaimSuccess] = useState(false);

  // Poll server on mount
  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      const userRes = await fetch("/api/me");
      if (userRes.ok) {
        const u = await userRes.json();
        setCurrentUser(u);
      }
      
      const itemsRes = await fetch("/api/items");
      if (itemsRes.ok) {
        const i = await itemsRes.json();
        setItems(i);
      }

      const matchRes = await fetch("/api/matches");
      if (matchRes.ok) {
        const m = await matchRes.json();
        setMatches(m);
      }

      const claimRes = await fetch("/api/claims");
      if (claimRes.ok) {
        const c = await claimRes.json();
        setClaims(c);
      }

      const notifRes = await fetch("/api/notifications");
      if (notifRes.ok) {
        const n = await notifRes.json();
        setNotifications(n);
      }

      const analRes = await fetch("/api/analytics");
      if (analRes.ok) {
        const a = await analRes.json();
        setAnalytics(a);
      }
    } catch (err) {
      console.error("Error communicating with FoundIt backend APIs:", err);
    }
  };

  const handleCreateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const targetImage = formImage || (reportType === "lost" 
        ? "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?q=80&w=640"
        : "https://images.unsplash.com/photo-1627124316024-5d5351ef2da9?q=80&w=640");

      const response = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: reportType === "found" ? `Found: ${formItemName}` : formItemName,
          description: formDescription,
          category: formCategory,
          brand: formBrand,
          primaryColor: formColor,
          type: reportType,
          locationName: formLocation,
          latitude: formLatitude,
          longitude: formLongitude,
          dateReported: formDate ? new Date(formDate).toISOString() : new Date().toISOString(),
          images: [targetImage],
          userId: "user_felix",
        }),
      });

      if (response.ok) {
        setSubmitSuccess(true);
        // Refresh local lists
        fetchInitialData();
      }
    } catch (err) {
      console.error("Report item post failed", err);
    }
  };

  const resetForm = () => {
    setFormStep(1);
    setFormCategory("");
    setFormItemName("");
    setFormBrand("");
    setFormColor("");
    setFormDescription("");
    setFormDate("");
    setFormLocation("");
    setFormImage("");
    setSubmitSuccess(false);
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMatchForClaim) return;

    try {
      const response = await fetch("/api/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          matchId: activeMatchForClaim.id,
          securityAnswer: claimSecurityAnswer,
          claimantId: "user_felix"
        })
      });

      if (response.ok) {
        setClaimSuccess(true);
        setClaimSecurityAnswer("");
        setTimeout(() => {
          setClaimSuccess(false);
          setActiveMatchForClaim(null);
          setActiveView("claims");
          fetchInitialData();
        }, 2200);
      }
    } catch (err) {
      console.error("Failed submitting claim verification payload", err);
    }
  };

  const markAllNotificationsAsRead = async () => {
    try {
      await fetch("/api/notifications/read-all", { method: "POST" });
      fetchInitialData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAdminVerifyClaim = async (claimId: string, action: "verify" | "reject") => {
    try {
      const response = await fetch(`/api/claims/${claimId}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action })
      });
      if (response.ok) {
        fetchInitialData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // UI state computation
  const activeUserItems = items.filter(i => i.userId === "user_felix");
  const filteredActiveMatches = matches.filter(m => {
    if (m.lostItemId !== selectedLostItem) return false;
    const item = m.foundItem;
    if (!item) return false;

    // Apply color filter
    if (filterColor !== "All" && !item.primaryColor.toLowerCase().includes(filterColor.toLowerCase())) return false;
    // Apply category filter
    if (filterCategory !== "All" && item.category !== filterCategory) return false;
    // Apply radius filter
    if (filterRadius && m.details.distanceKm > filterRadius) return false;
    // Apply search query filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchText = (item.title + " " + item.description).toLowerCase();
      if (!matchText.includes(q)) return false;
    }
    return true;
  });

  const selectedLostRecordDetails = items.find(i => i.id === selectedLostItem);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 selection:bg-teal-500 selection:text-white">
      {/* HEADER / NAVIGATION BAR */}
      <header className="sticky top-0 z-50 w-full bg-white border-b border-slate-200/80 shadow-sm">
        <div className="flex h-16 max-w-7xl mx-auto px-4 items-center justify-between">
          <div className="flex items-center gap-8">
            <button 
              onClick={() => setActiveView("landing")} 
              className="text-2xl font-serif font-bold italic tracking-tight text-teal-700 hover:opacity-90 flex items-center gap-1"
            >
              FoundIt
            </button>

            <nav className="hidden md:flex items-center gap-6 font-medium text-sm text-slate-600">
              <button 
                onClick={() => { setActiveView("landing"); resetForm(); }}
                className={`py-1.5 transition-colors ${activeView === "landing" ? "text-teal-700 border-b-2 border-teal-700 font-semibold" : "hover:text-teal-600"}`}
              >
                How It Works
              </button>
              <button 
                onClick={() => { setActiveView("dashboard"); }}
                className={`py-1.5 transition-colors ${activeView === "dashboard" ? "text-teal-700 border-b-2 border-teal-700 font-semibold" : "hover:text-teal-600"}`}
              >
                Inquire Dashboard
              </button>
              <button 
                onClick={() => { 
                  setSelectedLostItem("lost_1");
                  setActiveView("matches"); 
                }}
                className={`py-1.5 transition-colors ${activeView === "matches" ? "text-teal-700 border-b-2 border-teal-700 font-semibold" : "hover:text-teal-600"}`}
              >
                Smart Matches
              </button>
              <button 
                onClick={() => setActiveView("specs")}
                className={`py-1.5 flex items-center gap-1 text-xs px-2.5 py-1 bg-teal-50 rounded text-teal-800 transition-colors ${activeView === "specs" ? "ring-2 ring-teal-500/30 font-bold" : "hover:bg-teal-100"}`}
              >
                <Cpu className="w-3.5 h-3.5" /> High-Level Architecture Spec
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-4">
            {/* Global Search (Simulated Interface) */}
            <div className="relative hidden lg:block w-64">
              <input
                type="text"
                placeholder="Global item directory searching..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeView !== "matches") setActiveView("matches");
                }}
                className="w-full text-xs bg-slate-100 border-none rounded-full py-1.5 pl-9 pr-4 focus:ring-2 focus:ring-teal-600 transition-all focus:outline-none"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            </div>

            {/* Notifications panel dropdown trigger */}
            <div className="relative">
              <button 
                onClick={() => setNotificationOpen(!notificationOpen)} 
                className="p-2 text-slate-500 hover:text-teal-700 relative hover:bg-slate-100 rounded-full transition-colors"
                title="Notifications feed"
              >
                <Bell className="w-5 h-5" />
                {notifications.some(n => !n.isRead) && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-600 rounded-full animate-ping" />
                )}
              </button>

              {notificationOpen && (
                <div id="notifications-box" className="absolute right-0 mt-3 w-80 bg-white rounded-xl shadow-xl border border-slate-200 z-50 text-xs p-3">
                  <div className="flex justify-between items-center pb-2 mb-2 border-b border-slate-100">
                    <span className="font-bold text-slate-700">Notifications Logs</span>
                    <button onClick={markAllNotificationsAsRead} className="text-[10px] text-teal-700 hover:underline">Mark all read</button>
                  </div>
                  <div className="space-y-2.5 max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="text-slate-400 text-center py-4">No recent notification logs found.</p>
                    ) : (
                      notifications.map(n => (
                        <div key={n.id} className={`p-2 rounded ${n.isRead ? "bg-slate-50" : "bg-teal-50/70 border-l-2 border-teal-600"}`}>
                          <div className="flex justify-between font-medium">
                            <span className="text-slate-800">{n.title}</span>
                            <span className="text-[9px] text-slate-400">{new Date(n.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                          </div>
                          <p className="text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Quick CTAs */}
            <button 
              onClick={() => { setReportType("lost"); resetForm(); setActiveView("report_form"); }} 
              className="bg-teal-700 text-white text-xs px-4 py-2 hover:bg-teal-800 transition-all font-semibold rounded-lg shadow-sm flex items-center gap-1 hover:scale-[1.01]"
            >
              <Plus className="w-4 h-4" /> Report Item
            </button>

            {/* Profile avatar (Felix) */}
            <div 
              onClick={() => setActiveView("dashboard")}
              className="w-9 h-9 rounded-full ring-2 ring-teal-600/10 hover:ring-teal-600/30 overflow-hidden cursor-pointer flex items-center justify-center bg-slate-100 transition-all"
              title="Felix Account Console"
            >
              <img 
                src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=128&h=128&auto=format&fit=crop"
                alt="Felix Headshot" 
                className="w-full h-full object-cover" 
              />
            </div>
          </div>
        </div>
      </header>

      {/* CORE WORKSPACE VIEWS */}
      <main className="flex-grow">
        {/* VIEW 1: PREMIUM LANDING PAGE (FoundIt frontpage based on standard screenshots) */}
        {activeView === "landing" && (
          <div className="animate-fade-in">
            {/* Hero Section */}
            <section className="hero-gradient pt-16 pb-20 px-4">
              <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
                <div className="space-y-6">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-teal-50 text-teal-800 rounded-full text-xs font-semibold ring-1 ring-teal-600/15">
                    <CheckSquare className="w-3.5 h-3.5 text-teal-600" />
                    <span>AI-Powered Recovery Engine (94% Match Accuracy)</span>
                  </div>
                  <h1 className="text-5xl lg:text-6xl font-normal font-serif text-slate-900 leading-tight">
                    Lost it? Found it?<br />
                    <span className="text-teal-700 italic font-semibold">We'll match it.</span>
                  </h1>
                  <p className="text-lg text-slate-600 max-w-lg leading-relaxed">
                    The world's most advanced smart recovery engine. FoundIt uses secure verification, visual metadata mapping, and location proximity index tools to bridge the gap between stress and relief.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4 pt-4">
                    <button 
                      onClick={() => { setReportType("lost"); resetForm(); setActiveView("report_form"); }}
                      className="bg-teal-700 text-white font-semibold text-base py-3.5 px-8 rounded-xl hover:bg-teal-800 transition-all shadow-md hover:scale-[1.01] active:scale-95"
                    >
                      Report Lost Item
                    </button>
                    <button 
                      onClick={() => { setReportType("found"); resetForm(); setActiveView("report_form"); }}
                      className="bg-transparent border border-teal-700 text-teal-700 font-semibold text-base py-3.5 px-8 rounded-xl hover:bg-teal-50 transition-all active:scale-95"
                    >
                      Report Found Item
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-lg relative z-10 overflow-hidden">
                    <img 
                      alt="Central Matching Hub Rendering" 
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuAGhlTdjRFqYHn1hiTuuImX8QuGlXwpQaMfcjKqBF1Paa-w9Y7aGld2HIBFGKOtULd1oFuFJA39BBITGstN0eqaWsG2mKNOSCvnTu0ECnNQXDH24eaci5IZf6J0o9EvF_CJOk1HntXgiTW8JHmQBJW-FYniEBITHY7SUp7LrqDL6H6uUqpqCyR-PryH5_9nVw0sTbO0BlSBsSvHmo1WaJ_b5q-xfAJKU9yoZxhK7vHB0737wRewxR79Vw1bdFRJEx5nxfmJ3AvYDSY"
                      className="w-full aspect-video object-cover rounded-2xl shadow-inner border border-slate-100" 
                    />
                    {/* Pulsing smart matching indicator mockup */}
                    <div className="absolute bottom-8 right-8 bg-white/95 p-4 rounded-2xl shadow-xl border border-slate-200/60 flex items-center gap-3 animate-bounce">
                      <div className="w-9 h-9 rounded-full bg-teal-600 flex items-center justify-center text-white" style={{ animation: "pulse-light 2s infinite" }}>
                        <Check className="w-5 h-5 stroke-[3]" />
                      </div>
                      <div>
                        <p className="font-bold text-xs text-slate-800">Smart Match Verified</p>
                        <p className="text-[10px] text-slate-500">Your Macbook was mapped.</p>
                      </div>
                    </div>
                  </div>

                  {/* Decorative glowing gradient arrays behind layout */}
                  <div className="absolute -top-10 -right-10 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl -z-10" />
                  <div className="absolute -bottom-10 -left-10 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl -z-10" />
                </div>
              </div>
            </section>

            {/* High-trust Global Proof Band */}
            <section className="bg-slate-100/80 border-y border-slate-200/60 py-8 px-4">
              <div className="max-w-7xl mx-auto flex flex-wrap justify-around items-center gap-6 text-slate-500 font-sans tracking-tight text-center">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-slate-800 text-lg">ISO 27001 Certified</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-slate-800 text-lg">5M+ Active Users Globally</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-slate-800 text-lg">AI-Powered Handbacks</span>
                </div>
              </div>
            </section>

            {/* Features Bento Grid */}
            <section className="py-20 px-4 max-w-7xl mx-auto">
              <div className="text-center mb-12 space-y-3">
                <h2 className="text-3xl font-serif text-slate-900">Recovery infrastructure built on trust</h2>
                <p className="text-slate-500 max-w-2xl mx-auto text-sm">We've automated the stressful parts of losing personal belongings, turning a chaotic process into a predictable recovery journey.</p>
              </div>

              <div className="grid md:grid-cols-12 gap-6 h-auto">
                {/* 1. Large matching engine visual bento row */}
                <div className="md:col-span-7 bg-white border border-slate-200/80 rounded-3xl p-8 flex flex-col justify-between hover:scale-[1.005] transition-all cursor-default">
                  <div className="space-y-3">
                    <div className="w-11 h-11 bg-teal-50 text-teal-700 rounded-xl flex items-center justify-center">
                      <Cpu className="w-6 h-6 text-teal-600" />
                    </div>
                    <h3 className="text-xl font-serif text-slate-900 font-semibold">Smart Matching Engine</h3>
                    <p className="text-slate-500 text-xs leading-relaxed">Our proprietary algorithm analyzes metadata weights, timeline timestamps, and geospatial (PostGIS) proximity maps to correlate loss reports and found items with 94% accuracy.</p>
                  </div>
                  <div className="mt-6 rounded-2xl overflow-hidden bg-slate-50 h-32 relative border border-slate-100 flex items-center justify-around px-8">
                    <div className="flex items-center gap-4 text-xs font-mono font-medium text-teal-700">
                      <div className="bg-white px-3 py-2 rounded-lg shadow-sm border border-slate-200">Lost Macbook</div>
                      <div className="flex flex-col items-center">
                        <span className="text-[10px] text-slate-400">94% Confidence</span>
                        <div className="h-0.5 w-16 bg-teal-500 my-1 animate-pulse" />
                      </div>
                      <div className="bg-white px-3 py-2 rounded-lg shadow-sm border border-slate-200">Bench Laptop</div>
                    </div>
                  </div>
                </div>

                {/* 2. Secure verification credentials */}
                <div className="md:col-span-5 bg-teal-950 text-white rounded-3xl p-8 flex flex-col justify-between hover:scale-[1.005] transition-all">
                  <div className="space-y-4">
                    <div className="w-11 h-11 bg-teal-800/40 text-teal-300 rounded-xl flex items-center justify-center">
                      <Shield className="w-6 h-6 text-teal-400" />
                    </div>
                    <h3 className="text-xl font-serif font-semibold text-white">Secure Verification</h3>
                    <p className="text-teal-100/80 text-xs leading-relaxed">Prevent false claims with our multi-step ownership challenge portal. Verification requires security questions, sticker recognition, and image proof.</p>
                  </div>
                  <div className="mt-6">
                    <p className="text-xs font-medium text-teal-300">Felix just verified his MacBook Pro claim.</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Asymmetric Recovery Steps */}
            <section className="py-20 bg-slate-50 border-t border-slate-200/50">
              <div className="max-w-7xl mx-auto px-4 grid lg:grid-cols-2 gap-12 items-center">
                <div className="relative">
                  <img 
                    alt="Satisfied user retrieving device" 
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuDLFVI1S_FUgaYBKP6zfDSY2YRZRqePc5zSVIcjvGM4u-zEK4O14otzIHZYfo2kwPhjYOvOhQ9_hLjqFRiyMco4W5Mq7adCRlNPbrCVFfpxwmxBQPipRXFspvy4tZ_AiBfuBRBySlp-MMrBq-wEZfA85OsTOnnaJCsfXeVxoTAIjGrJqZJ56STM0PvoDsNxjNVlqbfGTwewK1Mp6Y3jAqeDJ4wQ9PNv7hwkVJ1frihfipo2Vqd6PYQZvPatBEs4JTubB8TPh-nyImk"
                    className="rounded-3xl shadow-lg border border-slate-200" 
                  />
                  <div className="absolute -top-6 -right-6 w-24 h-24 bg-teal-700/6 rounded-2xl rotate-12 -z-10" />
                </div>

                <div className="space-y-8">
                  <h2 className="text-3xl font-extrabold text-slate-900">Simple 3-Step Recovery Journey</h2>
                  <div className="space-y-4">
                    <div className="flex gap-4">
                      <div className="text-2xl font-extrabold text-slate-300">01</div>
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm">Submit Item Report</h4>
                        <p className="text-slate-500 text-xs">Detail your category, primary colors, unique scratches, and dropzone locations.</p>
                      </div>
                    </div>
                    <div className="flex gap-4">
                      <div className="text-2xl font-extrabold text-slate-300">02</div>
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm">Automated Smart Match</h4>
                        <p className="text-slate-500 text-xs">Our real-time engine pairs lost &amp; found logs using coordinates proximity and description analysis.</p>
                      </div>
                    </div>
                    <div className="flex gap-4">
                      <div className="text-2xl font-extrabold text-slate-300">03</div>
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm">Prove &amp; Claim Safely</h4>
                        <p className="text-slate-500 text-xs">Answer ownership challenges securely, schedule verified handbacks, and recover peace of mind.</p>
                      </div>
                    </div>
                  </div>
                  <button 
                    onClick={() => setActiveView("dashboard")}
                    className="bg-teal-700/10 text-teal-800 py-2.5 px-6 rounded-lg text-sm font-semibold hover:bg-teal-700/15 transition-all inline-flex items-center gap-2"
                  >
                    Enter Live Dashboard Demo <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </section>

            {/* CTA Band */}
            <section className="py-16 bg-teal-800 text-white text-center px-4">
              <div className="max-w-4xl mx-auto space-y-6">
                <h2 className="text-4xl font-extrabold">Ready to find what you lost?</h2>
                <p className="text-teal-100 max-w-lg mx-auto text-sm">Join thousands of people who have retrieved laptops, wallets, key rings, and phones via FoundIt.</p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <button 
                    onClick={() => { setReportType("lost"); resetForm(); setActiveView("report_form"); }}
                    className="bg-white text-teal-800 font-bold px-8 py-3 rounded-xl shadow-lg hover:bg-slate-100 transition-all active:scale-95"
                  >
                    Start My Lost Report
                  </button>
                  <button 
                    onClick={() => { setActiveView("dashboard"); }}
                    className="bg-teal-700 border border-teal-600 px-8 py-3 rounded-xl hover:bg-teal-600 transition-all font-semibold"
                  >
                    Browse Active Workspace Dashboard
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* VIEW 2: METRICS & CONSOLE USER DASHBOARD */}
        {activeView === "dashboard" && (
          <div className="max-w-7xl mx-auto px-4 py-8 grid lg:grid-cols-4 gap-8">
            {/* Sidebar Navigation */}
            <aside className="lg:col-span-1 space-y-6">
              <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm space-y-4">
                <div className="px-2">
                  <p className="text-xs font-extrabold tracking-widest uppercase text-teal-700">Management Controls</p>
                  <p className="text-[10px] text-slate-400">Felix Account Console</p>
                </div>
                <nav className="flex flex-col gap-1 text-xs">
                  <button 
                    onClick={() => setActiveView("dashboard")}
                    className="flex items-center gap-3 bg-teal-50 text-teal-800 rounded-lg px-4 py-2 font-bold w-full text-left"
                  >
                    <Activity className="w-4 h-4" />
                    <span>Inquire Dashboard</span>
                  </button>
                  <button 
                    onClick={() => { setSelectedLostItem("lost_1"); setActiveView("matches"); }}
                    className="flex items-center gap-3 text-slate-600 hover:bg-slate-50 hover:text-slate-800 rounded-lg px-4 py-2 w-full text-left"
                  >
                    <TrendingUp className="w-4 h-4 text-slate-400" />
                    <span>Smart Match Results</span>
                    <span className="ml-auto bg-teal-600 text-white font-extrabold text-[9px] px-1.5 py-0.5 rounded-full">3</span>
                  </button>
                  <button 
                    onClick={() => setActiveView("claims")}
                    className="flex items-center gap-3 text-slate-600 hover:bg-slate-50 hover:text-slate-800 rounded-lg px-4 py-2 w-full text-left font-medium"
                  >
                    <Shield className="w-4 h-4 text-slate-400" />
                    <span>Claims Registry</span>
                  </button>
                  <button 
                    onClick={() => setActiveView("specs")}
                    className="flex items-center gap-3 text-slate-600 hover:bg-slate-50 hover:text-slate-800 rounded-lg px-4 py-2 w-full text-left text-teal-700 font-semibold"
                  >
                    <Database className="w-4 h-4 text-teal-600/70" />
                    <span>Technical Architecture Specs</span>
                  </button>
                </nav>
              </div>

              {/* Need assistance indicator card */}
              <div className="p-4 bg-teal-50 border border-teal-100 rounded-xl text-xs space-y-2">
                <p className="font-bold text-teal-800">Verify Ownership Promptly</p>
                <p className="text-teal-700/80 leading-relaxed">The smart matching algorithm flags matches based on geolocation indices. Upload accurate serial number proofs to satisfy claims.</p>
                <button onClick={() => setActiveView("specs")} className="text-teal-700 font-bold hover:underline">Read Cosine Similarity Logic &rarr;</button>
              </div>
            </aside>

            {/* Dashboard Content Panel */}
            <section className="lg:col-span-3 space-y-8">
              <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Welcome back, Felix</h1>
                  <p className="text-xs text-slate-500">You have 3 new smart matches for your lost items awaiting confirmation.</p>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => { setReportType("lost"); resetForm(); setActiveView("report_form"); }}
                    className="bg-teal-700 text-white text-xs px-4 py-2 hover:bg-teal-800 transition-all font-semibold rounded-lg shadow-sm"
                  >
                    + Report Lost Item
                  </button>
                  <button 
                    onClick={() => { setReportType("found"); resetForm(); setActiveView("report_form"); }}
                    className="bg-white border border-slate-300 text-slate-700 text-xs px-4 py-2 hover:bg-slate-50 transition-all"
                  >
                    + Log Found Item
                  </button>
                </div>
              </header>

              {/* Stats Counters Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase">Active Reports</p>
                    <p className="text-3xl font-extrabold text-slate-800">08</p>
                  </div>
                  <div className="w-10 h-10 bg-indigo-50 text-indigo-700 rounded-full flex items-center justify-center">
                    <FolderOpen className="w-5 h-5 text-indigo-600" />
                  </div>
                </div>

                <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm border-l-4 border-l-teal-600 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase">Smart Matches</p>
                    <p className="text-3xl font-extrabold text-teal-700">03</p>
                  </div>
                  <div className="w-10 h-10 bg-teal-50 text-teal-700 rounded-full flex items-center justify-center">
                    <Activity className="w-5 h-5 text-teal-600" />
                  </div>
                </div>

                <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase">Verified Claim Rates</p>
                    <p className="text-3xl font-extrabold text-slate-800">92%</p>
                  </div>
                  <div className="w-10 h-10 bg-emerald-50 text-emerald-700 rounded-full flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-emerald-600" />
                  </div>
                </div>
              </div>

              {/* Interactive Core Tables (Active Reports with click to Matches) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                {/* Active items ledger */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden md:col-span-8">
                  <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                    <h3 className="font-bold text-slate-800 text-sm">Active Reports Ledger</h3>
                    <p className="text-[10px] text-slate-400">Click arrow to view smart matching calculations</p>
                  </div>
                  <div className="overflow-x-auto text-xs">
                    <table className="w-full text-left">
                      <thead className="bg-slate-100 text-slate-500 font-medium">
                        <tr>
                          <th className="p-3">Item Details</th>
                          <th className="p-3">Type</th>
                          <th className="p-3">Status Badge</th>
                          <th className="p-3 text-right">View Matches</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {activeUserItems.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="p-4 text-center text-slate-400">No active reports registered under Felix account.</td>
                          </tr>
                        ) : (
                          activeUserItems.map((item) => (
                            <tr 
                              key={item.id} 
                              onClick={() => {
                                if (item.status === "match_found" || item.id === "lost_1") {
                                  setSelectedLostItem(item.id);
                                  setActiveView("matches");
                                }
                              }}
                              className="hover:bg-slate-50 transition-colors cursor-pointer group"
                            >
                              <td className="p-3">
                                <div className="flex items-center gap-3">
                                  <img 
                                    src={item.images[0]} 
                                    alt="item thumbnail" 
                                    className="w-10 h-10 object-cover rounded-lg border border-slate-200" 
                                  />
                                  <div>
                                    <p className="font-bold text-slate-800">{item.title}</p>
                                    <p className="text-[10px] text-slate-400 line-clamp-1">{item.primaryColor} • {item.locationName}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="p-3">
                                <span className={`uppercase font-extrabold text-[10px] px-2 py-0.5 rounded ${item.type === "lost" ? "bg-rose-50 text-rose-700 border border-rose-100" : "bg-teal-50 text-teal-700 border border-teal-100"}`}>
                                  {item.type}
                                </span>
                              </td>
                              <td className="p-3">
                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                  item.status === "match_found" ? "bg-teal-50 text-teal-700 ring-1 ring-teal-600/10" :
                                  item.status === "resolved" ? "bg-slate-100 text-slate-600" : "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/10"
                                }`}>
                                  {item.status === "match_found" ? (
                                    <>
                                      <span className="w-1.5 h-1.5 rounded-full bg-teal-600 mr-1 animate-pulse" />
                                      Match Found
                                    </>
                                  ) : item.status === "resolved" ? "Resolved" : "Searching"}
                                </span>
                              </td>
                              <td className="p-3 text-right">
                                <button className="text-teal-700 group-hover:translate-x-1 transition-transform p-1">
                                  <ChevronRight className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Recent Activities list matching mockup standard */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 md:col-span-4 space-y-4">
                  <h3 className="font-bold text-slate-800 text-sm">Recent Log Activities</h3>
                  <div className="space-y-4 text-xs">
                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                        <Activity className="w-4 h-4 text-teal-600" />
                      </div>
                      <div>
                        <p className="text-slate-800">
                          <strong>Smart Match</strong> paired for your <strong>MacBook Pro</strong>.
                        </p>
                        <span className="text-[10px] text-slate-400">2 minutes ago</span>
                        <div className="mt-1.5">
                          <button 
                            onClick={() => { setSelectedLostItem("lost_1"); setActiveView("matches"); }}
                            className="border border-teal-700 text-teal-700 font-bold px-3 py-1 rounded-full text-[10px] hover:bg-teal-50"
                          >
                            Review Machine Matches
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                        <Check className="w-4 h-4 text-slate-500" />
                      </div>
                      <div>
                        <p className="text-slate-800">
                          Felix claimed ownership verify status for <strong>Leather Wallet</strong>.
                        </p>
                        <span className="text-[10px] text-slate-400">Yesterday, 4:30 PM</span>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                        <Plus className="w-4 h-4 text-slate-500" />
                      </div>
                      <div>
                        <p className="text-slate-800">
                          New report created: <strong>Sony Headphones</strong>.
                        </p>
                        <span className="text-[10px] text-slate-400">Oct 10, 2023</span>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-4 h-4 text-rose-600" />
                      </div>
                      <div>
                        <p className="text-slate-800">
                          Security access: login verified near London, UK.
                        </p>
                        <span className="text-[10px] text-slate-400">Oct 08, 2023</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* VIEW 3: DYNAMIC REPORT SUBMISSION STEPPERS */}
        {activeView === "report_form" && (
          <div className="max-w-3xl mx-auto px-4 py-8 animate-fade-in">
            <header className="mb-8 text-center space-y-2">
              <h1 className="text-4xl font-serif text-slate-900 font-semibold">Report Belongs</h1>
              <p className="text-slate-500 text-xs">Register lost or found items securely to engage the mathematical proximity search algorithms.</p>
            </header>

            {/* Step badges */}
            <div className="flex justify-between items-center mb-8 relative max-w-lg mx-auto">
              <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-200 -z-10 -translate-y-1/2" />
              <div className="flex flex-col items-center bg-slate-50 px-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ring-4 ring-slate-50 ${formStep >= 1 ? "bg-teal-700 text-white" : "bg-white text-slate-400 border border-slate-300"}`}>1</div>
                <span className="text-[10px] font-bold text-slate-600 mt-1">Details</span>
              </div>
              <div className="flex flex-col items-center bg-slate-50 px-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ring-4 ring-slate-50 ${formStep >= 2 ? "bg-teal-700 text-white" : "bg-white text-slate-400 border border-slate-300"}`}>2</div>
                <span className="text-[10px] font-bold text-slate-600 mt-1">Location</span>
              </div>
              <div className="flex flex-col items-center bg-slate-50 px-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ring-4 ring-slate-50 ${formStep >= 3 ? "bg-teal-700 text-white" : "bg-white text-slate-400 border border-slate-300"}`}>3</div>
                <span className="text-[10px] font-bold text-slate-600 mt-1">Success</span>
              </div>
            </div>

            {!submitSuccess ? (
              <form onSubmit={handleCreateReport} className="bg-white rounded-2xl border border-slate-200 shadow-md p-6 space-y-6">
                {formStep === 1 && (
                  <div className="space-y-6 animate-fade-in">
                    <div className="grid grid-cols-2 gap-4">
                      <button 
                        type="button" 
                        onClick={() => setReportType("lost")}
                        className={`py-3 rounded-xl border-2 text-xs font-bold transition-all flex flex-col items-center gap-1 ${reportType === "lost" ? "border-teal-700 bg-teal-50/40 text-teal-800" : "border-slate-200 text-slate-500 bg-slate-50"}`}
                      >
                        <span className="text-xl">🎒</span>
                        I Lost an Item
                      </button>
                      <button 
                        type="button" 
                        onClick={() => setReportType("found")}
                        className={`py-3 rounded-xl border-2 text-xs font-bold transition-all flex flex-col items-center gap-1 ${reportType === "found" ? "border-teal-700 bg-teal-50/40 text-teal-800" : "border-slate-200 text-slate-500 bg-slate-50"}`}
                      >
                        <span className="text-xl">🔍</span>
                        I Found an Item
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-600">Item Category</label>
                        <select 
                          required
                          value={formCategory}
                          onChange={(e) => setFormCategory(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                        >
                          <option value="">Select category</option>
                          <option value="Electronics">Electronics</option>
                          <option value="Wallets & Bags">Wallets &amp; Bags</option>
                          <option value="Jewelry">Jewelry &amp; Ornaments</option>
                          <option value="Documents">Important Documents</option>
                          <option value="Pets">Pets &amp; Animals</option>
                          <option value="Keys">Keychain Keys</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-600">Item Name</label>
                        <input 
                          type="text" 
                          required
                          value={formItemName}
                          onChange={(e) => setFormItemName(e.target.value)}
                          placeholder="e.g. Blue Leather Wallet"
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-600">Brand Name (Optional)</label>
                        <input 
                          type="text"
                          value={formBrand}
                          onChange={(e) => setFormBrand(e.target.value)}
                          placeholder="e.g. Apple, Sony, Gucci"
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-600">Primary Color</label>
                        <input 
                          type="text" 
                          required
                          value={formColor}
                          onChange={(e) => setFormColor(e.target.value)}
                          placeholder="e.g. Midnight Blue, Charcoal Gray"
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <label className="font-bold text-slate-600">Detailed Descriptions</label>
                      <textarea 
                        required
                        rows={4}
                        value={formDescription}
                        onChange={(e) => setFormDescription(e.target.value)}
                        placeholder="Include identifier details: serial key lines, initial tags, physical damages, case marks..."
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-teal-500 focus:outline-none text-xs"
                      />
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <label className="font-bold text-slate-600">Representational Image Hotlink URL (Optional)</label>
                      <input 
                        type="url"
                        value={formImage}
                        onChange={(e) => setFormImage(e.target.value)}
                        placeholder="https://images.unsplash.com/... or leave blank for preset"
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                      />
                      <p className="text-[10px] text-slate-400">Provide an image hotlink. If left empty, a high-quality product placeholder will be mapped by default.</p>
                    </div>

                    <div className="flex justify-between pt-4 border-t border-slate-100">
                      <button 
                        type="button" 
                        onClick={() => setActiveView("dashboard")}
                        className="px-5 py-2 hover:bg-slate-100 rounded text-slate-500 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                      <button 
                        type="button" 
                        onClick={() => {
                          if (formCategory && formItemName && formColor && formDescription) {
                            setFormStep(2);
                          } else {
                            alert("Please fill all required details to proceed.");
                          }
                        }}
                        className="bg-teal-700 text-white px-5 py-2 hover:bg-teal-800 rounded font-semibold text-xs"
                      >
                        Next: Location
                      </button>
                    </div>
                  </div>
                )}

                {formStep === 2 && (
                  <div className="space-y-6 animate-fade-in text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-600">Date Mapped (approx)</label>
                        <input 
                          type="date" 
                          required
                          value={formDate}
                          onChange={(e) => setFormDate(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-600">Loss / Find Proximity Spot</label>
                        <input 
                          type="text" 
                          required
                          value={formLocation}
                          onChange={(e) => setFormLocation(e.target.value)}
                          placeholder="e.g. Times Square Central platform, Central Park bench"
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Geolocation Mock Selectors */}
                    <div className="space-y-2">
                      <label className="font-bold text-slate-600 block">Pin the Location (Set Geolocation Indices)</label>
                      <div className="relative border border-slate-300 rounded-xl overflow-hidden h-60">
                        <img 
                          src="https://lh3.googleusercontent.com/aida-public/AB6AXuAfGJAQ6gUx_MxVniM6xBJNhodLlIpoMmmXrMGPRbdNXVgf5KID7q6zmhdXJ271z8wGtzFsQ6FBdopo_BtbCQLqG76uJTtrFWvnKm-qwnqYZiqoKoe_dV7CpqgiPF9rh5pzi8491RG6dwpn2RGet9LUFIeiTydHOOSXyPjCBk8LsVzhLf-GiuGn7LeFpJOgdDNZSWOPFAtRUTIgpQY3knEgaD0MJRnynbjnKCeGJu5iKSn4k2fKkYvUVqKbK2lQpzhS00wHeWDOlpA"
                          alt="Custom light map styling" 
                          className="w-full h-full object-cover" 
                        />
                        <div className="absolute inset-0 bg-slate-900/10 flex items-center justify-center pointer-events-none">
                          <div className="bg-white/95 border border-teal-600 px-4 py-2 rounded-full shadow-lg flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-teal-700 animate-bounce" />
                            <span className="font-bold text-xs text-slate-800">TIMES SQUARE PROXIMITY INDEX</span>
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4 font-mono text-[10px] text-slate-500">
                        <div>
                          <span>Latitude: </span>
                          <input 
                            type="number" 
                            step="0.001" 
                            value={formLatitude} 
                            onChange={(e) => setFormLatitude(Number(e.target.value))}
                            className="bg-slate-100 hover:bg-slate-200 border-none rounded py-0.5 px-2 w-24 text-slate-700"
                          />
                        </div>
                        <div>
                          <span>Longitude: </span>
                          <input 
                            type="number" 
                            step="0.001" 
                            value={formLongitude} 
                            onChange={(e) => setFormLongitude(Number(e.target.value))}
                            className="bg-slate-100 hover:bg-slate-200 border-none rounded py-0.5 px-2 w-24 text-slate-700"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-between pt-4 border-t border-slate-100">
                      <button 
                        type="button" 
                        onClick={() => setFormStep(1)}
                        className="px-5 py-2 hover:bg-slate-100 rounded text-slate-500 text-xs font-semibold"
                      >
                        Back
                      </button>
                      <button 
                        type="submit"
                        className="bg-teal-700 text-white px-6 py-2.5 hover:bg-teal-800 rounded font-bold text-xs shadow-md"
                      >
                        Submit Report to Index Engine
                      </button>
                    </div>
                  </div>
                )}
              </form>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-md p-8 text-center space-y-6 animate-fade-in max-w-lg mx-auto">
                <div className="w-16 h-16 bg-teal-50 text-teal-700 rounded-full flex items-center justify-center mx-auto ring-4 ring-teal-50">
                  <Check className="w-8 h-8 stroke-[3]" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl font-bold text-slate-900">Report Indexed Successfully</h2>
                  <p className="text-slate-500 text-xs leading-relaxed max-w-sm mx-auto">
                    The Smart Matching Engine is scanning the opposite registry logs. We will notify you via dashboard alerts or mail triggers.
                  </p>
                </div>
                <div className="flex gap-4 pt-4 justify-center">
                  <button 
                    onClick={() => {
                      resetForm();
                      setActiveView("dashboard");
                    }} 
                    className="border border-teal-700 text-teal-700 font-bold text-xs py-2 px-4 rounded-lg"
                  >
                    Go to Claims Console
                  </button>
                  <button 
                    onClick={() => {
                      setSelectedLostItem("lost_1");
                      setActiveView("matches");
                    }} 
                    className="bg-teal-700 text-white font-bold text-xs py-2 px-4 rounded-lg hover:bg-teal-800"
                  >
                    Scan Matches Result &rarr;
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VIEW 4: SMART MATCH RESULTS GRID (Match outcomes + sidebar filters) */}
        {activeView === "matches" && (
          <div className="max-w-7xl mx-auto px-4 py-8 animate-fade-in">
            <header className="mb-8">
              <h1 className="text-3xl font-serif text-slate-900 leading-tight">
                Smart Match Outcomes: <span className="text-teal-700 italic font-semibold">MacBook Pro Space Gray</span>
              </h1>
              <p className="text-slate-500 text-xs">Our real-time geospatial semantic matching engine calculated the following matches based on indexed records.</p>
            </header>

            <div className="grid lg:grid-cols-4 gap-8">
              {/* Filter Sidebar */}
              <aside className="lg:col-span-1 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm h-fit space-y-6 text-xs">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <Filter className="w-4 h-4 text-teal-600" />
                  <span className="font-bold text-slate-800">Item Index Filters</span>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-600">Select Item Workspace</label>
                  <select 
                    value={selectedLostItem}
                    onChange={(e) => {
                      setSelectedLostItem(e.target.value);
                      fetchInitialData();
                    }}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 focus:ring-1 focus:ring-teal-500 focus:outline-none"
                  >
                    {activeUserItems.map(i => (
                      <option key={i.id} value={i.id}>{i.title}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="font-bold text-slate-600">Geospatial Radius</span>
                    <span className="text-teal-700 font-bold">{filterRadius} km</span>
                  </div>
                  <input 
                    type="range"
                    min={1}
                    max={50}
                    value={filterRadius}
                    onChange={(e) => setFilterRadius(Number(e.target.value))}
                    className="w-full accent-teal-700" 
                  />
                  <div className="flex justify-between text-[9px] text-slate-400 font-medium">
                    <span>1km</span>
                    <span>25km</span>
                    <span>50km</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-600">Item Category</label>
                  <div className="flex flex-col gap-1.5 mt-1 font-medium text-slate-600">
                    {["All", "Electronics", "Wallets & Bags", "Documents", "Keys"].map(c => (
                      <label key={c} className="flex items-center gap-2 cursor-pointer">
                        <input 
                          type="radio" 
                          name="filter_cat"
                          checked={filterCategory === c}
                          onChange={() => setFilterCategory(c)}
                          className="text-teal-700 focus:ring-teal-500" 
                        />
                        <span>{c}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-600">Chroma Color Match</label>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {["All", "Gray", "Black", "Brown", "Silver"].map(color => (
                      <button 
                        key={color}
                        onClick={() => setFilterColor(color)}
                        className={`px-3 py-1 text-[10px] font-bold border rounded-full transition-all ${filterColor === color ? "bg-teal-700 text-white border-teal-700" : "bg-slate-50 text-slate-500 border-slate-200"}`}
                      >
                        {color}
                      </button>
                    ))}
                  </div>
                </div>

                <button 
                  onClick={() => {
                    setFilterCategory("All");
                    setFilterRadius(10);
                    setFilterColor("All");
                    setSearchQuery("");
                  }}
                  className="w-full py-2 bg-slate-100 text-slate-700 font-bold rounded-lg hover:bg-slate-200"
                >
                  Reset Match Constraints
                </button>
              </aside>

              {/* Match outcome list */}
              <div className="lg:col-span-3 space-y-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-teal-900 bg-teal-50 text-teal-800 border border-teal-100 px-3 py-1 rounded">
                    Selected Loss Scope: {selectedLostRecordDetails ? selectedLostRecordDetails.title : "Query Item"}
                  </span>
                  <span className="text-xs text-slate-400">Total matched: {filteredActiveMatches.length} items</span>
                </div>

                {filteredActiveMatches.length === 0 ? (
                  <div className="bg-slate-100 border-2 border-dashed border-slate-300 rounded-2xl p-12 text-center text-slate-400 animate-pulse">
                    No matching items correspond to the selected filters. Expand geo-radius ranges or verify primary color markers.
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 gap-6">
                    {filteredActiveMatches.map((match) => {
                      const found = match.foundItem;
                      if (!found) return null;

                      return (
                        <div 
                          key={match.id} 
                          className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-md hover:scale-[1.005] transition-all group duration-300"
                        >
                          {/* Image Hotlink area */}
                          <div className="relative h-44 bg-slate-100">
                            <img 
                              src={found.images[0]} 
                              alt="Mapped Found Item" 
                              className="w-full h-full object-cover" 
                            />
                            <div className="absolute top-2.5 right-2.5">
                              <span className="bg-teal-700 text-white font-extrabold text-[10px] px-2.5 py-1 rounded-full shadow-md match-glow">
                                {Math.round(match.score * 100)}% Match Score
                              </span>
                            </div>
                          </div>

                          {/* Cards context */}
                          <div className="p-4 space-y-3 text-xs">
                            <h3 className="font-extrabold text-slate-900 text-[15px]">{found.title}</h3>
                            
                            <div className="space-y-1.5 text-slate-600">
                              <div className="flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 text-teal-600" />
                                <span>{found.locationName} • <strong>{match.details.distanceKm}km away</strong></span>
                              </div>
                              <p className="line-clamp-2 text-[11px] text-slate-400 leading-normal">{found.description}</p>
                            </div>

                            {/* Intelligent Reasoning Breakout Area */}
                            <div className="bg-slate-50 border border-slate-200/60 p-2.5 rounded-lg text-[10px] space-y-1">
                              <p className="font-extrabold text-slate-500 uppercase flex items-center gap-1">
                                <Cpu className="w-3 h-3 text-teal-600 animate-pulse" /> AI Explanation Mappings
                              </p>
                              <p className="text-slate-600 italic leading-relaxed">
                                "{match.details.reasoning || "Matched category tag metrics cleanly."}"
                              </p>
                            </div>

                            <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                              <span className="text-[10px] text-slate-400">Found {new Date(found.dateReported).toLocaleDateString()}</span>
                              <button 
                                onClick={() => {
                                  setActiveMatchForClaim(match);
                                  setClaimSuccess(false);
                                }}
                                className="bg-teal-700 text-white text-[11px] font-bold px-4 py-1.5 rounded hover:bg-teal-800 transition-colors"
                              >
                                View Details &amp; Claim Property
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Empty State / Searching Loader */}
                <div className="flex flex-col items-center justify-center py-10 border-2 border-dashed border-slate-200 bg-white rounded-2xl text-center space-y-3">
                  <div className="relative">
                    <TrendingUp className="w-12 h-12 text-teal-600 searching-pulse" />
                    <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-teal-600"></span>
                    </span>
                  </div>
                  <h4 className="font-extrabold text-slate-800">Searching for newer log arrays...</h4>
                  <p className="text-slate-400 text-[11px] max-w-xs leading-relaxed">
                    The background engine scans global registries around the clock. You'll receive real-time match warnings.
                  </p>
                </div>
              </div>
            </div>

            {/* SECURE CLAIM VERIFICATION POPUP MODAL */}
            {activeMatchForClaim && (
              <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 overflow-y-auto">
                <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 max-w-lg w-full space-y-5 animate-scale-up">
                  <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                    <h3 className="font-extrabold text-slate-900 text-base">Ownership Verification Portal</h3>
                    <button onClick={() => setActiveMatchForClaim(null)} className="p-1 rounded-full hover:bg-slate-100">
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {!claimSuccess ? (
                    <form onSubmit={handleClaimSubmit} className="space-y-4 text-xs">
                      <div className="p-3 bg-slate-100 text-slate-700 rounded-lg space-y-1.5">
                        <p className="font-bold">Match Verification Target:</p>
                        <p className="font-semibold text-slate-800">{activeMatchForClaim.foundItem?.title}</p>
                        <p className="text-[11px] text-slate-500">{activeMatchForClaim.foundItem?.description}</p>
                      </div>

                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-600 block">Security Handback Questions</label>
                        <p className="text-[11px] text-slate-500 mb-2">To prevent fraudulent collection claims, prove your ownership below. Describe unlisted characteristics (e.g., precise serial keys, hidden labels, sticker placements, content within bags):</p>
                        <textarea 
                          required
                          rows={4}
                          value={claimSecurityAnswer}
                          onChange={(e) => setClaimSecurityAnswer(e.target.value)}
                          placeholder="e.g., My serial ends in K2M. The charger cable has a green tape sleeve on the joint."
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 focus:ring-1 focus:ring-teal-500 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-600 block">Image Proof of Ownership (Hotlink - Optional)</label>
                        <input 
                          type="url"
                          placeholder="https://images.unsplash.com/... or leave blank"
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 focus:ring-1 focus:ring-teal-500 focus:outline-none font-mono"
                        />
                      </div>

                      <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                        <button 
                          type="button" 
                          onClick={() => setActiveMatchForClaim(null)}
                          className="px-4 py-2 hover:bg-slate-100 rounded text-slate-500 font-bold"
                        >
                          Cancel
                        </button>
                        <button 
                          type="submit"
                          className="bg-teal-700 hover:bg-teal-800 text-white font-bold px-4 py-2 rounded shadow-md"
                        >
                          Challenge Claim Request
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="text-center py-6 space-y-4 animate-fade-in">
                      <div className="w-13 h-13 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                        <Check className="w-6 h-6 stroke-[3]" />
                      </div>
                      <div className="space-y-1 text-xs">
                        <p className="font-extrabold text-slate-800 text-base">Claim Logged Successfully</p>
                        <p className="text-slate-500 leading-relaxed max-w-sm mx-auto">Your verification payload was registered to the Claims Desk. The item holder or admin team will evaluate the details shortly.</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* VIEW 5: SECURITY CLAIMS REGISTRY & SIMULATED ADMIN VERIFIER */}
        {activeView === "claims" && (
          <div className="max-w-7xl mx-auto px-4 py-8 animate-fade-in space-y-8 text-xs">
            <header className="space-y-1">
              <h1 className="text-3xl font-serif text-slate-900 leading-tight">Claims Registry logs</h1>
              <p className="text-slate-500 block">Track and inspect ownership challenge reviews. We've included an admin testing panel to verify verify cycles.</p>
            </header>

            <div className="grid lg:grid-cols-12 gap-8">
              {/* Claims registry list */}
              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl shadow-sm p-4 space-y-4">
                <h3 className="font-bold text-slate-800 text-sm">Active Claim Ledger</h3>
                <div className="space-y-4 divide-y divide-slate-100">
                  {claims.length === 0 ? (
                    <p className="text-slate-400 py-8 text-center text-xs">No active claims tracked currently.</p>
                  ) : (
                    claims.map((claim) => (
                      <div key={claim.id} className="pt-4 first:pt-0 space-y-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="font-bold text-slate-800">Claim ID: {claim.id}</span>
                            <p className="text-[10px] text-slate-400">Match ID mapping: {claim.matchId}</p>
                          </div>
                          <div>
                            <span className={`px-2.5 py-1 text-[10px] font-extrabold rounded-full ${
                              claim.status === "verified" ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/10" :
                              claim.status === "rejected" ? "bg-rose-50 text-rose-700 ring-1 ring-rose-600/10" :
                              "bg-amber-50 text-amber-700 ring-1 ring-amber-600/10"
                            }`}>
                              {claim.status.toUpperCase()}
                            </span>
                          </div>
                        </div>

                        <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/50 space-y-1.5">
                          <p className="font-bold text-slate-600">Claimant Ownership Statement Answer:</p>
                          <p className="text-slate-700 italic">"{claim.securityAnswer}"</p>
                        </div>

                        {/* Interactive testing buttons to mock verify outcomes */}
                        {claim.status === "pending" && (
                          <div className="flex gap-2">
                            <button 
                              onClick={() => handleAdminVerifyClaim(claim.id, "verify")}
                              className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-3 py-1.5 rounded transition-all flex items-center gap-1 text-[10px]"
                            >
                              <Check className="w-3.5 h-3.5" /> Approve &amp; Release
                            </button>
                            <button 
                              onClick={() => handleAdminVerifyClaim(claim.id, "reject")}
                              className="border border-rose-600 text-rose-700 font-bold px-3 py-1.5 rounded transition-all hover:bg-rose-50 text-[10px]"
                            >
                              Reject Fake Claim
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Secure Claim Policy sidebar rules */}
              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-4">
                <h3 className="font-bold text-slate-800 text-sm">Owner Validation Protocol</h3>
                <p className="text-slate-500 leading-relaxed text-[11px]">To adhere to strict security mandates and minimize downstream logistics noise, FoundIt executes three validation checkpoints:</p>
                <ul className="space-y-2.5 text-slate-600 list-disc list-inside text-[11px] font-medium">
                  <li><strong>Physical Signature check</strong>: Claims are cross-referenced with reported stickers or case scuffs.</li>
                  <li><strong>Geospatial Commute</strong>: Mapped timestamps are compared against standard NYC user profiles.</li>
                  <li><strong>Serial Registration Keys</strong>: If electronics are reported, matching admin requests absolute serial registry lookups.</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 6: MICROSERVICES, POSTGIS, AND COGNITIVE EMBEDDINGS SPECIFICATION HUB */}
        {activeView === "specs" && (
          <div className="max-w-7xl mx-auto px-4 py-8 animate-fade-in space-y-12">
            <header className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-teal-50 text-teal-800 rounded-full text-xs font-semibold">
                <Database className="w-3.5 h-3.5 text-teal-600" />
                <span>Production-Ready Technical Engineering Manual</span>
              </div>
              <h1 className="text-4xl font-serif text-slate-900 leading-tight">System Architecture &amp; Database Design</h1>
              <p className="text-slate-500 text-xs">A comprehensive breakdown of microservices vs monolith selections, schemas, geospatial queries, and semantic matching formulas.</p>
            </header>

            <div className="grid lg:grid-cols-12 gap-8 text-xs">
              {/* Technical Specifications Panels */}
              <div className="lg:col-span-8 space-y-10">
                {/* 1. Microservices Decisions & Diagram */}
                <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4">
                  <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                    <Layers className="w-5 h-5 text-teal-600" /> 1. System High-Level Architecture
                  </h3>
                  <p className="text-slate-500 leading-relaxed">
                    FoundIt employs a <strong>Modular Monolith as the starter, migrating into Microservices</strong> once read/write rates for lost reports peak. While microservices handle isolated domains independently, the initial deployment operates monolithically to bypass excessive network latency, container orchestration overhead, and distributed transaction complexity (Saga pattern) during early traction.
                  </p>
                  
                  {/* Microservices Data flow flow diagram */}
                  <div className="bg-slate-950 text-teal-400 font-mono p-4 rounded-xl space-y-1.5 text-[11px] leading-relaxed border border-slate-800">
                    <p className="text-white font-bold">// SYSTEM ARCHITECTURAL DATA FLOW:</p>
                    <p>{"[User UI React Client] ==> POST /api/items ===> [Express API Gateway Proxy Router]"}</p>
                    <p className="pl-6">{"||---> Writes Item Record to [PostgreSQL Master Instance] with PostGIS indices"}</p>
                    <p className="pl-6">{"||---> Publishes [ItemReportedEvent] to [RabbitMQ Async Dispatcher Queue]"}</p>
                    <p className="pl-12">{"|===> [Intelligent Matching Worker Engine Service]"}</p>
                    <p className="pl-18">{"||---> Calculates Geospatial Proximity index bounds using PostGIS ST_DWithin"}</p>
                    <p className="pl-18">{"||---> Triggers Google GenAI Embedding & semantic similarity scoring validation"}</p>
                    <p className="pl-18">{"||---> Writes matching correlations to [Pg Matches Ledger File]"}</p>
                    <p className="pl-18">{"||---> Triggers [MatchFoundEvent] notifications via Twilio & Nodemailer"}</p>
                  </div>
                </section>

                {/* 2. Structured PostgreSQL + PostGIS Schemes */}
                <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4">
                  <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                    <Database className="w-5 h-5 text-teal-600" /> 2. Database Schema DDL Design
                  </h3>
                  <p className="text-slate-500 leading-relaxed">
                    The backend relational storage runs on <strong>PostgreSQL with the PostGIS extension</strong> for highly optimized geospatial coordinate indexes. Spatial coordinates are written using standard Postgres geographical properties instead of double floats, preventing coordinate drift or slow nested distance queries.
                  </p>

                  <div className="bg-slate-900 text-slate-200 font-mono p-4 rounded-xl text-[10px] leading-relaxed max-h-80 overflow-y-auto space-y-4 border border-slate-800">
                    <div>
                      <p className="text-teal-400">-- 1. Users Schema Ledger</p>
                      <pre className="text-teal-300">
{`CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  avatar_url VARCHAR(255),
  role VARCHAR(20) DEFAULT 'user',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);`}
                      </pre>
                    </div>

                    <div>
                      <p className="text-teal-400">-- 2. Items Registry (incorporating PostGIS coordinates)</p>
                      <pre className="text-teal-300">
{`CREATE TABLE items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(100) NOT NULL,
  brand VARCHAR(100),
  primary_color VARCHAR(100) NOT NULL,
  item_type VARCHAR(10) CHECK (item_type IN ('lost', 'found')),
  location_name VARCHAR(255) NOT NULL,
  -- PostGIS geometry data type representing longitude and latitude coordinate points
  location_coordinates GEOMETRY(Point, 4326) NOT NULL,
  images TEXT[] DEFAULT '{}',
  status VARCHAR(20) DEFAULT 'searching' CHECK (status IN ('searching', 'match_found', 'resolved')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);`}
                      </pre>
                    </div>

                    <div>
                      <p className="text-teal-400">-- 3. Mapped Matches Table</p>
                      <pre className="text-teal-300">
{`CREATE TABLE matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lost_item_id UUID REFERENCES items(id) ON DELETE CASCADE,
  found_item_id UUID REFERENCES items(id) ON DELETE CASCADE,
  confidence_score NUMERIC(4,3) NOT NULL,
  reasoning TEXT,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'rejected', 'claimed')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);`}
                      </pre>
                    </div>
                  </div>
                </section>

                {/* 3. API payload routing spec */}
                <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4">
                  <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                    <FileText className="w-5 h-5 text-teal-600" /> 3. REST API endpoint pay arrays
                  </h3>
                  <div className="space-y-4">
                    <div className="p-3 bg-indigo-50 border-l-2 border-indigo-600 text-[11px] text-indigo-900 leading-normal rounded-r-lg">
                      <strong>POST /api/items</strong>: Registers a newly reported lost or found element. Immediately triggers the parallel smart matcher worker queue.
                    </div>
                    {/* JSON Examples */}
                    <div className="bg-slate-900 text-teal-400 p-4 rounded-xl font-mono text-[10px] space-y-2 border border-slate-800">
                      <p className="text-slate-400">// REQUEST PAYLOAD BODY:</p>
                      <p className="text-teal-300">
                        {`{
  "title": "MacBook Pro 14\"",
  "description": "Space Grey, 16GB RAM, Left monitor hinge is slightly dented.",
  "category": "Electronics",
  "brand": "Apple",
  "primaryColor": "Gray",
  "type": "lost",
  "locationName": "Central Park North, New York",
  "latitude": 40.799,
  "longitude": -73.953,
  "images": ["https://foundit-s3-bucket.s3.amazonaws.com/uploads/macbook.png"]
}`}
                      </p>
                      <p className="text-slate-400">// RESPONSE (201 Created Status):</p>
                      <p className="text-teal-200">
                        {`{
  "id": "lost3a3b5c77-4fe7-46e3-a9b0",
  "title": "MacBook Pro 14\"",
  "status": "searching",
  "created_at": "2026-05-20T02:46:49Z"
}`}
                      </p>
                    </div>
                  </div>
                </section>

                {/* 4. Indexing & Scalability Details */}
                <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4">
                  <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-teal-600" /> 4. Scalability, Caching &amp; Optimization
                  </h3>
                  <p className="text-slate-500 leading-relaxed text-[11px]">
                    To handle thousands of active reports per hour without database gridlock, FoundIt utilizes the following production patterns:
                  </p>
                  <ul className="space-y-3 font-medium text-slate-600 pl-4 list-decimal">
                    <li>
                      <strong>Spatial GIST Indexing (PostGIS)</strong>: Spatial distance queries use the <code>GIST</code> index structure over geolocation points. This enables the database to execute fast geographic calculations using boxes instead of slow nested loops.
                      <div className="bg-slate-900 text-teal-300 p-2.5 rounded font-mono text-[9px] mt-1">
                        CREATE INDEX idx_items_coordinates ON items USING GIST(location_coordinates);
                      </div>
                    </li>
                    <li>
                      <strong>Sub-100m Bounding Box Pruning</strong>: Instead of calculating precise haversine trigonometry for every record globally, the matching engine executes simple bounding-box checks (using <code>ST_DWithin</code>) first.
                    </li>
                    <li>
                      <strong>Redis Cache Layer</strong>: Active match outcomes are stored in Redis using an 18-minute TTL, completely avoiding database lookups during repeated user page loads.
                    </li>
                    <li>
                      <strong>RabbitMQ Event-Driven Worker Loops</strong>: Writing reports is non-blocking. The request is persisted instantly, and details are pushed into an asynchronous queue handled by separate scalable worker servers.
                    </li>
                  </ul>
                </section>
              </div>

              {/* Side Specs Menu */}
              <div className="lg:col-span-4 space-y-6">
                {/* Mathematical NLP embeddings explained */}
                <div className="bg-teal-950 text-white rounded-2xl p-4 space-y-4 shadow-md">
                  <h4 className="font-bold text-xs uppercase tracking-wide text-teal-300 flex items-center gap-1">
                    <Cpu className="w-4 h-4 text-teal-400" /> NLP Matching Formulas
                  </h4>
                  <p className="text-[11px] text-teal-100 leading-relaxed">
                    The Smart Matching Engine merges multiple factors using customizable weight profiles. Each score produces a fraction between 0.0 &amp; 1.0:
                  </p>
                  
                  {/* Equations formatted cleanly */}
                  <div className="bg-teal-900 border border-teal-800 p-3 rounded-xl font-mono text-[10px] space-y-2">
                    <p className="text-teal-300 font-bold">Confidence Mapping Formula:</p>
                    <p className="text-white">{"Score = (w1 * s_txt) + (w2 * s_geo) + (w3 * s_cat) + (w4 * s_color)"}</p>
                    <hr className="border-teal-800" />
                    <p className="text-teal-200">Where default parameters are:</p>
                    <p>{"w1 (Text similarity) = 0.40"}</p>
                    <p>{"w2 (Location distance) = 0.30"}</p>
                    <p>{"w3 (Exact Category) = 0.20"}</p>
                    <p>{"w4 (Primary Color) = 0.10"}</p>
                  </div>

                  <p className="text-[11px] text-teal-100 leading-relaxed">
                    Text similarity uses <strong>Google GenAI Text Embeddings</strong> (via <code>gemini-embedding-2-preview</code>). Submissions generate 768-dimension vectors. Cosine similarity is computed server-side to calculate semantic correlation scores:
                  </p>

                  <div className="bg-teal-900 border border-teal-800 p-2 rounded-lg font-mono text-[9px] text-center text-teal-300">
                    {"Similarity(A, B) = (A • B) / (||A|| * ||B||)"}
                  </div>
                </div>

                {/* Secure Claim policy */}
                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
                  <h4 className="font-bold text-xs text-slate-800 flex items-center gap-1">
                    <Lock className="w-4 h-4 text-teal-700" /> Security Checkpoints (JWT)
                  </h4>
                  <ul className="space-y-2.5 font-medium text-slate-600 text-[11px]">
                    <li><strong>Stateless Auth</strong>: Standard JWT tokens with 1-hour expiration are generated upon user sign-in.</li>
                    <li><strong>Challenge-Response verification</strong>: claimant proof answers are kept encrypted with salt hashes to prevent unauthorized database read exposures.</li>
                    <li><strong>Role-Based Access (RBAC)</strong>: Handback validations are strictly reserved for verified administrators or item index owners.</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="bg-slate-900 text-slate-400 text-xs py-12 px-4 border-t border-slate-800 mt-20">
        <div className="max-w-7xl mx-auto grid md:grid-cols-4 gap-8">
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-white tracking-tight">FoundIt</h3>
            <p className="text-[11px] leading-relaxed text-slate-500">
              Professional Lost &amp; Found Management Platform for the modern world. Pairing memories and security, one automatic smart match at a time.
            </p>
          </div>
          <div>
            <h4 className="font-bold text-white text-[11px] uppercase tracking-wider mb-3">Product Spec</h4>
            <ul className="space-y-2 text-[11px]/relaxed">
              <li><button onClick={() => { setSelectedLostItem("lost_1"); setActiveView("matches"); }} className="hover:text-teal-400">Matching Engine</button></li>
              <li><button onClick={() => setActiveView("specs")} className="hover:text-teal-400">PostgreSQL Schema</button></li>
              <li><button onClick={() => setActiveView("specs")} className="hover:text-teal-400">Spatial PostGIS DDL</button></li>
              <li><button onClick={() => setActiveView("specs")} className="hover:text-teal-400">JWT Security Token Specs</button></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-white text-[11px] uppercase tracking-wider mb-3">Company Guidelines</h4>
            <ul className="space-y-2 text-[11px]/relaxed">
              <li><a href="#" className="hover:text-teal-400">About Us Desk</a></li>
              <li><a href="#" className="hover:text-teal-400">Success Stories</a></li>
              <li><a href="#" className="hover:text-teal-400">Privacy &amp; Salt Hash Security</a></li>
              <li><a href="#" className="hover:text-teal-400">Core Services SLA</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-white text-[11px] uppercase tracking-wider mb-3">Technical Reference</h4>
            <ul className="space-y-2 text-[11px]/relaxed font-mono">
              <li>PORT: 3000 (Ingress bound)</li>
              <li>Gemini SDK: @google/genai</li>
              <li>Docker Context: Cloud Run</li>
              <li>Visual framework: Vite + React 19</li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto border-t border-slate-800 mt-8 pt-8 flex flex-col md:flex-row justify-between items-center text-[11px] text-slate-600">
          <p>&copy; {new Date().getFullYear()} FoundIt Inc. All architectural rights reserved.</p>
          <div className="flex gap-4">
            <span className="hover:text-teal-400 cursor-pointer">Security Ledger</span>
            <span>&bull;</span>
            <span className="hover:text-teal-400 cursor-pointer">GDPR Audits</span>
            <span>&bull;</span>
            <span className="hover:text-teal-400 cursor-pointer">S3 Bucket Access</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
