import { createContext, createSignal, createStore, useContext } from 'solid-js';
import initial from './initial.json';
import { createRuntime } from './runtime.js';

export const NotebookContext = createContext();
export const useNotebook = () => useContext(NotebookContext);

export function createNotebook() {
  const [data, setData] = createStore({
    cells: initial.map((cell) => ({ ...cell })),
    outputs: {},
  });
  const [running, setRunning] = createSignal(false);
  const [activeCell, setActiveCell] = createSignal(null);
  const runtime = createRuntime();
  let nextId = Math.max(0, ...initial.map((cell) => cell.id)) + 1;
  let generation = 0;
  let outputVersion = 0;
  let busy = false;

  async function run(ids) {
    if (busy) return;
    const cells = ids.map((id) => data.cells.find((cell) => cell.id === id))
      .filter((cell) => cell?.type === 'scheme')
      .map((cell) => ({ id: cell.id, source: cell.source }));
    if (!cells.length) return;
    const kernel = generation;
    const visibleOutputVersion = outputVersion;
    busy = true;
    setRunning(true);
    try {
      for (const cell of cells) {
        if (kernel !== generation) break;
        setActiveCell(cell.id);
        let output;
        try {
          const { result, stdout, stderr, error } = await runtime.execute(cell.source);
          output = { result, stdout, stderr, error };
        } catch (cause) {
          output = { result: '', stdout: '', stderr: '', error: cause.message ?? String(cause) };
        }
        if (kernel !== generation) break;
        setData((draft) => {
          if (visibleOutputVersion === outputVersion && draft.cells.some(({ id }) => id === cell.id)) {
            draft.outputs[cell.id] = output;
          }
        });
        if (output.error) break;
      }
    } finally {
      if (kernel === generation) {
        busy = false;
        setRunning(false);
        setActiveCell(null);
      }
    }
  }

  return {
    data, runtime, running, activeCell,
    runCell: (id) => run([id]),
    runAll: () => run(data.cells.map(({ id }) => id)),
    add(type, after) {
      const cell = { id: nextId++, type, source: '' };
      setData((draft) => {
        const index = after === undefined ? -1 : draft.cells.findIndex(({ id }) => id === after);
        draft.cells.splice(index < 0 ? draft.cells.length : index + 1, 0, cell);
      });
    },
    edit(id, source) {
      setData((draft) => {
        const cell = draft.cells.find((entry) => entry.id === id);
        if (cell) cell.source = source;
      });
    },
    remove(id) {
      setData((draft) => {
        const index = draft.cells.findIndex((cell) => cell.id === id);
        if (index >= 0) draft.cells.splice(index, 1);
        delete draft.outputs[id];
      });
    },
    move(id, delta) {
      setData((draft) => {
        const index = draft.cells.findIndex((cell) => cell.id === id);
        const target = index + delta;
        if (index < 0 || target < 0 || target >= draft.cells.length) return;
        const [cell] = draft.cells.splice(index, 1);
        draft.cells.splice(target, 0, cell);
      });
    },
    clearOutput() {
      outputVersion++;
      setData((draft) => { draft.outputs = {}; });
    },
    restart() {
      generation++;
      busy = false;
      runtime.restart();
      setActiveCell(null);
      setRunning(false);
    },
  };
}
