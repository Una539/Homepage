import { createEffect, onSettled } from 'solid-js';
import { Annotation, EditorState, Prec, StateEffect, StateField, Transaction } from '@codemirror/state';
import { Decoration, EditorView, keymap, WidgetType } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentMore } from '@codemirror/commands';
import { bracketMatching } from '@codemirror/language';
import { schemeLanguage } from './scheme-language.js';
import { completionContext, syntaxNames } from './scope.js';

const external = Annotation.define();
const showGhost = StateEffect.define();

class Ghost extends WidgetType {
  constructor(text) {
    super();
    this.text = text;
  }

  eq(other) { return this.text === other.text; }

  toDOM() {
    const span = document.createElement('span');
    span.className = 'ghost';
    span.setAttribute('aria-hidden', 'true');
    span.textContent = this.text;
    return span;
  }
}

const ghost = StateField.define({
  create: () => null,
  update(value, transaction) {
    for (const effect of transaction.effects) if (effect.is(showGhost)) return effect.value;
    return transaction.docChanged || transaction.selection ? null : value;
  },
  provide: (field) => EditorView.decorations.from(field, (value) => value
    ? Decoration.set([Decoration.widget({
      widget: new Ghost(value.options[value.index].slice(value.prefix.text.length)),
      side: 1,
    }).range(value.cursor)])
    : Decoration.none),
});

function replace(view, prefix, candidate) {
  view.dispatch({
    changes: { from: prefix.from, to: prefix.to, insert: candidate },
    selection: { anchor: prefix.from + candidate.length },
  });
}

function completionKeys(runtime) {
  let request = 0;
  return Prec.highest(keymap.of([
    {
      key: 'Tab',
      run(view) {
        const state = view.state;
        const current = state.field(ghost);
        if (current) {
          const index = (current.index + 1) % current.options.length;
          view.dispatch({ effects: showGhost.of({ ...current, index }) });
          return true;
        }
        const { head, empty } = state.selection.main;
        const prefix = empty && completionContext(state.doc.toString(), head);
        if (!prefix) return indentMore(view);
        const id = ++request;
        const offer = () => {
          if (request !== id || view.state !== state || !view.hasFocus) return;
          const options = [...new Set([...prefix.names, ...syntaxNames, ...runtime.names()])]
            .filter((name) => name.startsWith(prefix.text) && name !== prefix.text)
            .sort((a, b) => Number(prefix.names.has(b)) - Number(prefix.names.has(a)) || a.localeCompare(b));
          if (options.length === 1) replace(view, prefix, options[0]);
          else if (options.length) view.dispatch({ effects: showGhost.of({ prefix, options, index: 0, cursor: head }) });
          else indentMore(view);
        };
        runtime.prepare().then(offer, offer);
        return true;
      },
    },
    {
      key: 'Enter',
      run(view) {
        const current = view.state.field(ghost);
        if (!current) return false;
        replace(view, current.prefix, current.options[current.index]);
        return true;
      },
    },
    {
      key: 'Escape',
      run(view) {
        request++;
        if (!view.state.field(ghost)) return false;
        view.dispatch({ effects: showGhost.of(null) });
        return true;
      },
    },
  ]));
}

export default function SchemeEditor(props) {
  let host;
  let view;

  createEffect(() => props.source, (source) => {
    if (!view || source === view.state.doc.toString()) return;
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: source },
      annotations: [external.of(true), Transaction.addToHistory.of(false)],
    });
  });

  createEffect(() => props.label, (label) => view?.contentDOM.setAttribute('aria-label', label));

  onSettled(() => {
    view = new EditorView({
      parent: host,
      state: EditorState.create({
        doc: props.source,
        extensions: [
          schemeLanguage, bracketMatching({ brackets: '()[]' }),
          Prec.highest(keymap.of([
            { key: 'Ctrl-Enter', run: () => props.onRunShortcut('stay') },
            { key: 'Meta-Enter', run: () => props.onRunShortcut('stay') },
            { key: 'Shift-Enter', run: () => props.onRunShortcut('next') },
            { key: 'Alt-Enter', run: () => props.onRunShortcut('insert') },
          ])),
          history(), ghost, completionKeys(props.runtime),
          keymap.of([...defaultKeymap, ...historyKeymap]),
          EditorView.lineWrapping,
          EditorView.contentAttributes.of({ 'aria-label': props.label }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged && update.transactions.some((tr) => tr.docChanged && !tr.annotation(external))) {
              props.onEdit(update.state.doc.toString());
            }
          }),
          EditorView.domEventHandlers({
            blur(_event, editor) {
              if (editor.state.field(ghost)) editor.dispatch({ effects: showGhost.of(null) });
            },
          }),
        ],
      }),
    });
    return () => { view.destroy(); view = undefined; };
  });

  return <div class="scheme-editor" ref={host} />;
}
