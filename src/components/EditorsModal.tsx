import { ShieldCheck, Trash2, UserPlus, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';

export interface EditorEntry {
  uid: string;
  label: string;
}

interface EditorsModalProps {
  editors: EditorEntry[];
  loading: boolean;
  onClose: () => void;
  onAddEditor: (uid: string, label: string) => Promise<void>;
  onRemoveEditor: (uid: string) => Promise<void>;
}

const VALID_UID_PATTERN = /^[a-zA-Z0-9_-]{2,128}$/;

export function EditorsModal({
  editors,
  loading,
  onClose,
  onAddEditor,
  onRemoveEditor,
}: EditorsModalProps) {
  const [uid, setUid] = useState('');
  const [label, setLabel] = useState('');
  const [saving, setSaving] = useState(false);
  const [removingUid, setRemovingUid] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving && !removingUid) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [saving, removingUid, onClose]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanUid = uid.trim();
    const cleanLabel = label.trim();

    if (!VALID_UID_PATTERN.test(cleanUid)) {
      setError('Paste a valid Editor ID (letters, numbers, hyphens, or underscores only).');
      return;
    }
    if (cleanLabel.length < 1 || cleanLabel.length > 60) {
      setError('Add a short name or role (1–60 characters).');
      return;
    }

    setError('');
    setSaving(true);
    try {
      await onAddEditor(cleanUid, cleanLabel);
      setUid('');
      setLabel('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add editor.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (targetUid: string) => {
    setError('');
    setRemovingUid(targetUid);
    try {
      await onRemoveEditor(targetUid);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove editor.');
    } finally {
      setRemovingUid(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editors-modal-title"
      onClick={() => !saving && !removingUid && onClose()}
    >
      <div
        className="w-full max-w-lg bg-[#12141A] border border-white/12 rounded-md overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#FF6B00] shrink-0" />
            <div>
              <h2
                id="editors-modal-title"
                className="font-display-italic text-2xl uppercase text-[#F5F7FA] leading-none"
              >
                Editor Permissions
              </h2>
              <p className="text-xs text-[#9AA3B2] mt-1">
                Editors can update the opening page, publish news articles, edit teams &amp; drivers, record race results, and manage bug reports.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor permissions"
            className="p-1.5 text-[#9AA3B2] hover:text-[#F5F7FA] hover:bg-white/5 rounded-sm transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <p className="text-xs text-[#B6BDC9] leading-relaxed bg-[#0A0B0E] border border-white/10 rounded-sm px-4 py-3">
            Ask your editor to sign in with Google, open their account menu in the top-right, click{' '}
            <strong className="text-[#F5F7FA]">Copy My Editor ID</strong>, and paste it below.
          </p>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="editor-label"
                className="block text-xs font-semibold text-[#D1D7E0] mb-1"
              >
                Name or Role
              </label>
              <input
                id="editor-label"
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Alex — Steward"
                maxLength={60}
                className="w-full px-3 py-2 bg-[#0B0D11] border border-white/12 rounded-sm text-sm text-[#F5F7FA] placeholder:text-[#6B7485] focus:outline-none focus:border-[#FF6B00]"
              />
            </div>

            <div>
              <label
                htmlFor="editor-uid"
                className="block text-xs font-semibold text-[#D1D7E0] mb-1"
              >
                Editor ID (User UID)
              </label>
              <input
                id="editor-uid"
                type="text"
                value={uid}
                onChange={(e) => setUid(e.target.value)}
                placeholder="Paste User ID here"
                maxLength={128}
                className="w-full px-3 py-2 bg-[#0B0D11] border border-white/12 rounded-sm text-sm font-mono-num text-[#F5F7FA] placeholder:text-[#6B7485] focus:outline-none focus:border-[#FF6B00]"
              />
            </div>

            {error && (
              <p className="text-xs text-[#FF6B00] font-medium" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 bg-[#FF6B00] hover:bg-[#E05E00] disabled:opacity-60 text-white font-display italic font-bold text-sm tracking-[0.06em] uppercase rounded-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              {saving ? 'Granting Access…' : 'Grant Editor Access'}
            </button>
          </form>

          <div className="border-t border-white/10 pt-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-display italic font-bold tracking-[0.08em] uppercase text-[#9AA3B2]">
                Current Editors
              </span>
              <span className="font-mono-num text-[#6B7485]">{editors.length}</span>
            </div>

            {loading ? (
              <p className="text-xs text-[#9AA3B2]">Loading editors…</p>
            ) : editors.length === 0 ? (
              <p className="text-xs text-[#6B7485]">
                No delegated editors yet. Only the league owner currently has edit access.
              </p>
            ) : (
              <ul className="divide-y divide-white/8 border border-white/10 bg-[#0A0B0E] rounded-sm max-h-52 overflow-y-auto">
                {editors.map((editor) => (
                  <li
                    key={editor.uid}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F5F7FA] truncate">
                        {editor.label}
                      </p>
                      <p className="text-[11px] font-mono-num text-[#6B7485] truncate">
                        {editor.uid}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemove(editor.uid)}
                      disabled={removingUid === editor.uid}
                      aria-label={`Remove ${editor.label}`}
                      className="p-1.5 text-[#9AA3B2] hover:text-[#FF6B00] hover:bg-white/5 rounded-sm transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
