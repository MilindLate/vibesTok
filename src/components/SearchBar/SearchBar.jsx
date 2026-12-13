import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, TrendingUp, Hash } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { trendingHashtags } from "../../data/mockData";

const SearchBar = ({ onClose }) => {
  const navigate = useNavigate();
  const { users, videos, setActiveFeedVideoId } = useApp();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);

  const handleSearch = (q) => {
    setQuery(q);
    if (!q.trim()) {
      setResults(null);
      return;
    }
    const lq = q.toLowerCase();
    const matchedUsers = users.filter(
      (u) => u.username.toLowerCase().includes(lq) || u.displayName.toLowerCase().includes(lq)
    );
    const matchedVideos = videos.filter(
      (v) =>
        v.caption.toLowerCase().includes(lq) ||
        v.sound?.toLowerCase().includes(lq) ||
        v.tags?.some((t) => t.toLowerCase().includes(lq))
    );
    setResults({ users: matchedUsers, videos: matchedVideos });
  };

  const handleUserClick = (userId) => {
    onClose();
    navigate(`/user/${userId}`);
  };

  const handleVideoClick = (videoId) => {
    onClose();
    setActiveFeedVideoId(videoId);
    navigate("/");
  };

  return (
    <div className="search-overlay" onClick={onClose}>
      <div className="search-modal" onClick={(e) => e.stopPropagation()}>
        <div className="search-input-row">
          <Search size={18} />
          <input
            autoFocus
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search creators, vibes, hashtags..."
            className="search-input"
          />
          {query && (
            <button onClick={() => handleSearch("")} aria-label="Clear query">
              <X size={16} />
            </button>
          )}
        </div>

        {!results ? (
          <div className="search-trends">
            <div className="search-section-title">
              <TrendingUp size={15} />
              <span>Trending Vibes</span>
            </div>
            {trendingHashtags.map((h) => (
              <div
                key={h.tag}
                className="search-trend-item"
                onClick={() => handleSearch(h.tag)}
              >
                <Hash size={14} />
                <span>#{h.tag}</span>
                <span className="trend-count">{h.count} views</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="search-results">
            {results.users.length > 0 && (
              <>
                <div className="search-section-title">Creators</div>
                {results.users.map((u) => (
                  <div
                    key={u.id}
                    className="search-user-item"
                    onClick={() => handleUserClick(u.id)}
                  >
                    <img src={u.avatar} alt={u.username} className="search-avatar" />
                    <div>
                      <div className="search-username">{u.displayName}</div>
                      <div className="search-sub">@{u.username}</div>
                    </div>
                  </div>
                ))}
              </>
            )}
            {results.videos.length > 0 && (
              <>
                <div className="search-section-title">Videos</div>
                {results.videos.map((v) => (
                  <div
                    key={v.id}
                    className="search-video-item"
                    onClick={() => handleVideoClick(v.id)}
                  >
                    <img src={v.thumbnail} alt="thumb" className="search-thumb" />
                    <p>{v.caption.slice(0, 70)}...</p>
                  </div>
                ))}
              </>
            )}
            {results.users.length === 0 && results.videos.length === 0 && (
              <div className="no-results">No results for "{query}" 🔎</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchBar;
