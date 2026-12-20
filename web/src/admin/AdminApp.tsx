import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useParams,
} from 'react-router-dom';
import { api, clearSession, getAccessToken, setSession, titleOf } from '../api';
import type {
  Collection,
  Entry,
  MediaItem,
  Paginated,
  Revision,
  User,
} from '../types';

function LoginPage({ onLogin }: { onLogin: (user: User) => void }) {
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('admin12345');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api<{
        accessToken: string;
        refreshToken: string;
        user: User;
      }>('/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setSession(res.accessToken, res.refreshToken);
      onLogin(res.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={submit}>
        <div className="kicker">Folio desk</div>
        <h1>Sign in</h1>
        <p className="muted">Editors, authors, and admins use the same door.</p>
        <div className="field">
          <label>Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={busy}>
          {busy ? 'Signing in…' : 'Enter'}
        </button>
      </form>
    </div>
  );
}

function Shell({
  user,
  onLogout,
  children,
}: {
  user: User;
  onLogout: () => void;
  children: ReactNode;
}) {
  const location = useLocation();
  const links = [
    ['/admin', 'Overview'],
    ['/admin/collections/posts', 'Posts'],
    ['/admin/collections/pages', 'Pages'],
    ['/admin/collections/categories', 'Categories'],
    ['/admin/media', 'Media'],
    ['/admin/users', 'Users'],
    ['/admin/settings', 'Settings'],
    ['/admin/audit', 'Audit'],
  ];
  return (
    <div className="admin">
      <aside className="sidebar">
        <Link className="brand" to="/admin">
          Folio
        </Link>
        <nav className="side-nav">
          {links.map(([href, label]) => (
            <Link
              key={href}
              to={href}
              className={location.pathname === href ? 'active' : ''}
            >
              {label}
            </Link>
          ))}
          <Link to="/">View site</Link>
          <button onClick={onLogout}>Sign out</button>
        </nav>
        <div className="meta">
          {user.email}
          <br />
          {user.role}
        </div>
      </aside>
      <main className="workspace">{children}</main>
    </div>
  );
}

function Overview() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [posts, setPosts] = useState(0);
  useEffect(() => {
    api<Collection[]>('/v1/collections', {}, true).then(setCollections);
    api<Paginated<Entry>>('/v1/collections/posts/entries?limit=1', {}, true).then(
      (res) => setPosts(res.meta.total),
    );
  }, []);
  return (
    <>
      <h1 className="admin-title">Overview</h1>
      <div className="cards">
        <div className="stat">
          <span className="label">Collections</span>
          <b>{collections.length}</b>
        </div>
        <div className="stat">
          <span className="label">Posts</span>
          <b>{posts}</b>
        </div>
      </div>
    </>
  );
}

