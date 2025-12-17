import React from "react";

const MessageList = ({ messages, user }) => {
  return (
    <div className="message-list">
      {messages?.map((msg, index) => (
        <div
          key={index}
          className={`message ${msg.sender === user.username ? "sent" : "received"}`}
        >
          <div className="d-flex flex-column">
            <strong>{msg.sender}: </strong>
            <span>{msg.message}</span>
            <span className="text-secondary">
              {new Date(msg.createdAt).toLocaleTimeString()}
              <span className="my-1">
                {msg.sender === user.username ? (
                  msg.read ? "✅" : "☑️"
                ) : ""}
              </span>
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};

export default MessageList;
