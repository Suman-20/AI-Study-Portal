import React, { useState } from "react";
import { Upload, FileText, Sparkles, Trash2, BookOpen, Clock, RefreshCw } from "lucide-react";

export default function NotesUpload({ notes, onAddNote, onDeleteNote, onSelectedNote }) {
  // Input form states
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Active view states
  const [activeNote, setActiveNote] = useState(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);

  // Form submission handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    setIsSubmitting(true);
    try {
      // Create Note
      const newNote = await onAddNote(title, content);
      
      // Auto triggers initial summarizer trigger
      await triggerAISummary(newNote);

      // Reset Form fields
      setTitle("");
      setContent("");
    } catch (error) {
      console.error("Save note error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Simulates note text parsing from dropped text/markdown files
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type === "text/plain" || file.type === "text/markdown" || file.name.endsWith(".txt") || file.name.endsWith(".md")) {
        const reader = new FileReader();
        reader.onload = (event) => {
          setContent(event.target?.result);
          if (!title) {
            setTitle(file.name.replace(/\.[^/.]+$/, ""));
          }
        };
        reader.readAsText(file);
      } else {
        alert("Invalid format. Please drag-and-drop standard text (.txt) or Markdown (.md) documents.");
      }
    }
  };

  // Triggers server-side summarizer proxy and updates active state
  const triggerAISummary = async (targetNote) => {
    setIsGeneratingSummary(true);
    try {
      const response = await fetch("/api/notes/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: targetNote.content, title: targetNote.title }),
      });
      const data = await response.json();
      if (data.summary) {
        targetNote.summary = data.summary;
        // Re-inject updated note summary to client storage (implicit on state propagation)
        setActiveNote({ ...targetNote, summary: data.summary });
      }
    } catch (err) {
      console.error("Failed to generate notes summary:", err);
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  return (
    <div id="notes-portal" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* 1. Left side: Upload Form & Text Input */}
      <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm space-y-4 lg:col-span-1">
        <div className="flex items-center gap-1.5 mb-2">
          <BookOpen className="w-5 h-5 text-indigo-600" />
          <h3 className="font-display font-bold text-gray-900 text-lg">Input Study Notes</h3>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Document Title</label>
            <input
              type="text"
              placeholder="e.g., Photosynthesis - Biology Unit 4"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 font-sans"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Study Notes Content</label>
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-3 flex flex-col min-h-[180px] transition-all ${
                isDragging ? "bg-indigo-50 border-indigo-400" : "bg-gray-50/50 border-gray-200"
              }`}
            >
              <textarea
                placeholder="Paste your study materials, lectures, or book outline details here... (or drag and drop a .txt or .md file to load instantly)"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full flex-grow text-xs bg-transparent border-0 outline-none resize-none min-h-[120px] font-sans text-gray-700 leading-relaxed"
                required
              />
              <div className="flex items-center justify-center gap-1.5 py-1.5 text-[10.5px] border-t border-gray-100 text-gray-400 mt-2">
                <Upload className="w-3.5 h-3.5" />
                <span>Drag .txt files to parse directly</span>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition flex items-center justify-center gap-1.5"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Saving Material...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Summarize & Save</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* 2. Middle & Right: Notes List & AI Summary Viewer */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Active Note summary module */}
        {activeNote ? (
          <div className="bg-white border border-gray-140 rounded-2xl shadow-sm p-6 space-y-5">
            <div className="flex justify-between items-start gap-4">
              <div>
                <h3 className="text-xl font-display font-bold text-gray-900">{activeNote.title}</h3>
                <span className="text-xs font-mono text-gray-400 flex items-center gap-1.5 mt-1">
                  <Clock className="w-3.5 h-3.5" />
                  Uploaded: {new Date(activeNote.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  className="px-3.5 py-1.5 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-lg hover:bg-indigo-100 transition flex items-center gap-1"
                  onClick={() => onSelectedNote(activeNote)}
                >
                  <Sparkles className="w-3.5 h-3.5" /> Study & Chat
                </button>
                <button
                  className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 text-xs transition"
                  onClick={async () => {
                    await onDeleteNote(activeNote.id);
                    setActiveNote(null);
                  }}
                  title="Delete Note"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Note text context tabs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
              
              {/* Original Content text column */}
              <div className="border border-gray-100 rounded-xl p-4 bg-gray-50/50 space-y-3 flex flex-col justify-between">
                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest font-sans">Full Outline</h4>
                <div className="text-xs text-gray-600 leading-relaxed max-h-[220px] overflow-y-auto pr-1 whitespace-pre-wrap">
                  {activeNote.content}
                </div>
              </div>

              {/* AI Generated summary output column */}
              <div className="border border-purple-100 rounded-xl p-4 bg-purple-50/20 space-y-3 flex flex-col justify-between relative overflow-hidden">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-bold text-purple-600 uppercase tracking-widest flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> AI Learn Sheets
                  </h4>
                  {activeNote.summary && (
                    <button
                      className="text-[10px] text-indigo-600 font-bold hover:underline"
                      onClick={() => triggerAISummary(activeNote)}
                    >
                      Regenerate Summary
                    </button>
                  )}
                </div>

                <div className="text-xs text-gray-700 leading-relaxed max-h-[220px] overflow-y-auto pr-1 markdown-summary space-y-2">
                  {isGeneratingSummary ? (
                    <div className="flex flex-col items-center justify-center py-12 gap-3">
                      <RefreshCw className="w-6 h-6 text-indigo-500 animate-spin" />
                      <span className="text-gray-400 font-medium">Gleaning materials, compiling concepts...</span>
                    </div>
                  ) : activeNote.summary ? (
                    <div className="prose prose-sm max-w-none text-gray-600">
                      {activeNote.summary.split("\n").map((line, lidx) => {
                        if (line.startsWith("#")) {
                          return <h5 key={lidx} className="font-bold text-gray-800 font-display mt-2 border-b pb-1 text-sm">{line.replace(/#+\s*/, "")}</h5>;
                        }
                        if (line.startsWith("-") || line.startsWith("*")) {
                          return <li key={lidx} className="list-disc ml-4 text-[11px] py-0.5">{line.substring(2)}</li>;
                        }
                        return <p key={lidx} className="text-[11.5px] font-sans leading-relaxed">{line}</p>;
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 gap-2 text-center">
                      <Sparkles className="w-5 h-5 text-gray-300" />
                      <span className="text-gray-400">No summary compiled on this file yet.</span>
                      <button
                        className="mt-3 px-4 py-1.5 bg-indigo-600 text-white font-semibold rounded-lg text-xs"
                        onClick={() => triggerAISummary(activeNote)}
                      >
                        Generate summary
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="h-44 border border-dashed border-gray-200 rounded-2xl flex flex-col items-center justify-center text-center p-6 bg-gray-50/50">
            <FileText className="w-8 h-8 text-gray-300 mb-2" />
            <p className="text-sm font-semibold text-gray-600">Select a study document</p>
            <p className="text-xs text-gray-400 mt-1">
              Select or open a previous lecture document below, or fill the study notes input to trigger your AI summarize session.
            </p>
          </div>
        )}

        {/* List of Previous study files */}
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h4 className="font-display font-bold text-gray-900 text-base mb-4">Study Shelf</h4>
          
          {notes.length === 0 ? (
            <div className="text-center py-8 text-gray-400 text-xs">
              Your study shelf is empty. Upload your first document notes!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[240px] overflow-y-auto pr-1">
              {notes.map((note) => (
                <div
                  key={note.id}
                  onClick={() => setActiveNote(note)}
                  className={`p-3.5 border rounded-xl flex items-start gap-3 cursor-pointer transition-all ${
                    activeNote?.id === note.id
                      ? "border-indigo-500 bg-indigo-50/20"
                      : "border-gray-100 bg-white hover:border-gray-200"
                  }`}
                >
                  <div className={`p-2 rounded-lg ${activeNote?.id === note.id ? "bg-indigo-100 text-indigo-700" : "bg-gray-100 text-gray-500"}`}>
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="flex-grow min-w-0">
                    <h5 className="font-semibold text-gray-800 text-xs font-sans truncate">{note.title}</h5>
                    <p className="text-[10px] text-gray-400 mt-0.5 truncate">{note.content}</p>
                    <span className="text-[9px] text-gray-300 mt-1.5 block font-mono">
                      {new Date(note.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
