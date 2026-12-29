import { EditorView, basicSetup } from 'codemirror';
import { keymap } from '@codemirror/view';
import { Prec } from '@codemirror/state';
import { indentUnit } from '@codemirror/language';
import { python } from '@codemirror/lang-python';
import { xml } from '@codemirror/lang-xml';

const theme = EditorView.theme({
  '&': { height: '100%', fontSize: '13.5px', backgroundColor: '#fff' },
  '.cm-scroller': { fontFamily: 'var(--mono)', lineHeight: '1.55' },
  '.cm-gutters': { backgroundColor: 'var(--paper)', borderRight: '1px solid var(--line)', color: 'var(--muted)' },
});

/** createEditor(el, {value, language: 'python'|'xml'|null, onSave, onRun}) -> {get, set, destroy} */
export function createEditor(el, { value = '', language = 'python', onSave, onRun } = {}) {
  const run = (fn) => () => { fn?.(); return true; };
  const view = new EditorView({
    parent: el,
    doc: value,
    extensions: [
      Prec.highest(keymap.of([{ key: 'Mod-s', run: run(onSave) }, { key: 'Mod-Enter', run: run(onRun) }])),
      basicSetup, theme, indentUnit.of('    '),
      EditorView.contentAttributes.of({ 'aria-label': 'Code editor' }),
      language === 'python' ? python() : language === 'xml' ? xml() : [],
    ],
  });
  return {
    get: () => view.state.doc.toString(),
    set: (text) => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } }),
    destroy: () => view.destroy(),
  };
}
