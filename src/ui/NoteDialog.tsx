import { ScrollText } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { useGameStore } from '../state/gameStore';
import { NativeDialog } from './NativeDialog';

export function NoteDialog() {
  const note = useGameStore((s) => s.activeNote);
  const patchState = useGameStore((s) => s.patchState);

  const close = () => {
    soundEngine.playUiClick();
    patchState({ activeNote: null });
  };

  return (
    <NativeDialog
      open={Boolean(note)}
      onClose={close}
      titleId="note-dialog-title"
      className="note-dialog"
    >
      {note && (
        <div className="parchment-note-card">
          <div className="note-header">
            <ScrollText size={18} />
            <h1 id="note-dialog-title">Abandoned Camp Note · {note.depth}m</h1>
          </div>
          <blockquote>&ldquo;{note.text}&rdquo;</blockquote>
          <div className="note-author">— {note.author}</div>
          <button type="button" className="btn-primary" onClick={close}>
            Fold Note &amp; Continue
          </button>
        </div>
      )}
    </NativeDialog>
  );
}
