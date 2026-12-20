import { useEffect, useState, type ReactNode } from 'react';
import { Link, Route, Routes, useParams } from 'react-router-dom';
import { api, titleOf } from '../api';
import type { Entry, Paginated } from '../types';

function useSite() {
  const [site, setSite] = useState({ siteName: 'Folio', tagline: '' });
  useEffect(() => {
    api<Entry>('/v1/delivery/site-settings/site-settings')
      .then((entry) =>
        setSite({
          siteName: String(entry.data.siteName ?? 'Folio'),
          tagline: String(entry.data.tagline ?? ''),
        }),
      )
      .catch(() => undefined);
  }, []);
  return site;
}

function Layout({ children }: { children: ReactNode }) {
  const site = useSite();
  return (
    <>
      <div className="site-shell">
        <header className="masthead">
          <Link className="brand" to="/">
            {site.siteName}
          </Link>
          <nav className="nav">
            <Link to="/">Journal</Link>
            <Link to="/pages/about">About</Link>
            <Link to="/admin">Desk</Link>
          </nav>
        </header>
        {children}
        <footer className="site-footer">
          <span>{site.tagline || 'Published from Folio CMS'}</span>
          <Link to="/admin">Editor login</Link>
        </footer>
      </div>
    </>
  );
}

function HomePage() {
  const [posts, setPosts] = useState<Entry[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    api<Paginated<Entry>>('/v1/delivery/posts?limit=12')
      .then((res) => setPosts(res.items))
      .catch((err: Error) => setError(err.message));
  }, []);
  const [lead, ...rest] = posts;
  return (
    <Layout>
      {error && <p className="error">{error}</p>}
      {lead ? (
        <section className="hero">
          <div>
            <div className="kicker">Latest</div>
            <h1>{titleOf(lead.data, lead.slug)}</h1>
            <p className="lede">
              {String(lead.data.excerpt ?? lead.data.body ?? '').slice(0, 220)}
            </p>
            <Link className="btn" to={`/posts/${lead.slug}`}>
              Read story
            </Link>
          </div>
          <aside className="hero-card">
            <div className="kicker">Issue</div>
            <p>A public journal rendered from the delivery API. Drafts stay on the desk until they are published.</p>
            <Link to={`/posts/${lead.slug}`}>Continue →</Link>
          </aside>
        </section>
      ) : (
        <section className="hero">
          <div>
            <div className="kicker">Journal</div>
            <h1>No published stories yet.</h1>
            <p className="lede">Open the desk, write a post, and publish it.</p>
            <Link className="btn" to="/admin">
              Open desk
            </Link>
          </div>
        </section>
      )}
      <section className="story-list">
        {rest.map((post) => (
          <Link className="story" key={post.id} to={`/posts/${post.slug}`}>
            <span className="meta">
              {post.publishedAt
                ? new Date(post.publishedAt).toLocaleDateString()
                : 'Published'}
            </span>
            <div>
              <h2>{titleOf(post.data, post.slug)}</h2>
              <p className="muted">
                {String(post.data.excerpt ?? post.data.body ?? '').slice(0, 140)}
              </p>
            </div>
            <span className="meta">Read</span>
          </Link>
        ))}
      </section>
    </Layout>
  );
}

function EntryPage({ collection }: { collection: string }) {
  const { slug } = useParams();
  const [entry, setEntry] = useState<Entry | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!slug) return;
    api<Entry>(`/v1/delivery/${collection}/${slug}`)
      .then(setEntry)
      .catch((err: Error) => setError(err.message));
  }, [collection, slug]);
  return (
    <Layout>
      <article className="article">
        {error && <p className="error">{error}</p>}
        {entry && (
          <>
            <div className="kicker">{collection}</div>
            <h1>{titleOf(entry.data, entry.slug)}</h1>
            <p className="meta">
              {entry.publishedAt
                ? new Date(entry.publishedAt).toLocaleString()
                : ''}
            </p>
            <div className="prose">
              {String(entry.data.body ?? '')
                .split('\n')
                .filter(Boolean)
                .map((para) => (
                  <p key={para}>{para}</p>
                ))}
            </div>
          </>
        )}
      </article>
    </Layout>
  );
}

export function PublicApp() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/posts/:slug" element={<EntryPage collection="posts" />} />
      <Route path="/pages/:slug" element={<EntryPage collection="pages" />} />
    </Routes>
  );
}
