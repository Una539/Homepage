import { useLocation } from '@solidjs/router';
import { createEffect, createSignal, Loading, onSettled, Show } from 'solid-js';
import Navigation from './components/Navigation.jsx';
import { articles } from './content/index.js';
import { href, languageOf } from './site.js';
import { createNotebook, NotebookContext } from './notebook/store.js';
import Workspace from './notebook/Workspace.jsx';
import { Router } from './router.js';
import './App.css';

const defaultWorkspaceWidth = 100 / 3;

function Layout(props) {
  const location = useLocation();
  let site;
  let main;
  let previousPath;
  let pageAnimation;
  const [dark, setDark] = createSignal(false);
  const [open, setOpen] = createSignal(false);
  const [workspaceMounted, setWorkspaceMounted] = createSignal(false);
  const [fullscreen, setFullscreen] = createSignal(false);
  const [width, setWidth] = createSignal(defaultWorkspaceWidth);
  const lang = () => languageOf(location.pathname);
  const section = () => location.pathname.split('/')[2] || 'home';

  const translation = () => {
    const other = lang() === 'zh' ? 'en' : 'zh';
    const [, , page, slug] = location.pathname.split('/');
    if (page === 'blog' && slug && !articles.some((post) => post.lang === other && post.slug === slug)) {
      return href(other, 'blog');
    }
    if (!page) return href(other);
    return href(other, page, slug);
  };

  onSettled(() => {
    try { setDark(localStorage.getItem('theme') === 'dark'); } catch { /* Storage may be disabled. */ }
  });

  createEffect(() => [location.pathname, location.hash], ([path, hash]) => {
    const changed = previousPath !== undefined && previousPath !== path;
    previousPath = path;
    if (!changed) return;
    if (!hash) site?.scrollTo(0, 0);
    pageAnimation?.cancel();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    pageAnimation = main?.animate?.([
      { opacity: 0.55, transform: 'translateY(5px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], { duration: 200, easing: 'cubic-bezier(.2,.75,.25,1)' });
  });
  createEffect(lang, (value) => { document.documentElement.lang = value; });
  createEffect(dark, (value) => { document.documentElement.dataset.theme = value ? 'dark' : 'light'; });

  function toggleTheme() {
    const next = !dark();
    setDark(next);
    try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch { /* Storage may be disabled. */ }
  }

  function toggleWorkspace() {
    if (open()) {
      setOpen(false);
      return;
    }
    setWidth(defaultWorkspaceWidth);
    setFullscreen(false);
    setWorkspaceMounted(true);
    setOpen(true);
  }

  return (
    <div class={['layout', { 'workspace-open': open(), 'workspace-full': open() && fullscreen() }]}
      style={{ '--workspace-width': width() + '%' }}>
      <Navigation lang={lang()} section={section()} translation={translation()} dark={dark()}
        toggleTheme={toggleTheme} workspaceOpen={open()} workspaceMounted={workspaceMounted()}
        toggleWorkspace={toggleWorkspace} />
      <div class="split-layout">
        <div class="site" ref={site} inert={open() && fullscreen()}>
          <main class="main" ref={main}>
            <Loading fallback={<p>{lang() === 'zh' ? '加载中…' : 'Loading…'}</p>}>{props.children}</Loading>
          </main>
        </div>
        <Show when={workspaceMounted()}>
          <Workspace lang={lang()} width={width()} open={open()} fullscreen={fullscreen()}
            resize={(value) => setWidth(Math.round(Math.min(75, Math.max(30, value))))}
            toggleFullscreen={() => setFullscreen(!fullscreen())} />
        </Show>
      </div>
    </div>
  );
}

export default function App() {
  const notebook = createNotebook();
  onSettled(() => notebook.runtime.dispose);

  return (
    <NotebookContext value={notebook}>
      <Router>{(props) => <Layout>{props.children}</Layout>}</Router>
    </NotebookContext>
  );
}
