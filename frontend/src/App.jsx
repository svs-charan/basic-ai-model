// frontend/src/App.jsx
import { useState, useEffect, useRef } from "react";
import axios from "axios";
import "./App.css";

function timeString(ts = Date.now()) {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  // load previous messages (most recent last)
  useEffect(() => {
    axios.get("http://localhost:4000/api/messages")
      .then((res) => {
        const saved = (res.data || []).slice().reverse().map(m => ({
          role: m.role || (m.user ? "user" : "assistant"),
          text: m.text || m.content || (m.assistant || ""),
          time: m.createdAt || m.created_at || Date.now()
        }));
        setMessages(saved);
      })
      .catch((e) => console.log("load messages err", e));
  }, []);

  // auto scroll when messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const text = input.trim();

    // add user message locally
    const userMsg = { role: "user", text, time: Date.now() };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await axios.post("http://localhost:4000/api/chat", { prompt: text });
      const aiText = res.data?.assistant ?? "No reply.";
      const aiMsg = { role: "assistant", text: aiText, time: Date.now() };
      setMessages((m) => [...m, aiMsg]);
    } catch (err) {
      console.error("chat error", err);
      const errMsg = { role: "assistant", text: "Sorry, something went wrong.", time: Date.now() };
      setMessages((m) => [...m, errMsg]);
    } finally {
      setLoading(false);
    }
  };

  const onEnter = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="page-root">
      <div
        className="chat-frame"
        style={{ transform: "translateX(-90px)", willChange: "transform" }}
          
      >
        <div className="chat-card">
          <header className="chat-header">
            <div className="title">CHOTU AI Chat</div>
            <div className="sub">Simple demo — local</div>
          </header>

          <div className="chat-window">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`message-row ${m.role === "user" ? "msg-user" : "msg-ai"}`}
              >
                <div className="avatar">
                  {m.role === "user" ? "👤" : "🤖"}
                </div>
                <div className="bubble-wrap">
                  <div className="bubble">{m.text}</div>
                  <div className="ts">{timeString(m.time)}</div>
                </div>
              </div>
            ))}

            {loading && (
              <div className="message-row msg-ai">
                <div className="avatar">🤖</div>
                <div className="bubble-wrap">
                  <div className="bubble loading">Thinking<span className="dots">...</span></div>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <div className="composer">
            <textarea
              placeholder="Ask something..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onEnter}
              disabled={loading}
              rows={1}
            />
            <button
              onClick={sendMessage}
              disabled={loading || !input.trim()}
              className="send-btn"
            >
              {loading ? "Sending..." : "Send"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}