
// ===================================
// GET HTML ELEMENTS
// ===================================

const micButton = document.getElementById("micButton");
const micMuteButton = document.getElementById("micMuteButton");
const waveform = document.getElementById("waveform");
const userInput = document.getElementById("userInput");
const sendButton = document.getElementById("sendButton");
const messages = document.getElementById("messages");
const welcome = document.getElementById("welcome");
const chatArea = document.getElementById("chatArea");

// ===================================
// LANGUAGE SELECTION
// ===================================

const languageSelect = document.getElementById("languageSelect");

let selectedLanguage = languageSelect.value;

languageSelect.addEventListener("change", function () {
    selectedLanguage = languageSelect.value;
    console.log("Selected language:", selectedLanguage);
});

// ===================================
// AUDIO VARIABLES
// ===================================

let audioContext = null;
let analyser = null;
let microphoneStream = null;
let animationFrame = null;

let isListening = false;
let isMicMuted = false;

// ===================================
// VOICE RECOGNITION
// ===================================

const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

let recognition = null;

if (SpeechRecognition) {

    recognition = new SpeechRecognition();

    recognition.lang = selectedLanguage;
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = function () {

        isListening = true;

        micButton.innerText = "⏹";

        startVisualizer();

    };

    recognition.onresult = function (event) {

        if (isMicMuted) {
            return;
        }

        const question =
            event.results[0][0].transcript.trim();

        if (question !== "") {

            addMessage(question, "user");

            chatbot(question, true);

        }

    };

    recognition.onerror = function (event) {

        console.log("Voice error:", event.error);

    };

    recognition.onend = function () {

        isListening = false;

        micButton.innerText = "🎤";

        stopVisualizer();

    };

} else {

    micButton.disabled = true;

    waveform.classList.add("muted");

    console.log("Speech recognition is not supported.");

}

// ===================================
// START OR STOP VOICE RECOGNITION
// ===================================

function startVoice() {

    if (isMicMuted) {
        return;
    }

    if (!recognition) {

        alert("Voice recognition is not supported in this browser.");

        return;

    }

    if (isListening) {

        recognition.stop();

        return;

    }

    try {

        recognition.lang = selectedLanguage;

        recognition.start();

    } catch (error) {

        console.log("Recognition error:", error);

    }

}

// Connect microphone buttons

micButton.addEventListener("click", startVoice);

waveform.addEventListener("click", startVoice);

waveform.addEventListener("keydown", function (event) {

    if (event.key === "Enter" || event.key === " ") {

        event.preventDefault();

        startVoice();

    }

});

// ===================================
// MICROPHONE MUTE BUTTON
// ===================================

micMuteButton.addEventListener("click", function () {

    isMicMuted = !isMicMuted;

    if (isMicMuted) {

        if (recognition && isListening) {
            recognition.stop();
        }

        stopVisualizer();

        micMuteButton.innerText = "🔇";

        micMuteButton.title = "Unmute Microphone";

        micMuteButton.classList.add("is-muted");

        micMuteButton.setAttribute("aria-pressed", "true");

        micButton.disabled = true;

        waveform.classList.add("muted");

        waveform.setAttribute("aria-disabled", "true");

    } else {

        micMuteButton.innerText = "🎙️";

        micMuteButton.title = "Mute Microphone";

        micMuteButton.classList.remove("is-muted");

        micMuteButton.setAttribute("aria-pressed", "false");

        micButton.disabled = !recognition;

        waveform.classList.remove("muted");

        waveform.setAttribute("aria-disabled", "false");

    }

});

// ===================================
// REAL-TIME VOICE VISUALIZER
// ===================================