function CollectionPage({ slug }: { slug: string }) {
  const [collection, setCollection] = useState<Collection | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [error, setError] = useState('');

  async function load() {
    const [col, list] = await Promise.all([
      api<Collection>(`/v1/collections/${slug}`, {}, true),
      api<Paginated<Entry>>(
        `/v1/collections/${slug}/entries?limit=50`,
        {},
        true,
      ),
    ]);
    setCollection(col);
    setEntries(list.items);
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
  }, [slug]);

  return (
    <>
      <div className="toolbar">
        <div>
          <div className="kicker">{collection?.kind}</div>
          <h1 className="admin-title">{collection?.name ?? slug}</h1>
        </div>
        <Link className="btn" to={`/admin/collections/${slug}/new`}>
          New entry
        </Link>
      </div>
      {error && <p className="error">{error}</p>}
      <table className="table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Status</th>
            <th>Updated</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id}>
              <td>
                <Link to={`/admin/collections/${slug}/${entry.id}`}>
                  {titleOf(entry.data, entry.slug)}
                </Link>
              </td>
              <td>
                <span className={`badge ${entry.status}`}>{entry.status}</span>
              </td>
              <td className="meta">
                {new Date(entry.updatedAt).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function FieldInput({
  field,
  value,
  onChange,
}: {
  field: Collection['fields'][number];
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  if (field.type === 'text' || field.type === 'richtext') {
    return (
      <textarea
        value={String(value ?? '')}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }
  if (field.type === 'boolean') {
    return (
      <input
        type="checkbox"
        checked={Boolean(value)}
        onChange={(e) => onChange(e.target.checked)}
      />
    );
  }
  if (field.type === 'enum') {
    return (
      <select
        value={String(value ?? '')}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Select</option>
        {(field.enumValues ?? []).map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
    );
  }
  return (
    <input
      value={value == null ? '' : String(value)}
      onChange={(e) =>
        onChange(
          field.type === 'integer' ||
            field.type === 'float' ||
            field.type === 'media' ||
            field.type === 'relation'
            ? Number(e.target.value)
            : e.target.value,
        )
      }
    />
  );
}

function EntryEditor({ slug, id }: { slug: string; id?: string }) {
  const [collection, setCollection] = useState<Collection | null>(null);
  const [data, setData] = useState<Record<string, unknown>>({});
  const [entry, setEntry] = useState<Entry | null>(null);
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const isNew = !id;

  useEffect(() => {
    api<Collection>(`/v1/collections/${slug}`, {}, true).then(setCollection);
    if (id) {
      api<Entry>(`/v1/collections/${slug}/entries/${id}`, {}, true).then(
        (item) => {
          setEntry(item);
          setData(item.data);
        },
      );
      api<Revision[]>(
        `/v1/collections/${slug}/entries/${id}/revisions`,
        {},
        true,
      ).then(setRevisions);
    }
  }, [slug, id]);

  async function save() {
    setError('');
    try {
      if (isNew) {
        const created = await api<Entry>(
          `/v1/collections/${slug}/entries`,
          { method: 'POST', body: JSON.stringify({ data }) },
          true,
        );
        window.location.href = `/admin/collections/${slug}/${created.id}`;
        return;
      }
      const updated = await api<Entry>(
        `/v1/collections/${slug}/entries/${id}`,
        { method: 'PUT', body: JSON.stringify({ data }) },
        true,
      );
      setEntry(updated);
      setNotice('Draft saved');
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function publish() {
    if (!id) return;
    await save();
    const published = await api<Entry>(
      `/v1/collections/${slug}/entries/${id}/publish`,
      { method: 'POST' },
      true,
    );
    setEntry(published);
    setNotice('Published');
  }

  async function unpublish() {
    if (!id) return;
    const next = await api<Entry>(
      `/v1/collections/${slug}/entries/${id}/unpublish`,
      { method: 'POST' },
      true,
    );
    setEntry(next);
    setNotice('Unpublished');
  }

  async function restore(version: number) {
    if (!id) return;
    const next = await api<Entry>(
      `/v1/collections/${slug}/entries/${id}/revisions/${version}/restore`,
      { method: 'POST' },
      true,
    );
    setEntry(next);
    setData(next.data);
    setNotice(`Restored revision ${version}`);
  }

  return (
    <>
      <div className="toolbar">
        <div>
          <div className="kicker">{slug}</div>
          <h1 className="admin-title">
            {isNew ? 'New entry' : titleOf(data, entry?.slug)}
          </h1>
        </div>
        <div className="row">
          <button className="btn secondary" onClick={() => void save()}>
            Save draft
          </button>
          {!isNew && (
            <>
              <button className="btn" onClick={() => void publish()}>
                Publish
              </button>
              <button className="btn secondary" onClick={() => void unpublish()}>
                Unpublish
              </button>
            </>
          )}
        </div>
      </div>
      {entry && (
        <p className="meta">
          Status <span className={`badge ${entry.status}`}>{entry.status}</span>
        </p>
      )}
      {error && <p className="error">{error}</p>}
      {notice && <p className="muted">{notice}</p>}
      <div className="stack">
        {(collection?.fields ?? []).map((field) => (
          <div className="field" key={field.name}>
            <label>
              {field.label ?? field.name}
              {field.required ? ' *' : ''}
            </label>
            <FieldInput
              field={field}
              value={data[field.name]}
              onChange={(value) => setData((prev) => ({ ...prev, [field.name]: value }))}
            />
          </div>
        ))}
      </div>
      {revisions.length > 0 && (
        <section>
          <h2>Revisions</h2>
          <table className="table">
            <tbody>
              {revisions.map((rev) => (
                <tr key={rev.id}>
                  <td>v{rev.version}</td>
                  <td>{rev.note}</td>
                  <td className="meta">
                    {new Date(rev.createdAt).toLocaleString()}
                  </td>
                  <td>
                    <button
                      className="btn secondary"
                      onClick={() => void restore(rev.version)}
                    >
                      Restore
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}

function MediaPage() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [error, setError] = useState('');

  async function load() {
    const res = await api<Paginated<MediaItem>>('/v1/media?limit=50', {}, true);
    setItems(res.items);
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
  }, []);

  async function upload(file: File) {
    const body = new FormData();
    body.append('file', file);
    await api('/v1/media/upload', { method: 'POST', body }, true);
    await load();
  }

  return (
    <>
      <div className="toolbar">
        <h1 className="admin-title">Media</h1>
        <label className="btn">
          Upload
          <input
            type="file"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file).catch((err: Error) => setError(err.message));
            }}
          />
        </label>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="media-grid">
        {items.map((item) => (
          <article className="media-tile" key={item.id}>
            {item.mimetype.startsWith('image/') ? (
              <img src={item.url} alt={item.alt || item.originalName} />
            ) : (
              <div className="file">{item.mimetype}</div>
            )}
            <div className="meta">{item.originalName}</div>
          </article>
        ))}
      </div>
    </>
  );
}

function UsersPage({ me }: { me: User }) {
  const [users, setUsers] = useState<User[]>([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const res = await api<Paginated<User>>('/v1/users?limit=50', {}, true);
    setUsers(res.items);
  }

  useEffect(() => {
    if (me.role === 'admin') load().catch((err: Error) => setError(err.message));
  }, [me.role]);

  if (me.role !== 'admin') return <p>Only admins can manage users.</p>;

  return (
    <>
      <h1 className="admin-title">Users</h1>
      {error && <p className="error">{error}</p>}
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          api(
            '/v1/users',
            {
              method: 'POST',
              body: JSON.stringify({ email, password, role: 'author' }),
            },
            true,
          )
            .then(() => {
              setEmail('');
              setPassword('');
              return load();
            })
            .catch((err: Error) => setError(err.message));
        }}
      >
        <input
          placeholder="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          placeholder="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button className="btn">Invite author</button>
      </form>
      <table className="table">
        <thead>
          <tr>
            <th>Email</th>
            <th>Role</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id}>
              <td>{user.email}</td>
              <td>{user.role}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function SettingsPage({ me }: { me: User }) {
  const [settings, setSettings] = useState<Record<string, unknown>>({});
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (me.role === 'admin') {
      api<Record<string, unknown>>('/v1/settings', {}, true).then(setSettings);
    }
  }, [me.role]);
  if (me.role !== 'admin') return <p>Only admins can change settings.</p>;
  return (
    <>
      <h1 className="admin-title">Settings</h1>
      <div className="field">
        <label>Site name</label>
        <input
          value={String(settings.siteName ?? '')}
          onChange={(e) =>
            setSettings((prev) => ({ ...prev, siteName: e.target.value }))
          }
        />
      </div>
      <label className="row">
        <input
          type="checkbox"
          checked={Boolean(settings.allowPublicRegistration)}
          onChange={(e) =>
            setSettings((prev) => ({
              ...prev,
              allowPublicRegistration: e.target.checked,
            }))
          }
        />
        Allow public registration
      </label>
      <p>
        <button
          className="btn"
          onClick={() =>
            api('/v1/settings', { method: 'PUT', body: JSON.stringify(settings) }, true).then(
              () => setNotice('Saved'),
            )
          }
        >
          Save settings
        </button>
      </p>
      {notice && <p className="muted">{notice}</p>}
    </>
  );
}

function AuditPage({ me }: { me: User }) {
  const [items, setItems] = useState<
    Array<{ id: number; action: string; resourceType: string; createdAt: string }>
  >([]);
  useEffect(() => {
    if (me.role === 'admin') {
      api<Paginated<(typeof items)[number]>>(
        '/v1/audit-logs?limit=40',
        {},
        true,
      ).then((res) => setItems(res.items));
    }
  }, [me.role]);
  if (me.role !== 'admin') return <p>Only admins can read the audit log.</p>;
  return (
    <>
      <h1 className="admin-title">Audit</h1>
      <table className="table">
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.action}</td>
              <td>{item.resourceType}</td>
              <td className="meta">{new Date(item.createdAt).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function CollectionRoute() {
  const { slug = '' } = useParams();
  return <CollectionPage slug={slug} />;
}

function EntryRoute() {
  const { slug = '', id } = useParams();
  return <EntryEditor slug={slug} id={id === 'new' ? undefined : id} />;
}

export function AdminApp() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!getAccessToken()) {
      setReady(true);
      return;
    }
    api<User>('/v1/auth/me', {}, true)
      .then(setUser)
      .catch(() => clearSession())
      .finally(() => setReady(true));
  }, []);

  const loggedIn = useMemo(() => Boolean(user), [user]);

  if (!ready) return <p className="login-wrap">Loading desk…</p>;
  if (!loggedIn) {
    return <LoginPage onLogin={setUser} />;
  }

  return (
    <Shell
      user={user!}
      onLogout={() => {
        const refreshToken = localStorage.getItem('folio.refresh');
        if (refreshToken) {
          void api('/v1/auth/logout', {
            method: 'POST',
            body: JSON.stringify({ refreshToken }),
          });
        }
        clearSession();
        setUser(null);
      }}
    >
      <Routes>
        <Route index element={<Overview />} />
        <Route path="collections/:slug" element={<CollectionRoute />} />
        <Route path="collections/:slug/:id" element={<EntryRoute />} />
        <Route path="media" element={<MediaPage />} />
        <Route path="users" element={<UsersPage me={user!} />} />
        <Route path="settings" element={<SettingsPage me={user!} />} />
        <Route path="audit" element={<AuditPage me={user!} />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </Shell>
  );
}
