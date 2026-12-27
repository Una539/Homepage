export const syntaxNames = (
  'and begin case case-lambda cond cond-expand define define-library define-record-type ' +
  'define-syntax define-values delay delay-force do else except export guard if import include ' +
  'include-ci lambda let let* let*-values let-syntax let-values letrec letrec* letrec-syntax ' +
  'only or parameterize prefix quasiquote quote rename set! syntax-error syntax-rules unless ' +
  'unquote unquote-splicing when =>'
).split(' ');

const tokens = /;[^\n]*|#\|[\s\S]*?(?:\|#|$)|"(?:\\[\s\S]|[^"\\])*(?:"|$)|\|(?:\\[\s\S]|[^|\\])*(?:\||$)|[()[\]'\u0060]|,@?|[^\s()[\]"';\u0060,|]+/g;
const identifier = /^[\p{L}!$%&*+\-./:<=>?@^_~][\p{L}\p{N}!$%&*+\-./:<=>?@^_~]*$/u;

export function completionContext(source, cursor) {
  const root = [];
  const path = [root];
  let parent;
  let prefix;
  for (const match of source.matchAll(tokens)) {
    if (match.index >= cursor) break;
    const token = match[0];
    const end = match.index + token.length;
    const form = path.at(-1);
    if (/^(;|#\||"|\|)/.test(token)) {
      if (end > cursor || (end === cursor && token.startsWith(';'))) return;
      continue;
    }
    if (token === '(' || token === '[') {
      const child = [];
      form.push(child);
      path.push(child);
    } else if (token === ')' || token === ']') {
      if (path.length > 1) path.pop();
    } else if (end >= cursor && identifier.test(token)) {
      prefix = { text: token.slice(0, cursor - match.index), from: match.index, to: end };
      parent = form;
      break;
    } else {
      form.push(token);
    }
  }
  if (!prefix?.text || parent.at(-1) === "'") return;

  const names = new Set();
  const add = (value) => {
    if (typeof value === 'string' && value !== '.' && identifier.test(value)) names.add(value);
  };
  const formals = (value) => Array.isArray(value) ? value.forEach(add) : add(value);
  for (let i = 0; i < path.length; i++) {
    const form = path[i];
    const child = path[i + 1];
    const [head, first, second] = form;
    if (['quote', 'quasiquote'].includes(head)) return;
    if (head === 'lambda' && child !== first) formals(first);
    if (head === 'define' && Array.isArray(first) && child !== first) formals(first.slice(1));
    if (head === 'case-lambda' && child) {
      const parameters = child[0];
      if (path[i + 2] !== parameters) formals(parameters);
    }
    if (head === 'guard' && Array.isArray(first) && child === first) add(first[0]);
    if (['let', 'let*', 'letrec', 'letrec*', 'let-values', 'let*-values', 'do', 'let-syntax', 'letrec-syntax'].includes(head)) {
      const named = head === 'let' && typeof first === 'string';
      const bindings = named ? second : first;
      if (Array.isArray(bindings)) {
        if (child !== bindings) {
          if (named) add(first);
          for (const binding of bindings) if (Array.isArray(binding)) formals(binding[0]);
        } else if (['let*', 'let*-values', 'letrec', 'letrec*', 'letrec-syntax'].includes(head)) {
          for (const binding of bindings) {
            if (binding === path[i + 2] && head.includes('*') && !head.startsWith('letrec')) break;
            if (Array.isArray(binding)) formals(binding[0]);
          }
        }
      }
    }
    for (const entry of form) {
      if (entry === child) break;
      if (Array.isArray(entry) && ['define', 'define-syntax', 'define-values', 'define-macro'].includes(entry[0])) {
        if (entry[0] === 'define-values') formals(entry[1]);
        else add(Array.isArray(entry[1]) ? entry[1][0] : entry[1]);
      }
    }
  }
  return { ...prefix, names };
}
