const { GoogleGenAI }=require ("@google/genai");

const ai = new GoogleGenAI(process.env.GEMINI_API_KEY);
//function of  response through model content 
async function generateResponse(chatHistory) {
    const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents:chatHistory,
    });
    return response.text;
    
}
module.exports= generateResponse;