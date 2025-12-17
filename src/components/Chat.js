import React, { useState, useEffect } from "react";
import { io } from "socket.io-client";
import axios from "axios";
import MessageList from "./MessageList";
import "./chat.css";
import Picker from 'emoji-picker-react';

const socket = io("http://localhost:5001");

export const Chat = ({ user }) => {
  const [users, setUsers] = useState([]);
  const [currentChat, setCurrentChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [currentMessage, setCurrentMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [typingUser, setTypingUser] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  // Typing auto-stop
  useEffect(() => {
    if (!isTyping || !currentChat) return;
    const timer = setTimeout(() => {
      socket.emit("stop_typing");
      setIsTyping(false);
    }, 3000);
    return () => clearTimeout(timer);
  }, [isTyping, currentChat]);

  const handleTyping = () => {
    if (!isTyping && currentChat) {
      socket.emit("typing", user.username);
      setIsTyping(true);
    }
  };

  // Socket listeners (stable — no deps)
  useEffect(() => {
    const handleUserTyping = ({ user }) => setTypingUser(user);
    const handleUserStoppedTyping = () => setTypingUser(null);
    const handleReceiveMessage = (data) => {
      if (data.sender === currentChat || data.receiver === currentChat) {
        setMessages(prev => [...prev, data]);
      }
    };

    socket.on("user_typing", handleUserTyping);
    socket.on("user_stopped_typing", handleUserStoppedTyping);
    socket.on("receive_message", handleReceiveMessage);

    return () => {
      socket.off("user_typing", handleUserTyping);
      socket.off("user_stopped_typing", handleUserStoppedTyping);
      socket.off("receive_message", handleReceiveMessage);
    };
  }, [currentChat]);

  // Fetch users + setup read receipt listener
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const { data } = await axios.get("http://localhost:5001/users", {
          params: { currentUser: user.username },
        });
        setUsers(data);
      } catch (error) {
        console.error("Error fetching users", error);
      }
    };

    fetchUsers();

    const handleMessagesRead = ({ sender, receiver }) => {
      if (sender === currentChat) {
        setMessages(prev =>
          prev.map(msg =>
            msg.sender === sender && msg.receiver === receiver
              ? { ...msg, read: true }
              : msg
          )
        );
      }
    };

    socket.on("messages_read", handleMessagesRead);

    return () => {
      socket.off("messages_read", handleMessagesRead);
    };
  }, [currentChat, user.username]);

  const fetchMessages = async (receiver) => {
    try {
      const { data } = await axios.get("http://localhost:5001/messages", {
        params: { sender: user.username, receiver },
      });
      setMessages(data?.messages || []);
      setCurrentChat(receiver);

      // Mark as read
      socket.emit("mark_as_read", {
        sender: receiver,
        receiver: user.username,
      });
    } catch (error) {
      console.error("Error fetching messages", error);
    }
  };

  const sendMessage = () => {
    if (!currentMessage.trim() || !currentChat) return;

    const messageData = {
      sender: user.username,
      receiver: currentChat,
      message: currentMessage,
      createdAt: new Date().toISOString(),
      read: false,
    };

    socket.emit("send_message", messageData);
    setMessages((prev) => [...prev, messageData]);
    setCurrentMessage("");
  };

const onEmojiClick = (emojiObject, event) => {
  console.log("Emoji clicked:", emojiObject);
  if (!emojiObject || !emojiObject.emoji) {
    console.warn("No valid emoji selected");
    return;
  }
  setCurrentMessage(prev => prev + emojiObject.emoji);
};

  const toggleEmojiPicker = () => setShowEmojiPicker(!showEmojiPicker);

  return (
    <div className="chat-container">
      <h2>Welcome, {user.username}</h2>
      <div className="chat-list">
        <h3>Chats</h3>
        {users.map((u) => (
          <div
            key={u._id}
            className={`chat-user ${currentChat === u.username ? "active" : ""}`}
            onClick={() => fetchMessages(u.username)}
          >
            {u.username}
          </div>
        ))}
      </div>

      {currentChat && (
        <div className="chat-window">
          <h5>You are chatting with {currentChat}</h5>
          <MessageList messages={messages} user={user} />

          {/* ✅ Typing indicator — only for current chat */}
          {typingUser === currentChat && (
            <div className="typing-indicator">💬 {typingUser} is typing...</div>
          )}

          <div className="message-field">
            <input
              type="text"
              placeholder="Type a message..."
              value={currentMessage}
              onChange={(e) => {
                setCurrentMessage(e.target.value);
                handleTyping();
              }}
            />
            <button onClick={toggleEmojiPicker}>😊</button>
            <button className="btn-prime" onClick={sendMessage} disabled={!currentMessage.trim()}>
              Send
            </button>
            {showEmojiPicker && (
              <div className="z-3">
              <Picker onEmojiClick={onEmojiClick} />
              </div>
            )}
            
          </div>
        </div>
      )}
    </div>
  );
};