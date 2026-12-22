import {
  Flag,
  Lock,
  Radio,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  CSSProperties,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

const SECRETS_STORAGE_KEY = 'dss_secret_paddock_v1';

export type SecretId =
  | 'pitwall'
  | 'lights_out'
  | 'box_box'
  | 'codebreaker'
  | 'alien_launch';

interface SecretState {
  discovered: SecretId[];
  bestReactionMs: number | null;
  telemetryMode: boolean;
  goldMode: boolean;
  soundEnabled: boolean;
}

const DEFAULT_SECRET_STATE: SecretState = {
  discovered: [],
  bestReactionMs: null,
  telemetryMode: false,
  goldMode: false,
  soundEnabled: true,
};

const SECRET_META: {
  id: SecretId;
  title: string;
  hint: string;
}[] = [
  {
    id: 'pitwall',
    title: 'Classified Pit Wall',
    hint: 'Tap the header logo 5 times quickly (or press Shift + P).',
  },
  {
    id: 'lights_out',
    title: 'Five Red Lights',
    hint: 'Tap the © copyright text in the footer 3 times.',
  },
  {
    id: 'box_box',
    title: 'Box, Box!',
    hint: 'Tap the footer logo 5 times, or type "boxbox" or "sf23".',
  },
  {
    id: 'codebreaker',
    title: 'Codebreaker',
    hint: 'Flip D1/D2 6 times fast, or enter ↑↑↓↓←→←→BA.',
  },
  {
    id: 'alien_launch',
    title: 'Alien Launch',
    hint: 'Beat 260 ms in the Start Lights reaction game below.',
  },
];

const TEAM_RADIO_LINES: { engineer: string; message: string; channel: string }[] = [
  {
    engineer: 'RACE ENGINEER',
    channel: 'CH 01 · PIT WALL',
    message: 'Box, box. Box, box. Softs are completely cooked — stay out of the marbles!',
  },
  {
    engineer: 'STRATEGY DESK',
    channel: 'CH 02 · OTS SYNC',
    message: 'Overtake system armed. Hold it out of the final corner and send it down the inside.',
  },
  {
    engineer: 'STEWARD CONTROL',
    channel: 'CH 03 · LOBBY',
    message: 'Track limits warning on Turn 13. Next one is a half-second gift from Race Direction.',
  },
  {
    engineer: 'TEAM PRINCIPAL',
    channel: 'CH 04 · PADDOCK',
    message: 'Full send into Eau Rouge. No lift. Wait — actually maybe lift a tiny bit.',
  },
  {
    engineer: 'TYRE ENGINEER',
    channel: 'CH 05 · TELEMETRY',
    message: 'Temps are in the window. Push now, push now — the leader just blinked!',
  },
  {
    engineer: 'RACE ENGINEER',
    channel: 'CH 01 · PIT WALL',
    message: 'Check your Discord, the lobby password is NOT "superformula123". Please stop asking.',
  },
  {
    engineer: 'WEATHER RADAR',
    channel: 'CH 06 · TRACK',
    message: 'Zero percent rain chance at Suzuka… so naturally inters are ready just in case.',
  },
  {
    engineer: 'RACE ENGINEER',
    channel: 'CH 01 · PIT WALL',
    message: 'Purple sector two! Keep it tidy and bring that Dallara home in one piece.',
  },
];

const KONAMI_SEQUENCE = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
];

function loadSecretState(): SecretState {
  try {
    const raw = localStorage.getItem(SECRETS_STORAGE_KEY);
    if (!raw) return DEFAULT_SECRET_STATE;
    const parsed = JSON.parse(raw) as Partial<SecretState>;
    const validIds = new Set<SecretId>(SECRET_META.map((s) => s.id));
    return {
      discovered: Array.isArray(parsed.discovered)
        ? parsed.discovered.filter((id): id is SecretId =>
            validIds.has(id as SecretId)
          )
        : [],
      bestReactionMs:
        typeof parsed.bestReactionMs === 'number' && parsed.bestReactionMs > 0
          ? parsed.bestReactionMs
          : null,
      telemetryMode: Boolean(parsed.telemetryMode),
      goldMode: Boolean(parsed.goldMode),
      soundEnabled: parsed.soundEnabled !== false,
    };
  } catch {
    return DEFAULT_SECRET_STATE;
  }
}

