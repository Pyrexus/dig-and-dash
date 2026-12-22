import { Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { useGameStore } from '../state/gameStore';
import { NativeDialog } from './NativeDialog';

export function SettingsDialog() {
  const open = useGameStore((s) => s.settingsOpen);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const audio = useGameStore((s) => s.audio);
  const updateAudio = useGameStore((s) => s.updateAudio);

  const patch = (p: Partial<typeof audio>) => {
    updateAudio(p);
    soundEngine.syncVolumes();
  };

  return (
    <NativeDialog
      open={open}
      onClose={() => setSettingsOpen(false)}
      titleId="settings-dialog-title"
      className="settings-dialog"
    >
      <div className="dialog-header">
        <div>
          <span className="dialog-kicker">AUDIO &amp; COMFORT</span>
          <h1 id="settings-dialog-title">Settings</h1>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            soundEngine.playUiClick();
            setSettingsOpen(false);
          }}
        >
          Done
        </button>
      </div>

      <div className="settings-list">
        <div className="setting-toggle-row">
          <span>Mute All Audio</span>
          <button
            type="button"
            className="btn-chip"
            onClick={() => patch({ muted: !audio.muted })}
          >
            {audio.muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            {audio.muted ? 'Muted' : 'Active'}
          </button>
        </div>

        <label className="slider-row">
          <span>Master Volume ({Math.round(audio.masterVolume * 100)}%)</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={audio.masterVolume}
            onChange={(e) => patch({ masterVolume: Number(e.target.value) })}
          />
        </label>

        <label className="slider-row">
          <span>Dig &amp; Action SFX ({Math.round(audio.sfxVolume * 100)}%)</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={audio.sfxVolume}
            onChange={(e) => patch({ sfxVolume: Number(e.target.value) })}
          />
        </label>

        <label className="slider-row">
          <span>Cave Music ({Math.round(audio.musicVolume * 100)}%)</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={audio.musicVolume}
            onChange={(e) => patch({ musicVolume: Number(e.target.value) })}
          />
        </label>

        <label className="slider-row">
          <span>Layer Ambience ({Math.round(audio.ambienceVolume * 100)}%)</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={audio.ambienceVolume}
            onChange={(e) => patch({ ambienceVolume: Number(e.target.value) })}
          />
        </label>

        <label className="setting-toggle-row">
          <span>Reduced Screen Shake</span>
          <input
            type="checkbox"
            checked={audio.reducedShake}
            onChange={(e) => patch({ reducedShake: e.target.checked })}
          />
        </label>
      </div>
    </NativeDialog>
  );
}
