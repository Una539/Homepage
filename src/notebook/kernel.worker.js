import { bootstrap, InputStringPort, Interpreter, OutputPort } from 'lips';
import standardLibrary from '../../node_modules/lips/dist/std.xcb?url';

let stdout = '';
let stderr = '';
const interpreter = Interpreter('notebook', {
  stdin: new InputStringPort(''),
  stdout: OutputPort((value) => { stdout += typeof value === 'string' ? value : repr(value); }),
  stderr: OutputPort((value) => { stderr += typeof value === 'string' ? value : repr(value); }),
});

function environmentNames(env) {
  const names = new Set();
  for (let scope = env; scope; scope = scope.__parent__) {
    for (const key of Object.keys(scope.__env__ ?? {})) {
      if (!key.startsWith('**')) names.add(key);
    }
  }
  return [...names];
}

interpreter.internal.set('location', self.location);
const formatValue = interpreter.__env__.get('repr');
const repr = (value, quote = false) => formatValue(value, quote).valueOf();

const ready = bootstrap(new URL(standardLibrary, self.location.href).href)
  .then(async () => {
    const [r7rs] = await interpreter.exec('(scheme-report-environment 7)');
    return r7rs;
  });

self.onmessage = async ({ data }) => {
  stdout = '';
  stderr = '';
  let result = '';
  let error = '';
  let names = [];
  try {
    const env = await ready;
    try {
      if (data.source !== undefined) {
        const values = await interpreter.exec(data.source, { env });
        result = values.filter((value) => value !== undefined).map((value) => repr(value, true)).join('\n');
      }
    } catch (cause) {
      error = cause?.message ?? String(cause);
    }
    names = environmentNames(env);
  } catch (cause) {
    error = cause?.message ?? String(cause);
  }
  self.postMessage({ id: data.id, result, stdout, stderr, error, names });
};
