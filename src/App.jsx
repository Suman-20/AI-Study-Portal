import React, { useState, useEffect } from "react";
import {
  BookOpen,
  Brain,
  LayoutDashboard,
  MessageCircle,
  LogIn,
  LogOut,
  Flame,
  User,
  Sparkles,
  AlertTriangle,
  RefreshCw,
  Sun,
  Moon,
  Menu,
  X,
} from "lucide-react";
import {
  auth,
  isFirebaseActive,
  loginWithGoogle,
  logoutUser,
} from "./lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  fetchUserProfile,
  logStudyActivity,
  fetchNotes,
  saveNote,
  removeNote,
  fetchQuizzes,
  saveQuiz,
  fetchQuizAttempts,
  saveQuizAttempt,
  removeQuizAttempt,
} from "./lib/studyStore";

import FirebaseBanner from "./components/FirebaseBanner";
import Dashboard from "./components/Dashboard";
import NotesUpload from "./components/NotesUpload";
import QuizView from "./components/QuizView";
import Chatbot from "./components/Chatbot";

export default function App() {
  // Authentication states
  const [sessionUser, setSessionUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // Local signup parameters
  const [localName, setLocalName] = useState("");
  const [localEmail, setLocalEmail] = useState("");

  // Storage states
  const [notes, setNotes] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [attempts, setAttempts] = useState([]);

  // Navigation state: "dashboard" | "notes" | "quizzes" | "chat"
  const [activeTab, setActiveTab] = useState("dashboard");

  // Chat chatbot selected context note
  const [chatSelectedNote, setChatSelectedNote] = useState(null);

  //mobile menu state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Theme support: "light" | "dark"
  const [theme, setTheme] = useState(
    () => localStorage.getItem("theme") || "light",
  );

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
      document.body.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
      document.body.classList.remove("dark");
    }
    localStorage.setItem("theme", theme);
  }, [theme]);

  // --- 1. FIREBASE AUTHENTICATION SUBSCRIPTION ---
  useEffect(() => {
    if (isFirebaseActive && auth) {
      const unsub = onAuthStateChanged(auth, (user) => {
        if (user) {
          setSessionUser({
            uid: user.uid,
            email: user.email || "",
            displayName: user.displayName || user.email?.split("@")[0],
          });
        } else {
          setSessionUser(null);
          setProfile(null);
        }
        setIsAuthLoading(false);
      });
      return () => unsub();
    } else {
      // Offline fallback: Check localStorage for previous logged in profile
      const localSession = localStorage.getItem("study_portal_active_user");
      if (localSession) {
        setSessionUser(JSON.parse(localSession));
      }
      setIsAuthLoading(false);
    }
  }, []);

  // --- 2. STORAGE SYNC DATA LOADER ---
  useEffect(() => {
    if (!sessionUser) {
      setNotes([]);
      setQuizzes([]);
      setAttempts([]);
      return;
    }

    const loadUserData = async () => {
      try {
        const userProfile = await fetchUserProfile(
          sessionUser.uid,
          sessionUser.email,
          sessionUser.displayName,
        );
        setProfile(userProfile);

        // Fetch dependent assets sequentially
        const [loadedNotes, loadedQuizzes, loadedAttempts] = await Promise.all([
          fetchNotes(sessionUser.uid),
          fetchQuizzes(sessionUser.uid),
          fetchQuizAttempts(sessionUser.uid),
        ]);

        setNotes(loadedNotes);
        setQuizzes(loadedQuizzes);
        setAttempts(loadedAttempts);

        // Check and log daily streak activity upon initial daily load!
        const parsedProfile = await logStudyActivity(
          sessionUser.uid,
          userProfile,
        );
        setProfile(parsedProfile);
      } catch (err) {
        console.error("Failed to synchronize study data:", err);
      }
    };

    loadUserData();
  }, [sessionUser?.uid]);

  // --- 3. DYNAMIC USER ACTIONS ACTIONS ---

  // Create study note
  const handleAddNote = async (title, content, summary) => {
    if (!sessionUser) throw new Error("Anonymous operations denied.");
    const saved = await saveNote(sessionUser.uid, title, content, summary);
    setNotes((prev) => [saved, ...prev]);

    // Triggers daily progress log (streak update check)
    if (profile) {
      const updatedProfile = await logStudyActivity(sessionUser.uid, profile);
      setProfile(updatedProfile);
    }
    return saved;
  };

  // Delete study note
  const handleDeleteNote = async (noteId) => {
    if (!sessionUser) return;
    await removeNote(sessionUser.uid, noteId);
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
  };

  // Create quiz questions
  const handleAddQuiz = async (title, questions, noteId) => {
    if (!sessionUser) throw new Error("Anonymous operations denied.");
    const saved = await saveQuiz(sessionUser.uid, title, questions, noteId);
    setQuizzes((prev) => [saved, ...prev]);
    return saved;
  };

  // Record mock test result
  const handleLogQuizAttempt = async (
    quizId,
    quizTitle,
    score,
    totalQuestions,
    userAnswers,
  ) => {
    if (!sessionUser) throw new Error("Anonymous operations denied.");
    const attempt = await saveQuizAttempt(
      sessionUser.uid,
      quizId,
      quizTitle,
      score,
      totalQuestions,
      userAnswers,
    );
    setAttempts((prev) => [attempt, ...prev]);

    // Triggers daily progress updates
    if (profile) {
      const updatedProfile = await logStudyActivity(sessionUser.uid, profile);
      setProfile(updatedProfile);
    }
    return attempt;
  };

  const handleDeleteQuizAttempt = async (attemptId) => {
    if (!sessionUser) return;
    await removeQuizAttempt(sessionUser.uid, attemptId);
    setAttempts((prev) => prev.filter((att) => att.id !== attemptId));
  };

  // Navigate to chatbot directly with select note focus
  const handleSelectNoteAndNavigate = (note) => {
    setChatSelectedNote(note);
    setActiveTab("chat");
  };

  // Progress tracking streak notifier for chatbot interactions
  const handleStudyLogged = async () => {
    if (sessionUser && profile) {
      const updatedProfile = await logStudyActivity(sessionUser.uid, profile);
      setProfile(updatedProfile);
    }
  };

  // Google sign in trigger
  const handleGoogleSignIn = async () => {
    try {
      await loginWithGoogle();
    } catch (e) {
      alert(`Google Login failed: ${e.message || "Please try again."}`);
    }
  };

  // Local-only sign in handle
  const handleLocalSignIn = (e) => {
    e.preventDefault();
    if (!localName.trim() || !localEmail.trim()) return;

    const mockUid = "local_" + Math.random().toString(36).substring(2, 9);
    const mockUser = {
      uid: mockUid,
      email: localEmail,
      displayName: localName,
    };

    localStorage.setItem("study_portal_active_user", JSON.stringify(mockUser));
    setSessionUser(mockUser);
  };

  // Account logout trigger
  const handleSignOut = async () => {
    try {
      if (isFirebaseActive) {
        await logoutUser();
      }
    } catch (err) {
      console.warn(
        "Firebase logout failed, proceeding with local logout:",
        err,
      );
    }
    localStorage.removeItem("study_portal_active_user");
    setSessionUser(null);
    setProfile(null);
  };

  // --- 4. RENDER ROOT VIEWS ---

  if (isAuthLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[460px] gap-3 bg-[#fafafa]">
        <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
        <p className="text-sm font-semibold text-gray-500">
          Initializing Study Portal resources...
        </p>
      </div>
    );
  }

  // Render Landing Page if not signed in
  if (!sessionUser) {
    return (
      <div className="min-h-screen bg-gradient-to-tr from-indigo-50/40 via-white to-purple-50/30 flex flex-col items-center justify-center p-6 sm:p-12">
        <div
          id="school-landing"
          className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-8 items-center"
        >
          {/* Brand Presentation column */}
          <div className="space-y-6">
            <div className="inline-flex p-3 bg-indigo-600 text-white rounded-2xl shadow-xs">
              <Brain className="w-8 h-8" />
            </div>

            <div className="space-y-2.5">
              <h1 className="text-4xl font-display font-black tracking-tight text-gray-900 leading-none">
                AI-Powered <br />
                <span className="text-indigo-600">Study Portal</span>
              </h1>
              <p className="text-gray-500 text-sm leading-relaxed max-w-sm">
                Elevate your education with automated chapter summarizations,
                personalized mock test builders, and interactive chat grounded
                in your textbooks.
              </p>
            </div>

            {/* Core Features bullets */}
            <div className="space-y-3.5 pt-1.5">
              {[
                {
                  title: "Smart Summaries",
                  desc: "Upload lectures, outline books, and get ordered takeaways.",
                },
                {
                  title: "Dynamic MCQs",
                  desc: "Test recall with Gemini-crafted question sheets.",
                },
                {
                  title: "Tutor Chatbot",
                  desc: "Chat grounded uniquely inside your document library.",
                },
                {
                  title: "Streak Counter",
                  desc: "Form study discipline with daily activity monitoring.",
                },
              ].map((f, idx) => (
                <div key={idx} className="flex gap-3">
                  <div className="bg-indigo-50 border border-indigo-100 p-1.5 rounded-lg text-indigo-600 h-8 w-8 flex items-center justify-center flex-shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-gray-800 font-sans">
                      {f.title}
                    </h4>
                    <p className="text-[11px] text-gray-400 mt-0.5 leading-normal">
                      {f.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Secure Registration Sign-in columns */}
          <div className="bg-white border border-gray-140 rounded-2xl p-6.5 shadow-md space-y-6">
            <div className="text-center">
              <h3 className="font-display font-extrabold text-gray-900 text-xl leading-none">
                Access Study Portal
              </h3>
              <p className="text-xs text-gray-400 mt-1.5">
                Choose your preferred pathway to sign in below
              </p>
            </div>

            {/* Path 1: Primary Google auth (If Firebase active) */}
            {isFirebaseActive ? (
              <button
                onClick={handleGoogleSignIn}
                className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition flex items-center justify-center gap-2 text-xs shadow-sm"
              >
                <LogIn className="w-4.5 h-4.5" /> Sign In with Google Secure
                Account
              </button>
            ) : (
              <div className="bg-amber-50/80 border border-amber-100 rounded-xl p-3 flex gap-2.5 items-start">
                <AlertTriangle className="w-4.5 h-4.5 text-amber-600 mt-0.5 flex-shrink-0" />
                <div className="text-[10.5px] text-amber-800 leading-normal">
                  <strong>Cloud Mode Pending:</strong> Firebase credentials are
                  in placeholder mode. Register an{" "}
                  <strong>Offline Profile</strong> below to start using the
                  entire study portal instantly!
                </div>
              </div>
            )}

            {/* Divider */}
            <div className="flex items-center gap-3">
              <hr className="flex-grow border-gray-100" />
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                Local Account Route
              </span>
              <hr className="flex-grow border-gray-100" />
            </div>

            {/* Path 2: Offline Fallback signup Form */}
            <form onSubmit={handleLocalSignIn} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-widest">
                  Username
                </label>
                <input
                  type="text"
                  placeholder="e.g. Alice Scholar"
                  value={localName}
                  onChange={(e) => setLocalName(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-widest">
                  Email Address
                </label>
                <input
                  type="email"
                  placeholder="e.g. alice@university.edu"
                  value={localEmail}
                  onChange={(e) => setLocalEmail(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 border border-indigo-600 text-indigo-700 font-bold rounded-xl text-xs hover:bg-indigo-50/30 transition flex items-center justify-center gap-1.5"
              >
                Create Offline Study profile
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // signed in view app structure
  return (
    <div className="min-h-screen bg-[#f9fafb] dark:bg-[#080d1a] text-gray-900 dark:text-gray-100 flex flex-col transition-colors duration-200">
      {/* 1. Global Navigation header bar */}
      <header className="bg-white dark:bg-slate-900/90 border-b border-gray-100 dark:border-slate-800/80 sticky top-0 z-50 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center h-16">
          {/* Logo element */}
          <div
            className="flex items-center gap-2.5 cursor-pointer"
            onClick={() => setActiveTab("dashboard")}
          >
            <div className="bg-indigo-600 text-white p-1.5 rounded-xl shadow-xs">
              <Brain className="w-5 h-5" />
            </div>
            <h1 className="font-display font-black tracking-tight text-gray-900 dark:text-gray-100 border-none select-none text-base sm:text-lg">
              AI Study Portal
            </h1>
          </div>

          {/* Navigation tab bar */}
          <nav className="hidden md:flex items-center gap-1.5 sm:gap-4 md:space-x-1">
            {[
              { id: "dashboard", label: "Overview", icon: LayoutDashboard },
              { id: "notes", label: "Study Shelf", icon: BookOpen },
              { id: "quizzes", label: "Quiz Room", icon: Brain },
              { id: "chat", label: "AI Tutor", icon: MessageCircle },
            ].map((tab) => {
              const TabIcon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1 sm:gap-2 px-3 py-1.5 sm:py-2 rounded-xl text-xs font-semibold font-sans transition-all ${
                    isSelected
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "text-gray-500 hover:text-gray-700 hover:bg-gray-100/60 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <TabIcon className="w-4 h-4" />
                  <span className="hidden md:inline">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden p-2"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          {/* Right: profile actions card */}
          <div className="flex items-center gap-3">
            {profile && (
              <div className="hidden sm:flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 px-2.5 py-1 rounded-lg border border-amber-100 dark:border-amber-900/35">
                <Flame className="w-3.5 h-3.5 animate-pulse text-amber-500" />
                <span>{profile.studyStreak}d Streak</span>
              </div>
            )}

            {/* Late-Night Theme Toggle Button */}
            <button
              onClick={() =>
                setTheme((prev) => (prev === "light" ? "dark" : "light"))
              }
              className="p-1 px-2.5 py-2 text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-amber-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1"
              aria-label="Toggle Dark Mode"
              title={
                theme === "light"
                  ? "Switch to Late-Night Study Mode"
                  : "Switch to Light Study Mode"
              }
            >
              {theme === "light" ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4 text-amber-400" />
              )}
            </button>

            <div className="flex items-center gap-2 border-l pl-3 border-gray-100 dark:border-slate-800">
              <div className="p-1.5 bg-gray-100 dark:bg-slate-800 rounded-lg text-gray-650 dark:text-gray-300">
                <User className="w-4 h-4" />
              </div>
              <div className="hidden md:block text-left">
                <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200 tracking-tight truncate max-w-[110px]">
                  {sessionUser.displayName || "Scholar"}
                </h4>
                <p className="text-[10px] text-gray-400 dark:text-gray-500 truncate max-w-[110px]">
                  {sessionUser.email}
                </p>
              </div>
              <button
                onClick={handleSignOut}
                className="p-1.5 bg-gray-50 dark:bg-slate-800 text-gray-450 hover:text-red-500 dark:hover:text-red-400 rounded-lg hover:bg-red-55 dark:hover:bg-red-950/25 transition ml-1"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>
      {mobileMenuOpen && (
        <div className="md:hidden bg-white dark:bg-slate-900 border-b">
          {[
            { id: "dashboard", label: "Overview" },
            { id: "notes", label: "Study Shelf" },
            { id: "quizzes", label: "Quiz Room" },
            { id: "chat", label: "AI Tutor" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`block w-full text-left px-4 py-3 border-b transition ${
                activeTab === item.id
                  ? "bg-indigo-600 text-white"
                  : "hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {/* 2. Mode synced alerts notice */}
      <FirebaseBanner />

      {/* 3. Main Stage tab content layout */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === "dashboard" && profile && (
          <Dashboard
            profile={profile}
            notes={notes}
            quizzes={quizzes}
            attempts={attempts}
            onNavigate={setActiveTab}
            onDeleteAttempt={handleDeleteQuizAttempt}
            theme={theme}
          />
        )}

        {activeTab === "notes" && (
          <NotesUpload
            notes={notes}
            onAddNote={handleAddNote}
            onDeleteNote={handleDeleteNote}
            onSelectedNote={handleSelectNoteAndNavigate}
          />
        )}

        {activeTab === "quizzes" && (
          <QuizView
            notes={notes}
            quizzes={quizzes}
            onAddQuiz={handleAddQuiz}
            onLogQuizAttempt={handleLogQuizAttempt}
          />
        )}

        {activeTab === "chat" && (
          <Chatbot
            notes={notes}
            selectedNote={chatSelectedNote}
            onSelectNote={setChatSelectedNote}
            onStudyLogged={handleStudyLogged}
          />
        )}
      </main>

      {/* 4. Footer credits bar */}
      <footer className="bg-white border-t border-gray-100 py-5 text-center text-xs text-gray-400 font-sans">
        <div>
          AI-Powered Study Portal • Built with React, Tailwind, and Gemini 3.5
          AI
        </div>
      </footer>
    </div>
  );
}
