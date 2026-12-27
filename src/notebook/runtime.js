export function createRuntime() {
  let worker;
  let nextId = 0;
  let names = [];
  let initialization;
  let generation = 0;
  const pending = new Map();

  function stop(reason) {
    generation++;
    worker?.terminate();
    worker = undefined;
    names = [];
    initialization = undefined;
    for (const { reject } of pending.values()) reject(reason);
    pending.clear();
  }

  function request(source) {
    if (!worker) {
      worker = new Worker(new URL('./kernel.worker.js', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }) => {
        names = data.names;
        pending.get(data.id)?.resolve(data);
        pending.delete(data.id);
      };
      worker.onerror = (event) => stop(new Error(event.message || 'Scheme worker failed to load.'));
    }
    const id = ++nextId;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      worker.postMessage({ id, source });
    });
  }

  function prepare() {
    initialization ??= request().then((output) => {
      if (output.error) throw new Error(output.error);
    });
    return initialization;
  }

  return {
    prepare,
    names: () => names,
    async execute(source) {
      const kernel = generation;
      await prepare();
      if (kernel !== generation) throw new Error('Kernel changed before execution.');
      return request(source);
    },
    restart() {
      stop(new Error('Kernel restarted.'));
    },
    dispose() {
      stop(new Error('Notebook closed.'));
    },
  };
}
