import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "15mb" }));

// Initialize Gemini API client securely on the server-side with AI Studio telemetry headers.
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Endpoint: AI-powered notes summarization
app.post("/api/notes/summarize", async (req, res) => {
  try {
    const { content, title } = req.body;
    if (!content) {
      return res.status(400).json({ error: "Missing content to summarize." });
    }

    const systemPrompt = `You are a professional educational assistant. Provide a structured, beautiful, and highly comprehensive summary of the study material provided by the student. Formulate it with:
- Key Concepts (bolded terms with bullet definitions)
- Core Takeaways
- Study focus areas or recommended review topics

The output MUST be formatted in professional Markdown. Content Title: "${title || "Untitled Document"}"`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: content,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.3,
      },
    });

    res.json({ summary: response.text });
  } catch (error) {
    console.error("Summarization error:", error);
    res.status(500).json({ error: error?.message || "Failed to generate summary." });
  }
});

// Endpoint: AI-powered quiz question generation
app.post("/api/notes/generate-quiz", async (req, res) => {
  try {
    const { content, title, questionCount = 5 } = req.body;
    if (!content) {
      return res.status(400).json({ error: "No study notes provided to generate a quiz from." });
    }

    const count = Math.min(Math.max(1, Number(questionCount)), 10);
    const prompt = `Based on the following study materials under the title "${title || "Untitled"}", generate exactly ${count} multiple-choice test questions.
Each question must be challenging, educational, and trace back strictly to the content details. All options must sound plausible but only one option must be fully correct.
Provide a clear explanation for why the correct option is right.

Study materials:
${content}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          description: `Array of exactly ${count} quiz questions`,
          items: {
            type: Type.OBJECT,
            properties: {
              questionText: {
                type: Type.STRING,
                description: "The wording of the quiz question or question stem.",
              },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "An array of exactly 4 plausible options.",
              },
              correctAnswerIndex: {
                type: Type.INTEGER,
                description: "The 0-indexed position of the correct answer in the options array (between 0 and 3).",
              },
              explanation: {
                type: Type.STRING,
                description: "A comprehensive educational explanation explaining why the select option is correct and key learnings.",
              },
            },
            required: ["questionText", "options", "correctAnswerIndex", "explanation"],
          },
        },
        temperature: 0.4,
      },
    });

    const questionsText = response.text;
    if (!questionsText) {
      throw new Error("No data returned from Gemini.");
    }

    const questions = JSON.parse(questionsText.trim());
    res.json({ questions });
  } catch (error) {
    console.error("Quiz generation error:", error);
    res.status(500).json({ error: error?.message || "Failed to generate study quiz." });
  }
});

// Endpoint: AI ground chatbot assistant
app.post("/api/notes/chat", async (req, res) => {
  try {
    const { content, title, message, history = [] } = req.body;
    if (!message) {
      return res.status(400).json({ error: "No message parameter provided." });
    }

    const contextInstruction = `You are an expert personalized, friendly AI Tutor assistant. You are helping a student learn and understand their uploaded study note: "${title || "Study Material"}".
Grounded context of original notes:
---
${content || "No notes uploaded yet. Help the student with general education/study tips."}
---

Your absolute goal is to answer their study question based on the note above.
If the question is completely outside the scope of the notes, kindly point it out and assist them inside and outside the scope of learning.
Keep answers concise, extremely clear, educational, and structured using clean formatting, bullet points, or tables where appropriate.`;

    // Map history to the required format for chats
    const formattedHistory = history.map((msg) => ({
      role: msg.sender === "user" ? "user" : "model",
      parts: [{ text: msg.text }],
    }));

    // Generate output utilizing the chat endpoint
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        ...formattedHistory,
        { role: "user", parts: [{ text: message }] }
      ],
      config: {
        systemInstruction: contextInstruction,
        temperature: 0.5,
      },
    });

    res.json({ response: response.text });
  } catch (error) {
    console.error("Chatbot assistant error:", error);
    res.status(500).json({ error: error?.message || "Failed to call Chatbot helper." });
  }
});

// Serve frontend assets or mount Vite development middleware
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // SPA Fallback
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Study Portal Server running at http://localhost:${PORT}`);
  });
}

startServer();
