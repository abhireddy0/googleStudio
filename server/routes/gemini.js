import express from 'express';
import { GoogleGenAI } from "@google/genai";
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/', protect, async (req, res) => {
  const { message } = req.body;
  const userRole = req.user.role;

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ message: "GEMINI_API_KEY is not configured on the server." });
    }
    const ai = new GoogleGenAI({ apiKey });
    const model = "gemini-2.0-flash";

    let systemInstruction = "You are StoryVerse AI, a helpful assistant for a book publishing platform.";
    if (userRole === 'author') {
      systemInstruction += " Help authors with writing tips, pricing suggestions, and description generation.";
    } else if (userRole === 'reader') {
      systemInstruction += " Help readers with book recommendations and discovery.";
    } else if (userRole === 'admin') {
      systemInstruction += " Help admins with platform analytics explanations.";
    }

    const response = await ai.models.generateContent({
      model,
      contents: message,
      config: { systemInstruction }
    });

    res.json({ text: response.text });
  } catch (error) {
    if (error.status === 429) {
      return res.status(429).json({ message: "AI rate limit reached. Please wait a minute and try again." });
    }
    res.status(500).json({ message: error.message });
  }
});

router.post('/summarize', protect, async (req, res) => {
  const { content } = req.body;
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ message: "GEMINI_API_KEY is not configured on the server." });
    }
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: `Summarize the following book content in a concise and engaging way: ${content}`,
    });
    res.json({ summary: response.text });
  } catch (error) {
    if (error.status === 429) {
      return res.status(429).json({ message: "AI rate limit reached. Please wait a minute and try again." });
    }
    res.status(500).json({ message: error.message });
  }
});

export default router;
