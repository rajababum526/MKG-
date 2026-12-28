import React, { useState, useEffect } from 'react';
import { Bookmark, Share2, Search, ArrowLeft, MessageSquare } from 'lucide-react';
import { collection, query, where, limit, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { BLOG_CATEGORIES, INITIAL_ARTICLES, ArticleItem } from '../data/catalog';
import { makeSafeId, sanitizeText, VALIDATION_LIMITS } from '../lib/validation';
import { useSiteContent } from '../context/SiteContentContext';

interface NewsResearchPageProps {
  mode: 'news' | 'research';
}

const BOOKMARKS_KEY = 'mkg_bookmarks';
const COMMENTS_KEY = 'mkg_article_comments';

export const NewsResearchPage: React.FC<NewsResearchPageProps> = ({ mode }) => {
  const { content } = useSiteContent();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [remoteArticles, setRemoteArticles] = useState<ArticleItem[]>([]);
  const [activeArticle, setActiveArticle] = useState<ArticleItem | null>(null);
  const [bookmarkedIds, setBookmarkedIds] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(BOOKMARKS_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [comments, setComments] = useState<Array<{ id: string; authorName: string; content: string }>>([]);
  const [authorNameInput, setAuthorNameInput] = useState('');
  const [commentText, setCommentText] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  useEffect(() => {
    const loadFirestoreArticles = async () => {
      try {
        const snap = await getDocs(
          query(collection(db, 'articles'), where('published', '==', true), limit(25)),
        );
        if (!snap.empty) {
          const remote: ArticleItem[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              slug: String(data.slug || d.id),
              title: String(data.title),
              category: (data.category as ArticleItem['category']) || 'Cybersecurity News',
              authorName: String(data.authorName || 'Megha Kumari Gupta'),
              publishedDate: 'Published',
              readingTime: String(data.readingTime || '5 min read'),
              featured: Boolean(data.featured),
              isResearchReport: data.category === 'Vulnerability Research' || data.category === 'AI Security',
              summary: String(data.summary || ''),
              content: String(data.content || ''),
            };
          });
          setRemoteArticles(remote);
        }
      } catch {
        // Use initial catalog seamlessly
      }
    };
    loadFirestoreArticles();
  }, []);

  const customMapped: ArticleItem[] = content.customArticles.map((art) => ({
    id: art.id,
    slug: art.slug,
    title: art.title,
    category: (art.category as ArticleItem['category']) || 'Cybersecurity News',
    authorName: art.authorName || 'Megha Kumari Gupta',
    publishedDate: art.publishedDate || 'Published',
    readingTime: art.readingTime || '5 min read',
    featured: Boolean(art.featured),
    isResearchReport: Boolean(art.isResearchReport),
    summary: art.summary || '',
    content: art.content || '',
  }));

  const articles = [...customMapped, ...remoteArticles, ...INITIAL_ARTICLES];

  useEffect(() => {
    if (!activeArticle) return;
    const loadComments = async () => {
      let localList: Array<{ id: string; authorName: string; content: string }> = [];
      try {
        const raw = localStorage.getItem(COMMENTS_KEY);
        const map = raw ? JSON.parse(raw) : {};
        if (Array.isArray(map[activeArticle.id])) {
          localList = map[activeArticle.id];
        }
      } catch {
        // ignore storage errors
      }

      try {
        const snap = await getDocs(
          query(
            collection(db, 'comments'),
            where('targetType', '==', 'article'),
            where('targetId', '==', activeArticle.id),
            where('status', '==', 'published'),
            limit(30),
          ),
        );
        const remoteList = snap.docs.map((d) => ({
          id: d.id,
          authorName: String(d.data().authorName || 'Reader'),
          content: String(d.data().content || ''),
        }));
        setComments([...localList, ...remoteList]);
      } catch {
        setComments(localList);
      }
    };
    loadComments();
  }, [activeArticle]);

  const toggleBookmark = (article: ArticleItem) => {
    const next = { ...bookmarkedIds, [article.id]: !bookmarkedIds[article.id] };
    setBookmarkedIds(next);
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      setFeedbackMsg(next[article.id] ? 'Saved to browser bookmarks.' : 'Removed from bookmarks.');
    } catch {
      setFeedbackMsg('Bookmark updated.');
    }
  };

  const submitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeArticle) return;
    const clean = sanitizeText(commentText, VALIDATION_LIMITS.CONTENT_MAX);
    if (clean.length < 3) return;
    const authorName = sanitizeText(authorNameInput || 'Security Reader', VALIDATION_LIMITS.DISPLAY_NAME_MAX);
    const entry = { id: makeSafeId('cmt'), authorName, content: clean };

    try {
      const raw = localStorage.getItem(COMMENTS_KEY);
      const map = raw ? JSON.parse(raw) : {};
      const existing = Array.isArray(map[activeArticle.id]) ? map[activeArticle.id] : [];
      map[activeArticle.id] = [entry, ...existing].slice(0, 30);
      localStorage.setItem(COMMENTS_KEY, JSON.stringify(map));
    } catch {
      // non-fatal
    }
    setComments((prev) => [entry, ...prev]);
    setCommentText('');
    setFeedbackMsg('Comment added to briefing.');
  };

  const baseList =
    mode === 'research' ? articles.filter((a) => a.isResearchReport) : articles;

  const filtered = baseList.filter((a) => {
    const matchCat = category === 'All' || a.category === category;
    const matchSearch =
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.summary.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  if (activeArticle) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <button
          type="button"
          onClick={() => {
            setActiveArticle(null);
            setFeedbackMsg('');
          }}
          className="inline-flex items-center gap-2 text-sm text-[#00D4FF] hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {mode === 'research' ? 'Research & Reports' : 'Security News'}
        </button>

        <article className="mkg-surface rounded-2xl p-8 space-y-6">
          <div className="space-y-3">
            <p className="text-xs text-slate-400">
              {activeArticle.category} · {activeArticle.publishedDate} · {activeArticle.readingTime}
            </p>
            <h1 className="font-display text-3xl font-bold leading-tight">{activeArticle.title}</h1>
            <p className="text-sm text-[#00D4FF]">By {activeArticle.authorName}</p>
          </div>

          <div className="flex flex-wrap gap-3 pb-4 border-b border-white/10">
            <button
              type="button"
              onClick={() => toggleBookmark(activeArticle)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-white/15 text-xs font-semibold text-white hover:border-[#00D4FF]/60"
            >
              <Bookmark className="w-3.5 h-3.5 text-[#00D4FF]" />
              {bookmarkedIds[activeArticle.id] ? 'Bookmarked' : 'Bookmark'}
            </button>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(window.location.href);
                setFeedbackMsg('Link copied to clipboard.');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-white/15 text-xs font-semibold text-white hover:border-[#00D4FF]/60"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share
            </button>
          </div>

          <div className="space-y-4 text-base text-slate-200 leading-relaxed whitespace-pre-line">
            {activeArticle.content}
          </div>
          {feedbackMsg && <p className="text-xs text-[#00D4FF]">{feedbackMsg}</p>}
        </article>

        {/* Comments */}
        <section className="mkg-surface rounded-2xl p-8 space-y-6">
          <h2 className="font-display text-xl font-bold flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-[#00D4FF]" />
            Reader Discussion ({comments.length})
          </h2>
          <form onSubmit={submitComment} className="space-y-3">
            <input
              type="text"
              value={authorNameInput}
              onChange={(e) => setAuthorNameInput(e.target.value)}
              placeholder="Your name (optional)"
              maxLength={80}
              className="w-full sm:w-72 px-4 py-2.5 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white"
            />
            <textarea
              rows={3}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Share a defensive insight or question..."
              required
              minLength={3}
              className="w-full px-4 py-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#1677FF] text-xs font-semibold text-white"
            >
              Post Comment
            </button>
          </form>
          <div className="space-y-3">
            {comments.map((c) => (
              <div key={c.id} className="p-4 rounded-xl bg-[#070B14] border border-white/10 space-y-1">
                <p className="text-xs font-semibold text-[#00D4FF]">{c.authorName}</p>
                <p className="text-sm text-slate-300">{c.content}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="space-y-3 max-w-3xl">
        <p className="text-xs font-mono text-[#00D4FF]">Megha Kumari Gupta Cyber Security Publications</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
          {mode === 'research' ? 'Research & Reports' : 'Cybersecurity News & Blog'}
        </h1>
        <p className="text-base text-slate-300 leading-relaxed">
          {mode === 'research'
            ? 'In-depth defensive architecture briefs, vulnerability analyses, and Nepal digital resilience reports.'
            : 'Timely updates covering regional security advisories, AI security, digital privacy, and defensive tutorials.'}
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search articles and reports..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#0B1426] border border-white/15 text-sm text-white"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {BLOG_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs transition-colors ${
                category === cat
                  ? 'bg-[#1677FF] text-white'
                  : 'bg-[#0B1426] border border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((article) => (
          <div
            key={article.id}
            className="mkg-surface rounded-2xl p-6 flex flex-col justify-between space-y-4 hover:border-[#1677FF]/60 transition-colors"
          >
            <div className="space-y-2.5">
              <p className="text-xs text-slate-400">
                {article.category} · {article.publishedDate} · {article.readingTime}
              </p>
              <h2 className="font-display text-lg font-bold text-white leading-snug">{article.title}</h2>
              <p className="text-sm text-slate-300 leading-relaxed line-clamp-3">{article.summary}</p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-white/10">
              <span className="text-xs text-slate-400">{article.authorName}</span>
              <button
                type="button"
                onClick={() => setActiveArticle(article)}
                className="text-xs font-semibold text-[#00D4FF] hover:text-white"
              >
                Read Full Briefing
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
