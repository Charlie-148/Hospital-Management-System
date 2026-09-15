import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import { aiApi } from '../api/ai.api';

const AIChatContext = createContext(null);

const INITIAL_MESSAGE = {
  id: 'msg-init',
  sender: 'assistant',
  text: 'Hello! I am your HMS Clinical Health Assistant. You can describe your symptoms in detail, ask which medical specialist to consult, or inquire about available doctors in our hospital. How can I help you today?',
  timestamp: new Date().toISOString(),
  isError: false,
  recommendations: [],
  specialty: null,
  isEmergency: false,
  meanwhileGuidance: [],
  medicationNotice: null,
  safetyWarning: null,
};

export const AIChatProvider = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Keep references to prevent stale closures during rapid or consecutive multi-turn interactions
  const messagesRef = useRef(messages);
  const loadingRef = useRef(loading);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    loadingRef.current = loading;
  }, [loading]);

  const toggleOpen = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  const openChat = useCallback(() => {
    setIsOpen(true);
  }, []);

  const closeChat = useCallback(() => {
    setIsOpen(false);
  }, []);

  const sendMessage = useCallback(async (inputText) => {
    const text = inputText?.trim();
    if (!text || loadingRef.current) return;

    const userMessageId = `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const userMessage = {
      id: userMessageId,
      sender: 'user',
      text,
      timestamp: new Date().toISOString(),
      isError: false,
      recommendations: [],
    };

    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);
    setError(null);

    try {
      // Build full conversation history from the latest messages reference without arbitrary slicing
      const conversationHistory = messagesRef.current
        .filter((m) => !m.isError && m.id !== 'msg-init')
        .slice(-8)
        .map((m) => ({
          sender: m.sender,
          text: m.text || '',
        }));

      const response = await aiApi.sendChatMessage(text, conversationHistory);
      const replyData = response?.data || response || {};
      const replyText =
        replyData.response ||
        replyData.summary ||
        response?.response ||
        response?.summary ||
        'I processed your request, but no response was generated.';

      const assistantMessage = {
        id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sender: 'assistant',
        text: replyText,
        timestamp: new Date().toISOString(),
        isError: false,
        specialty: replyData.specialty || null,
        isEmergency: Boolean(replyData.isEmergency),
        recommendations: Array.isArray(replyData.recommendations) ? replyData.recommendations : [],
        meanwhileGuidance: Array.isArray(replyData.meanwhileGuidance) ? replyData.meanwhileGuidance : [],
        medicationNotice: replyData.medicationNotice || null,
        safetyWarning: replyData.safetyWarning || null,
        disclaimer: replyData.disclaimer || null,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      console.error('AI chat request error:', err);

      let errorMessageText = 'AI Assistant is temporarily unavailable. Please try again later.';
      const status = err.response?.status;

      if (status === 401) {
        errorMessageText = 'Authentication required. Please log in again.';
      } else if (status === 429) {
        errorMessageText = 'The AI service is temporarily unavailable because its usage limit has been reached. Please try again later.';
      } else if (status === 503) {
        errorMessageText = 'AI Assistant is temporarily unavailable. Please try again later.';
      } else if (status >= 500) {
        errorMessageText = 'Something went wrong. Please try again.';
      } else if (err.userMessage) {
        errorMessageText = err.userMessage;
      }

      setError(errorMessageText);

      const errorMessage = {
        id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sender: 'assistant',
        text: errorMessageText,
        timestamp: new Date().toISOString(),
        isError: true,
        failedUserText: text,
        recommendations: [],
      };

      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  }, []);

  const clearChat = useCallback(() => {
    setMessages([
      {
        ...INITIAL_MESSAGE,
        id: `msg-init-${Date.now()}`,
        timestamp: new Date().toISOString(),
      },
    ]);
    setError(null);
  }, []);

  return (
    <AIChatContext.Provider
      value={{
        isOpen,
        messages,
        loading,
        error,
        toggleOpen,
        openChat,
        closeChat,
        sendMessage,
        clearChat,
      }}
    >
      {children}
    </AIChatContext.Provider>
  );
};

export const useAIChat = () => {
  const context = useContext(AIChatContext);
  if (!context) {
    throw new Error('useAIChat must be used within an AIChatProvider');
  }
  return context;
};

export default AIChatContext;
