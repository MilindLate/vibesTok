import { createContext, useContext, useState, useCallback, useRef, useMemo, useEffect } from "react";
import { mockVideos, mockUsers, mockComments, messages as mockMessages } from "../data/mockData";

const BATCH_SIZE = 10;
const LOAD_DELAY_MS = 600;
const FALLBACK_VIDEO_URL = "https://www.w3schools.com/html/mov_bbb.mp4";

const loadJSON = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const saveJSON = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn(`Could not persist ${key}`, e);
  }
};

const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(() => loadJSON("vibestok_current_user", mockUsers[0]));
  const [users, setUsers] = useState(() => {
    const savedUser = loadJSON("vibestok_current_user", null);
    if (!savedUser) return mockUsers;
    return mockUsers.map((u) => (u.id === savedUser.id ? savedUser : u));
  });

  const [videos, setVideos] = useState(() => {
    const stored = loadJSON("vibestok_user_uploads", []);
    if (Array.isArray(stored) && stored.length > 0) {
      const mockIds = new Set(mockVideos.map((v) => v.id));
      const sanitized = stored
        .filter((v) => !mockIds.has(v.id))
        .map((v) => ({
          ...v,
          // blob: URLs from previous sessions are invalid after reload; fall back to playable sample
          videoUrl: v.videoUrl?.startsWith("blob:") ? FALLBACK_VIDEO_URL : v.videoUrl,
        }));
      return [...sanitized, ...mockVideos];
    }
    return mockVideos;
  });

  const [likedVideos, setLikedVideos] = useState(() => new Set(loadJSON("vibestok_liked_videos", [])));
  const [savedVideos, setSavedVideos] = useState(() => new Set(loadJSON("vibestok_saved_videos", [])));
  const [followedUsers, setFollowedUsers] = useState(() => new Set(loadJSON("vibestok_followed_users", ["u3", "u5"])));
  const [likedComments, setLikedComments] = useState(() => new Set(loadJSON("vibestok_liked_comments", [])));
  const [comments, setComments] = useState(() => loadJSON("vibestok_comments", mockComments));
  const [messages, setMessages] = useState(() => loadJSON("vibestok_messages", mockMessages));
  const [chatHistory, setChatHistory] = useState(() => loadJSON("vibestok_chat_history", {}));
  const [darkMode, setDarkMode] = useState(() => loadJSON("vibestok_dark_mode", true));
  const [activeFeedVideoId, setActiveFeedVideoId] = useState(null);
  const [activeChatUserId, setActiveChatUserId] = useState(null);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const loadingRef = useRef(false);

  const [settings, setSettings] = useState(() =>
    loadJSON("vibestok_settings", {
      privateAccount: false,
      allowComments: "everyone",
      allowDuet: true,
      allowStitch: true,
      pushNotifications: true,
      emailNotifications: false,
      directMessages: "everyone",
      autoplayVideos: true,
      dataSaver: false,
      contentLanguage: "English",
    })
  );

  const [notifications, setNotifications] = useState([
    { id: "n1", type: "like", userId: "u2", message: "Jay Thompson liked your video", time: "2m ago", read: false, avatar: mockUsers[1].avatar },
    { id: "n2", type: "follow", userId: "u3", message: "Priya Sharma started following you", time: "15m ago", read: false, avatar: mockUsers[2].avatar },
    { id: "n3", type: "comment", userId: "u5", message: "Sara Wilson commented: 'Amazing! 🔥'", time: "1h ago", read: true, avatar: mockUsers[4].avatar },
    { id: "n4", type: "duet", userId: "u4", message: "Max Chen duetted your video", time: "2h ago", read: true, avatar: mockUsers[3].avatar },
  ]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", darkMode ? "dark" : "light");
    saveJSON("vibestok_dark_mode", darkMode);
  }, [darkMode]);

  const updateCurrentUser = useCallback((fields) => {
    setCurrentUser((prev) => {
      const updated = { ...prev, ...fields };
      saveJSON("vibestok_current_user", updated);
      setUsers((prevUsers) => prevUsers.map((u) => (u.id === prev.id ? updated : u)));
      return updated;
    });
  }, []);

  const updateSettings = useCallback((newSettings) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      saveJSON("vibestok_settings", updated);
      return updated;
    });
  }, []);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, []);

  const toggleLike = useCallback((videoId) => {
    setLikedVideos((prev) => {
      const next = new Set(prev);
      const delta = next.has(videoId) ? (next.delete(videoId), -1) : (next.add(videoId), 1);
      saveJSON("vibestok_liked_videos", [...next]);
      setVideos((vs) => vs.map((v) => (v.id === videoId ? { ...v, likes: Math.max(0, v.likes + delta) } : v)));
      return next;
    });
  }, []);

  const toggleSave = useCallback((videoId) => {
    setSavedVideos((prev) => {
      const next = new Set(prev);
      const delta = next.has(videoId) ? (next.delete(videoId), -1) : (next.add(videoId), 1);
      saveJSON("vibestok_saved_videos", [...next]);
      setVideos((vs) => vs.map((v) => (v.id === videoId ? { ...v, saves: Math.max(0, v.saves + delta) } : v)));
      return next;
    });
  }, []);

  const toggleFollow = useCallback((userId) => {
    setFollowedUsers((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      saveJSON("vibestok_followed_users", [...next]);
      return next;
    });
  }, []);

  const toggleCommentLike = useCallback((videoId, commentId) => {
    setLikedComments((prev) => {
      const next = new Set(prev);
      const delta = next.has(commentId) ? (next.delete(commentId), -1) : (next.add(commentId), 1);
      saveJSON("vibestok_liked_comments", [...next]);
      setComments((prevComments) => {
        const list = prevComments[videoId] || [];
        const updated = {
          ...prevComments,
          [videoId]: list.map((c) => (c.id === commentId ? { ...c, likes: Math.max(0, c.likes + delta) } : c)),
        };
        saveJSON("vibestok_comments", updated);
        return updated;
      });
      return next;
    });
  }, []);

  const addComment = useCallback(
    (videoId, text) => {
      const newComment = {
        id: `c_${Date.now()}`,
        userId: currentUser.id,
        text,
        likes: 0,
        createdAt: new Date().toISOString(),
      };
      setComments((prev) => {
        const updated = { ...prev, [videoId]: [newComment, ...(prev[videoId] || [])] };
        saveJSON("vibestok_comments", updated);
        return updated;
      });
      setVideos((vs) => vs.map((v) => (v.id === videoId ? { ...v, comments: v.comments + 1 } : v)));
    },
    [currentUser.id]
  );

  const markNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const markMessageRead = useCallback((msgId) => {
    setMessages((prev) => {
      const updated = prev.map((m) => (m.id === msgId ? { ...m, unread: false } : m));
      saveJSON("vibestok_messages", updated);
      return updated;
    });
  }, []);

  const sendDirectMessage = useCallback((userId, text) => {
    setChatHistory((prev) => {
      const updated = {
        ...prev,
        [userId]: [...(prev[userId] || []), { sender: "me", text, time: "Just now" }],
      };
      saveJSON("vibestok_chat_history", updated);
      return updated;
    });
  }, []);

  const addVideo = useCallback(
    (video) => {
      setVideos((prev) => {
        const updated = [video, ...prev];
        const userUploads = updated.filter((v) => v.isUserUpload || v.userId === currentUser.id);
        saveJSON("vibestok_user_uploads", userUploads);
        return updated;
      });
      setVisibleCount((c) => c + 1);
    },
    [currentUser.id]
  );

  const deleteVideo = useCallback(
    (videoId) => {
      setVideos((prev) => {
        const updated = prev.filter((v) => v.id !== videoId);
        const userUploads = updated.filter((v) => v.isUserUpload || v.userId === currentUser.id);
        saveJSON("vibestok_user_uploads", userUploads);
        return updated;
      });
    },
    [currentUser.id]
  );

  const getUserById = useCallback(
    (id) => {
      if (!id) return null;
      if (id === currentUser.id) return currentUser;
      return users.find((u) => u.id === id) || null;
    },
    [currentUser, users]
  );

  const feedVideos = useMemo(() => videos.slice(0, visibleCount), [videos, visibleCount]);
  const hasMore = visibleCount < videos.length;

  const loadMore = useCallback(() => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setIsLoadingMore(true);
    setTimeout(() => {
      setVisibleCount((c) => c + BATCH_SIZE);
      setIsLoadingMore(false);
      loadingRef.current = false;
    }, LOAD_DELAY_MS);
  }, []);

  const loadUntil = useCallback((count) => {
    setVisibleCount((c) => Math.max(c, count));
  }, []);

  const unreadNotifCount = notifications.filter((n) => !n.read).length;
  const unreadMsgCount = messages.filter((m) => m.unread).length;
  const unreadCount = unreadNotifCount + unreadMsgCount;

  return (
    <AppContext.Provider
      value={{
        currentUser,
        users,
        videos,
        likedVideos,
        savedVideos,
        followedUsers,
        likedComments,
        comments,
        messages,
        chatHistory,
        notifications,
        unreadCount,
        unreadNotifCount,
        unreadMsgCount,
        darkMode,
        settings,
        activeFeedVideoId,
        setActiveFeedVideoId,
        activeChatUserId,
        setActiveChatUserId,
        feedVideos,
        hasMore,
        isLoadingMore,
        loadMore,
        loadUntil,
        updateCurrentUser,
        updateSettings,
        toggleDarkMode,
        toggleLike,
        toggleSave,
        toggleFollow,
        toggleCommentLike,
        addComment,
        markNotificationsRead,
        markMessageRead,
        sendDirectMessage,
        addVideo,
        deleteVideo,
        getUserById,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
};
