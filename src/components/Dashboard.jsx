import React, { useState } from "react";
import { Brain, FileText, Flame, Trophy, Calendar, CheckCircle, Award, Trash2, TrendingUp, BarChart2, Info, Sparkles } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Cell
} from "recharts";

// Custom premium tooltip component for the Recharts visualization
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white dark:bg-slate-900 p-3 border border-gray-100 dark:border-slate-800 rounded-xl shadow-lg ring-1 ring-black/5 text-xs text-gray-800 dark:text-gray-105">
        <p className="font-bold text-gray-800 dark:text-gray-100 mb-1">{data.title || data.fullTopic || label}</p>
        <div className="space-y-1 font-sans">
          <p className="text-gray-500 dark:text-gray-400 font-medium">
            Score: <span className="font-mono text-indigo-600 dark:text-indigo-450 font-bold">{payload[0].value}%</span>
          </p>
          {data.correctAnswers !== undefined && (
            <p className="text-gray-405 text-gray-400 dark:text-gray-500 text-[10px]">
              Correct: {data.correctAnswers} / {data.totalQuestions}
            </p>
          )}
          {data.date && (
            <p className="text-gray-405 text-gray-400 dark:text-gray-550 text-[10px]">
              Taken on: {data.date}
            </p>
          )}
          {data.attemptsCount && (
            <p className="text-gray-405 text-gray-400 dark:text-gray-550 text-[10px]">
              Total attempts: {data.attemptsCount}
            </p>
          )}
        </div>
      </div>
    );
  }
  return null;
};

