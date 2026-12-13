import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { X, Send, Heart } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { formatNumber } from "../../data/mockData";

const CommentsPanel = ({ videoId, onClose }) => {
  const navigate = useNavigate();
  const {
    comments,
    currentUser,
    getUserById,
    likedComments,
    toggleCommentLike,
    addComment,
    settings,
  } = useApp();
  const [text, setText] = useState("");
  const videoComments = comments[videoId] || [];
  const commentsDisabled = settings.allowComments === "no_one";

  const handleSubmit = (e) => {
    e.preventDefault();
    if (commentsDisabled || !text.trim()) return;
    addComment(videoId, text.trim());
    setText("");
  };

  const handleUserClick = (userId) => {
    onClose();
    navigate(`/user/${userId}`);
  };

  return (
    <div className="comments-overlay" onClick={onClose}>
      <div className="comments-panel" onClick={(e) => e.stopPropagation()}>
        <div className="comments-header">
          <h3>{formatNumber(videoComments.length)} Comments</h3>
          <button onClick={onClose} aria-label="Close comments">
            <X size={20} />
          </button>
        </div>

        <div className="comments-list">
          {videoComments.length === 0 && (
            <div className="no-comments">Be the first to comment! 💬</div>
          )}
          {videoComments.map((comment) => {
            const user = getUserById(comment.userId) || currentUser;
            const isCommentLiked = likedComments.has(comment.id);
            return (
              <div key={comment.id} className="comment-item">
                <img
                  src={user.avatar}
                  alt={user.username}
                  className="comment-avatar"
                  style={{ cursor: "pointer" }}
                  onClick={() => handleUserClick(user.id)}
                />
                <div className="comment-body">
                  <div
                    className="comment-username"
                    style={{ cursor: "pointer" }}
                    onClick={() => handleUserClick(user.id)}
                  >
                    @{user.username}
                  </div>
                  <div className="comment-text">{comment.text}</div>
                  <div className="comment-time">{new Date(comment.createdAt).toLocaleDateString()}</div>
                </div>
                <button
                  type="button"
                  className={`comment-likes ${isCommentLiked ? "liked" : ""}`}
                  onClick={() => toggleCommentLike(videoId, comment.id)}
                  aria-label="Like comment"
                >
                  <Heart
                    size={14}
                    fill={isCommentLiked ? "#fe2c55" : "transparent"}
                    color={isCommentLiked ? "#fe2c55" : "currentColor"}
                  />
                  <span>{formatNumber(comment.likes)}</span>
                </button>
              </div>
            );
          })}
        </div>

        <form className="comment-input-row" onSubmit={handleSubmit}>
          <img src={currentUser.avatar} alt="me" className="comment-avatar-sm" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={commentsDisabled ? "Comments are disabled in Settings" : "Add a comment..."}
            className="comment-input"
            disabled={commentsDisabled}
          />
          <button
            type="submit"
            className={`send-btn ${!commentsDisabled && text.trim() ? "active" : ""}`}
            disabled={commentsDisabled || !text.trim()}
          >
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
};

export default CommentsPanel;
