import { HighlightStyle, StreamLanguage, syntaxHighlighting } from '@codemirror/language';
import { Tag, tags } from '@lezer/highlight';
import { syntaxNames } from './scope.js';

const symbolTag = Tag.define(tags.literal);
const procedureTag = tags.function(tags.variableName);
const bindingForms = new Set(['let', 'let*', 'letrec', 'letrec*', 'let-values', 'let*-values', 'let-syntax', 'letrec-syntax', 'do']);

function takeDatum(state, name) {
  const slot = state.frames.at(-1);
  if (!slot) return null;
  // Stream parsers reuse state snapshots, so frames are replaced rather than mutated.
  state.frames[state.frames.length - 1] = {
    ...slot,
    index: slot.index + 1,
    head: slot.index === 0 ? name : slot.head,
    named: slot.named || (slot.head === 'let' && slot.index === 1 && Boolean(name)),
  };
  return slot;
}

function listRole(slot, quoted) {
  if (quoted || slot?.role === 'datum' || slot?.role === 'formals') return 'datum';
  if (!slot) return 'expression';
  if (slot.role === 'bindings') return 'binding';
  if (slot.role === 'binding' && slot.index === 0) return 'formals';
  if (slot.role === 'lambda-clause' && slot.index === 0) return 'formals';
  if (slot.role !== 'expression') return 'expression';
  if (slot.head === 'quote' || slot.head === 'quasiquote' || slot.head === 'syntax-rules') return 'datum';
  if (slot.head === 'define' && slot.index === 1) return 'signature';
  if (slot.head === 'define-values' && slot.index === 1) return 'formals';
  if (['lambda', 'λ'].includes(slot.head) && slot.index === 1) return 'formals';
  if (slot.head === 'case-lambda' && slot.index > 0) return 'lambda-clause';
  if (bindingForms.has(slot.head) && slot.index === (slot.named ? 2 : 1)) return 'bindings';
  if (['cond', 'case'].includes(slot.head) && slot.index >= (slot.head === 'case' ? 2 : 1)) return 'clause';
  return 'expression';
}
const forms = new Set([...syntaxNames, 'λ', 'define-macro', 'defmacro', 'syntax-case', 'with-syntax']);
const builtins = new Set(`
  * + - / = < > <= >= abs acos angle append apply asin assoc assq assv atan
  boolean? boolean=? bytevector bytevector? bytevector-append bytevector-copy bytevector-copy!
  bytevector-length bytevector-u8-ref bytevector-u8-set! call/cc call-with-current-continuation
  call-with-input-file call-with-output-file call-with-port call-with-values car cdr
  ceiling char? char=? char<? char>? char<=? char>=? char->integer char-alphabetic?
  char-ci=? char-ci<? char-ci>? char-ci<=? char-ci>=? char-downcase char-foldcase
  char-lower-case? char-numeric? char-ready? char-upcase char-upper-case? char-whitespace?
  close-input-port close-output-port close-port command-line complex? cons cos current-error-port
  current-input-port current-jiffy current-output-port current-second delete-file denominator
  digit-value display dynamic-wind emergency-exit environment eof-object eof-object? eq? equal? eqv?
  error error-object? error-object-irritants error-object-message eval even? exact exact?
  exact-integer? exact-integer-sqrt exact->inexact exit exp expt features file-exists? finite?
  floor floor/ floor-quotient floor-remainder flush-output-port force for-each gcd
  get-environment-variable get-environment-variables get-output-bytevector get-output-string
  imag-part inexact inexact? inexact->exact infinite? input-port? input-port-open? integer?
  integer->char interaction-environment jiffies-per-second lcm length list list? list->string
  list->vector list-copy list-ref list-set! list-tail load log magnitude make-bytevector
  make-list make-parameter make-polar make-promise make-rectangular make-string make-vector map
  max member memq memv min modulo nan? negative? newline not null? number? number->string
  numerator odd? open-binary-input-file open-binary-output-file open-input-bytevector
  open-input-file open-input-string open-output-bytevector open-output-file open-output-string
  output-port? output-port-open? pair? peek-char peek-u8 port? positive? procedure? quasiquote
  quotient raise raise-continuable rational? rationalize read read-bytevector read-bytevector!
  read-char read-line read-string read-u8 real-part real? remainder reverse round
  scheme-report-environment set-car! set-cdr! sin sqrt square string string? string=? string<?
  string>? string<=? string>=? string->list string->number string->symbol string->utf8
  string->vector string-append string-ci=? string-ci<? string-ci>? string-ci<=? string-ci>=?
  string-copy string-copy! string-downcase string-fill! string-foldcase string-for-each
  string-length string-map string-ref string-set! string-upcase substring symbol? symbol=?
  symbol->string tan textual-port? truncate truncate/ truncate-quotient truncate-remainder
  u8-ready? utf8->string values vector vector? vector->list vector->string vector-append
  vector-copy vector-copy! vector-fill! vector-for-each vector-length vector-map vector-ref
  vector-set! with-exception-handler with-input-from-file with-output-to-file write
  write-bytevector write-char write-shared write-simple write-string write-u8 zero?
`.trim().split(/\s+/));

