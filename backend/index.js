// index.js

import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Read values from .env
const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// --- MongoDB Schema for saving chat messages ---
const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ["user", "assistant"], required: true },
  text: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const Message = mongoose.model("Message", messageSchema);

// --- Gemini Client ---
const ai = new GoogleGenAI({
  apiKey: GEMINI_API_KEY,
});

// Function to call Gemini AI
async function callGemini(prompt) {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
  });

  return response.text; // AI’s reply
}

// --- Connect to MongoDB and start server ---
mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("MongoDB connected successfully!");
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Mongo connection error:", err);
  });

// --- Routes ---
// Health route
app.get("/", (req, res) => {
  res.json({ status: "Backend is running" });
});

// Chat route (frontend sends prompt here)
app.post("/api/chat", async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt) return res.status(400).json({ error: "Prompt is required" });

    // Save user message
    const userMsg = await Message.create({
      role: "user",
      text: prompt,
    });

    // Call Gemini
    const aiReply = await callGemini(prompt);

    // Save AI reply
    const assistantMsg = await Message.create({
      role: "assistant",
      text: aiReply,
    });

    res.json({
      assistant: aiReply,
      userMessageId: userMsg._id,
      assistantMessageId: assistantMsg._id,
    });
  } catch (err) {
    console.error("Chat error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Route to fetch last 50 messages (optional)
app.get("/api/messages", async (req, res) => {
  const messages = await Message.find()
    .sort({ createdAt: -1 })
    .limit(50);

  res.json(messages);
});