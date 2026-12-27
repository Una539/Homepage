import { Show } from 'solid-js';
import Notebook from './Notebook.jsx';

export default function Workspace(props) {
  const zh = () => props.lang === 'zh';
  const resizeLabel = () => zh() ? '调整 Notebook 工作区宽度' : 'Resize Notebook workspace';
  const fullscreenLabel = () => props.fullscreen
    ? (zh() ? '退出全屏' : 'Exit fullscreen')
    : (zh() ? '进入全屏' : 'Enter fullscreen');

  return (
    <aside id="notebook-workspace" class={['workspace', { fullscreen: props.fullscreen, 'workspace-visible': props.open }]}
      inert={!props.open} aria-hidden={props.open ? undefined : 'true'}
      aria-label={zh() ? 'Scheme 工作区' : 'Scheme workspace'}>
      <Show when={props.open && !props.fullscreen}>
        <div class="resize-handle" role="separator" tabindex="0" aria-orientation="vertical"
          aria-label={resizeLabel()} aria-valuemin="30" aria-valuemax="75" aria-valuenow={Math.round(props.width)}
          onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              props.resize(100 - event.clientX / document.documentElement.clientWidth * 100);
            }
          }}
          onKeyDown={(event) => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            const width = { ArrowLeft: props.width + 5, ArrowRight: props.width - 5, Home: 30, End: 75 };
            props.resize(width[event.key]);
          }} />
      </Show>
      <Notebook lang={props.lang} toolbarEnd={
        <button type="button" class="icon-button fullscreen-toggle" onClick={props.toggleFullscreen}
          aria-label={fullscreenLabel()} title={fullscreenLabel()}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={props.fullscreen
              ? 'M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5'
              : 'M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5'} />
          </svg>
        </button>
      } />
    </aside>
  );
}
