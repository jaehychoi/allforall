import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// 미들웨어 설정
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public'))); // public 폴더의 html 서빙

// 1. Gemini API 엔드포인트
app.post('/api/gemini', async (req, res) => {
    try {
        const { prompt, systemInstruction, useSearch } = req.body;
        const apiKey = process.env.GEMINI_API_KEY;

        if (!apiKey) return res.status(500).json({ error: "API Key Server Missing" });

        const tools = useSearch ? [{ google_search: {} }] : [];
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                systemInstruction: { parts: [{ text: systemInstruction }] },
                generationConfig: { temperature: 0.7, maxOutputTokens: 8192 }, // 토큰 넉넉하게
                tools: tools
            })
        });

        const data = await response.json();
        res.json(data);

    } catch (error) {
        console.error("Gemini Error:", error);
        res.status(500).json({ error: "Server Error" });
    }
});

// 2. Perplexity API 엔드포인트
app.post('/api/perplexity', async (req, res) => {
    try {
        const { messages } = req.body;
        const apiKey = process.env.PERPLEXITY_API_KEY;

        if (!apiKey) return res.status(500).json({ error: "API Key Server Missing" });

        const response = await fetch('https://api.perplexity.ai/chat/completions', {
            method: 'POST',
            headers: { 
                'Authorization': `Bearer ${apiKey}`, 
                'Content-Type': 'application/json' 
            },
            body: JSON.stringify({
                model: "llama-3.1-sonar-small-128k-online",
                messages: messages,
                temperature: 0.2,
                max_tokens: 4096,
                return_citations: true
            })
        });

        const data = await response.json();
        res.json(data);

    } catch (error) {
        console.error("Perplexity Error:", error);
        res.status(500).json({ error: "Server Error" });
    }
});

// 서버 시작
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});