import axios from "axios";

const API_URL = "http://127.0.0.1:8000/chat";  // Use 127.0.0.1 instead of localhost

export const sendMessageToBot = async (message, sessionId) => {
  try {
    console.log('Sending to:', API_URL);
    console.log('Message:', message);
    console.log('Session ID:', sessionId);

    const response = await axios.post(API_URL, {
      session_id: sessionId,
      message: message,
    });

    console.log('Response:', response.data);
    return response.data;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
};