async function startVisualizer() {

    try {

        microphoneStream =
            await navigator.mediaDevices.getUserMedia({
                audio: true
            });

        if (!isListening || isMicMuted) {

            microphoneStream.getTracks().forEach(track => {
                track.stop();
            });

            microphoneStream = null;

            return;

        }

        audioContext = new AudioContext();

        analyser = audioContext.createAnalyser();

        analyser.fftSize = 256;

        const source =
            audioContext.createMediaStreamSource(
                microphoneStream
            );

        source.connect(analyser);

        const dataArray =
            new Uint8Array(analyser.frequencyBinCount);

        const bars = waveform.querySelectorAll("span");

        function animateWaveform() {

            if (!isListening || isMicMuted || !analyser) {
                return;
            }

            analyser.getByteFrequencyData(dataArray);

            bars.forEach((bar, index) => {

                const value = dataArray[index * 3] || 0;

                const height = 8 + (value / 255) * 95;

                bar.style.height = height + "px";

            });

            animationFrame =
                requestAnimationFrame(animateWaveform);

        }

        animateWaveform();

    } catch (error) {

        console.log("Visualizer error:", error);

    }

}

// ===================================
// STOP VOICE VISUALIZER
// ===================================

function stopVisualizer() {

    if (animationFrame !== null) {

        cancelAnimationFrame(animationFrame);

        animationFrame = null;

    }

    waveform.querySelectorAll("span").forEach(bar => {

        bar.style.height = "";

    });

    if (microphoneStream) {

        microphoneStream.getTracks().forEach(track => {
            track.stop();
        });

        microphoneStream = null;

    }

    if (audioContext) {

        audioContext.close();

        audioContext = null;

        analyser = null;

    }

}

// ===================================
// DISPLAY CHAT MESSAGES
// ===================================

function addMessage(text, sender) {

    welcome.style.display = "none";

    const message = document.createElement("div");

    message.classList.add("message");

    if (sender === "user") {

        message.classList.add("user-message");

    } else {

        message.classList.add("bot-message");

    }

    message.innerText = text;

    messages.appendChild(message);

    chatArea.scrollTop = chatArea.scrollHeight;

}

// ===================================
// THINKING ANIMATION
// ===================================

function showThinking() {

    welcome.style.display = "none";

    const message = document.createElement("div");

    message.classList.add("message", "bot-message", "thinking-message");

    message.innerHTML = `
        <span class="thinking-dot"></span>
        <span class="thinking-dot"></span>
        <span class="thinking-dot"></span>
    `;

    messages.appendChild(message);

    chatArea.scrollTop = chatArea.scrollHeight;

    return message;

}

// Remove thinking animation

function removeThinking(message) {

    if (message && message.parentNode) {

        message.remove();

    }

}

// ===================================
// CHATBOT - BACKEND CONNECTION
// ===================================

async function chatbot(question, shouldSpeak = false) {

    const thinkingMessage = showThinking();

    try {

        const response = await fetch("/api/chat", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                question: question
            })

        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.error || "Something went wrong."
            );

        }

        removeThinking(thinkingMessage);

        addMessage(data.answer, "bot");

        if (shouldSpeak) {

            speak(data.answer);

        }

    } catch (error) {

        console.log("Chatbot error:", error);

        removeThinking(thinkingMessage);

        addMessage(
            "Sorry, something went wrong. Please try again.",
            "bot"
        );

    }

}

// ===================================
// TEXT TO SPEECH
// ===================================

function speak(text) {

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);

    speech.lang = selectedLanguage;

    speech.rate = 0.9;

    speech.pitch = 1;

    window.speechSynthesis.speak(speech);

}

// ===================================
// SEND TYPED MESSAGE
// ===================================

function sendMessage() {

    const question = userInput.value.trim();

    if (question === "") {
        return;
    }

    addMessage(question, "user");

    chatbot(question, true);

    userInput.value = "";

    userInput.focus();

}

// ===================================
// SEND BUTTON
// ===================================

sendButton.addEventListener("click", sendMessage);

// ===================================
// ENTER KEY TO SEND MESSAGE
// ===================================

userInput.addEventListener("keydown", function (event) {

    if (event.key === "Enter") {

        sendMessage();

    }

});
