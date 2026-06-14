import React, { useState } from "react";
import { Sparkles, Brain, Check, X, RefreshCw, AlertCircle, PlayCircle, ClipboardCheck, ArrowRight } from "lucide-react";

export default function QuizView({ notes, quizzes, onAddQuiz, onLogQuizAttempt }) {
  // Navigation tabs: "choose" (select / generate quiz), "play" (taking quiz), "result" (grading mock)
  const [activeStep, setActiveStep] = useState("choose");

  // Quiz generation states
  const [selectedNoteId, setSelectedNoteId] = useState("");
  const [questionCount, setQuestionCount] = useState(5);
  const [isGenerating, setIsGenerating] = useState(false);
  const [quizHeading, setQuizHeading] = useState("");

  // Quiz player progress states
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userSelections, setUserSelections] = useState([]); // Saves student's response indices

  // Completed grade sheet states
  const [latestAttempt, setLatestAttempt] = useState(null);

  // Trigger server-side quiz generator, parse structure, save model
  const handleGenerateQuiz = async (e) => {
    e.preventDefault();
    if (isGenerating) return;

    const sourceNote = notes.find((n) => n.id === selectedNoteId);
    if (!sourceNote) return;

    setIsGenerating(true);
    try {
      const generatedTitle = quizHeading.trim() || `Quiz: ${sourceNote.title}`;
      const response = await fetch("/api/notes/generate-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: sourceNote.content,
          title: sourceNote.title,
          questionCount,
        }),
      });

      const data = await response.json();
      if (data.questions && data.questions.length > 0) {
        // Save the generated quiz to Local Mode or Firebase
        const savedQuiz = await onAddQuiz(generatedTitle, data.questions, sourceNote.id);
        
        // Setup direct transition to the class test
        startQuizSession(savedQuiz);
      } else {
        throw new Error(data.error || "Failed to draft multiple choice questions.");
      }
    } catch (error) {
      console.error(error);
      alert(`Quiz creator failed: ${error.message || "Please verify your server console output."}`);
    } finally {
      setIsGenerating(false);
      setQuizHeading("");
    }
  };

  // Selects previous and launches session
  const startQuizSession = (targetQuiz) => {
    setActiveQuiz(targetQuiz);
    setCurrentQuestionIndex(0);
    setUserSelections(new Array(targetQuiz.questions.length).fill(-1)); // Clear selections
    setActiveStep("play");
  };

  // Store option selection
  const handleSelectOption = (optionIndex) => {
    setUserSelections((prev) => {
      const copy = [...prev];
      copy[currentQuestionIndex] = optionIndex;
      return copy;
    });
  };

  // Grade test submits
  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;

    // Evaluate answers
    let correctCount = 0;
    activeQuiz.questions.forEach((q, idx) => {
      if (userSelections[idx] === q.correctAnswerIndex) {
        correctCount += 1;
      }
    });

    try {
      // Record attempt log in Firebase/localStorage
      const attempt = await onLogQuizAttempt(
        activeQuiz.id,
        activeQuiz.title,
        correctCount,
        activeQuiz.questions.length,
        userSelections
      );

      setLatestAttempt(attempt);
      setActiveStep("result");
    } catch (error) {
      console.error("Failed to commit test grading log:", error);
    }
  };

  return (
    <div id="quiz-learning-center" className="space-y-6">
      
      {/* 1. SELECTOR & CREATION MODE */}
      {activeStep === "choose" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Create AI Quiz form */}
          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm space-y-4 lg:col-span-1">
            <div className="flex items-center gap-1.5 border-b pb-3.5">
              <Brain className="w-5 h-5 text-indigo-600" />
              <h3 className="font-display font-bold text-gray-900 text-base">Generate AI Practice Test</h3>
            </div>

            {notes.length === 0 ? (
              <div className="text-center py-8 text-gray-400 text-xs">
                You must add document notes first before deploying tests!
              </div>
            ) : (
              <form onSubmit={handleGenerateQuiz} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Select Study Material</label>
                  <select
                    value={selectedNoteId}
                    onChange={(e) => setSelectedNoteId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white focus:outline-none focus:border-indigo-500 text-gray-700"
                    required
                  >
                    <option value="">-- Choose Note Document --</option>
                    {notes.map((note) => (
                      <option key={note.id} value={note.id}>
                        {note.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Mock Test Title (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Midterm Preparation Review"
                    value={quizHeading}
                    onChange={(e) => setQuizHeading(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 text-gray-700"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Question Count</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[3, 5, 8].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setQuestionCount(num)}
                        className={`py-2 text-xs font-semibold rounded-lg border transition ${
                          questionCount === num
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        {num} MCQs
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isGenerating || !selectedNoteId}
                  className="w-full py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {isGenerating ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Synthesizing MCQs...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Draft with Gemini AI</span>
                    </>
                  )}
                </button>
              </form>
            )}
            
            {isGenerating && (
              <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3.5 space-y-2 text-center">
                <p className="text-[10.5px] text-gray-500 leading-normal animate-pulse">
                  Gemini is actively scanning your parameters, formatting custom options, and preparing learning explain sheets. This might take 5-10 seconds!
                </p>
              </div>
            )}
          </div>

          {/* Previous Quizzes Shelf list */}
          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm lg:col-span-2 space-y-4">
            <div className="flex justify-between items-center border-b pb-3.5">
              <div className="flex items-center gap-1.5">
                <PlayCircle className="w-5 h-5 text-indigo-600" />
                <h3 className="font-display font-bold text-gray-900 text-base">Test Shelf</h3>
              </div>
              <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full font-semibold">
                {quizzes.length} Quizzes Drafted
              </span>
            </div>

            {quizzes.length === 0 ? (
              <div className="h-60 border border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center text-center p-6 bg-gray-50/50">
                <Brain className="w-8 h-8 text-gray-300 mb-2" />
                <p className="text-sm font-semibold text-gray-600">No mock tests prepared yet.</p>
                <p className="text-xs text-gray-400 mt-1">
                  Fill our generator form on the left, select custom study text, and Gemini will engineer mock quizzes immediately.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[340px] overflow-y-auto pr-1">
                {quizzes.map((quiz) => (
                  <div
                    key={quiz.id}
                    className="p-4 border border-gray-100 rounded-xl bg-white hover:border-gray-200 transition shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <h4 className="font-semibold text-gray-800 text-xs font-sans truncate">{quiz.title}</h4>
                      <span className="text-[10px] text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md font-bold mt-1 inline-block">
                        {quiz.questions.length} Practice questions
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-t border-gray-50 pt-3 mt-4">
                      <span className="text-[9.5px] text-gray-400 font-mono">
                        {new Date(quiz.createdAt).toLocaleDateString()}
                      </span>
                      <button
                        onClick={() => startQuizSession(quiz)}
                        className="px-3.5 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition flex items-center gap-1"
                      >
                        Start Test <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. DYNAMIC QUIZ PLAYING GAME */}
      {activeStep === "play" && activeQuiz && (
        <div className="bg-white border border-gray-140 rounded-2xl shadow-sm p-6 max-w-2xl mx-auto space-y-6">
          
          {/* Player Header stats */}
          <div className="flex justify-between items-center border-b pb-4">
            <div>
              <h3 className="font-display font-extrabold text-gray-900 text-lg leading-tight">{activeQuiz.title}</h3>
              <span className="text-xs font-semibold text-indigo-600 font-mono uppercase tracking-wider block mt-0.5">
                Practice Session
              </span>
            </div>
            <div className="text-xs font-bold text-gray-500">
              Question {currentQuestionIndex + 1} of {activeQuiz.questions.length}
            </div>
          </div>

          {/* Progress bar Indicator */}
          <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-indigo-600 h-full transition-all duration-300"
              style={{ width: `${((currentQuestionIndex + 1) / activeQuiz.questions.length) * 100}%` }}
            />
          </div>

          {/* Question Text stem container */}
          <div className="space-y-4">
            <div className="bg-gray-50/50 border border-gray-100 rounded-xl p-5">
              <p className="text-sm font-semibold text-gray-800 leading-relaxed font-sans">
                {activeQuiz.questions[currentQuestionIndex].questionText}
              </p>
            </div>

            {/* Answer option choices list */}
            <div className="grid grid-cols-1 gap-2.5">
              {activeQuiz.questions[currentQuestionIndex].options.map((option, i) => {
                const isSelected = userSelections[currentQuestionIndex] === i;
                return (
                  <button
                    key={i}
                    onClick={() => handleSelectOption(i)}
                    className={`w-full p-4 rounded-xl border text-left text-xs font-medium font-sans leading-relaxed transition flex items-center justify-between ${
                      isSelected
                        ? "border-indigo-600 bg-indigo-50/40 text-indigo-900 font-semibold shadow-sm"
                        : "border-gray-100 bg-white hover:border-gray-200 text-gray-700"
                    }`}
                  >
                    <span>{option}</span>
                    <div
                      className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                        isSelected ? "border-indigo-600 bg-indigo-600 text-white" : "border-gray-200 bg-white"
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Form navigation tray footer */}
          <div className="flex justify-between items-center border-t border-gray-100 pt-4 mt-6">
            <button
              onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentQuestionIndex === 0}
              className="px-4 py-2 border border-gray-200 rounded-lg text-xs font-semibold text-gray-600 hover:border-gray-300 transition disabled:opacity-40"
            >
              Previous
            </button>

            {currentQuestionIndex < activeQuiz.questions.length - 1 ? (
              <button
                onClick={() => setCurrentQuestionIndex((prev) => prev + 1)}
                disabled={userSelections[currentQuestionIndex] === -1}
                className="px-4.5 py-2.5 bg-indigo-600 text-white font-semibold rounded-lg text-xs hover:bg-indigo-700 transition flex items-center gap-1 disabled:opacity-40"
              >
                Next Question <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleSubmitQuiz}
                disabled={userSelections.some((idx) => idx === -1)}
                className="px-5 py-2.5 bg-emerald-600 text-white font-semibold rounded-lg text-xs hover:bg-emerald-700 transition flex items-center gap-1.5 disabled:opacity-40 shadow-sm"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>Submit Answers</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 3. IN-DEPTH SCORE GRADER MODULE */}
      {activeStep === "result" && latestAttempt && activeQuiz && (
        <div className="bg-white border border-gray-140 rounded-2xl shadow-sm p-6 max-w-2xl mx-auto space-y-6">
          
          {/* Main Grade Header Panel */}
          <div className="text-center py-6 border-b border-gray-100 space-y-3">
            <div className="inline-flex p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
              <Brain className="w-8 h-8 animate-pulse" />
            </div>
            
            <div className="space-y-1">
              <h3 className="font-display font-extrabold text-2xl text-gray-900 leading-tight">Test Session Completed</h3>
              <p className="text-xs text-gray-500 font-sans">
                Review your mock results, score calculations, and learning explanations below.
              </p>
            </div>

            {/* Overall Score Circle Card */}
            <div className="mt-4 inline-block bg-gray-50 border border-gray-100 rounded-2xl px-6 py-4">
              <span className="text-[11px] font-bold text-gray-400 font-sans uppercase tracking-widest block">
                Aggregated Grade
              </span>
              <div className="flex items-baseline justify-center gap-1.5 mt-1.5">
                <span className="text-4xl font-display font-black text-indigo-600">
                  {latestAttempt.score}
                </span>
                <span className="text-xl text-gray-400 font-medium">/</span>
                <span className="text-xl text-gray-500 font-semibold font-display">
                  {latestAttempt.totalQuestions}
                </span>
              </div>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-md mt-2 inline-block">
                Score: {Math.round((latestAttempt.score / latestAttempt.totalQuestions) * 100)}%
              </span>
            </div>
          </div>

          {/* Individual questions review grid */}
          <div className="space-y-5">
            <h4 className="font-display font-bold text-gray-900 text-base">Correct Answers Details</h4>
            
            <div className="space-y-4">
              {activeQuiz.questions.map((q, idx) => {
                const chosenIndex = latestAttempt.userAnswers[idx];
                const isCorrect = chosenIndex === q.correctAnswerIndex;

                return (
                  <div
                    key={idx}
                    className={`border rounded-xl p-4 space-y-3 transition-all bg-gray-50/10 ${
                      isCorrect ? "border-emerald-100 bg-emerald-50/10" : "border-red-100 bg-red-50/10"
                    }`}
                  >
                    {/* Heading tag */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-400">Question {idx + 1}</span>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 border rounded-md flex items-center gap-1 ${
                          isCorrect
                            ? "text-emerald-700 bg-emerald-50 border-emerald-100"
                            : "text-red-700 bg-red-50 border-red-100"
                        }`}
                      >
                        {isCorrect ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Correct
                          </>
                        ) : (
                          <>
                            <X className="w-3.5 h-3.5" /> Incorrect
                          </>
                        )}
                      </span>
                    </div>

                    {/* Stem wording */}
                    <p className="text-xs font-bold text-gray-800 leading-normal">{q.questionText}</p>

                    {/* Show what is correct vs student's option */}
                    <div className="grid grid-cols-1 gap-1.5 text-xs">
                      {q.options.map((opt, oIdx) => {
                        const optIsCorrect = oIdx === q.correctAnswerIndex;
                        const optIsStudentChoice = oIdx === chosenIndex;

                        let optClass = "border-gray-100 bg-white text-gray-600";
                        if (optIsCorrect) {
                          optClass = "border-emerald-200 bg-emerald-50 text-emerald-800 font-semibold";
                        } else if (optIsStudentChoice && !isCorrect) {
                          optClass = "border-red-200 bg-red-50 text-red-800 font-semibold";
                        }

                        return (
                          <div key={oIdx} className={`p-2.5 border rounded-lg flex items-center justify-between ${optClass}`}>
                            <span>{opt}</span>
                            <span className="text-[10px] font-semibold opacity-90">
                              {optIsCorrect && "Correct Answer"}
                              {optIsStudentChoice && !isCorrect && "Your Draft Answer"}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Explanation */}
                    <div className="border-t border-dashed border-gray-100 pt-2.5 mt-2 flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 text-indigo-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <span className="text-[10.5px] font-bold text-indigo-600 uppercase tracking-widest block">
                          AI Explanation Sheet
                        </span>
                        <p className="text-[11px] text-gray-500 leading-relaxed font-sans mt-0.5">
                          {q.explanation}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Submission button back to shelf */}
          <div className="border-t border-gray-100 pt-4 flex gap-3 justify-center">
            <button
              onClick={() => setActiveStep("choose")}
              className="py-2 px-6 bg-indigo-600 text-white font-semibold rounded-xl text-xs hover:bg-indigo-700 transition"
            >
              Back to Test Shelf
            </button>
            <button
              onClick={() => startQuizSession(activeQuiz)}
              className="py-2 px-6 border border-gray-200 text-gray-600 font-semibold rounded-xl text-xs hover:bg-gray-50 transition"
            >
              Retry Quiz Session
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