function playTone(
  enabled: boolean,
  freq: number,
  durationMs: number,
  type: OscillatorType = 'sine',
  volume = 0.08
) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      ctx.currentTime + durationMs / 1000
    );
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000 + 0.02);
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, durationMs + 120);
  } catch {
    // Ignore autoplay or restricted audio contexts
  }
}

function playRadioChirp(enabled: boolean) {
  playTone(enabled, 1080, 55, 'square', 0.035);
  window.setTimeout(() => playTone(enabled, 1460, 75, 'square', 0.03), 65);
}

function getLaunchVerdict(ms: number): { label: string; tone: string } {
  if (ms < 210) return { label: 'Alien Reflexes', tone: 'text-emerald-400' };
  if (ms < 260) return { label: 'Rocket Launch', tone: 'text-[#FF6B00]' };
  if (ms < 340) return { label: 'Pro Grid Start', tone: 'text-[#F5F7FA]' };
  if (ms < 460) return { label: 'Solid Getaway', tone: 'text-[#C7CEDB]' };
  return { label: 'Anti-Stall Saved You', tone: 'text-amber-300' };
}

export interface SecretPaddockProps {
  open: boolean;
  onClose: () => void;
  onOpen: () => void;
  lightsFlashSignal: number;
  radioSignal: number;
  confettiSignal: number;
}

type LightPhase = 'idle' | 'arming' | 'ready' | 'done' | 'jump';

interface ConfettiPiece {
  id: number;
  left: string;
  drift: string;
  dur: string;
  delay: string;
  color: string;
  size: string;
}

