import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import VideoCard from "../VideoCard/VideoCard";
import { ChevronUp, ChevronDown, Users } from "lucide-react";

const PREFETCH_THRESHOLD = 3;
const DOT_WINDOW = 5;

const Feed = ({ feedTab = "foryou" }) => {
  const navigate = useNavigate();
  const {
    videos,
    feedVideos,
    followedUsers,
    currentUser,
    activeFeedVideoId,
    setActiveFeedVideoId,
    hasMore,
    isLoadingMore,
    loadMore,
    loadUntil,
  } = useApp();
  const [currentIndex, setCurrentIndex] = useState(0);
  const containerRef = useRef(null);
  const startYRef = useRef(null);
  const isScrollingRef = useRef(false);

  const displayedVideos = useMemo(() => {
    if (feedTab === "following") {
      return videos.filter((v) => followedUsers.has(v.userId) || v.userId === currentUser.id);
    }
    return feedVideos;
  }, [feedTab, videos, feedVideos, followedUsers, currentUser.id]);

  const safeIndex = Math.min(currentIndex, Math.max(0, displayedVideos.length - 1));

  useEffect(() => {
    if (activeFeedVideoId) {
      const idx = videos.findIndex((v) => v.id === activeFeedVideoId);
      if (idx !== -1) {
        loadUntil(idx + 1);
        setCurrentIndex(idx);
      }
      setActiveFeedVideoId(null);
    }
  }, [activeFeedVideoId, videos, setActiveFeedVideoId, loadUntil]);

  useEffect(() => {
    if (feedTab === "foryou" && hasMore && !isLoadingMore && safeIndex >= feedVideos.length - PREFETCH_THRESHOLD) {
      loadMore();
    }
  }, [feedTab, safeIndex, feedVideos.length, hasMore, isLoadingMore, loadMore]);

  const scrollTo = useCallback(
    (index) => {
      if (index < 0 || index >= displayedVideos.length) return;
      setCurrentIndex(index);
    },
    [displayedVideos.length]
  );

  useEffect(() => {
    const handleWheel = (e) => {
      e.preventDefault();
      if (isScrollingRef.current) return;
      isScrollingRef.current = true;
      if (e.deltaY > 30) {
        scrollTo(safeIndex + 1);
      } else if (e.deltaY < -30) {
        scrollTo(safeIndex - 1);
      }
      setTimeout(() => {
        isScrollingRef.current = false;
      }, 500);
    };

    const handleKey = (e) => {
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowDown" || e.key === "j") scrollTo(safeIndex + 1);
      if (e.key === "ArrowUp" || e.key === "k") scrollTo(safeIndex - 1);
    };

    const el = containerRef.current;
    if (el) {
      el.addEventListener("wheel", handleWheel, { passive: false });
    }
    window.addEventListener("keydown", handleKey);

    return () => {
      if (el) {
        el.removeEventListener("wheel", handleWheel);
      }
      window.removeEventListener("keydown", handleKey);
    };
  }, [safeIndex, scrollTo]);

  const handleTouchStart = (e) => {
    startYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e) => {
    if (startYRef.current === null) return;
    const diff = startYRef.current - e.changedTouches[0].clientY;
    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        scrollTo(safeIndex + 1);
      } else {
        scrollTo(safeIndex - 1);
      }
    }
    startYRef.current = null;
  };

  if (displayedVideos.length === 0) {
    return (
      <div className="feed-container feed-empty-state">
        <Users size={48} className="feed-empty-icon" />
        <h3>Follow creators to see their vibes</h3>
        <p>Videos from creators you follow will show up right here.</p>
        <button className="post-btn" onClick={() => navigate("/discover")}>
          Explore Discover
        </button>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="feed-container"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="feed-track"
        style={{ transform: `translateY(-${safeIndex * 100}%)` }}
      >
        {displayedVideos.map((video, i) => (
          <div key={video.id} className="feed-slot">
            <VideoCard video={video} isActive={i === safeIndex} />
          </div>
        ))}
      </div>

      {isLoadingMore && feedTab === "foryou" && (
        <div className="feed-loading" role="status" aria-label="Loading more videos">
          <div className="feed-spinner" />
        </div>
      )}

      {/* Floating navigation controls for desktop */}
      <div className="feed-nav-controls">
        <button
          className="feed-nav-btn"
          disabled={safeIndex === 0}
          onClick={() => scrollTo(safeIndex - 1)}
          aria-label="Previous video"
        >
          <ChevronUp size={22} />
        </button>
        <button
          className="feed-nav-btn"
          disabled={safeIndex >= displayedVideos.length - 1}
          onClick={() => scrollTo(safeIndex + 1)}
          aria-label="Next video"
        >
          <ChevronDown size={22} />
        </button>
      </div>

      {/* Progress dots indicator (windowed) */}
      <div className="feed-dots">
        {displayedVideos.map((_, i) =>
          Math.abs(i - safeIndex) <= DOT_WINDOW ? (
            <div
              key={i}
              className={`feed-dot ${i === safeIndex ? "active" : ""}`}
              onClick={() => scrollTo(i)}
            />
          ) : null
        )}
      </div>
    </div>
  );
};

export default Feed;
