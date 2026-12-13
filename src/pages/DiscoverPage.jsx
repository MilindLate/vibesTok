import React, { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Search, TrendingUp, Compass, Play } from "lucide-react";
import { useApp } from "../context/AppContext";
import { trendingHashtags, formatNumber } from "../data/mockData";

const DiscoverPage = () => {
  const navigate = useNavigate();
  const { videos, getUserById, setActiveFeedVideoId } = useApp();
  const [searchParams] = useSearchParams();
  const initialTag = searchParams.get("tag") || "";
  const [prevInitialTag, setPrevInitialTag] = useState(initialTag);
  const [query, setQuery] = useState(initialTag);
  const [activeCategory, setActiveCategory] = useState("All");

  if (initialTag !== prevInitialTag) {
    setPrevInitialTag(initialTag);
    setQuery(initialTag);
  }

  const categories = ["All", "Dance", "Food", "Tech", "Fitness", "Comedy", "Travel", "Music"];

  const filteredVideos = videos.filter((v) => {
    const author = getUserById(v.userId);
    const lq = query.toLowerCase();
    const matchesQuery =
      !query ||
      v.caption.toLowerCase().includes(lq) ||
      v.sound?.toLowerCase().includes(lq) ||
      v.tags?.some((t) => t.toLowerCase().includes(lq)) ||
      author?.username.toLowerCase().includes(lq) ||
      author?.displayName.toLowerCase().includes(lq);

    const matchesCategory =
      activeCategory === "All" ||
      v.tags?.some((t) => t.toLowerCase().includes(activeCategory.toLowerCase()));

    return matchesQuery && matchesCategory;
  });

  return (
    <div className="page-container discover-page">
      <div className="page-header-row">
        <h1 className="page-title">
          <Compass size={24} className="page-title-icon" />
          <span>Discover</span>
        </h1>
      </div>

      <div className="discover-search">
        <Search size={18} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search videos, hashtags, sounds, creators..."
        />
        {query && (
          <button className="clear-search-btn" onClick={() => setQuery("")}>
            ×
          </button>
        )}
      </div>

      <div className="category-pills">
        {categories.map((cat) => (
          <button
            key={cat}
            className={`category-pill ${activeCategory === cat ? "active" : ""}`}
            onClick={() => setActiveCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="trending-section">
        <h2>
          <TrendingUp size={18} />
          <span>Trending Hashtags</span>
        </h2>
        <div className="hashtag-grid">
          {trendingHashtags.map((h, i) => (
            <div
              key={h.tag}
              className="hashtag-card"
              onClick={() => setQuery(h.tag)}
            >
              <div className="hashtag-top">
                <span className="hashtag-rank">#{i + 1}</span>
                <span className="hashtag-emoji">{h.emoji}</span>
              </div>
              <span className="hashtag-name">#{h.tag}</span>
              <span className="hashtag-views">{h.count} views</span>
            </div>
          ))}
        </div>
      </div>

      <div className="discover-videos">
        <h2>
          {query
            ? `Results for "${query}"`
            : activeCategory === "All"
            ? "Popular Vibes"
            : `#${activeCategory}`}
        </h2>
        <div className="discover-grid">
          {filteredVideos.map((video) => {
            const author = getUserById(video.userId);
            return (
              <div
                key={video.id}
                className="discover-card"
                onClick={() => {
                  setActiveFeedVideoId(video.id);
                  navigate("/");
                }}
              >
                <div className="discover-thumb-wrapper">
                  <img src={video.thumbnail} alt="video thumbnail" className="discover-thumb" />
                  <span className="discover-duration">{video.duration}s</span>
                  <div className="discover-overlay">
                    <Play size={12} fill="white" />
                    <span>{formatNumber(video.likes)}</span>
                  </div>
                </div>
                <div className="discover-meta">
                  <img
                    src={author?.avatar}
                    alt={author?.username}
                    className="discover-avatar"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (author) navigate(`/user/${author.id}`);
                    }}
                    style={{ cursor: "pointer" }}
                  />
                  <div className="discover-text-col">
                    <p className="discover-caption">{video.caption}</p>
                    <span
                      className="discover-author"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (author) navigate(`/user/${author.id}`);
                      }}
                      style={{ cursor: "pointer" }}
                    >
                      @{author?.username}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
          {filteredVideos.length === 0 && (
            <div className="empty-state">No vibes found matching your search 😿</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DiscoverPage;
