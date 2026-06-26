import { useState, useEffect, useRef, useCallback } from 'react';
import PdfFlipViewer from './PdfFlipViewer.jsx';

/* ─── Global CSS ─────────────────────────────────────────────────────────── */
const GLOBAL_CSS = `
:root {
  --saffron: #FF6B1A; --white: #FFFFFF; --green: #0A7B3E;
  --gold: #F2A900; --ink: #1C1A17; --paper: #FFF9F0;
  --muted: #6b6259; --card-border: #EADFCB;
}
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html { scroll-behavior: smooth; }
body { font-family: 'Inter', sans-serif; background: var(--paper); color: var(--ink); line-height: 1.5; }
img { max-width: 100%; display: block; }
a { color: inherit; text-decoration: none; }
button { font-family: 'Inter', sans-serif; cursor: pointer; }

.tricolor-rule { height: 6px; background: linear-gradient(90deg, var(--saffron) 0 33.3%, var(--white) 33.3% 66.6%, var(--green) 66.6% 100%); }
h1,h2,h3,.headline { font-family: 'Oswald', sans-serif; letter-spacing: .2px; }
.te { font-family: 'Noto Sans Telugu', sans-serif; }
.serif { font-family: 'Source Serif 4', serif; }
.container { max-width: 1180px; margin: 0 auto; padding: 0 20px; }

.masthead { background: linear-gradient(180deg, var(--gold), #e09b00); padding: 14px 0; }
.masthead-inner { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.masthead-meta { display: flex; align-items: center; gap: 14px; font-size: 13px; color: #3a2c00; font-weight: 600; flex-wrap: wrap; }
#liveClock { font-variant-numeric: tabular-nums; }

.btn { border: none; border-radius: 4px; padding: 9px 16px; font-weight: 600; font-size: 13px; cursor: pointer; }
.btn-dark { background: var(--ink); color: #fff; }
.btn-dark:hover { background: #000; }
.btn-outline { background: transparent; border: 1.5px solid var(--ink); color: var(--ink); }
.lang-toggle { display: flex; border: 1.5px solid var(--ink); border-radius: 4px; overflow: hidden; }
.lang-toggle button { border: none; background: transparent; padding: 6px 10px; font-weight: 700; font-size: 12px; cursor: pointer; }
.lang-toggle button.active { background: var(--ink); color: #fff; }

.ticker-bar { background: var(--ink); color: #fff; display: flex; align-items: center; overflow: hidden; }
.ticker-label { background: var(--saffron); padding: 7px 14px; font-weight: 700; font-size: 12px; white-space: nowrap; flex-shrink: 0; }
.ticker-track { display: flex; white-space: nowrap; animation: scroll-left 30s linear infinite; padding: 7px 0; }
.ticker-track span { margin-right: 48px; font-size: 13px; }
@keyframes scroll-left { from { transform: translateX(0); } to { transform: translateX(-50%); } }

.page-nav { background: var(--ink); }
.page-nav .container { display: flex; gap: 24px; flex-wrap: wrap; }
.page-nav a { color: #e8e2d8; font-size: 13px; font-weight: 600; padding: 11px 0; display: inline-block; border-bottom: 2px solid transparent; }
.page-nav a:hover, .page-nav a.active { color: #fff; border-bottom-color: var(--saffron); }

.cat-tabs { background: #fff; border-bottom: 1px solid var(--card-border); position: sticky; top: 0; z-index: 20; }
.cat-tabs .container { display: flex; gap: 6px; overflow-x: auto; padding: 10px 20px; scrollbar-width: none; }
.cat-tabs .container::-webkit-scrollbar { display: none; }
.cat-tab { flex-shrink: 0; padding: 7px 14px; border-radius: 20px; font-size: 13px; font-weight: 600; border: 1.5px solid var(--card-border); background: #fff; cursor: pointer; }
.cat-tab.active { background: var(--ink); color: #fff; border-color: var(--ink); }
.search-row { display: flex; gap: 10px; margin: 16px 0; }
.search-row input { flex: 1; padding: 10px 14px; border: 1.5px solid var(--card-border); border-radius: 6px; font-size: 14px; font-family: inherit; outline: none; }
.search-row input:focus { border-color: var(--ink); }

section { padding: 34px 0; }
.section-title { font-size: 26px; font-weight: 700; margin-bottom: 4px; }

.news-layout { display: grid; grid-template-columns: 1.6fr 1fr; gap: 28px; margin-top: 18px; }
@media (max-width: 860px) { .news-layout { grid-template-columns: 1fr; } }
.hero-card { cursor: pointer; }
.hero-card img { width: 100%; height: 340px; object-fit: cover; border-radius: 6px; background: #eee; }
.hero-card .cat-pill { display: inline-block; background: var(--saffron); color: #fff; font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 3px; margin: 14px 0 8px; }
.hero-card h2 { font-size: 28px; line-height: 1.2; }
.hero-card p { margin-top: 10px; color: var(--muted); }

/* PDF badge on cards */
.pdf-badge { display: inline-flex; align-items: center; gap: 4px; background: #1C1A17; color: #F2A900;
  font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 3px; margin-left: 8px; }

.side-list { display: flex; flex-direction: column; gap: 16px; }
.side-card { display: flex; gap: 12px; cursor: pointer; border-bottom: 1px solid var(--card-border); padding-bottom: 16px; }
.side-card img { width: 100px; height: 74px; object-fit: cover; border-radius: 4px; flex-shrink: 0; background: #eee; }
.side-card h3 { font-size: 15px; line-height: 1.3; }
.news-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 18px; margin-top: 24px; }
@media (max-width: 860px) { .news-grid { grid-template-columns: 1fr 1fr; } }
@media (max-width: 560px) { .news-grid { grid-template-columns: 1fr; } }
.news-card { background: #fff; border: 1px solid var(--card-border); border-radius: 6px; overflow: hidden; cursor: pointer; transition: box-shadow .2s; }
.news-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,.1); }
.news-card img { height: 140px; object-fit: cover; width: 100%; background: #eee; }
.news-card .body { padding: 12px; }
.news-card .cat-pill { font-size: 10px; font-weight: 700; color: var(--green); }
.news-card h3 { font-size: 15px; margin-top: 5px; line-height: 1.3; }
.empty-state { padding: 50px 20px; text-align: center; color: var(--muted); border: 1.5px dashed var(--card-border); border-radius: 8px; }
.empty-state b { display: block; color: var(--ink); font-size: 16px; margin-bottom: 6px; }

/* Fallback text modal (articles without PDF) */
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,.6); display: none; align-items: center; justify-content: center; z-index: 100; padding: 20px; }
.modal-overlay.open { display: flex; }
.modal-box { background: #fff; color: var(--ink); max-width: 680px; width: 100%; max-height: 86vh; overflow-y: auto; border-radius: 8px; }
.modal-box img { width: 100%; height: 280px; object-fit: cover; }
.modal-body { padding: 22px; }
.modal-close { position: sticky; top: 10px; float: right; background: rgba(0,0,0,.6); color: #fff; border: none; width: 30px; height: 30px; border-radius: 50%; cursor: pointer; font-size: 16px; margin: 10px; display:flex;align-items:center;justify-content:center; }

.dark-section { background: #1A1814; color: #EFE6D2; }
.dark-section .section-title { color: #F2C94C; }
.panel { background: #23201A; border: 1px solid #3a3528; border-radius: 8px; padding: 24px; }
.founder { display: flex; gap: 20px; flex-wrap: wrap; margin-top: 18px; }
.founder .meta { flex: 1; min-width: 240px; }
.kv { display: grid; grid-template-columns: 140px 1fr; gap: 8px; margin-top: 14px; font-size: 14px; }
.kv div:nth-child(odd) { color: #cbbf9d; font-weight: 600; }

.form-grid { display: grid; gap: 14px; max-width: 560px; margin-top: 18px; }
.form-grid label { font-size: 13px; font-weight: 600; margin-bottom: 5px; display: block; }
.form-grid input, .form-grid textarea, .form-grid select { width: 100%; padding: 10px 12px; border-radius: 6px; border: 1px solid #4a4536; background: #15130F; color: #fff; font-family: inherit; font-size: 14px; outline: none; }
.dark-section .form-grid input::placeholder, .dark-section .form-grid textarea::placeholder { color: #857c64; }
.file-drop { border: 2px dashed #4a4536; border-radius: 8px; padding: 20px; text-align: center; font-size: 13px; color: #cbbf9d; cursor: pointer; }
.file-drop:hover { border-color: #F2C94C; }
.file-preview { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
.file-preview .chip { background: #15130F; padding: 6px 10px; border-radius: 4px; font-size: 12px; }
.form-msg { margin-top: 10px; font-size: 13px; }
.form-msg.ok { color: #7FD896; } .form-msg.err { color: #FF8B7A; }

.cv-grid { display: grid; grid-template-columns: repeat(2,1fr); gap: 18px; margin-top: 20px; }
@media (max-width: 760px) { .cv-grid { grid-template-columns: 1fr; } }
.cv-card { background: #23201A; border: 1px solid #3a3528; border-radius: 8px; padding: 16px; }
.cv-card h3 { font-size: 16px; color: #F2C94C; }
.cv-card .by { font-size: 12px; color: #a89a6f; margin: 4px 0 8px; }
.cv-card p { font-size: 14px; color: #d9cfb6; }
.cv-actions { display: flex; gap: 14px; margin-top: 12px; }
.cv-actions button { background: none; border: none; color: #cbbf9d; cursor: pointer; font-size: 13px; }
.cv-actions button:hover { color: #F2C94C; }
.comment-area { margin-top: 10px; font-size: 13px; }
.comment-row { display: flex; gap: 6px; margin-top: 8px; }
.comment-row input { flex: 1; padding: 7px 10px; border-radius: 5px; border: 1px solid #4a4536; background: #15130F; color: #fff; font-size: 13px; font-family: inherit; outline: none; }

.stat-strip { display: flex; margin-top: 24px; border-radius: 8px; overflow: hidden; flex-wrap: wrap; }
.stat-item { flex: 1; min-width: 120px; background: #2a2720; padding: 20px 18px; text-align: center; border-right: 1px solid #3a3528; }
.stat-item:last-child { border-right: none; }
.stat-num { font-family: 'Oswald', sans-serif; font-size: 36px; font-weight: 700; color: #F2C94C; line-height: 1; }
.stat-label { font-size: 12px; color: #a89a6f; margin-top: 4px; text-transform: uppercase; letter-spacing: .6px; }

.contact-layout { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin-top: 24px; }
@media (max-width: 760px) { .contact-layout { grid-template-columns: 1fr; } }
.contact-info-col { display: flex; flex-direction: column; gap: 14px; }
.contact-card { background: #2a2720; border: 1px solid #3a3528; border-radius: 8px; padding: 18px 20px; display: flex; gap: 16px; align-items: flex-start; }
.contact-card .icon { font-size: 24px; flex-shrink: 0; margin-top: 2px; }
.contact-card .label { font-size: 11px; text-transform: uppercase; letter-spacing: .6px; color: #a89a6f; margin-bottom: 4px; }
.contact-card .value { font-size: 15px; font-weight: 600; color: #EFE6D2; }
.contact-card .value a { color: #F2C94C; }
.open-badge { display: inline-block; padding: 3px 10px; border-radius: 10px; font-size: 11px; font-weight: 700; margin-top: 6px; }
.open-badge.open { background: #1a3d27; color: #7FD896; }
.open-badge.closed { background: #3d1a1a; color: #FF8B7A; }
.wa-btn { display: inline-flex; align-items: center; gap: 6px; margin-top: 10px; background: #25D366; color: #fff; padding: 7px 14px; border-radius: 6px; font-size: 13px; font-weight: 600; }
.wa-btn:hover { background: #1ebe5d; }

footer { background: var(--ink); color: #cbbf9d; padding: 30px 0; font-size: 13px; }
footer .container { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 14px; }
footer a:hover { color: #fff; }
.foot-links { display: flex; gap: 16px; flex-wrap: wrap; }
`;

