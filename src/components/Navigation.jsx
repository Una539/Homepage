import { createEffect, For, onSettled, Show } from 'solid-js';
import { href, label, navigation, siteName } from '../site.js';

const sections = navigation.filter((section) => section !== 'home');

export default function Navigation(props) {
  let bar;
  let indicator;
  let preview;
  const languageLabel = () => props.lang === 'zh' ? '切换至英文' : 'Switch to Chinese';
  const workspaceLabel = () => props.workspaceOpen
    ? (props.lang === 'zh' ? '折叠 Scheme 工作区' : 'Collapse Scheme workspace')
    : (props.lang === 'zh' ? '展开 Scheme 工作区' : 'Expand Scheme workspace');

  function positionIndicator(link = preview ?? bar?.querySelector('[aria-current="page"]')) {
    if (!indicator) return;
    indicator.style.opacity = link ? '1' : '0';
    if (!link) return;
    const area = bar.getBoundingClientRect();
    const target = link.getBoundingClientRect();
    indicator.style.transform = `translate(${target.left - area.left}px, ${target.bottom - area.top}px) scaleX(${target.width})`;
  }

  createEffect(() => [props.lang, props.section], () => positionIndicator());
  onSettled(() => {
    positionIndicator();
    const observer = new ResizeObserver(() => positionIndicator());
    observer.observe(bar);
    for (const link of bar.querySelectorAll('.wordmark, nav a')) observer.observe(link);
    return () => observer.disconnect();
  });

  return (
    <header class="site-header soft-toolbar">
      <div class="site-bar" ref={bar}>
        <a href={href(props.lang)} class="wordmark" aria-current={props.section === 'home' ? 'page' : undefined}
          onPointerEnter={(event) => { preview = event.currentTarget; positionIndicator(preview); }}
          onPointerLeave={() => { preview = undefined; positionIndicator(); }}>{siteName}<span>.</span></a>
        <nav aria-label={props.lang === 'zh' ? '主导航' : 'Main navigation'}
          onPointerLeave={() => { preview = undefined; positionIndicator(); }}>
          <For each={sections}>{(section) => (
            <a href={href(props.lang, section)}
              aria-current={props.section === section ? 'page' : undefined}
              onPointerEnter={(event) => { preview = event.currentTarget; positionIndicator(preview); }}>
              {label(props.lang, section)}
            </a>
          )}</For>
        </nav>
        <span class="nav-indicator" aria-hidden="true" ref={indicator} />
        <div class="site-tools">
          <a class="icon-button language-toggle" href={props.translation}
            hreflang={props.lang === 'zh' ? 'en' : 'zh'} aria-label={languageLabel()} title={languageLabel()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m5 8 6 6M4 14l6-6 2-3M2 5h12M7 2h1m14 20-5-10-5 10m2-4h6" />
            </svg>
          </a>
          <button type="button" class="icon-button theme-toggle" onClick={props.toggleTheme}
            aria-label={props.lang === 'zh' ? '深色主题' : 'Dark theme'} aria-pressed={props.dark}>
            <svg class="theme-sun" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5" />
            </svg>
            <svg class="theme-moon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20.9 13.3A9 9 0 1 1 10.7 3.1a7 7 0 0 0 10.2 10.2Z" />
            </svg>
          </button>
          <button type="button" class="icon-button notebook-toggle" aria-expanded={props.workspaceOpen}
            aria-label={workspaceLabel()} title={workspaceLabel()}
            aria-controls={props.workspaceMounted ? 'notebook-workspace' : undefined}
            onClick={props.toggleWorkspace}>
            <Show when={props.workspaceOpen} fallback={
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 4h18v16H3zM15 4v16" />
              </svg>
            }>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 12h13m-5-5 5 5-5 5M21 4v16" />
              </svg>
            </Show>
          </button>
        </div>
      </div>
    </header>
  );
}
