// src/pages/Analyze.jsx 
import Sidebar from "../components/Sidebar";
import AccountMenu from "../components/AccountMenu";
import React, { useState, useEffect, useRef } from "react";
import { analyzeText } from "../api";
import Tesseract from 'tesseract.js';

import {
  Loader2,
  Upload,
  Lightbulb,
  ArrowUp,
  AlertCircle,
  Menu,
  FileText,
  Image as ImageIcon,
  ShieldCheck,
  ExternalLink,
  TrendingUp,
} from "lucide-react";

const Analyze = () => {
  const fileInputRef = useRef(null);
  const [input, setInput] = useState("");
  const [comparison, setComparison] = useState("");
  const [, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Chat History Management
  const [chatHistory, setChatHistory] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [currentChatId, setCurrentChatId] = useState(null);

  // Trending News State with real URLs
  const [trendingNews] = useState([
    { 
      id: 1, 
      title: "OpenAI Launches GPT-5 with Advanced Reasoning", 
      category: "Technology", 
      isLive: true,
      url: "https://www.theverge.com/ai-artificial-intelligence"
    },
    { 
      id: 2, 
      title: "COP29 Climate Summit Reaches Historic Agreement", 
      category: "Environment", 
      isLive: false,
      url: "https://www.bbc.com/news/science-environment"
    },
    { 
      id: 3, 
      title: "Social Media Misinformation During Elections", 
      category: "Politics", 
      isLive: true,
      url: "https://www.reuters.com/technology"
    },
    { 
      id: 4, 
      title: "WHO Updates COVID Vaccine Guidelines", 
      category: "Health", 
      isLive: false,
      url: "https://www.who.int/news"
    },
  ]);

  // Load chat history from localStorage on mount
  useEffect(() => {
    const savedChats = localStorage.getItem('factguard_chats');
    if (savedChats) {
      try {
        const parsed = JSON.parse(savedChats);
        setChatHistory(parsed);
      } catch (e) {
        console.error("Failed to load chat history:", e);
      }
    }
  }, []);

  // Save chat history to localStorage whenever it changes
  useEffect(() => {
    if (chatHistory.length > 0) {
      localStorage.setItem('factguard_chats', JSON.stringify(chatHistory));
    }
  }, [chatHistory]);

  const toggleSidebar = () => setSidebarOpen((prev) => !prev);

  const handleTrendingClick = (title, url) => {
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    setInput(title);
  };

  const handleChatSelect = (chat) => {
    setActiveChat(chat.id);
    setCurrentChatId(chat.id);
    setInput(chat.query);
    setComparison(chat.comparison || "");
    setResult(chat.result);
    setError("");
    setSidebarOpen(false);
  };

  const handleNewChat = () => {
    const newChatId = Date.now();
    setCurrentChatId(newChatId);
    setActiveChat(newChatId);
    startNewAnalysis();
    setSidebarOpen(false);
  };

  const handleDeleteChat = (chatId) => {
    setChatHistory(prev => prev.filter(chat => chat.id !== chatId));
    if (activeChat === chatId) {
      setActiveChat(null);
      setCurrentChatId(null);
      startNewAnalysis();
    }
  };

  const saveCurrentChat = (query, analysisResult) => {
    const chatId = currentChatId || Date.now();
    
    const newChat = {
      id: chatId,
      query: query,
      comparison: comparison,
      result: analysisResult,
      timestamp: new Date().toISOString(),
      preview: query.substring(0, 100),
      verdict: analysisResult?.customModel?.verdict || "Unknown",
    };

    setChatHistory(prev => {
      const existing = prev.findIndex(chat => chat.id === chatId);
      if (existing !== -1) {
        const updated = [...prev];
        updated[existing] = newChat;
        return updated;
      }
      return [newChat, ...prev];
    });

    setCurrentChatId(chatId);
    setActiveChat(chatId);
  };

  // OCR for Images
  const performOCR = async (file) => {
    setUploading(true);
    setOcrProgress(0);
    setError("");

    try {
      const result = await Tesseract.recognize(
        file,
        'eng',
        {
          logger: (m) => {
            if (m.status === 'recognizing text') {
              setOcrProgress(Math.round(m.progress * 100));
            }
          }
        }
      );

      const extractedText = result.data.text.trim();
      if (extractedText) {
        setInput(extractedText);
      } else {
        setError("No text found in the image. Please try another image.");
      }
    } catch (err) {
      console.error("OCR Error:", err);
      setError("Failed to extract text from image. Please try again.");
    } finally {
      setUploading(false);
      setOcrProgress(0);
    }
  };

  // Extract text from PDF
  const extractPDFText = async (file) => {
    setUploading(true);
    setError("");

    try {
      const pdfjsLib = window['pdfjs-dist/build/pdf'];
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      
      let fullText = '';
      
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(' ');
        fullText += pageText + '\n';
      }

      const extractedText = fullText.trim();
      if (extractedText) {
        setInput(extractedText);
      } else {
        setError("No text found in the PDF. The PDF might be scanned or image-based.");
      }
    } catch (err) {
      console.error("PDF Error:", err);
      setError("Failed to extract text from PDF. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleFileUpload = (e) => {
    const uploadedFile = e.target.files[0];
    if (!uploadedFile) return;

    setFile(uploadedFile);
    const fileType = uploadedFile.type;

    if (fileType.includes("text") || uploadedFile.name.endsWith(".txt")) {
      setUploading(true);
      const reader = new FileReader();
      reader.onload = () => {
        setInput(reader.result);
        setUploading(false);
      };
      reader.onerror = () => {
        setError("Failed to read text file.");
        setUploading(false);
      };
      reader.readAsText(uploadedFile);
    } 
    else if (fileType === "application/pdf") {
      extractPDFText(uploadedFile);
    } 
    else if (fileType.startsWith("image/")) {
      performOCR(uploadedFile);
    } 
    else {
      setError("Unsupported file type. Please upload a text file, PDF, or image.");
    }
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setResult(null);
    setError("");

    if (!input.trim()) {
      setError("Please enter a valid headline or upload a file.");
      return;
    }

    setLoading(true);
    try {
      const data = await analyzeText(input, comparison);
      
      console.log("API Response:", data);

      const normalized = {
        entities: data.entities ?? [],
        sentiment: data.sentiment ?? [],
        similarity: data.similarity ?? null,
        customModel: data.customModel ?? null,
      };
      
      setResult(normalized);
      
      // Save to chat history
      saveCurrentChat(input, normalized);
      
    } catch (err) {
      console.error(err);
      setError("Failed to analyze text. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? "hidden" : "";
  }, [sidebarOpen]);

  const startNewAnalysis = () => {
    setInput("");
    setComparison("");
    setResult(null);
    setError(null);
    setUploading(false);
    setOcrProgress(0);
    setCurrentChatId(null);
  };

  const sentimentClass = (label) => {
    const l = (label || "").toString().toLowerCase();
    if (l.includes("neg")) return "text-red-700 bg-red-100";
    if (l.includes("pos")) return "text-green-700 bg-green-100";
    if (l.includes("neu") || l.includes("neutral"))
      return "text-gray-700 bg-gray-100";
    return "text-gray-800 bg-gray-100";
  };

  const nerColor = (label) => {
    switch ((label || "").toUpperCase()) {
      case "ORG":
        return "bg-blue-600 text-white";
      case "PER":
        return "bg-red-600 text-white";
      case "LOC":
        return "bg-green-600 text-white";
      case "GPE":
        return "bg-teal-600 text-white";
      case "MISC":
        return "bg-purple-600 text-white";
      case "DATE":
        return "bg-orange-500 text-white";
      case "TIME":
        return "bg-yellow-600 text-white";
      default:
        return "bg-gray-600 text-white";
    }
  };

  const getVerdictColor = (verdict) => {
    const v = (verdict || "").toLowerCase();
    if (v.includes("true") || v.includes("verified") || v.includes("accurate") || v.includes("correct")) {
      return "from-green-600 to-emerald-600";
    }
    if (v.includes("false") || v.includes("fake") || v.includes("misleading") || v.includes("incorrect")) {
      return "from-red-600 to-rose-600";
    }
    if (v.includes("partial") || v.includes("mixed") || v.includes("mostly")) {
      return "from-yellow-600 to-orange-600";
    }
    return "from-indigo-600 to-purple-600";
  };

  const renderResults = () => {
    if (!result) return null;

    return (
      <div className="mt-6 w-full max-w-2xl mx-auto space-y-5">
        {/* Custom Model Analysis */}
        {result?.customModel && (
          <div className={`p-5 rounded-2xl bg-gradient-to-r ${getVerdictColor(result.customModel.verdict)} border border-gray-600 shadow-lg text-white`}>
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck size={24} className="text-white" />
              <h3 className="font-semibold text-xl">Fact Check Result</h3>
            </div>
            
            {result.customModel.error ? (
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
                <p className="text-red-200">Error: {result.customModel.error}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {result.customModel.verdict && result.customModel.verdict !== "Unknown" && (
                  <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
                    <p className="text-sm font-semibold text-white/80 mb-1">Verdict</p>
                    <p className="text-lg font-bold">{result.customModel.verdict}</p>
                  </div>
                )}

                {result.customModel.credibility && result.customModel.credibility !== "Unknown" && (
                  <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
                    <p className="text-sm font-semibold text-white/80 mb-1">Credibility</p>
                    <p className="text-lg font-bold">{result.customModel.credibility}</p>
                  </div>
                )}

                {result.customModel.confidence > 0 && (
                  <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
                    <p className="text-sm font-semibold text-white/80 mb-1">Confidence</p>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 bg-white/20 rounded-full h-3 overflow-hidden">
                        <div 
                          className="bg-white h-3 rounded-full transition-all duration-500"
                          style={{ width: `${result.customModel.confidence}%` }}
                        />
                      </div>
                      <span className="text-lg font-bold">{result.customModel.confidence}%</span>
                    </div>
                  </div>
                )}

                {result.customModel.summary && (
                  <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
                    <p className="text-sm font-semibold text-white/80 mb-1">Summary</p>
                    <p className="text-sm leading-relaxed">{result.customModel.summary}</p>
                  </div>
                )}

                {result.customModel.reasoning && (
                  <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
                    <p className="text-sm font-semibold text-white/80 mb-1">Reasoning</p>
                    <div className="text-sm leading-relaxed whitespace-pre-line"
                      dangerouslySetInnerHTML={{ __html: result.customModel.reasoning }}
                    ></div>
                  </div>
                )}

                {result.customModel.sources && result.customModel.sources.length > 0 && (
                  <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
                    <p className="text-sm font-semibold text-white/80 mb-2">Sources</p>
                    <div className="space-y-2">
                      {result.customModel.sources.map((source, idx) => (
                        <a
                          key={idx}
                          href={typeof source === 'string' ? source : source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 text-sm text-white/90 hover:text-white hover:underline transition"
                        >
                          <ExternalLink size={14} />
                          <span className="truncate">
                            {typeof source === 'string' ? source : (source.title || source.url)}
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* NER */}
        {result?.entities?.length > 0 && (
          <div className="p-4 rounded-2xl bg-white/5 border border-gray-600 shadow-lg backdrop-blur-md">
            <h3 className="font-semibold mb-3 text-primary text-lg">Named Entities</h3>
            <div className="flex flex-wrap gap-2">
              {result.entities.map((ent, idx) => (
                <span key={idx} className={`px-3 py-1 rounded-full text-sm font-medium shadow-md ${nerColor(ent.label)}`}>
                  {ent.text} <span className="ml-1 text-xs opacity-80">({ent.label})</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Sentiment */}
        {result?.sentiment?.length > 0 && (
          <div className="p-4 rounded-2xl bg-white/5 border border-gray-600 shadow-lg backdrop-blur-md">
            <h3 className="font-semibold mb-2 text-primary text-lg">Sentiment</h3>
            <div className={`inline-block px-3 py-1 rounded-full font-medium text-sm shadow-md ${sentimentClass(result.sentiment[0].label)}`}>
              {result.sentiment[0].label} ({(result.sentiment[0].score * 100).toFixed(1)}%)
            </div>
          </div>
        )}

        {/* Similarity */}
        {result?.similarity?.score !== undefined && (
          <div className="p-4 rounded-2xl bg-white/5 border border-gray-600 shadow-lg backdrop-blur-md">
            <h3 className="font-semibold mb-2 text-primary text-lg">Similarity</h3>
            <div className="flex items-center gap-3">
              <span className="font-medium text-white">{result.similarity.label}</span>
              <div className="flex-1 bg-gray-700 rounded-full h-3 overflow-hidden shadow-inner">
                <div className="bg-indigo-500 h-3 rounded-full" style={{ width: `${(result.similarity.score * 100).toFixed(1)}%` }} />
              </div>
              <span className="text-sm text-gray-300">{(result.similarity.score * 100).toFixed(1)}%</span>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="h-screen w-full bg-background text-text flex">
      <Sidebar 
        isOpen={sidebarOpen} 
        toggle={toggleSidebar}
        activeChat={activeChat}
        chatHistory={chatHistory}
        onChatSelect={handleChatSelect}
        onNewChat={handleNewChat}
        onDeleteChat={handleDeleteChat}
      />

      <div className="flex-1 flex flex-col overflow-y-auto relative">
        <div className="hidden lg:flex justify-between items-center px-6 py-2 border-b border-border bg-background z-40">
          <span className="text-xl font-bold text-primary tracking-tight font-space">FactGuard</span>
          <AccountMenu />
        </div>

        <div className="lg:hidden sticky top-0 z-50 flex justify-between items-center px-4 py-2 bg-background shadow-md">
          <button onClick={toggleSidebar} className="text-white hover:text-teal-400">
            <Menu size={22} />
          </button>
          <h1 className="text-sm font-semibold text-muted">FactGuard</h1>
          <button onClick={handleNewChat} className="text-sm px-4 py-2 rounded-full bg-gradient-to-r text-gray-400 hover:text-teal-400">
            New Chat
          </button>
        </div>

        <main className="flex-1 flex flex-col items-center justify-start px-4 sm:px-6 pt-6 pb-28 w-full max-w-7xl mx-auto">
          
          {/* TRENDING NEWS - ABOVE SEARCH BOX */}
          <div className="w-full max-w-2xl mb-6">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp size={18} className="text-orange-500" />
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
                Trending Now
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {trendingNews.map((news) => (
                <button
                  key={news.id}
                  onClick={() => handleTrendingClick(news.title, news.url)}
                  className="text-left px-4 py-3 rounded-xl bg-gradient-to-r from-orange-500/10 to-red-500/10 border border-orange-500/20 hover:border-orange-500/40 transition group"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate group-hover:text-orange-400 transition">
                        {news.title}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">{news.category}</p>
                    </div>
                    {news.isLive && (
                      <span className="flex items-center gap-1 text-xs text-red-500 font-semibold whitespace-nowrap">
                        <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse"></span>
                        LIVE
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Search Input Form */}
          <form onSubmit={handleAnalyze} className="w-full max-w-2xl flex flex-col gap-3 bg-surface border border-border rounded-2xl shadow-xl px-5 py-4 backdrop-blur-md transition-all duration-300 focus-within:ring-2 focus-within:ring-primary relative">
            {uploading && ocrProgress > 0 && (
              <div className="w-full bg-gray-700 rounded-full h-2 mb-2">
                <div className="bg-primary h-2 rounded-full transition-all duration-300" style={{ width: `${ocrProgress}%` }} />
                <p className="text-xs text-gray-400 mt-1 text-center">Extracting text: {ocrProgress}%</p>
              </div>
            )}

            {uploading && ocrProgress === 0 && (
              <div className="flex items-center justify-center gap-2 text-gray-400 text-sm mb-2">
                <Loader2 className="animate-spin" size={16} />
                <span>Processing file...</span>
              </div>
            )}

            <textarea
              rows={3}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter headline or upload a file..."
              className="w-full bg-white/5 text-white placeholder:text-gray-400 text-sm font-inter p-3 rounded-xl border border-gray-600 focus:outline-none focus:ring-2 focus:ring-primary transition shadow-inner"
            />

            <textarea
              rows={3}
              value={comparison}
              onChange={(e) => setComparison(e.target.value)}
              placeholder="Optional: Enter second text for similarity..."
              className="w-full bg-white/5 text-white placeholder:text-gray-400 text-sm font-inter p-3 rounded-xl border border-gray-600 focus:outline-none focus:ring-2 focus:ring-primary transition shadow-inner"
            />

            <div className="flex gap-3 items-center">
              <label htmlFor="file-upload" className="cursor-pointer flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 border border-gray-600 hover:bg-white/10 transition" title="Upload text file, PDF, or image">
                <Upload size={18} className="text-gray-400" />
                <span className="text-xs text-gray-400 hidden sm:inline">Upload</span>
              </label>
              <input id="file-upload" ref={fileInputRef} type="file" accept=".pdf,.txt,.doc,.docx,image/*" onChange={handleFileUpload} className="hidden" />
              
              <div className="flex-1 flex gap-1 text-xs text-gray-500">
                <FileText size={14} className="inline" />
                <ImageIcon size={14} className="inline" />
              </div>

              <button type="submit" disabled={loading || uploading} className="bg-gradient-to-br from-primary to-secondary text-black p-3 rounded-full shadow-lg hover:scale-105 transition flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed">
                {loading ? <Loader2 className="animate-spin" size={18} /> : <ArrowUp size={18} />}
              </button>
            </div>
          </form>

          {error && (
            <div className="text-danger text-sm mt-4 flex items-center gap-2 font-inter bg-red-900/20 px-4 py-2 rounded-lg border border-red-800">
              <AlertCircle size={18} /> {error}
            </div>
          )}

          {renderResults()}
        </main>
      </div>
    </section>
  );
};

export default Analyze;
