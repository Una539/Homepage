import { createMemo, createSignal, For, Show } from 'solid-js';
import MarkdownIt from 'markdown-it';
import SchemeEditor from './SchemeEditor.jsx';
import { useNotebook } from './store.js';

const markdown = new MarkdownIt({ html: false });
const labels = {
  zh: { run: '运行', all: '运行全部', restart: '重启内核', clear: '清空输出', add: '添加', remove: '删除单元', up: '上移单元', down: '下移单元', edit: '编辑', preview: '预览', running: '运行中…', emptyMarkdown: '空白 Markdown 单元。选择「编辑」开始输入。', done: '执行完成', output: '单元输出' },
  en: { run: 'Run', all: 'Run All', restart: 'Restart Kernel', clear: 'Clear Output', add: 'Add', remove: 'Delete cell', up: 'Move cell up', down: 'Move cell down', edit: 'Edit', preview: 'Preview', running: 'Running…', emptyMarkdown: 'Empty Markdown cell. Choose Edit to start writing.', done: 'Completed', output: 'Cell output' },
};

function PlayIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" /></svg>;
}

function CellOutput(props) {
  return (
    <div class="cell-output" role="status" aria-label={props.label}>
      <Show when={props.output.stdout}><pre>{props.output.stdout}</pre></Show>
      <Show when={props.output.stderr}><pre class="error-text">{props.output.stderr}</pre></Show>
      <Show when={props.output.result}><pre>{props.output.result}</pre></Show>
      <Show when={props.output.error}><pre class="error-text">{props.output.error}</pre></Show>
      <Show when={!props.output.stdout && !props.output.stderr && !props.output.result && !props.output.error}>
        <span class="muted">{props.done}</span>
      </Show>
    </div>
  );
}

export function NotebookCell(props) {
  const notebook = useNotebook();
  const [editing, setEditing] = createSignal(false);
  let cellElement;

  function focusCell(direction) {
    requestAnimationFrame(() => {
      const target = direction === 'next' ? cellElement?.nextElementSibling : cellElement;
      if (!target?.matches('.notebook-cell') || target.closest('[inert]')) return;
      (target.querySelector('.cm-content, textarea') ?? target).focus();
    });
  }

  function runShortcut(action) {
    if (isScheme()) {
      if (notebook.running()) return true;
      notebook.runCell(props.cell.id);
    } else {
      setEditing(false);
    }
    if (action === 'insert' || (action === 'next' && props.last)) notebook.add('scheme', props.cell.id);
    if (action !== 'stay') focusCell('next');
    else if (!isScheme()) focusCell('current');
    return true;
  }

  function onCellKeyDown(event) {
    if (event.defaultPrevented || event.isComposing || event.key !== 'Enter') return;
    const primary = event.ctrlKey || event.metaKey;
    if (!primary && !event.altKey && !event.shiftKey && event.target === cellElement) {
      if (!isScheme()) setEditing(true);
      focusCell('current');
      event.preventDefault();
      return;
    }
    // CodeMirror handles its own keys; this path handles Markdown and focused cell controls.
    if (event.target.closest('.cm-editor')) return;
    const action = primary && !event.altKey && !event.shiftKey ? 'stay'
      : event.shiftKey && !primary && !event.altKey ? 'next'
        : event.altKey && !primary && !event.shiftKey ? 'insert' : null;
    if (!action) return;
    event.preventDefault();
    if (!event.repeat) runShortcut(action);
  }
  const html = createMemo(() => props.cell.type === 'markdown' ? markdown.render(props.cell.source) : '');
  const output = () => notebook.data.outputs[props.cell.id];
  const isScheme = () => props.cell.type === 'scheme';

  return (
    <section class="notebook-cell" ref={cellElement} tabindex="-1" onKeyDown={onCellKeyDown}>
      <div class="cell-toolbar">
        <span class="cell-type">{isScheme() ? 'Scheme' : 'Markdown'}</span>
        <Show when={isScheme()} fallback={
          <button type="button" onClick={() => setEditing(!editing())}>{editing() ? props.labels.preview : props.labels.edit}</button>
        }>
          <button type="button" class="icon-button notebook-run" disabled={notebook.running()}
            aria-label={notebook.activeCell() === props.cell.id ? props.labels.running : props.labels.run}
            title={notebook.activeCell() === props.cell.id ? props.labels.running : props.labels.run}
            onClick={() => notebook.runCell(props.cell.id)}>
            <PlayIcon />
          </button>
        </Show>
        <button type="button" title={props.labels.up} aria-label={props.labels.up} disabled={props.first} onClick={() => notebook.move(props.cell.id, -1)}>↑</button>
        <button type="button" title={props.labels.down} aria-label={props.labels.down} disabled={props.last} onClick={() => notebook.move(props.cell.id, 1)}>↓</button>
        <button type="button" title={props.labels.remove} aria-label={props.labels.remove} disabled={notebook.running()} onClick={() => notebook.remove(props.cell.id)}>×</button>
      </div>
      <Show when={isScheme()} fallback={
        <Show when={editing()} fallback={
          <Show when={props.cell.source} fallback={<div class="cell-markdown muted">{props.labels.emptyMarkdown}</div>}>
            <div class="prose cell-markdown" innerHTML={html()} />
          </Show>
        }>
          <textarea aria-label="Markdown" value={props.cell.source}
            onInput={(event) => notebook.edit(props.cell.id, event.currentTarget.value)} />
        </Show>
      }>
        <SchemeEditor source={props.cell.source} runtime={notebook.runtime} label={`Scheme · ${props.position}`}
          onEdit={(source) => notebook.edit(props.cell.id, source)} onRunShortcut={runShortcut} />
      </Show>
      <Show when={output()}>
        <CellOutput output={output()} label={props.labels.output} done={props.labels.done} />
      </Show>
    </section>
  );
}

export default function Notebook(props) {
  const notebook = useNotebook();
  const t = () => labels[props.lang];

  return (
    <div class="notebook">
      <div class="notebook-toolbar notebook-toolbar-top">
        <button type="button" class="notebook-run notebook-run-all" disabled={notebook.running()} onClick={notebook.runAll}>
          <PlayIcon />{t().all}
        </button>
        <button type="button" onClick={notebook.restart}>{t().restart}</button>
        <button type="button" onClick={notebook.clearOutput}>{t().clear}</button>
        {props.toolbarEnd}
      </div>
      <div class="notebook-body">
        <For each={notebook.data.cells}>{(cell, index) => (
          <NotebookCell cell={cell} position={index() + 1} first={index() === 0}
            last={index() === notebook.data.cells.length - 1} labels={t()} />
        )}</For>
        <div class="notebook-toolbar notebook-toolbar-add">
          <button type="button" class="notebook-add" onClick={() => notebook.add('markdown')}>{t().add} Markdown</button>
          <button type="button" class="notebook-add" onClick={() => notebook.add('scheme')}>{t().add} Scheme</button>
        </div>
      </div>
    </div>
  );
}