export default function Dashboard({ profile, notes, quizzes, attempts, onNavigate, onDeleteAttempt, theme = "light" }) {
  const [deletingAttemptId, setDeletingAttemptId] = useState(null);

  // Aggregate statistics
  const totalNotes = notes.length;
  const totalQuizzes = quizzes.length;
  const totalAttempts = attempts.length;

  const averageScore =
    totalAttempts > 0
      ? Math.round(
          (attempts.reduce((sum, att) => sum + (att.score / att.totalQuestions) * 100, 0) / totalAttempts)
        )
      : 0;

  // Render study tracker (simulate 7 days review window)
  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  
  // Backtrack 7 days with correct labels
  const studyTrackerDays = Array.from({ length: 7 })
    .map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const dateStr = d.toISOString().split("T")[0];
      
      // Attempt of quiz happened on this day?
      const workedOnDay =
        attempts.some((att) => att.createdAt.split("T")[0] === dateStr) ||
        notes.some((n) => n.createdAt.split("T")[0] === dateStr) ||
        (profile.lastStudyDate === dateStr);

      return {
        label: daysOfWeek[d.getDay()],
        isToday: d.toDateString() === new Date().toDateString(),
        studied: workedOnDay,
        date: dateStr,
      };
    });

  // Sort attempts chronologically for score progression and trend lines
  const chronologicalAttempts = [...attempts]
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .map((att, idx) => {
      const percentage = Math.round((att.score / att.totalQuestions) * 100);
      const date = new Date(att.createdAt);
      return {
        index: idx + 1,
        name: `Attempt ${idx + 1}`,
        title: att.quizTitle,
        score: percentage,
        date: date.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        totalQuestions: att.totalQuestions,
        correctAnswers: att.score,
      };
    });

  // Calculate subject / note topic average scores to show mastery levels
  const topicGroups = {};
  attempts.forEach((att) => {
    const percentage = Math.round((att.score / att.totalQuestions) * 100);
    const key = att.quizTitle || "General Practice Test";
    if (!topicGroups[key]) {
      topicGroups[key] = {
        title: key,
        scoresSum: 0,
        count: 0,
      };
    }
    topicGroups[key].scoresSum += percentage;
    topicGroups[key].count += 1;
  });

  const topicMasteryData = Object.values(topicGroups).map((g) => ({
    topic: g.title.length > 20 ? g.title.substring(0, 17) + "..." : g.title,
    fullTopic: g.title,
    averageScore: Math.round(g.scoresSum / g.count),
    attemptsCount: g.count,
  }));

  return (
    <div id="school-dashboard" className="space-y-6">
      {/* Header Profile Greeting */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        <div>
          <h2 className="text-2xl font-display font-bold text-gray-900 dark:text-gray-105">
            Welcome back, {profile.displayName || "Scholar"}!
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Track your study documents progress and evaluate yourself with AI generated quizzes.
          </p>
        </div>
        
        {/* Streak Block */}
        <div className="flex items-center gap-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30 rounded-xl p-4 self-start md:self-auto">
          <div className="bg-amber-500 text-white p-2.5 rounded-lg flex-shrink-0">
            <Flame className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="text-xs font-semibold text-amber-700 dark:text-amber-400 tracking-wider uppercase">
              Study Streak
            </div>
            <div className="text-xl font-display font-bold text-amber-900 dark:text-amber-100">
               {profile.studyStreak} {profile.studyStreak === 1 ? "Day" : "Days"} row
            </div>
            <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">
              Last studied: {profile.lastStudyDate || "Never"}
            </div>
          </div>
        </div>
      </div>

      {/* Numerical Bento Grid Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div id="metric-notes" className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-500 font-sans">Uploaded Notes</span>
            <span className="p-2 bg-indigo-50 text-indigo-600 rounded-lg"><FileText className="w-5 h-5" /></span>
          </div>
          <div>
            <div className="text-3xl font-display font-bold text-gray-900">{totalNotes}</div>
            <p className="text-xs text-indigo-600 mt-1 cursor-pointer hover:underline" onClick={() => onNavigate("notes")}>
              Manage source materials →
            </p>
          </div>
        </div>

        {/* Metric 2 */}
        <div id="metric-quizzes" className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-500">AI Quizzes</span>
            <span className="p-2 bg-purple-50 text-purple-600 rounded-lg"><Brain className="w-5 h-5" /></span>
          </div>
          <div>
            <div className="text-3xl font-display font-bold text-gray-900">{totalQuizzes}</div>
            <p className="text-xs text-purple-600 mt-1 cursor-pointer hover:underline" onClick={() => onNavigate("quizzes")}>
              Deploy new mock test →
            </p>
          </div>
        </div>

        {/* Metric 3 */}
        <div id="metric-tests" className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-500">Quizzes Attempted</span>
            <span className="p-2 bg-emerald-50 text-emerald-600 rounded-lg"><CheckCircle className="w-5 h-5" /></span>
          </div>
          <div>
            <div className="text-3xl font-display font-bold text-gray-900">{totalAttempts}</div>
            <p className="text-xs text-emerald-600 mt-1">
              Score summaries recorded
            </p>
          </div>
        </div>

        {/* Metric 4 */}
        <div id="metric-efficiency" className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-500">Average Proficiency</span>
            <span className="p-2 bg-amber-50 text-amber-600 rounded-lg"><Trophy className="w-5 h-5" /></span>
          </div>
          <div>
            <div className="text-3xl font-display font-bold text-gray-900">{averageScore}%</div>
            <p className="text-xs text-amber-700 mt-1">
              Overall success standard
            </p>
          </div>
        </div>
      </div>

      {/* Practice Analytics & Performance Section */}
      <div id="analytics-section" className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4 border-gray-100/50 dark:border-slate-800/60">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-indigo-400 animate-pulse" />
              <h3 className="font-display font-bold text-gray-900 dark:text-gray-100 text-lg">Performance & Mastery Analytics</h3>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Visualize your progress records, score patterns, and mastery index grouped by chapter notes.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-indigo-700 dark:text-indigo-300 font-semibold bg-indigo-50/50 dark:bg-indigo-950/20 px-3 py-1.5 rounded-lg border border-indigo-100 dark:border-indigo-950 self-start sm:self-auto animate-fadeIn col-span-1">
            <Info className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Updates dynamically on test submission</span>
          </div>
        </div>

        {attempts.length === 0 ? (
          <div className="h-64 border border-dashed border-gray-200 dark:border-slate-800 rounded-xl flex flex-col items-center justify-center text-center p-6 bg-gray-50/50 dark:bg-slate-900/40">
            <Trophy className="w-10 h-10 text-indigo-300 dark:text-indigo-650 mb-3 animate-bounce" />
            <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300">Analytics Dashboard Locked</h4>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 max-w-sm">
              We'll start generating progression graphs and category mastery indices as soon as you complete your first multiple-choice quiz attempt!
            </p>
            <button
              onClick={() => onNavigate("quizzes")}
              className="mt-4 px-4 py-2 bg-indigo-600 dark:bg-indigo-700 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 dark:hover:bg-indigo-600 transition flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Launch Practice Quiz</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chart 1: Progression Trail */}
            <div className="border border-gray-100 dark:border-slate-800/80 rounded-xl p-5 bg-gray-50/20 dark:bg-slate-950/10 space-y-4">
              <div>
                <h4 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest font-sans flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> Score Progression Curve
                </h4>
                <p className="text-[11px] text-gray-400 dark:text-gray-550 mt-0.5">
                  Chronological progression of completed test scores compared against your overall average.
                </p>
              </div>

              <div className="h-60 w-full font-semibold">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chronologicalAttempts} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme === "dark" ? "#1e293b" : "#e5e7eb"} opacity={theme === "dark" ? 0.3 : 0.6} />
                    <XAxis dataKey="name" tickLine={false} stroke={theme === "dark" ? "#64748b" : "#9ca3af"} fontSize={10} />
                    <YAxis domain={[0, 100]} tickLine={false} stroke={theme === "dark" ? "#64748b" : "#9ca3af"} fontSize={10} axisLine={false} tickFormatter={(v) => `${v}%`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="score" stroke="#4f46e5" strokeWidth={2.5} fillOpacity={1} fill="url(#colorScore)" activeDot={{ r: 6 }} />
                    <ReferenceLine
                      y={averageScore}
                      stroke="#f59e0b"
                      strokeDasharray="4 4"
                      strokeWidth={1.5}
                      label={{
                        value: `Average: ${averageScore}%`,
                        position: 'top',
                        fill: theme === "dark" ? "#fbbf24" : "#d97706",
                        fontSize: 10,
                        fontWeight: '700'
                      }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart 2: Category Mastery */}
            <div className="border border-gray-100 dark:border-slate-800/80 rounded-xl p-5 bg-gray-50/20 dark:bg-slate-950/10 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest font-sans flex items-center gap-2">
                    <BarChart2 className="w-4 h-4 text-purple-600 dark:text-purple-400" /> Mastery Index By Lesson
                  </h4>
                  <p className="text-[11px] text-gray-400 dark:text-gray-550 mt-0.5">
                    Your average quiz performance scored per textbook / mock lesson workspace topic.
                  </p>
                </div>
                {/* Visual Legend */}
                <div className="flex flex-wrap gap-2 text-[9px] font-bold text-gray-500 dark:text-gray-450 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 p-1.5 rounded-lg self-start">
                  <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Excellent (≥80%)</span>
                  <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Passing (≥50%)</span>
                  <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-red-500" /> Review Needs (&lt;50%)</span>
                </div>
              </div>

              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topicMasteryData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme === "dark" ? "#1e293b" : "#e5e7eb"} opacity={theme === "dark" ? 0.3 : 0.6} />
                    <XAxis dataKey="topic" tickLine={false} stroke={theme === "dark" ? "#64748b" : "#9ca3af"} fontSize={10} />
                    <YAxis domain={[0, 100]} tickLine={false} stroke={theme === "dark" ? "#64748b" : "#9ca3af"} fontSize={10} axisLine={false} tickFormatter={(v) => `${v}%`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="averageScore" radius={[6, 6, 0, 0]}>
                      {topicMasteryData.map((entry, index) => {
                        let fillVal = "#6366f1"; // default Indigo
                        if (entry.averageScore >= 80) fillVal = "#10b981"; // green-500
                        else if (entry.averageScore >= 50) fillVal = "#f59e0b"; // amber-500
                        else fillVal = "#ef4444"; // red-500
                        return <Cell key={`cell-${index}`} fill={fillVal} />;
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Grid: Days streak Tracker & Score Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Card: 7 Days Study Tracker Calendar */}
        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <h3 className="font-display font-bold text-gray-900 dark:text-gray-105 text-lg">Weekly Consistency Tracker</h3>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">
              Complete a study session, read summaries, or attempts quizzes daily to maintain your consistency streak active.
            </p>
 
            {/* Streak Grid Rows */}
            <div className="grid grid-cols-7 gap-2.5">
              {studyTrackerDays.map((day, idx) => (
                <div key={idx} className="flex flex-col items-center">
                  <div
                    className={`w-full aspect-square rounded-xl flex items-center justify-between p-1 flex-col transition-all cursor-default border ${
                      day.studied
                        ? "bg-emerald-500 border-emerald-600 text-white shadow-sm dark:bg-emerald-600 dark:border-emerald-700"
                        : day.isToday
                        ? "bg-indigo-50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-305 font-semibold"
                        : "bg-gray-5 border-gray-10 px-0.5 bg-gray-50 dark:bg-slate-800/40 border-gray-100 dark:border-slate-800/80 text-gray-400 dark:text-slate-500"
                    }`}
                    title={day.studied ? `Studied on ${day.date}` : `No activity on ${day.date}`}
                  >
                    <span className="text-[10px] uppercase font-sans mt-0.5 tracking-wider font-medium">{day.label}</span>
                    <span className="text-sm font-display font-bold mb-1">
                      {new Date(day.date + "T00:00:00").getDate()}
                    </span>
                  </div>
                  {day.studied ? (
                    <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1">Study</span>
                  ) : day.isToday ? (
                    <span className="text-[9.5px] text-indigo-500 dark:text-indigo-400 font-bold mt-1">Today</span>
                  ) : (
                    <span className="text-[9px] text-gray-300 dark:text-gray-600 mt-1">Empty</span>
                  )}
                </div>
              ))}
            </div>
          </div>
 
          <div className="mt-8 border-t border-gray-50 dark:border-slate-800/60 pt-4 text-center">
            <span className="text-xs text-gray-400 dark:text-gray-500 font-mono">
              Inventions, notes logged, chatbot chats, quiz runs triggers studied activities automatically.
            </span>
          </div>
        </div>
 
        {/* Right Card: Score Attempt History */}
        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              <h3 className="font-display font-bold text-gray-900 dark:text-gray-105 text-lg">Quiz Testing Log</h3>
            </div>
            <span className="text-xs bg-purple-50 dark:bg-purple-950/20 text-purple-700 dark:text-purple-400 px-2.5 py-1 rounded-full font-semibold">
              {totalAttempts} Total Runs
            </span>
          </div>
 
          {attempts.length === 0 ? (
            <div className="h-60 border border-dashed border-gray-200 dark:border-slate-800 rounded-xl flex flex-col items-center justify-center text-center p-6 bg-gray-50/50 dark:bg-slate-900/40">
              <Trophy className="w-8 h-8 text-gray-300 dark:text-gray-650 mb-2" />
              <p className="text-sm font-semibold text-gray-600 dark:text-gray-400">No test attempts registered yet.</p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                Prepare notes documents, trigger an AI multiple-choice quiz, and test your knowledge!
              </p>
              <button
                className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition"
                onClick={() => onNavigate("quizzes")}
              >
                Generate First Quiz
              </button>
            </div>
          ) : (
            <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
              {attempts.map((att) => {
                const percentage = Math.round((att.score / att.totalQuestions) * 100);
                const scoreColor =
                  percentage >= 80
                    ? "text-emerald-700 dark:text-emerald-400 bg-emerald-55 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900/30"
                    : percentage >= 50
                    ? "text-amber-700 dark:text-amber-400 bg-amber-55 dark:bg-amber-950/20 border-amber-100 dark:border-amber-900/30"
                    : "text-red-700 dark:text-red-500 bg-red-55 dark:bg-red-950/20 border-red-100 dark:border-red-900/30";
 
                return (
                  <div
                    key={att.id}
                    className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 border border-gray-100 dark:border-slate-800 rounded-xl bg-gray-50/30 dark:bg-slate-900/40 hover:bg-gray-50/80 dark:hover:bg-slate-850/60 transition"
                  >
                    <div className="space-y-1">
                      <h4 className="font-semibold text-gray-800 dark:text-gray-200 text-sm font-sans">{att.quizTitle}</h4>
                      <p className="text-xs text-gray-400 dark:text-gray-500">
                        Date: {new Date(att.createdAt).toLocaleDateString()} at{" "}
                        {new Date(att.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
 
                    {/* Score Badging */}
                    <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
                      <span className="text-xs text-gray-400 dark:text-gray-500 hidden sm:inline">
                        {att.score} of {att.totalQuestions} answers
                      </span>
                      <div className={`px-3.5 py-1.5 border rounded-lg font-mono text-xs font-bold ${scoreColor}`}>
                        Score: {percentage}%
                      </div>
                      {deletingAttemptId === att.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={async (e) => {
                              e.stopPropagation();
                              await onDeleteAttempt(att.id);
                              setDeletingAttemptId(null);
                            }}
                            className="px-2 py-1 text-red-700 bg-red-100 hover:bg-red-200 hover:text-red-800 rounded-md text-[10px] font-bold transition cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeletingAttemptId(null);
                            }}
                            className="px-2 py-1 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-600 dark:text-gray-300 rounded-md text-[10px] font-bold transition cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeletingAttemptId(att.id);
                          }}
                          className="p-1.5 bg-red-50 dark:bg-red-950/20 text-red-650 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg text-xs transition cursor-pointer flex items-center justify-center"
                          title="Delete Attempt Log"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