export function SecretPaddock({
  open,
  onClose,
  onOpen,
  lightsFlashSignal,
  radioSignal,
  confettiSignal,
}: SecretPaddockProps) {
  const [state, setState] = useState<SecretState>(() => loadSecretState());
  const [toast, setToast] = useState<{
    kind: 'secret' | 'radio' | 'info';
    title: string;
    body: string;
    channel?: string;
  } | null>(null);
  const [otsActive, setOtsActive] = useState(false);
  const [gantryBanner, setGantryBanner] = useState<number | null>(null);
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);
  const [radioLineIdx, setRadioLineIdx] = useState(0);

  // Start Lights Reaction Mini-Game state
  const [lightPhase, setLightPhase] = useState<LightPhase>('idle');
  const [litCount, setLitCount] = useState(0);
  const [reactionMs, setReactionMs] = useState<number | null>(null);
  const goTimeRef = useRef<number>(0);
  const timersRef = useRef<number[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const gantryTimersRef = useRef<number[]>([]);
  const keyBufferRef = useRef<string[]>([]);
  const wordBufferRef = useRef<string>('');
  const prevOpenRef = useRef(false);
  const prevLightsRef = useRef(lightsFlashSignal);
  const prevRadioRef = useRef(radioSignal);
  const prevConfettiRef = useRef(confettiSignal);

  const persistState = useCallback((updater: (prev: SecretState) => SecretState) => {
    setState((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(SECRETS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  // Apply secret visual modes onto document root
  useEffect(() => {
    document.documentElement.classList.toggle('dss-telemetry', state.telemetryMode);
    document.documentElement.classList.toggle('dss-gold-mode', state.goldMode);
  }, [state.telemetryMode, state.goldMode]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      gantryTimersRef.current.forEach((id) => window.clearTimeout(id));
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback(
    (
      nextToast: {
        kind: 'secret' | 'radio' | 'info';
        title: string;
        body: string;
        channel?: string;
      },
      durationMs = 4200
    ) => {
      setToast(nextToast);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, durationMs);
    },
    []
  );

  const unlockSecret = useCallback(
    (id: SecretId, announce = true) => {
      let newlyUnlocked = false;
      persistState((prev) => {
        if (prev.discovered.includes(id)) return prev;
        newlyUnlocked = true;
        return { ...prev, discovered: [...prev.discovered, id] };
      });
      if (newlyUnlocked && announce) {
        const meta = SECRET_META.find((s) => s.id === id);
        if (meta) {
          showToast({
            kind: 'secret',
            title: `Secret Unlocked · ${meta.title}`,
            body: 'Open the Classified Pit Wall (Shift + P or tap the logo 5×) to check your log.',
          });
        }
      }
    },
    [persistState, showToast]
  );

  const triggerConfetti = useCallback(() => {
    const colours = ['#FF6B00', '#F5F7FA', '#0A0B0E', '#F5B301', '#FF8F3D'];
    const pieces: ConfettiPiece[] = Array.from({ length: 42 }, (_, idx) => ({
      id: Date.now() + idx,
      left: `${Math.round(Math.random() * 98)}%`,
      drift: `${Math.round((Math.random() - 0.5) * 180)}px`,
      dur: `${(1.8 + Math.random() * 1.4).toFixed(2)}s`,
      delay: `${(Math.random() * 0.25).toFixed(2)}s`,
      color: colours[idx % colours.length],
      size: idx % 3 === 0 ? 'w-3 h-3' : 'w-2.5 h-2.5',
    }));
    setConfetti(pieces);
    window.setTimeout(() => setConfetti([]), 3600);
  }, []);

  const triggerOtsBoost = useCallback(() => {
    setOtsActive(true);
    playTone(state.soundEnabled, 320, 120, 'sawtooth', 0.04);
    window.setTimeout(() => playTone(state.soundEnabled, 640, 220, 'sawtooth', 0.035), 90);
    window.setTimeout(() => setOtsActive(false), 1250);
  }, [state.soundEnabled]);

  const triggerRadioCall = useCallback(() => {
    const nextIdx = Math.floor(Math.random() * TEAM_RADIO_LINES.length);
    setRadioLineIdx(nextIdx);
    const line = TEAM_RADIO_LINES[nextIdx];
    playRadioChirp(state.soundEnabled);
    unlockSecret('box_box', false);
    showToast(
      {
        kind: 'radio',
        title: line.engineer,
        channel: line.channel,
        body: `"${line.message}"`,
      },
      5200
    );
  }, [showToast, state.soundEnabled, unlockSecret]);

  const triggerLightsOutFlash = useCallback(() => {
    gantryTimersRef.current.forEach((id) => window.clearTimeout(id));
    gantryTimersRef.current = [];
    unlockSecret('lights_out', false);
    setGantryBanner(0);
    for (let i = 1; i <= 5; i += 1) {
      const t = window.setTimeout(() => {
        setGantryBanner(i);
        playTone(state.soundEnabled, 420, 90, 'sine', 0.06);
      }, i * 360);
      gantryTimersRef.current.push(t);
    }
    const goTimer = window.setTimeout(() => {
      setGantryBanner(6);
      playTone(state.soundEnabled, 880, 240, 'triangle', 0.08);
    }, 5 * 360 + 550);
    const clearTimer = window.setTimeout(() => {
      setGantryBanner(null);
    }, 5 * 360 + 1650);
    gantryTimersRef.current.push(goTimer, clearTimer);
  }, [state.soundEnabled, unlockSecret]);

  const triggerCodebreaker = useCallback(() => {
    unlockSecret('codebreaker', false);
    triggerConfetti();
    playTone(state.soundEnabled, 523.25, 110, 'triangle', 0.07);
    window.setTimeout(() => playTone(state.soundEnabled, 659.25, 110, 'triangle', 0.07), 100);
    window.setTimeout(() => playTone(state.soundEnabled, 783.99, 220, 'triangle', 0.08), 200);
    showToast({
      kind: 'secret',
      title: 'Codebreaker Unlocked · Gold Lap Ready',
      body: 'Chequered flag deployed! Open the Classified Pit Wall to toggle Golden Lap mode.',
    });
  }, [showToast, state.soundEnabled, triggerConfetti, unlockSecret]);

  // React to external triggers from TopBar / Footer
  useEffect(() => {
    if (open && !prevOpenRef.current) {
      unlockSecret('pitwall', false);
      playTone(state.soundEnabled, 520, 90, 'triangle', 0.05);
    } else if (!open && prevOpenRef.current) {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
      setLightPhase('idle');
      setLitCount(0);
    }
    prevOpenRef.current = open;
  }, [open, state.soundEnabled, unlockSecret]);

  useEffect(() => {
    if (lightsFlashSignal > prevLightsRef.current) {
      prevLightsRef.current = lightsFlashSignal;
      triggerLightsOutFlash();
    }
  }, [lightsFlashSignal, triggerLightsOutFlash]);

  useEffect(() => {
    if (radioSignal > prevRadioRef.current) {
      prevRadioRef.current = radioSignal;
      triggerRadioCall();
    }
  }, [radioSignal, triggerRadioCall]);

  useEffect(() => {
    if (confettiSignal > prevConfettiRef.current) {
      prevConfettiRef.current = confettiSignal;
      triggerCodebreaker();
    }
  }, [confettiSignal, triggerCodebreaker]);

  // Global secret keyboard combos (Shift+P, Konami code, typing "boxbox" or "sf23")
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape' && open) {
        onClose();
        return;
      }

      if (isTyping) return;

      if (e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        if (open) onClose();
        else onOpen();
        return;
      }

      // Konami sequence
      const keyToken = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      keyBufferRef.current = [...keyBufferRef.current, keyToken].slice(
        -KONAMI_SEQUENCE.length
      );
      if (
        keyBufferRef.current.length === KONAMI_SEQUENCE.length &&
        keyBufferRef.current.every((k, idx) => k === KONAMI_SEQUENCE[idx])
      ) {
        keyBufferRef.current = [];
        triggerCodebreaker();
        return;
      }

      // Secret typed words: boxbox / sf23
      if (e.key.length === 1 && /^[a-z0-9]$/i.test(e.key)) {
        wordBufferRef.current = (wordBufferRef.current + e.key.toLowerCase()).slice(-8);
        if (
          wordBufferRef.current.endsWith('boxbox') ||
          wordBufferRef.current.endsWith('sf23')
        ) {
          wordBufferRef.current = '';
          triggerRadioCall();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, onOpen, open, triggerCodebreaker, triggerRadioCall]);

  // Start Lights Reaction Game logic
  const clearGameTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const startLightsGame = () => {
    clearGameTimers();
    setReactionMs(null);
    setLitCount(0);
    setLightPhase('arming');

    for (let i = 1; i <= 5; i += 1) {
      const id = window.setTimeout(() => {
        setLitCount(i);
        playTone(state.soundEnabled, 440, 100, 'sine', 0.06);
      }, i * 520);
      timersRef.current.push(id);
    }

    const randomHoldMs = 850 + Math.random() * 2100;
    const goId = window.setTimeout(() => {
      setLitCount(0);
      setLightPhase('ready');
      goTimeRef.current = performance.now();
      playTone(state.soundEnabled, 880, 180, 'triangle', 0.08);
    }, 5 * 520 + randomHoldMs);
    timersRef.current.push(goId);
  };

  const handleLaunchClick = () => {
    if (lightPhase === 'arming') {
      clearGameTimers();
      setLightPhase('jump');
      playTone(state.soundEnabled, 180, 260, 'sawtooth', 0.06);
      return;
    }
    if (lightPhase === 'ready') {
      const elapsed = Math.max(1, Math.round(performance.now() - goTimeRef.current));
      setReactionMs(elapsed);
      setLightPhase('done');
      persistState((prev) => ({
        ...prev,
        bestReactionMs:
          prev.bestReactionMs === null || elapsed < prev.bestReactionMs
            ? elapsed
            : prev.bestReactionMs,
      }));
      if (elapsed <= 260) {
        unlockSecret('alien_launch', false);
        triggerConfetti();
        showToast({
          kind: 'secret',
          title: `Alien Launch · ${elapsed} ms!`,
          body: 'You unlocked the Alien Launch secret badge on the Pit Wall.',
        });
      }
      return;
    }
    startLightsGame();
  };

  const resetGameOnClose = () => {
    clearGameTimers();
    setLightPhase('idle');
    setLitCount(0);
    onClose();
  };

  const activeRadio = TEAM_RADIO_LINES[radioLineIdx];
  const foundCount = state.discovered.length;
  const codebreakerUnlocked = state.discovered.includes('codebreaker');
  const verdict = useMemo(
    () => (reactionMs !== null ? getLaunchVerdict(reactionMs) : null),
    [reactionMs]
  );

  return (
    <>
      {/* OTS Boost Sweep Overlay */}
      {otsActive && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[70] pointer-events-none overflow-hidden"
        >
          <div className="absolute inset-0 bg-[#FF6B00]/10" />
          <div className="dss-ots-beam absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-[#FF6B00]/35 to-transparent" />
          <div className="absolute top-6 right-6 px-4 py-2 rounded-sm bg-[#0A0B0E]/92 border border-[#FF6B00] text-[#FF6B00] font-display italic font-bold text-lg tracking-[0.14em] uppercase shadow-2xl">
            OTS BOOST ENGAGED
          </div>
        </div>
      )}

      {/* Chequered Flag Confetti Burst */}
      {confetti.length > 0 && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[75] pointer-events-none overflow-hidden"
        >
          {confetti.map((piece) => (
            <span
              key={piece.id}
              className={`dss-confetti-piece absolute top-0 ${piece.size} rounded-[1px]`}
              style={
                {
                  left: piece.left,
                  backgroundColor: piece.color,
                  animationDelay: piece.delay,
                  '--drift': piece.drift,
                  '--dur': piece.dur,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* 5 Red Lights Flash Banner */}
      {gantryBanner !== null && (
        <div
          aria-live="polite"
          className="fixed inset-x-0 top-20 z-[72] flex justify-center px-4 pointer-events-none"
        >
          <div
            data-keep-dark="true"
            className="dss-toast-in bg-[#0A0B0E]/95 border border-white/20 rounded-md px-6 py-4 shadow-2xl flex flex-col items-center gap-3"
          >
            <div className="flex items-center gap-3">
              {[1, 2, 3, 4, 5].map((n) => {
                const isLit = gantryBanner >= n && gantryBanner < 6;
                return (
                  <span
                    key={n}
                    className={`w-6 h-6 rounded-full border-2 transition-all duration-150 ${
                      isLit
                        ? 'bg-red-500 border-red-300 shadow-[0_0_16px_rgba(239,68,68,0.9)]'
                        : gantryBanner === 6
                          ? 'bg-emerald-500 border-emerald-300 shadow-[0_0_14px_rgba(16,185,129,0.85)]'
                          : 'bg-[#1D202A] border-white/15'
                    }`}
                  />
                );
              })}
            </div>
            <p className="font-display italic font-bold text-sm tracking-[0.14em] uppercase text-[#F5F7FA]">
              {gantryBanner === 6
                ? 'LIGHTS OUT AND AWAY WE GO!'
                : 'HOLD ON THE GRID…'}
            </p>
          </div>
        </div>
      )}

      {/* Toast Overlay (Team Radio / Secret Unlocked) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-4 sm:right-6 z-[76] max-w-sm w-[calc(100vw-2rem)]"
        >
          <div
            data-keep-dark="true"
            className={`dss-toast-in rounded-md border p-4 shadow-2xl bg-[#0A0B0E]/95 backdrop-blur-md ${
              toast.kind === 'secret'
                ? 'border-[#F5B301]/70'
                : 'border-[#FF6B00]/70'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`w-8 h-8 rounded-sm flex items-center justify-center shrink-0 mt-0.5 ${
                    toast.kind === 'secret'
                      ? 'bg-[#F5B301]/15 text-[#F5B301]'
                      : 'bg-[#FF6B00]/15 text-[#FF6B00]'
                  }`}
                >
                  {toast.kind === 'radio' ? (
                    <Radio className="w-4 h-4" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  {toast.channel && (
                    <p className="font-mono-num text-[10px] tracking-[0.1em] uppercase text-[#9AA3B2]">
                      {toast.channel}
                    </p>
                  )}
                  <p className="font-display italic font-bold text-sm uppercase tracking-[0.06em] text-[#F5F7FA]">
                    {toast.title}
                  </p>
                  <p className="text-xs text-[#C7CEDB] mt-1 leading-relaxed">
                    {toast.body}
                  </p>
                  {toast.kind === 'radio' && (
                    <div
                      aria-hidden="true"
                      className="flex items-end gap-1 h-4 mt-2.5"
                    >
                      {[0, 0.12, 0.24, 0.08, 0.3, 0.16, 0.28, 0.05].map(
                        (delay, i) => (
                          <span
                            key={i}
                            className="dss-radio-bar w-1 h-full rounded-full bg-[#FF6B00]"
                            style={{ animationDelay: `${delay}s` }}
                          />
                        )
                      )}
                    </div>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
                className="p-1 text-[#9AA3B2] hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {!open && (
              <button
                type="button"
                onClick={() => {
                  setToast(null);
                  onOpen();
                }}
                className="mt-3 text-[11px] font-display italic font-bold uppercase tracking-[0.08em] text-[#FF6B00] hover:underline cursor-pointer"
              >
                Open Classified Pit Wall →
              </button>
            )}
          </div>
        </div>
      )}

      {/* Classified Pit Wall Modal */}
      {open && (
        <div
          className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Classified Pit Wall"
          onClick={resetGameOnClose}
        >
          <div
            data-keep-dark="true"
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#0D0F15] border border-[#FF6B00]/45 rounded-lg p-6 space-y-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="font-mono-num text-[11px] tracking-[0.14em] uppercase text-[#FF6B00]">
                  CLEARANCE GRANTED · {foundCount} / {SECRET_META.length} SECRETS FOUND
                </p>
                <h2 className="font-display-italic text-3xl sm:text-4xl uppercase text-[#F5F7FA] mt-0.5 leading-none">
                  Classified Pit Wall
                </h2>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    persistState((prev) => ({
                      ...prev,
                      soundEnabled: !prev.soundEnabled,
                    }))
                  }
                  aria-label={state.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                  className="p-2 rounded-sm border border-white/12 bg-[#141720] text-[#D1D7E0] hover:border-[#FF6B00]/60 cursor-pointer"
                >
                  {state.soundEnabled ? (
                    <Volume2 className="w-4 h-4" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[#9AA3B2]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={resetGameOnClose}
                  aria-label="Close Classified Pit Wall"
                  className="p-2 rounded-sm text-[#9AA3B2] hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Start Lights Reaction Game */}
            <div className="rounded-md border border-white/12 bg-[#12151E] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-display italic font-bold text-lg uppercase text-[#F5F7FA]">
                    Start Lights Launch Test
                  </p>
                  <p className="text-xs text-[#9AA3B2]">
                    Tap when all 5 red lights go out. Beat 260 ms for a secret badge.
                  </p>
                </div>
                {state.bestReactionMs !== null && (
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-[0.1em] text-[#9AA3B2]">
                      Personal Best
                    </p>
                    <p className="font-mono-num text-sm font-bold text-[#FF6B00]">
                      {state.bestReactionMs} ms
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-center gap-3 py-4 rounded-sm bg-[#090B0F] border border-white/8">
                {[1, 2, 3, 4, 5].map((n) => {
                  const isLit = lightPhase === 'arming' && litCount >= n;
                  const isGo = lightPhase === 'ready';
                  return (
                    <div
                      key={n}
                      className="w-10 h-14 rounded-sm bg-[#151922] border border-white/10 flex flex-col items-center justify-center gap-1.5"
                    >
                      <span
                        className={`w-6 h-6 rounded-full border-2 transition-all duration-75 ${
                          isLit
                            ? 'bg-red-500 border-red-300 shadow-[0_0_18px_rgba(239,68,68,0.95)]'
                            : isGo
                              ? 'bg-emerald-500 border-emerald-300 shadow-[0_0_14px_rgba(16,185,129,0.9)]'
                              : 'bg-[#262A36] border-white/10'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-h-[38px]">
                  {lightPhase === 'idle' && (
                    <p className="text-xs text-[#9AA3B2]">
                      Ready on the grid. Hit Start to arm the gantry.
                    </p>
                  )}
                  {lightPhase === 'arming' && (
                    <p className="text-xs font-semibold text-red-400">
                      Wait for lights out… don&apos;t jump the start!
                    </p>
                  )}
                  {lightPhase === 'ready' && (
                    <p className="font-display italic font-bold text-lg uppercase text-emerald-400">
                      GO! GO! GO! TAP NOW!
                    </p>
                  )}
                  {lightPhase === 'jump' && (
                    <p className="font-display italic font-bold text-sm uppercase text-[#FF6B00]">
                      Jump start! 5-second penalty from Race Direction.
                    </p>
                  )}
                  {lightPhase === 'done' && reactionMs !== null && verdict && (
                    <p className="text-sm font-mono-num text-[#F5F7FA]">
                      {reactionMs} ms{' '}
                      <span className={`font-sans font-semibold ml-1.5 ${verdict.tone}`}>
                        · {verdict.label}
                      </span>
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleLaunchClick}
                  className={`px-5 py-2.5 rounded-sm font-display italic font-bold text-sm tracking-[0.08em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                    lightPhase === 'ready'
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-[#0A0B0E]'
                      : lightPhase === 'arming'
                        ? 'bg-red-600 hover:bg-red-500 text-white'
                        : 'bg-[#FF6B00] hover:bg-[#E05E00] text-white'
                  }`}
                >
                  {lightPhase === 'arming'
                    ? 'TAP ON LIGHTS OUT'
                    : lightPhase === 'ready'
                      ? 'LAUNCH!'
                      : lightPhase === 'idle'
                        ? 'Start Sequence'
                        : 'Try Again'}
                </button>
              </div>
            </div>

            {/* Fun Toys & Visual Modes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={triggerOtsBoost}
                className="text-left p-4 rounded-md border border-white/12 bg-[#12151E] hover:border-[#FF6B00]/60 transition-colors cursor-pointer flex items-center gap-3"
              >
                <div className="w-9 h-9 rounded-sm bg-[#FF6B00]/15 text-[#FF6B00] flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-display italic font-bold text-sm uppercase text-[#F5F7FA]">
                    Fire OTS Boost
                  </p>
                  <p className="text-[11px] text-[#9AA3B2]">
                    Trigger an overtake sweep across the screen
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={triggerRadioCall}
                className="text-left p-4 rounded-md border border-white/12 bg-[#12151E] hover:border-[#FF6B00]/60 transition-colors cursor-pointer flex items-center gap-3"
              >
                <div className="w-9 h-9 rounded-sm bg-[#FF6B00]/15 text-[#FF6B00] flex items-center justify-center shrink-0">
                  <Radio className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-display italic font-bold text-sm uppercase text-[#F5F7FA]">
                    Random Team Radio
                  </p>
                  <p className="text-[11px] text-[#9AA3B2] truncate">
                    {activeRadio.channel}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  persistState((prev) => ({
                    ...prev,
                    telemetryMode: !prev.telemetryMode,
                  }))
                }
                aria-pressed={state.telemetryMode}
                className={`text-left p-4 rounded-md border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                  state.telemetryMode
                    ? 'border-[#FF6B00] bg-[#FF6B00]/12'
                    : 'border-white/12 bg-[#12151E] hover:border-white/25'
                }`}
              >
                <div>
                  <p className="font-display italic font-bold text-sm uppercase text-[#F5F7FA]">
                    Telemetry Grid Overlay
                  </p>
                  <p className="text-[11px] text-[#9AA3B2]">
                    Subtle pit-wall HUD scanlines
                  </p>
                </div>
                <span
                  className={`text-[10px] font-mono-num font-bold uppercase px-2 py-0.5 rounded-xs ${
                    state.telemetryMode
                      ? 'bg-[#FF6B00] text-white'
                      : 'bg-white/10 text-[#9AA3B2]'
                  }`}
                >
                  {state.telemetryMode ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                disabled={!codebreakerUnlocked}
                onClick={() =>
                  persistState((prev) => ({
                    ...prev,
                    goldMode: !prev.goldMode,
                  }))
                }
                aria-pressed={state.goldMode}
                className={`text-left p-4 rounded-md border transition-colors flex items-center justify-between gap-3 ${
                  !codebreakerUnlocked
                    ? 'border-white/8 bg-[#12151E]/60 opacity-65 cursor-not-allowed'
                    : state.goldMode
                      ? 'border-[#F5B301] bg-[#F5B301]/12 cursor-pointer'
                      : 'border-white/12 bg-[#12151E] hover:border-[#F5B301]/60 cursor-pointer'
                }`}
              >
                <div>
                  <p className="font-display italic font-bold text-sm uppercase text-[#F5F7FA] inline-flex items-center gap-1.5">
                    {!codebreakerUnlocked && <Lock className="w-3.5 h-3.5 text-[#9AA3B2]" />}
                    Golden Lap Accent
                  </p>
                  <p className="text-[11px] text-[#9AA3B2]">
                    {codebreakerUnlocked
                      ? 'Swap header glow to championship gold'
                      : 'Unlock the Codebreaker secret first'}
                  </p>
                </div>
                {codebreakerUnlocked && (
                  <span
                    className={`text-[10px] font-mono-num font-bold uppercase px-2 py-0.5 rounded-xs ${
                      state.goldMode
                        ? 'bg-[#F5B301] text-[#0A0B0E]'
                        : 'bg-white/10 text-[#9AA3B2]'
                    }`}
                  >
                    {state.goldMode ? 'ON' : 'OFF'}
                  </span>
                )}
              </button>
            </div>

            {/* Secrets Checklist */}
            <div className="space-y-2.5 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between">
                <p className="font-display italic font-bold text-xs tracking-[0.1em] uppercase text-[#D1D7E0] inline-flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-[#F5B301]" />
                  Secret Vault ({foundCount} / {SECRET_META.length})
                </p>
                <button
                  type="button"
                  onClick={() => triggerConfetti()}
                  className="text-[11px] font-semibold text-[#9AA3B2] hover:text-[#F5F7FA] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Flag className="w-3 h-3" />
                  Wave Chequered Flag
                </button>
              </div>

              <div className="divide-y divide-white/8 border border-white/10 rounded-md bg-[#12151E]">
                {SECRET_META.map((item) => {
                  const found = state.discovered.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className="px-4 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-semibold ${
                            found ? 'text-[#F5F7FA]' : 'text-[#9AA3B2]'
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[#6B7485] truncate">
                          {item.hint}
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-mono-num font-bold uppercase px-2 py-0.5 rounded-xs shrink-0 ${
                          found
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-white/5 text-[#6B7485] border border-white/8'
                        }`}
                      >
                        {found ? 'FOUND' : 'LOCKED'}
                      </span>
                    </div>
                  );
                })}
              </div>

              {(state.telemetryMode || state.goldMode || foundCount > 0) && (
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      persistState(() => DEFAULT_SECRET_STATE);
                    }}
                    className="text-[11px] text-[#9AA3B2] hover:text-[#FF6B00] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset visual modes &amp; secrets
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
