// API-based Career Chatbot for DeepSeek via your Render server
class CareerChatbot {
    constructor() {
        this.apiUrl = 'https://your-render-app.onrender.com/api/chat'; // You'll update this later
        this.conversationHistory = [];
        this.resumeData = null;
        this.init();
    }

    init() {
        // Get resume data from localStorage if available
        const savedData = localStorage.getItem("resumeData");
        if (savedData) {
            this.resumeData = JSON.parse(savedData);
        }

        // Set up event listeners
        const userInput = document.getElementById('userInput');
        if (userInput) {
            userInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.sendMessage();
                }
            });
        }
    }

    async sendMessage() {
        const userInput = document.getElementById('userInput');
        const message = userInput.value.trim();

        if (message) {
            this.addMessage(message, 'user');
            userInput.value = '';

            // Show loading indicator
            this.showLoading();

            try {
                console.log("Sending message to Render API...");
                const response = await this.generateResponse(message);
                this.addMessage(response, 'bot');
            } catch (error) {
                console.error("Error calling API:", error);
                this.addMessage("I'm having trouble connecting to the AI service. Please try again later.", 'bot');
            } finally {
                this.hideLoading();
            }
        }
    }

    async generateResponse(userMessage) {
        // Prepare the conversation context
        const messages = this.buildConversationContext(userMessage);

        try {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    messages: messages,
                    temperature: 0.7,
                    max_tokens: 2000
                })
            });

            console.log("API Response status:", response.status, response.statusText);

            if (!response.ok) {
                const errorText = await response.text();
                console.error("API Error response:", errorText);
                throw new Error(`Server error: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            console.log("API Success response:", data);

            const aiResponse = data.choices[0].message.content;

            // Save to conversation history
            this.conversationHistory.push({ role: 'user', content: userMessage });
            this.conversationHistory.push({ role: 'assistant', content: aiResponse });

            // Keep conversation history manageable
            if (this.conversationHistory.length > 10) {
                this.conversationHistory = this.conversationHistory.slice(-10);
            }

            return aiResponse;
        } catch (error) {
            console.error("Error generating response:", error);
            return "I apologize, but I'm currently unable to process your request. Please try again later.";
        }
    }

    buildConversationContext(userMessage) {
        // System message to set the context for the AI
        let systemMessage = `You are a helpful career advisor assistant. Your role is to provide guidance on:
        - Resume writing and optimization
        - Career path recommendations
        - Skill development advice
        - Job market trends
        - Interview preparation tips
        - ATS (Applicant Tracking System) optimization
        
        Be professional, supportive, and provide actionable advice. Format your responses in a readable way with clear paragraphs.`;

        // Include resume data if available
        if (this.resumeData) {
            systemMessage += `\n\nThe user has uploaded a resume with the following details:
            - ATS Score: ${this.resumeData.atsScore}/100
            - Skills detected: ${this.resumeData.extracted_skills.join(', ')}
            - Recommended careers: ${this.resumeData.career_matches.map(c => c.career + ' (' + c.score + '% match)').join(', ')}
            
            Use this information to provide personalized advice when relevant. Focus on helping the user improve their resume based on their ATS score and missing skills for their desired career paths.`;
        }

        // Build messages array for the API
        const messages = [
            { role: 'system', content: systemMessage },
            ...this.conversationHistory,
            { role: 'user', content: userMessage }
        ];

        return messages;
    }

    addMessage(text, sender) {
        const chatMessages = document.getElementById('chatMessages');
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}-message`;

        // Convert line breaks to HTML for better formatting
        const formattedText = text.replace(/\n/g, '<br>');
        messageDiv.innerHTML = formattedText;

        chatMessages.appendChild(messageDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    showLoading() {
        const chatMessages = document.getElementById('chatMessages');
        const loadingDiv = document.createElement('div');
        loadingDiv.id = 'loadingMessage';
        loadingDiv.className = 'message bot-message';
        loadingDiv.innerHTML = '<div class="loading-dots"><span></span><span></span><span></span></div>';
        chatMessages.appendChild(loadingDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    hideLoading() {
        const loadingDiv = document.getElementById('loadingMessage');
        if (loadingDiv) {
            loadingDiv.remove();
        }
    }

    setResumeData(data) {
        this.resumeData = data;
        // Save to localStorage for persistence
        localStorage.setItem("resumeData", JSON.stringify(data));
    }
}

// Initialize chatbot when document is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.chatbot = new CareerChatbot();

    // Load resume data if available
    const resumeData = localStorage.getItem("resumeData");
    if (resumeData) {
        window.chatbot.setResumeData(JSON.parse(resumeData));
    }
});

// Global function for button onclick
function sendMessage() {
    if (window.chatbot) {
        window.chatbot.sendMessage();
    }
}

// Function to update resume data from the main script
function updateChatbotResumeData(data) {
    if (window.chatbot) {
        window.chatbot.setResumeData(data);
    }
}