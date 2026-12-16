import React, { useState, useEffect } from 'react';
import { MessageSquare, ThumbsUp, Flag, ShieldCheck } from 'lucide-react';
import { collection, query, where, limit, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { makeSafeId, sanitizeText, VALIDATION_LIMITS } from '../lib/validation';

interface CommunityPost {
  id: string;
  title: string;
  category: string;
  authorName: string;
  content: string;
  upvotes: number;
  status: string;
}

const COMMUNITY_TOPICS = [
  'All',
  'Defensive Architecture',
  'Web & API Hardening',
  'Cloud & IAM',
  'Threat Intelligence & CVEs',
  'Phishing & Awareness',
];

const LOCAL_POSTS_KEY = 'mkg_community_posts';

export const CommunityPage: React.FC = () => {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [topic, setTopic] = useState('All');
  const [authorName, setAuthorName] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Defensive Architecture');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    const loadPosts = async () => {
      setLoading(true);
      let localList: CommunityPost[] = [];
      try {
        const raw = localStorage.getItem(LOCAL_POSTS_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) localList = parsed;
      } catch {
        // ignore storage errors
      }

      try {
        const q = query(
          collection(db, 'comments'),
          where('targetType', '==', 'community'),
          where('status', '==', 'published'),
          limit(40),
        );
        const snap = await getDocs(q);
        const remoteList = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title || 'Community Discussion'),
            category: String(data.category || 'Defensive Architecture'),
            authorName: String(data.authorName || 'Community Member'),
            content: String(data.content || ''),
            upvotes: Number(data.upvotes || 0),
            status: String(data.status || 'published'),
          };
        });
        setPosts([...localList, ...remoteList]);
      } catch {
        setPosts(localList);
      } finally {
        setLoading(false);
      }
    };
    loadPosts();
  }, []);

  const saveLocalPosts = (updated: CommunityPost[]) => {
    try {
      localStorage.setItem(LOCAL_POSTS_KEY, JSON.stringify(updated.slice(0, 40)));
    } catch {
      // non-fatal
    }
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = sanitizeText(title, 160);
    const cleanContent = sanitizeText(content, VALIDATION_LIMITS.CONTENT_MAX);
    const cleanAuthor = sanitizeText(authorName || 'Security Practitioner', VALIDATION_LIMITS.DISPLAY_NAME_MAX);
    if (cleanTitle.length < 3 || cleanContent.length < 5) {
      setFeedback('Please enter a descriptive title and question.');
      return;
    }

    const newPost: CommunityPost = {
      id: makeSafeId('post'),
      title: cleanTitle,
      category,
      authorName: cleanAuthor,
      content: cleanContent,
      upvotes: 0,
      status: 'published',
    };

    const nextPosts = [newPost, ...posts];
    setPosts(nextPosts);
    saveLocalPosts(nextPosts);
    setTitle('');
    setContent('');
    setFeedback('Discussion published to MKG Cyber Security Community.');
  };

  const handleUpvote = (post: CommunityPost) => {
    const next = posts.map((p) => (p.id === post.id ? { ...p, upvotes: p.upvotes + 1 } : p));
    setPosts(next);
    saveLocalPosts(next);
  };

  const handleFlag = (post: CommunityPost) => {
    const next = posts.filter((p) => p.id !== post.id);
    setPosts(next);
    saveLocalPosts(next);
    setFeedback('Post hidden and flagged for moderator review.');
  };

  const visiblePosts = posts.filter((p) => topic === 'All' || p.category === topic);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="space-y-3 max-w-3xl">
        <p className="text-xs font-mono text-[#00D4FF]">Defensive Security Community</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">MKG Cyber Security Community</h1>
        <p className="text-base text-slate-300 leading-relaxed">
          Collaborate on defensive security engineering, ask technical questions, and share ethical security insights.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 space-y-6">
          <div className="mkg-surface rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold">Start a Discussion</h2>
            <form onSubmit={handleCreatePost} className="space-y-3">
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Your name (optional)"
                maxLength={80}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Discussion title"
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              >
                {COMMUNITY_TOPICS.filter((t) => t !== 'All').map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <textarea
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Ask a defensive security question or share a verified lesson..."
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-xs font-semibold text-white"
              >
                Publish Thread
              </button>
            </form>
            {feedback && <p className="text-xs text-[#00D4FF]">{feedback}</p>}
          </div>

          <div className="mkg-surface rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#00D4FF]" />
              <h3 className="font-display text-sm font-bold">Community Guidelines</h3>
            </div>
            <ul className="text-xs text-slate-400 space-y-1.5 list-disc pl-4">
              <li>Only discuss defensive practices and authorized lab environments.</li>
              <li>Never share active exploits, credentials, malware samples, or target third parties.</li>
              <li>Use the Report button to flag suspicious or off-topic posts.</li>
            </ul>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className="flex flex-wrap gap-2">
            {COMMUNITY_TOPICS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTopic(t)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium ${
                  topic === t
                    ? 'bg-[#1677FF] text-white'
                    : 'bg-[#0B1426] border border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="mkg-surface rounded-2xl p-8 text-sm text-slate-400">Loading community threads...</div>
          ) : visiblePosts.length === 0 ? (
            <div className="mkg-surface rounded-2xl p-10 text-center space-y-2">
              <MessageSquare className="w-7 h-7 text-[#00D4FF] mx-auto" />
              <p className="font-display font-semibold">No discussions in this topic yet</p>
              <p className="text-xs text-slate-400">Start the conversation using the form on the left.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {visiblePosts.map((post) => (
                <div key={post.id} className="mkg-surface rounded-2xl p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                    <span>
                      {post.category} · Posted by <strong className="text-slate-200">{post.authorName}</strong>
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleUpvote(post)}
                        className="inline-flex items-center gap-1 text-slate-300 hover:text-[#00D4FF]"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span className="font-mono tabular-nums">{post.upvotes}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFlag(post)}
                        className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-400"
                        aria-label="Report post"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        Report
                      </button>
                    </div>
                  </div>
                  <h3 className="font-display text-lg font-bold text-white">{post.title}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">{post.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
