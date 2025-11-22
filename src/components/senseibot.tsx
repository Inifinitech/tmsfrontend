'use client';

import { useState } from 'react';

export default function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false)
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000"

  const sendMessage = async () => {
    if (!input.trim()) return;
    
    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');

    setLoading(true)
    try {
      const res = await fetch(`${api}/sensei/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: input }),
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I couldn't process your request." }]);
    } finally {
      setLoading(false)
    }
  };

  return (
    <div className={`${isOpen ? 'fixed bottom-4 right-2 z-50' : 'fixed bottom-15 right-2 z-50'}`}>
      {isOpen ? (
        <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl shadow-lg w-80 max-h-[80vh] flex flex-col">
          <div className="p-3 border-b dark:border-gray-700 flex justify-between items-center bg-[#0B0D4B] dark:bg-gray-900 rounded-t-xl">
            <span className="font-semibold text-white dark:text-white">Ask about operations</span>
            <button 
              onClick={() => setIsOpen(false)} 
              className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
            >
              Close
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-3 text-sm">
            {messages.length === 0 ? (
              <div className="text-gray-500 dark:text-gray-400 text-center py-4">
                Ask me anything about this lesson or operations
              </div>
            ) : (
              messages.map((msg, i) => (
                <div 
                  key={i} 
                  className={`p-2 rounded-lg max-w-[80%] ${
                    msg.role === 'user' 
                      ? 'ml-auto bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200' 
                      : 'mr-auto bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                  }`}
                >
                  {msg.content}
                </div>
              ))
            )}
            {loading && (
              <div className="mr-auto typing-indicator flex items-center">
                <span></span>
                <span></span>
                <span></span>
              </div>
            )}
          </div>
          <div className="p-3 border-t dark:border-gray-700 flex items-center space-x-2 bg-gray-50 dark:bg-gray-900 rounded-b-xl">
            <input
              type="text"
              className="flex-1 border dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 dark:text-white"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            />
            <button 
              onClick={sendMessage} 
              className="text-sm text-[#eee343] bg-[#0B0D4B] hover:bg-blue-700 px-3 py-2 rounded-lg"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
              </svg>
            </button>
          </div>
        </div>
      ) : (
        <button
          className="bg-[#0B0D4B] hover:bg-blue-700 text-white p-4 rounded-full shadow-xl transition-all"
          onClick={() => setIsOpen(true)}
          title="Ask about operations"
          aria-label="Open chatbot"
        >
          <svg className='' xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
        </button>
      )}
    </div>
  );
}