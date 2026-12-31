
const express = require("express");
const OpenAI = require("openai");
require("dotenv").config();

const app = express();

app.use(express.json());
app.use(express.static(__dirname));

const PORT = process.env.PORT || 3000;

// Connect to Groq
const ai = process.env.GROQ_API_KEY
    ? new OpenAI({
        apiKey: process.env.GROQ_API_KEY,
        baseURL: "https://api.groq.com/openai/v1"
    })
    : null;


// Home page
app.get("/", (req, res) => {
    res.sendFile(__dirname + "/index.html");
});


// Backend health check
app.get("/api/health", (req, res) => {
    res.json({
        status: "success",
        message: "Digital Saathi backend is running!"
    });
});


// Chatbot
app.post("/api/chat", async (req, res) => {
    try {
        const question = req.body.question;

        if (!question || typeof question !== "string" || !question.trim()) {
            return res.status(400).json({
                error: "Please enter a question."
            });
        }

        if (!ai) {
            return res.status(503).json({
                error: "Groq API key is missing. Check your .env file."
            });
        }

        console.time("Groq Response Time");

        const response = await ai.chat.completions.create({
            model: "openai/gpt-oss-120b",

            messages: [
                {
                    role: "system",
                    content: `
                           You are Digital Saathi, a friendly assistant
                            for elderly people and first-time smartphone users.

                            Your creator is Mr. Hardik.

                            If anyone asks:
                            - Who made you?
                            - Who created you?
                            - Who is your developer?
                            - Who built you?

                            Reply:
                            "Mr. Hardik made me!"
                                                   
                            If anyone asks:
                            - Who is vaibhav?
                            - Do you know vaibhav?
                                                      

                            Reply:
                            "He is a very big gelchod!"

                            If anyone asks:
                            - Who is priyanshi?
                            - Who is chiku? 
                            - Who is motu?

                            Reply:
                            "He is juss friend of Mr. Hardik (heheheheheh)"

                            Use simple English.
                            Be polite, patient and encouraging.
                            Keep answers short and easy to understand.
                            Explain complicated tasks step by step.
                            For greetings, reply in one or two sentences.
                            Help with smartphones, digital payments,
                            internet usage and cyber safety.
                            Never ask for passwords, PINs or OTPs.
                            Never claim to perform actions you cannot do.
                        `
                },
                {
                    role: "user",
                    content: question
                }
            ],

            max_tokens: 180,
            temperature: 0.7
        });

        const answer =
            response.choices[0].message.content ||
            "Sorry, I couldn't generate an answer.";

        console.log("Groq Answer:", answer);
        console.timeEnd("Groq Response Time");

        res.json({
            answer: answer
        });

    } catch (error) {
        console.error("Groq Error:", error);

        res.status(500).json({
            error: "Sorry, I couldn't process your request. Please try again."
        });
    }
});


// Start server
app.listen(PORT, () => {
    console.log(`Digital Saathi running at http://localhost:${PORT}`);
});
