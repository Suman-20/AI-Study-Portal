import React, { useState, useRef, useEffect } from "react";
import { Send, Sparkles, MessageCircle, FileText, User, Bot, HelpCircle, RefreshCw } from "lucide-react";

export default function Chatbot({ notes, selectedNote, onSelectNote, onStudyLogged }) {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const threadEndRef = useRef(null);

  // Suggested questions based on selected note
  const getSuggestedQuestions = () => {
    if (!selectedNote) {
      return [
        "How can I format study notes effectively?",
        "Explain strategies to remember heavy topics.",
        "What is active recall learning?"
      ];
    }
    return [
      `What are the most complex points in "${selectedNote.title}"?`,
      `Can you explain "${selectedNote.title}" in simple words?`,
      `Let's make a quick 3-bullet summary of "${selectedNote.title}".`
    ];
  };

  // Scroll to bottom helper
  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Initial welcome message
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: "welcome",
          sender: "assistant",
          text: "Hello! I am your AI Study Tutor. Select a note from your shelf as context, and ask me to explain topics, outline formulas, summarize concepts, or teach you anything step-by-step!",
          createdAt: new Date().toISOString(),
        }
      ]);
    }
  }, []);

  const handleSendMessage = async (textToSend) => {
    if (!textToSend.trim() || isLoading) return;

    const userMessage = {
      id: Math.random().toString(),
      sender: "user",
      text: textToSend,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/notes/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: selectedNote ? selectedNote.content : "",
          title: selectedNote ? selectedNote.title : "",
          message: textToSend,
          history: messages.slice(-10), // Send last 10 turns as history context
        }),
      });

      const data = await response.json();

      if (data.response) {
        setMessages((prev) => [
          ...prev,
          {
            id: Math.random().toString(),
            sender: "assistant",
            text: data.response,
            createdAt: new Date().toISOString(),
          }
        ]);
        
        // Triggers study activity (streak logged) on successful chat interaction
        onStudyLogged();
      } else {
        throw new Error(data.error || "Failed chatbot connection.");
      }
    } catch (e) {
      console.error(e);
      setMessages((prev) => [
        ...prev,
        {
          id: Math.random().toString(),
          sender: "assistant",
          text: `Error connecting to Study Tutor: ${e.message || "Please check your development server status."}`,
          createdAt: new Date().toISOString(),
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div id="learning-chatbot" className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[500px]">
      
      {/* Left panel: Context selector */}
      <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm flex flex-col justify-between lg:col-span-1">
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 border-b pb-3">
            <MessageCircle className="w-5 h-5 text-indigo-600" />
            <h3 className="font-display font-bold text-gray-900 text-base">Chat Grounding</h3>
          </div>
          
          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Active Document Context</label>
            <p className="text-[11px] text-gray-400">
              Select an uploaded document so I can answer questions grounded directly in your study material.
            </p>
          </div>

          <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
            {/* Global option */}
            <div
              onClick={() => onSelectNote(null)}
              className={`p-2.5 rounded-xl border text-xs cursor-pointer flex items-center gap-2 transition ${
                !selectedNote
                  ? "border-indigo-500 bg-indigo-50/20 font-semibold text-indigo-800"
                  : "border-gray-100 bg-white hover:border-gray-200"
              }`}
            >
              <Sparkles className="w-4 h-4 text-indigo-500" />
              <span>Universal Study Assistant</span>
            </div>

            {/* Note items list */}
            {notes.map((note) => (
              <div
                key={note.id}
                onClick={() => onSelectNote(note)}
                className={`p-2.5 rounded-xl border text-xs cursor-pointer flex items-start gap-2 transition ${
                  selectedNote?.id === note.id
                    ? "border-indigo-500 bg-indigo-50/20 font-semibold text-indigo-800"
                    : "border-gray-100 bg-white hover:border-gray-200"
                }`}
              >
                <FileText className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                <span className="truncate">{note.title}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-indigo-50/30 border border-indigo-50 rounded-xl p-3 text-[11px] text-gray-500">
          <strong>Tip:</strong> Toggle notes dynamically above to change my context without losing chat state.
        </div>
      </div>

      {/* Right panel: Messages thread UI */}
      <div className="bg-white border border-gray-140 rounded-2xl shadow-sm flex flex-col justify-between overflow-hidden lg:col-span-3">
        {/* Header bar */}
        <div className="bg-gray-50/60 border-b border-gray-100 px-5 py-3.5 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-indigo-600 animate-pulse" />
            <div>
              <h4 className="text-sm font-semibold text-gray-900 font-sans">AI Tutor Assistant</h4>
              <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                Grounded in: {selectedNote ? `"${selectedNote.title}"` : "General Knowledge"}
              </span>
            </div>
          </div>
        </div>

        {/* Message Thread list */}
        <div className="flex-grow p-5 overflow-y-auto space-y-4 max-h-[340px] bg-gray-50/20">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 max-w-[85%] ${msg.sender === "user" ? "ml-auto flex-row-reverse" : "mr-auto"}`}
            >
              {/* Profile Bubble */}
              <div
                className={`p-2 h-8 w-8 rounded-full flex flex-row items-center justify-center text-white ${
                  msg.sender === "user" ? "bg-indigo-600" : "bg-purple-600"
                }`}
              >
                {msg.sender === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              {/* Speech Body */}
              <div
                className={`rounded-2xl px-4 py-2.5 text-xs font-sans leading-relaxed border ${
                  msg.sender === "user"
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                    : "bg-white text-gray-800 border-gray-100 shadow-sm"
                }`}
              >
                {/* Parse summary markdown spacing nicely */}
                <div className="whitespace-pre-wrap">
                  {msg.text.split("\n").map((line, lidx) => {
                    if (line.startsWith("-") || line.startsWith("*")) {
                      return <li key={lidx} className="list-disc ml-3 py-0.5">{line.substring(2)}</li>;
                    }
                    return <p key={lidx} className="mb-1">{line}</p>;
                  })}
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-3 max-w-[80%] mr-auto items-center">
              <div className="p-2 h-8 w-8 rounded-full bg-purple-600 flex items-center justify-center text-white">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-white border border-gray-100 rounded-2xl px-4 py-3 text-xs text-gray-500 shadow-sm flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 text-purple-600 animate-spin" />
                <span>Formulating explanation...</span>
              </div>
            </div>
          )}
          <div ref={threadEndRef} />
        </div>

        {/* Suggested prompts footer bar */}
        <div className="px-5 py-2.5 bg-gray-50/40 border-t border-gray-100 flex items-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-none">
          <HelpCircle className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
          {getSuggestedQuestions().map((q, idx) => (
            <button
              key={idx}
              onClick={() => {
                setInputText(q);
                handleSendMessage(q);
              }}
              className="px-3 py-1 bg-white border border-gray-100 rounded-lg text-[10.5px] text-gray-600 font-medium hover:border-indigo-400 hover:text-indigo-600 transition"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input Tray */}
        <div className="p-3 bg-white border-t border-gray-100 flex items-center gap-2">
          <input
            type="text"
            placeholder={
              selectedNote
                ? `Ask anything about "${selectedNote.title}"...`
                : "Ask study tips, explain active recall, or select a source file..."
            }
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSendMessage(inputText)}
            className="flex-grow px-4 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500"
          />
          <button
            onClick={() => handleSendMessage(inputText)}
            disabled={isLoading || !inputText.trim()}
            className="p-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition disabled:opacity-40"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