const atom = /[^\s()[\]";'`,|]+/;
const boundary = /[\s()[\]";'`,|]/;
const numberPatterns = Object.fromEntries(Object.entries({
  b: '[01]+', o: '[0-7]+', d: '\\d+', x: '[\\da-f]+',
}).map(([radix, digits]) => {
  const real = radix === 'd'
    ? `(?:${digits}/${digits}|(?:\\d+\\.?\\d*|\\.\\d+)(?:[esfdl][+-]?\\d+)?)`
    : `(?:${digits}(?:/${digits})?)`;
  const signed = `(?:[+-]?${real}|[+-](?:inf|nan)\\.0)`;
  const imaginary = `(?:[+-](?:${real}|(?:inf|nan)\\.0)?i)`;
  return [radix, new RegExp(`^(?:${signed}(?:@${signed}|${imaginary})?|${imaginary})$`, 'i')];
}));

function isNumber(word) {
  const prefix = word.match(/^(?:(#[ei])?(#[bodx])|(#[ei]))(#[ei])?/i);
  const radix = prefix?.[2]?.[1].toLowerCase() ?? 'd';
  if (prefix?.[4] && (!prefix[2] || prefix[1])) return false;
  return numberPatterns[radix].test(word.slice(prefix?.[0].length ?? 0));
}

function finishDatum(state) {
  if (state.discards.at(-1) === state.depth) state.discards.pop();
}

function quotedToken(stream, state) {
  const quote = state.quote;
  let escaped = false;
  while (!stream.eol()) {
    const character = stream.next();
    if (!escaped && character === quote) {
      state.quote = null;
      finishDatum(state);
      break;
    }
    escaped = !escaped && character === '\\';
  }
  return quote === '"' ? 'string' : 'symbol';
}

function blockComment(stream, state) {
  while (!stream.eol() && state.blockDepth) {
    if (stream.match('#|')) state.blockDepth++;
    else if (stream.match('|#')) state.blockDepth--;
    else stream.next();
  }
  return 'comment';
}

const language = StreamLanguage.define({
  name: 'scheme',
  startState: () => ({ depth: 0, indents: [], frames: [], discards: [], blockDepth: 0, quote: null, foldCase: false, quotedAtom: false }),
  copyState: (state) => ({ ...state, indents: [...state.indents], frames: [...state.frames], discards: [...state.discards] }),
  languageData: { commentTokens: { line: ';', block: { open: '#|', close: '|#' } } },
  tokenTable: {
    specialForm: tags.keyword, builtin: tags.standard(tags.name), label: tags.labelName,
    reader: tags.meta, symbol: symbolTag, procedure: procedureTag,
  },
  indent(state, textAfter) {
    const column = state.indents.at(-1);
    return column === undefined ? 0 : column + (/^[)\]]/.test(textAfter) ? 0 : 2);
  },
  token(stream, state) {
    const discarded = state.discards.length > 0;
    const style = (token) => discarded ? 'comment' : token;
    if (state.quote) return style(quotedToken(stream, state));
    if (state.blockDepth) return blockComment(stream, state);
    if (stream.eatSpace()) return style(null);
    if (stream.eat(';')) { stream.skipToEnd(); return 'comment'; }
    if (stream.match('#|')) { state.blockDepth++; return blockComment(stream, state); }
    if (stream.match('#;')) { state.discards.push(state.depth); return 'comment'; }
    const directive = stream.match(/^#!(no-fold-case|fold-case)(?=$|[\s()[\];])/i);
    if (directive) {
      if (!discarded) state.foldCase = directive[1].toLowerCase() === 'fold-case';
      return style('reader');
    }
    if (stream.match(/^#[0-9]+=/)) return style('label');
    if (stream.match(/^#(?:u8)?(?=\()/i)) { if (!discarded) state.quotedAtom = true; return style('reader'); }
    if (stream.eat(/['`]/)) { if (!discarded) state.quotedAtom = true; return style('reader'); }
    if (stream.match(/^,@?/)) { if (!discarded) state.quotedAtom = false; return style('reader'); }
    const quotedAtom = state.quotedAtom;
    if (!discarded) state.quotedAtom = false;
    if (stream.eat(/[([]/)) {
      const role = discarded ? 'datum' : listRole(takeDatum(state), quotedAtom);
      state.frames.push({ role, index: 0 });
      state.indents.push(stream.column());
      state.depth++;
      return style('bracket');
    }
    if (stream.eat(/[)\]]/)) {
      if (state.depth) {
        if (state.discards.at(-1) === state.depth) state.discards.pop();
        state.depth--;
        state.indents.pop();
        state.frames.pop();
        finishDatum(state);
      }
      return style('bracket');
    }
    const quote = stream.eat(/["|]/);
    if (quote) {
      if (!discarded) takeDatum(state);
      state.quote = quote;
      return style(quotedToken(stream, state));
    }
    if (stream.match('#\\')) {
      if (!discarded) takeDatum(state);
      if (stream.peek() && boundary.test(stream.peek())) stream.next();
      else stream.match(atom);
      finishDatum(state);
      return style('character');
    }
    const word = stream.match(atom)?.[0] ?? stream.next();
    finishDatum(state);
    if (discarded) return 'comment';
    const name = state.foldCase ? word.toLowerCase() : word;
    const slot = takeDatum(state, quotedAtom ? undefined : name);
    if (/^#(?:true|false|t|f)$/i.test(word)) return style('bool');
    if (/^#[0-9]+#$/.test(word)) return style('label');
    if (isNumber(word)) return style('number');
    if (word === '.') return style('punctuation');
    if (quotedAtom || slot?.role === 'datum') return 'symbol';
    if (slot?.role === 'signature' && slot.index === 0) return 'procedure';
    if (slot && !['expression', 'clause'].includes(slot.role)) return 'variableName';
    if (forms.has(name)) return 'specialForm';
    if (builtins.has(name) || /^c[ad]{2,4}r$/.test(name)) return 'builtin';
    if (slot?.role === 'expression' && slot.index === 0) return 'procedure';
    return 'variableName';
  },
});

const highlighting = HighlightStyle.define([
  { tag: tags.keyword, class: 'scheme-form' },
  { tag: [tags.standard(tags.name), procedureTag], class: 'scheme-builtin' },
  { tag: [tags.string, tags.character], class: 'scheme-string' },
  { tag: [tags.number, tags.bool], class: 'scheme-literal' },
  { tag: [tags.meta, tags.labelName, symbolTag], class: 'scheme-reader' },
  { tag: [tags.bracket, tags.punctuation], class: 'scheme-bracket' },
  { tag: tags.comment, class: 'scheme-comment' },
]);

export const schemeLanguage = [language, syntaxHighlighting(highlighting)];