/* ─── Helpers ──────────────────────────────────────────────────────────── */
function field(item, base, lang) {
  if (lang === 'te' && item[base + '_te']) return item[base + '_te'];
  return item[base + '_en'] || '';
}
function formatHour(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}${m ? ':' + String(m).padStart(2,'0') : ''} ${h >= 12 ? 'PM' : 'AM'}`;
}
function getLikerToken() {
  let t = localStorage.getItem('gin_liker_token');
  if (!t) { t = 'tok_' + Math.random().toString(36).slice(2); localStorage.setItem('gin_liker_token', t); }
  return t;
}
function isOfficeOpen(open, close) {
  const now = new Date();
  if (now.getDay() === 0) return false;
  const [oh,om] = open.split(':').map(Number);
  const [ch,cm] = close.split(':').map(Number);
  const m = now.getHours()*60+now.getMinutes();
  return m >= oh*60+om && m < ch*60+cm;
}

/* ─── Clock ─────────────────────────────────────────────────────────────── */
function Clock() {
  const [t, setT] = useState('');
  useEffect(() => {
    const fmt = () => {
      const n = new Date();
      setT(n.toLocaleDateString('en-IN',{weekday:'short',day:'2-digit',month:'short',year:'numeric'}) +
        ' · ' + n.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}));
    };
    fmt(); const id = setInterval(fmt, 30000); return () => clearInterval(id);
  }, []);
  return <span id="liveClock">{t}</span>;
}

/* ─── Ticker ─────────────────────────────────────────────────────────────── */
function Ticker({ articles, lang }) {
  const breaking = articles.filter(a => a.breaking);
  const list = (breaking.length ? breaking : articles).slice(0, 8);
  if (!list.length) return (
    <div className="ticker-bar">
      <div className="ticker-label">BREAKING</div>
      <div className="ticker-track"><span>No breaking updates right now.</span></div>
    </div>
  );
  const items = list.map((a,i) => <span key={i}>{field(a,'title',lang)}</span>);
  return (
    <div className="ticker-bar">
      <div className="ticker-label">BREAKING</div>
      <div className="ticker-track">{items}{items}</div>
    </div>
  );
}

/* ─── Fallback text modal (no PDF) ────────────────────────────────────────── */
function TextModal({ article, categories, lang, onClose }) {
  const catName = id => {
    const c = categories.find(c => c.id === id);
    return c ? (lang === 'te' ? c.name_te : c.name_en) : id;
  };
  if (!article) return null;
  return (
    <div className="modal-overlay open" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <button className="modal-close" onClick={onClose}>✕</button>
        {article.imageUrl && <img src={article.imageUrl} alt="" />}
        <div className="modal-body">
          <span style={{color:'var(--green)',fontWeight:700,fontSize:12}}>{catName(article.category)}</span>
          <h2 style={{marginTop:8}}>{field(article,'title',lang)}</h2>
          <p style={{fontSize:13,color:'var(--muted)',marginTop:6}}>
            {article.author} · {new Date(article.publishedAt).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})} · {article.views} views
          </p>
          <p className="serif" style={{marginTop:16,fontSize:16}}>
            {field(article,'body',lang) || field(article,'summary',lang)}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ─── News section ───────────────────────────────────────────────────────── */
function NewsSection({ categories, lang }) {
  const [articles, setArticles]         = useState([]);
  const [activeCategory, setActiveCategory] = useState('');
  const [search, setSearch]             = useState('');
  const [loading, setLoading]           = useState(true);
  const [flipArticle, setFlipArticle]   = useState(null); // PDF flip
  const [textArticle, setTextArticle]   = useState(null); // text modal

  const catName = id => {
    const c = categories.find(c => c.id === id);
    return c ? (lang === 'te' ? c.name_te : c.name_en) : id;
  };

  const loadNews = useCallback(async (cat = activeCategory, q = search) => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (cat) p.set('category', cat);
      if (q)   p.set('search', q);
      const res = await fetch(`/api/news?${p}`);
      setArticles(await res.json());
    } catch { setArticles([]); } finally { setLoading(false); }
  }, [activeCategory, search]);

  useEffect(() => { loadNews(activeCategory, search); }, [activeCategory]);

  const openArticle = async (id) => {
    try {
      const res = await fetch(`/api/news/${id}`);
      if (!res.ok) return;
      const a = await res.json();
      // If article has a PDF, open the newspaper flip viewer
      if (a.pdfUrl) {
        setFlipArticle(a);
      } else {
        setTextArticle(a);
      }
    } catch {}
  };

  const featured   = articles.find(a => a.featured) || articles[0];
  const rest       = articles.filter(a => featured && a.id !== featured.id);
  const sideItems  = rest.slice(0, 4);
  const gridItems  = rest.slice(4, 10);

  const PdfBadge = () => (
    <span className="pdf-badge">📄 Read</span>
  );

  return (
    <>
      <section id="home">
        <div className="cat-tabs">
          <div className="container">
            <button className={`cat-tab${activeCategory==='' ? ' active':''}`} onClick={() => setActiveCategory('')}>All</button>
            {categories.map(c => (
              <button key={c.id} className={`cat-tab${activeCategory===c.id?' active':''}`}
                onClick={() => setActiveCategory(c.id)}>
                {lang === 'te' ? c.name_te : c.name_en}
              </button>
            ))}
          </div>
        </div>

        <div className="container">
          <div className="search-row">
            <input type="text" placeholder="Search news…" value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && loadNews(activeCategory, search)} />
            <button className="btn btn-outline" onClick={() => loadNews(activeCategory, search)}>Search</button>
          </div>

          <div id="newsArea">
            {loading ? (
              <div className="empty-state"><b>Loading…</b></div>
            ) : !articles.length ? (
              <div className="empty-state">
                <b>No articles yet</b>Check back soon.
              </div>
            ) : (
              <>
                <div className="news-layout">
                  <div className="hero-card" onClick={() => openArticle(featured.id)}>
                    {featured.imageUrl
                      ? <img src={featured.imageUrl} alt="" />
                      : featured.pdfUrl && (
                        <div style={{height:340,background:'#1C1A17',borderRadius:6,display:'flex',alignItems:'center',justifyContent:'center'}}>
                          <span style={{fontSize:48}}>📰</span>
                        </div>
                      )}
                    <span className="cat-pill">{catName(featured.category)}</span>
                    <h2>{field(featured,'title',lang)} {featured.pdfUrl && <PdfBadge />}</h2>
                    <p>{field(featured,'summary',lang)}</p>
                  </div>
                  <div className="side-list">
                    {sideItems.map(a => (
                      <div key={a.id} className="side-card" onClick={() => openArticle(a.id)}>
                        {a.imageUrl
                          ? <img src={a.imageUrl} alt="" />
                          : <div style={{width:100,height:74,background:a.pdfUrl?'#1C1A17':'#eee',borderRadius:4,flexShrink:0,display:'flex',alignItems:'center',justifyContent:'center'}}>
                              {a.pdfUrl && <span>📰</span>}
                            </div>}
                        <div>
                          <h3>{field(a,'title',lang)}</h3>
                          {a.pdfUrl && <span style={{fontSize:11,color:'var(--green)',fontWeight:700}}>📄 PDF article</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                {gridItems.length > 0 && (
                  <div className="news-grid">
                    {gridItems.map(a => (
                      <div key={a.id} className="news-card" onClick={() => openArticle(a.id)}>
                        {a.imageUrl
                          ? <img src={a.imageUrl} alt="" />
                          : <div style={{height:140,background:a.pdfUrl?'#1C1A17':'#eee',display:'flex',alignItems:'center',justifyContent:'center'}}>
                              {a.pdfUrl && <span style={{fontSize:32}}>📰</span>}
                            </div>}
                        <div className="body">
                          <span className="cat-pill">{catName(a.category)}</span>
                          <h3>{field(a,'title',lang)}</h3>
                          {a.pdfUrl && <span style={{fontSize:11,color:'#F2A900',fontWeight:700}}>📄 Full article PDF</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {/* PDF newspaper flip viewer */}
      {flipArticle && (
        <PdfFlipViewer
          pdfUrl={flipArticle.pdfUrl}
          title={field(flipArticle, 'title', lang)}
          onClose={() => setFlipArticle(null)}
        />
      )}

      {/* Fallback text modal */}
      {textArticle && (
        <TextModal
          article={textArticle}
          categories={categories}
          lang={lang}
          onClose={() => setTextArticle(null)}
        />
      )}
    </>
  );
}

/* ─── Community section ──────────────────────────────────────────────────── */
function CommunitySection({ categories }) {
  const [posts, setPosts]         = useState([]);
  const [openComments, setOpenComments] = useState({});
  const [commentInputs, setCommentInputs] = useState({});
  const [form, setForm]           = useState({title:'',name:'',email:'',category:'',message:''});
  const [files, setFiles]         = useState([]);
  const [formMsg, setFormMsg]     = useState({text:'',type:''});
  const fileRef                   = useRef(null);

  const loadPosts = async () => {
    try { const r = await fetch('/api/community'); setPosts(await r.json()); }
    catch { setPosts([]); }
  };
  useEffect(() => { loadPosts(); }, []);

  const likePost = async id => {
    await fetch(`/api/community/${id}/like`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({likerToken:getLikerToken()})});
    loadPosts();
  };
  const postComment = async id => {
    const text = commentInputs[id]?.trim(); if (!text) return;
    await fetch(`/api/community/${id}/comment`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Reader',text})});
    setCommentInputs(p=>({...p,[id]:''})); loadPosts();
  };
  const handleSubmit = async e => {
    e.preventDefault(); setFormMsg({text:'',type:''});
    if (!form.title.trim()) { setFormMsg({text:'Title is required.',type:'err'}); return; }
    const fd = new FormData();
    Object.entries(form).forEach(([k,v]) => fd.append(k,v));
    files.forEach(f => fd.append('files',f));
    try {
      const res = await fetch('/api/community',{method:'POST',body:fd});
      const data = await res.json();
      if (!res.ok) { setFormMsg({text:data.error||'Something went wrong.',type:'err'}); return; }
      setFormMsg({text:data.notice,type:'ok'}); setForm({title:'',name:'',email:'',category:'',message:''}); setFiles([]);
    } catch { setFormMsg({text:'Network error.',type:'err'}); }
  };

  return (
    <section id="community" className="dark-section">
      <div className="container">
        <h2 className="section-title">Community Voices</h2>
        <div className="tricolor-rule" style={{width:64,marginTop:6}} />
        <p style={{marginTop:14,color:'#cbbf9d',maxWidth:620}}>Share your story with Green India News. No login needed — every submission is reviewed before it goes live.</p>
        <div className="cv-grid">
          {posts.length === 0
            ? <div className="empty-state" style={{borderColor:'#3a3528',color:'#cbbf9d'}}><b>No stories yet</b>Be the first to share yours below.</div>
            : posts.map(p => (
              <div key={p.id} className="cv-card">
                <h3>{p.title}</h3>
                <div className="by">By {p.name||'Anonymous'} · {new Date(p.submittedAt).toLocaleDateString('en-IN')}</div>
                <p>{(p.message||'').slice(0,180)}</p>
                <div className="cv-actions">
                  <button onClick={() => likePost(p.id)}>👍 Like ({p.likes})</button>
                  <button onClick={() => setOpenComments(prev=>({...prev,[p.id]:!prev[p.id]}))}>💬 Comments ({p.comments.length})</button>
                </div>
                {openComments[p.id] && (
                  <div className="comment-area">
                    {p.comments.length === 0
                      ? <div style={{color:'#a89a6f'}}>No comments yet.</div>
                      : p.comments.map((c,i) => <div key={i} style={{marginBottom:6}}><strong>{c.name}:</strong> {c.text}</div>)}
                    <div className="comment-row">
                      <input type="text" placeholder="Add a comment"
                        value={commentInputs[p.id]||''} onChange={e=>setCommentInputs(prev=>({...prev,[p.id]:e.target.value}))}
                        onKeyDown={e=>e.key==='Enter'&&postComment(p.id)} />
                      <button className="btn btn-outline" style={{borderColor:'#4a4536',color:'#cbbf9d'}} onClick={()=>postComment(p.id)}>Post</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
        </div>
        <div className="panel" style={{marginTop:34,maxWidth:620}}>
          <h3 style={{color:'#F2C94C',fontSize:18}}>Share Your Story</h3>
          <form className="form-grid" onSubmit={handleSubmit}>
            <div><label>Title *</label><input type="text" required placeholder="What happened?" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} /></div>
            <div><label>Your Name</label><input type="text" placeholder="Optional" value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} /></div>
            <div><label>Email</label><input type="email" placeholder="Optional" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} /></div>
            <div>
              <label>Category</label>
              <select value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))}>
                <option value="">Select…</option>
                {categories.map(c=><option key={c.id} value={c.id}>{c.name_en}</option>)}
              </select>
            </div>
            <div><label>Your Story</label><textarea rows={4} placeholder="Tell us more (optional)" value={form.message} onChange={e=>setForm(f=>({...f,message:e.target.value}))} /></div>
            <div>
              <label>Attachments</label>
              <div className="file-drop" onClick={()=>fileRef.current?.click()}>
                Click to choose images, video, or a PDF — JPG, PNG, WEBP, MP4, MOV, WEBM, PDF (max 25MB each, up to 10 files)
              </div>
              <input ref={fileRef} type="file" multiple accept=".jpg,.jpeg,.png,.webp,.mp4,.mov,.webm,.pdf" style={{display:'none'}} onChange={e=>setFiles(Array.from(e.target.files))} />
              {files.length>0 && <div className="file-preview">{files.map((f,i)=><span key={i} className="chip">{f.name}</span>)}</div>}
            </div>
            <button type="submit" className="btn btn-dark" style={{width:'fit-content'}}>Submit for Review</button>
            {formMsg.text && <div className={`form-msg ${formMsg.type}`}>{formMsg.text}</div>}
          </form>
        </div>
      </div>
    </section>
  );
}

/* ─── About section ──────────────────────────────────────────────────────── */
function AboutSection({ siteInfo }) {
  const years = siteInfo ? new Date().getFullYear() - (siteInfo.founded||2018) : '7+';
  const phone = siteInfo?.phone || '9290933333';
  const rni = siteInfo?.rniNumber || 'APTEL/2018/75940';
  const founderName = siteInfo?.founderName || 'V. Gautham Prakash Rao';
  const aboutText = siteInfo?.aboutText || 'Green India Telugu Monthly covers exclusive news, sports, cultural and community stories for Telugu readers across Andhra Pradesh, Telangana, and the diaspora.';
  const founderBio = siteInfo?.founderBio || '';
  return (
    <section id="about" className="dark-section">
      <div className="container">
        <h2 className="section-title">About Us</h2>
        <div className="tricolor-rule" style={{width:64,marginTop:6}} />
        <div className="stat-strip">
          <div className="stat-item"><div className="stat-num">{years}</div><div className="stat-label">Years Publishing</div></div>
          <div className="stat-item"><div className="stat-num">8</div><div className="stat-label">Coverage Areas</div></div>
          <div className="stat-item"><div className="stat-num">Monthly</div><div className="stat-label">Frequency</div></div>
          <div className="stat-item"><div className="stat-num" style={{fontSize:18}}>{rni.includes('/') ? <>{rni.slice(0, rni.indexOf('/')+1)}<br/>{rni.slice(rni.indexOf('/')+1)}</> : rni}</div><div className="stat-label">RNI Number</div></div>
        </div>
        <div className="panel founder" style={{marginTop:20}}>
          <div className="meta">
            <p style={{color:'#d9cfb6'}}>{aboutText}</p>
            <div className="kv" style={{marginTop:16}}>
              <div>Publication</div><div>Green India Telugu Monthly</div>
              <div>Language</div><div>Telugu</div>
              <div>Frequency</div><div>Monthly</div>
              <div>RNI Number</div><div>{rni}</div>
              <div>Founder</div><div>{founderName}</div>
              <div>Contact</div><div><a href={`tel:${phone}`} style={{color:'#F2C94C'}}>{phone}</a></div>
            </div>
            {founderBio && <p style={{marginTop:16,color:'#d9cfb6'}}>{founderBio}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Contact section ────────────────────────────────────────────────────── */
function ContactSection({ siteInfo }) {
  const phone = siteInfo?.phone||'9290933333', wa = siteInfo?.whatsapp||'919290933333';
  const email = siteInfo?.email||'greenindia2018@gmail.com', addr = siteInfo?.address_en||'Hyderabad, Telangana, India';
  const open = siteInfo?.officeHoursOpen||'09:00', close = siteInfo?.officeHoursClose||'18:00';
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => { const c=()=>setIsOpen(isOfficeOpen(open,close)); c(); const id=setInterval(c,60000); return ()=>clearInterval(id); },[open,close]);
  const [form, setForm] = useState({name:'',email:'',subject:'',message:''});
  const [formMsg, setFormMsg] = useState({text:'',type:''});
  const handleSubmit = async e => {
    e.preventDefault(); setFormMsg({text:'',type:''});
    try {
      const res = await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(form)});
      const data = await res.json();
      if (!res.ok) { setFormMsg({text:data.error,type:'err'}); return; }
      setFormMsg({text:data.notice,type:'ok'}); setForm({name:'',email:'',subject:'',message:''});
    } catch { setFormMsg({text:'Network error.',type:'err'}); }
  };
  return (
    <section id="contact" className="dark-section">
      <div className="container">
        <h2 className="section-title">Contact Us</h2>
        <div className="tricolor-rule" style={{width:64,marginTop:6}} />
        <div className="contact-layout">
          <div className="contact-info-col">
            <div className="contact-card">
              <div className="icon">📞</div>
              <div>
                <div className="label">Phone</div>
                <div className="value"><a href={`tel:${phone}`}>{phone}</a></div>
                <a className="wa-btn" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                  WhatsApp
                </a>
                <div className={`open-badge ${isOpen?'open':'closed'}`}>{isOpen?'● Open now':'● Closed now'}</div>
              </div>
            </div>
            <div className="contact-card"><div className="icon">✉️</div><div><div className="label">Email</div><div className="value"><a href={`mailto:${email}`}>{email}</a></div></div></div>
            <div className="contact-card"><div className="icon">📍</div><div><div className="label">Address</div><div className="value">{addr}</div></div></div>
            <div className="contact-card"><div className="icon">🕐</div><div><div className="label">Office Hours</div><div className="value">Mon–Sat, {formatHour(open)} – {formatHour(close)} IST</div></div></div>
          </div>
          <div>
            <form className="form-grid" onSubmit={handleSubmit}>
              <div><label>Name *</label><input type="text" required value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} /></div>
              <div><label>Email *</label><input type="email" required value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} /></div>
              <div><label>Subject</label><input type="text" value={form.subject} onChange={e=>setForm(f=>({...f,subject:e.target.value}))} /></div>
              <div><label>Message *</label><textarea rows={4} required value={form.message} onChange={e=>setForm(f=>({...f,message:e.target.value}))} /></div>
              <button type="submit" className="btn btn-dark" style={{width:'fit-content'}}>Send Message</button>
              {formMsg.text && <div className={`form-msg ${formMsg.type}`}>{formMsg.text}</div>}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Terms section ──────────────────────────────────────────────────────── */
function TermsSection({ siteInfo }) {
  const phone = siteInfo?.phone||'9290933333';
  return (
    <section id="terms" className="dark-section">
      <div className="container">
        <h2 className="section-title">Terms &amp; Conditions</h2>
        <div className="tricolor-rule" style={{width:64,marginTop:6}} />
        <div className="panel" style={{marginTop:18,color:'#d9cfb6',fontSize:14,lineHeight:1.7}}>
          <p><strong>1. Content.</strong> All articles published by Green India Telugu Monthly (RNI APTEL/2018/75940) are for general informational purposes.</p>
          <p style={{marginTop:12}}><strong>2. Community Voices submissions.</strong> By submitting, you confirm you own the rights and grant Green India News permission to publish after review.</p>
          <p style={{marginTop:12}}><strong>3. Moderation.</strong> Submissions may be declined at our discretion.</p>
          <p style={{marginTop:12}}><strong>4. Use of the site.</strong> You agree not to misuse this site or attempt unauthorized access to admin functions.</p>
          <p style={{marginTop:12}}><strong>5. Contact.</strong> Questions can be sent through our Contact page or by calling <a href={`tel:${phone}`} style={{color:'#F2C94C'}}>{phone}</a>.</p>
        </div>
      </div>
    </section>
  );
}

/* ─── TickerWrapper (independent fetch) ──────────────────────────────────── */
function TickerWrapper({ lang }) {
  const [articles, setArticles] = useState([]);
  useEffect(() => { fetch('/api/news').then(r=>r.json()).then(setArticles).catch(()=>{}); }, []);
  return <Ticker articles={articles} lang={lang} />;
}

/* ─── Root App ───────────────────────────────────────────────────────────── */
export default function App() {
  const [lang, setLang]           = useState('en');
  const [categories, setCategories] = useState([]);
  const [siteInfo, setSiteInfo]   = useState(null);
  const [activeNav, setActiveNav] = useState('home');

  useEffect(() => {
    const el = document.createElement('style');
    el.textContent = GLOBAL_CSS;
    document.head.appendChild(el);
    return () => document.head.removeChild(el);
  }, []);

  useEffect(() => {
    fetch('/api/categories').then(r=>r.json()).then(setCategories).catch(()=>{});
    fetch('/api/site-info').then(r=>r.json()).then(setSiteInfo).catch(()=>{});
  }, []);

  useEffect(() => {
    const ids = ['home','community','about','contact','terms'];
    const obs = new IntersectionObserver(
      entries => entries.forEach(e => { if (e.isIntersecting) setActiveNav(e.target.id); }),
      { rootMargin: '-40% 0px -55% 0px' }
    );
    ids.forEach(id => { const el = document.getElementById(id); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, []);

  const phone = siteInfo?.phone||'9290933333';
  const email = siteInfo?.email||'greenindia2018@gmail.com';

  return (
    <>
      <header className="masthead">
        <div className="container masthead-inner">
          <a href="#home"><img src="/logo.jpg" alt="Green India Telugu Monthly" style={{height:80,width:'auto',objectFit:'contain'}} /></a>
          <div className="masthead-meta">
            <Clock />
            <div className="lang-toggle">
              <button className={lang==='en'?'active':''} onClick={()=>setLang('en')}>EN</button>
              <button className={lang==='te'?'active':''} onClick={()=>setLang('te')}>తె</button>
            </div>
          </div>
        </div>
      </header>
      <div className="tricolor-rule" />
      <TickerWrapper lang={lang} />
      <nav className="page-nav">
        <div className="container">
          {[['home','Home'],['community','Community Voices'],['about','About'],['contact','Contact'],['terms','Terms']].map(([id,label])=>(
            <a key={id} href={`#${id}`} className={activeNav===id?'active':''}>{label}</a>
          ))}
        </div>
      </nav>
      <NewsSection categories={categories} lang={lang} />
      <CommunitySection categories={categories} />
      <AboutSection siteInfo={siteInfo} />
      <ContactSection siteInfo={siteInfo} />
      <TermsSection siteInfo={siteInfo} />
      <footer>
        <div className="container">
          <div>Green India Telugu Monthly · RNI APTEL/2018/75940 · © {new Date().getFullYear()} · <a href={`tel:${phone}`} style={{color:'#F2C94C'}}>📞 {phone}</a> · <a href={`mailto:${email}`} style={{color:'#F2C94C'}}>✉️ Email</a></div>
          <div className="foot-links"><a href="#about">About</a><a href="#contact">Contact</a><a href="#terms">Terms</a><a href="#community">Community Voices</a></div>
        </div>
      </footer>
    </>
  );
}
