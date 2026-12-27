import {
  Image as ImageIcon,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { D2_DRIVERS, D2_TEAMS, D2Driver, D2Team } from '../data/d2Data';
import { DRIVERS, TEAMS } from '../data/leagueData';
import {
  LeagueDriverOverride,
  LeagueTeamOverride,
  slugifyRosterId,
} from '../lib/roster';
import { Driver, DriverRole, Team, TierMode } from '../types/league';

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;
const SAFE_DATA_IMAGE_RE = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const SAFE_ASSET_RE = /^\/assets\/[a-zA-Z0-9_\-./]+$/;
const MAX_LOGO_TARGET_CHARS = 135000;
const MAX_LOGO_RULE_CHARS = 160000;

function isValidLogoUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length <= 200 && SAFE_ASSET_RE.test(trimmed)) return true;
  if (trimmed.length <= 500 && trimmed.startsWith('https://')) return true;
  if (trimmed.length <= MAX_LOGO_RULE_CHARS && SAFE_DATA_IMAGE_RE.test(trimmed)) {
    return true;
  }
  return false;
}

async function compressTeamLogo(file: File): Promise<string> {
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Logo file is larger than 15 MB. Please pick a smaller image.');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read that image. Try JPEG, PNG, or WebP.'));
      el.src = objectUrl;
    });
    const sizes = [320, 240, 180];
    const qualities = [0.82, 0.7, 0.56];
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable in this browser.');

    for (const size of sizes) {
      const scale = Math.min(1, size / Math.max(img.naturalWidth, img.naturalHeight));
      const width = Math.max(1, Math.round(img.naturalWidth * scale));
      const height = Math.max(1, Math.round(img.naturalHeight * scale));
      canvas.width = width;
      canvas.height = height;
      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      for (const quality of qualities) {
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length <= MAX_LOGO_TARGET_CHARS && SAFE_DATA_IMAGE_RE.test(dataUrl)) {
          return dataUrl;
        }
      }
    }
    throw new Error('Logo is too detailed to save cleanly. Try a simpler image.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export type SaveTeamInput = Omit<LeagueTeamOverride, 'updatedBy' | 'createdAt' | 'updatedAt'>;
export type SaveDriverInput = Omit<LeagueDriverOverride, 'updatedBy' | 'createdAt' | 'updatedAt'>;

interface TeamEditorModalProps {
  open: boolean;
  initialTier: TierMode;
  initialTarget?: { section: 'teams' | 'drivers'; id: string } | null;
  d1Teams: Team[];
  d1Drivers: Driver[];
  d2Teams: D2Team[];
  d2Drivers: D2Driver[];
  teamOverrides: LeagueTeamOverride[];
  driverOverrides: LeagueDriverOverride[];
  onClose: () => void;
  onSaveTeam: (payload: SaveTeamInput) => Promise<void>;
  onDeleteTeamOverride: (entryId: string) => Promise<void>;
  onSaveDriver: (payload: SaveDriverInput) => Promise<void>;
  onDeleteDriverOverride: (entryId: string) => Promise<void>;
}

const DEFAULT_TEAM_FORM = {
  teamId: '',
  isNew: true,
  isBuiltIn: false,
  name: '',
  shortName: '',
  primaryColor: '#FF6B00',
  secondaryColor: '#FFFFFF',
  tertiaryColor: '',
  colorLabels: '',
  engineSpec: 'Honda / Toyota SF23',
  base: '',
  teamType: 'Independent Team' as 'Academy Team' | 'Independent Team',
  description: '',
  logoUrl: '',
  fantasyPrice: '20.0',
};

const DEFAULT_DRIVER_FORM = {
  driverId: '',
  isNew: true,
  isBuiltIn: false,
  teamId: '',
  name: '',
  shortCode: '',
  number: '',
  role: 'Main Driver' as DriverRole,
  fantasyPrice: '20.0',
  nationality: '',
  chassis: 'Dallara SF23',
  academyAffiliation: '',
};

export function TeamEditorModal({
  open,
  initialTier,
  initialTarget = null,
  d1Teams,
  d1Drivers,
  d2Teams,
  d2Drivers,
  teamOverrides,
  driverOverrides,
  onClose,
  onSaveTeam,
  onDeleteTeamOverride,
  onSaveDriver,
  onDeleteDriverOverride,
}: TeamEditorModalProps) {
  const logoFileRef = useRef<HTMLInputElement | null>(null);
  const wasOpenRef = useRef(false);
  const [tier, setTier] = useState<TierMode>(initialTier);
  const [section, setSection] = useState<'teams' | 'drivers'>('teams');
  const [teamForm, setTeamForm] = useState<typeof DEFAULT_TEAM_FORM | null>(null);
  const [driverForm, setDriverForm] = useState<typeof DEFAULT_DRIVER_FORM | null>(null);
  const [driverTeamFilter, setDriverTeamFilter] = useState<string>('all');
  const [logoUploading, setLogoUploading] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const opening = open && !wasOpenRef.current;
    wasOpenRef.current = open;
    if (!opening) return;

    const targetTier = initialTier;
    const isD1 = targetTier === 'd1';
    const teamsList = isD1 ? d1Teams : d2Teams;
    const driversList = isD1 ? d1Drivers : d2Drivers;
    const builtInTeams = new Set((isD1 ? TEAMS : D2_TEAMS).map((t) => t.id));
    const builtInDrivers = new Set((isD1 ? DRIVERS : D2_DRIVERS).map((d) => d.id));

    setTier(targetTier);
    setDriverTeamFilter('all');
    setConfirmRemoveId(null);
    setFeedback(null);
    setTeamForm(null);
    setDriverForm(null);

    if (initialTarget?.section === 'teams') {
      const team = teamsList.find((t) => t.id === initialTarget.id);
      setSection('teams');
      if (team) {
        const d1t = team as Team;
        const d2t = team as D2Team;
        setTeamForm({
          teamId: team.id,
          isNew: false,
          isBuiltIn: builtInTeams.has(team.id),
          name: team.name,
          shortName: team.shortName,
          primaryColor: HEX_RE.test(team.primaryColor) ? team.primaryColor : '#FF6B00',
          secondaryColor: HEX_RE.test(team.secondaryColor) ? team.secondaryColor : '#FFFFFF',
          tertiaryColor:
            isD1 && d1t.tertiaryColor && HEX_RE.test(d1t.tertiaryColor) ? d1t.tertiaryColor : '',
          colorLabels: isD1 ? d1t.colorLabels || '' : '',
          engineSpec: isD1 ? d1t.engineSpec || '' : '',
          base: isD1 ? d1t.base || '' : '',
          teamType: !isD1 ? d2t.type : 'Independent Team',
          description: isD1 ? d1t.description || '' : '',
          logoUrl: team.logoUrl || '',
          fantasyPrice: String(team.fantasyPrice),
        });
      }
    } else if (initialTarget?.section === 'drivers') {
      const driver = driversList.find((d) => d.id === initialTarget.id);
      setSection('drivers');
      if (driver) {
        const d1d = driver as Driver;
        const d2d = driver as D2Driver;
        setDriverForm({
          driverId: driver.id,
          isNew: false,
          isBuiltIn: builtInDrivers.has(driver.id),
          teamId: driver.teamId,
          name: driver.name,
          shortCode: isD1 ? d1d.shortCode || '' : '',
          number: driver.number || '',
          role: driver.role,
          fantasyPrice: String(driver.fantasyPrice),
          nationality: isD1 ? d1d.nationality || '' : '',
          chassis: isD1 ? d1d.chassis || 'Dallara SF23' : 'Dallara SF23',
          academyAffiliation: !isD1 ? d2d.academyAffiliation || '' : '',
        });
      }
    } else {
      setSection('teams');
    }
  }, [open, initialTier, initialTarget, d1Teams, d1Drivers, d2Teams, d2Drivers]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving && !logoUploading) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, saving, logoUploading, onClose]);

  const activeTeams = useMemo(
    () => (tier === 'd1' ? d1Teams : d2Teams),
    [tier, d1Teams, d2Teams]
  );
  const activeDrivers = useMemo(
    () => (tier === 'd1' ? d1Drivers : d2Drivers),
    [tier, d1Drivers, d2Drivers]
  );
  const builtInTeamIds = useMemo(
    () => new Set((tier === 'd1' ? TEAMS : D2_TEAMS).map((t) => t.id)),
    [tier]
  );
  const builtInDriverIds = useMemo(
    () => new Set((tier === 'd1' ? DRIVERS : D2_DRIVERS).map((d) => d.id)),
    [tier]
  );
  const teamOverrideMap = useMemo(() => {
    const m = new Map<string, LeagueTeamOverride>();
    for (const ov of teamOverrides) {
      if (ov.tier === tier) m.set(ov.teamId, ov);
    }
    return m;
  }, [teamOverrides, tier]);
  const driverOverrideMap = useMemo(() => {
    const m = new Map<string, LeagueDriverOverride>();
    for (const ov of driverOverrides) {
      if (ov.tier === tier) m.set(ov.driverId, ov);
    }
    return m;
  }, [driverOverrides, tier]);

  const hiddenBuiltInTeams = useMemo(
    () =>
      Array.from(teamOverrideMap.values()).filter(
        (ov) => !ov.active && builtInTeamIds.has(ov.teamId)
      ),
    [teamOverrideMap, builtInTeamIds]
  );
  const hiddenBuiltInDrivers = useMemo(
    () =>
      Array.from(driverOverrideMap.values()).filter(
        (ov) => !ov.active && builtInDriverIds.has(ov.driverId)
      ),
    [driverOverrideMap, builtInDriverIds]
  );

  if (!open) return null;

  const startEditTeam = (team: Team | D2Team) => {
    setFeedback(null);
    setConfirmRemoveId(null);
    const isD1 = tier === 'd1';
    const d1t = team as Team;
    const d2t = team as D2Team;
    setTeamForm({
      teamId: team.id,
      isNew: false,
      isBuiltIn: builtInTeamIds.has(team.id),
      name: team.name,
      shortName: team.shortName,
      primaryColor: HEX_RE.test(team.primaryColor) ? team.primaryColor : '#FF6B00',
      secondaryColor: HEX_RE.test(team.secondaryColor) ? team.secondaryColor : '#FFFFFF',
      tertiaryColor: isD1 && d1t.tertiaryColor && HEX_RE.test(d1t.tertiaryColor) ? d1t.tertiaryColor : '',
      colorLabels: isD1 ? d1t.colorLabels || '' : '',
      engineSpec: isD1 ? d1t.engineSpec || '' : '',
      base: isD1 ? d1t.base || '' : '',
      teamType: !isD1 ? d2t.type : 'Independent Team',
      description: isD1 ? d1t.description || '' : '',
      logoUrl: team.logoUrl || '',
      fantasyPrice: String(team.fantasyPrice),
    });
  };

  const startNewTeam = () => {
    setFeedback(null);
    setConfirmRemoveId(null);
    setTeamForm({ ...DEFAULT_TEAM_FORM });
  };

  const startEditDriver = (driver: Driver | D2Driver) => {
    setFeedback(null);
    setConfirmRemoveId(null);
    const isD1 = tier === 'd1';
    const d1d = driver as Driver;
    const d2d = driver as D2Driver;
    setDriverForm({
      driverId: driver.id,
      isNew: false,
      isBuiltIn: builtInDriverIds.has(driver.id),
      teamId: driver.teamId,
      name: driver.name,
      shortCode: isD1 ? d1d.shortCode || '' : '',
      number: driver.number || '',
      role: driver.role,
      fantasyPrice: String(driver.fantasyPrice),
      nationality: isD1 ? d1d.nationality || '' : '',
      chassis: isD1 ? d1d.chassis || 'Dallara SF23' : 'Dallara SF23',
      academyAffiliation: !isD1 ? d2d.academyAffiliation || '' : '',
    });
  };

  const startNewDriver = () => {
    setFeedback(null);
    setConfirmRemoveId(null);
    setDriverForm({
      ...DEFAULT_DRIVER_FORM,
      teamId:
        driverTeamFilter !== 'all'
          ? driverTeamFilter
          : activeTeams[0]?.id || '',
    });
  };

  const handleLogoFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !teamForm) return;
    setFeedback(null);
    setLogoUploading(true);
    try {
      const dataUrl = await compressTeamLogo(file);
      setTeamForm((prev) => (prev ? { ...prev, logoUrl: dataUrl } : prev));
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not load that logo image.',
      });
    } finally {
      setLogoUploading(false);
      e.target.value = '';
    }
  };

  const handleTeamSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!teamForm) return;
    setFeedback(null);

    const name = teamForm.name.trim();
    const shortName = teamForm.shortName.trim().toUpperCase();
    const price = Number(teamForm.fantasyPrice);
    const primary = teamForm.primaryColor.trim();
    const secondary = teamForm.secondaryColor.trim();
    const tertiary = teamForm.tertiaryColor.trim();
    const logoUrl = teamForm.logoUrl.trim();

    if (name.length < 2 || name.length > 48) {
      setFeedback({ type: 'error', text: 'Team name must be between 2 and 48 characters.' });
      return;
    }
    if (shortName.length < 2 || shortName.length > 6) {
      setFeedback({ type: 'error', text: 'Short code must be between 2 and 6 characters.' });
      return;
    }
    if (!HEX_RE.test(primary) || !HEX_RE.test(secondary)) {
      setFeedback({ type: 'error', text: 'Primary and secondary colours must be valid hex codes (e.g. #FF6B00).' });
      return;
    }
    if (tertiary && !HEX_RE.test(tertiary)) {
      setFeedback({ type: 'error', text: 'Third colour must be blank or a valid hex code (e.g. #FFFFFF).' });
      return;
    }
    if (!Number.isFinite(price) || price < 0.5 || price > 100) {
      setFeedback({ type: 'error', text: 'Fantasy value must be between 0.5 and 100.0 ($M).' });
      return;
    }
    if (!isValidLogoUrl(logoUrl)) {
      setFeedback({
        type: 'error',
        text: 'Logo must be an uploaded photo, an https:// link, or left blank.',
      });
      return;
    }

    const teamId = teamForm.isNew ? slugifyRosterId(name, 'team') : teamForm.teamId;
    const entryId = `${tier}_${teamId}`;

    setSaving(true);
    try {
      await onSaveTeam({
        entryId,
        tier,
        teamId,
        name,
        shortName,
        primaryColor: primary,
        secondaryColor: secondary,
        ...(tertiary ? { tertiaryColor: tertiary } : {}),
        colorLabels: teamForm.colorLabels.trim().slice(0, 60),
        engineSpec: teamForm.engineSpec.trim().slice(0, 60),
        base: teamForm.base.trim().slice(0, 60),
        teamType: teamForm.teamType,
        description: teamForm.description.trim().slice(0, 400),
        logoUrl,
        fantasyPrice: Number(price.toFixed(1)),
        active: true,
      });
      setTeamForm(null);
      setFeedback({ type: 'success', text: `${name} saved live for all visitors.` });
    } catch {
      setFeedback({ type: 'error', text: 'Could not save team. Check your editor permissions and try again.' });
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveTeam = async (team: Team | D2Team) => {
    const entryId = `${tier}_${team.id}`;
    setSaving(true);
    setFeedback(null);
    try {
      if (builtInTeamIds.has(team.id)) {
        const isD1 = tier === 'd1';
        const d1t = team as Team;
        const d2t = team as D2Team;
        await onSaveTeam({
          entryId,
          tier,
          teamId: team.id,
          name: team.name.slice(0, 48),
          shortName: team.shortName.slice(0, 6),
          primaryColor: HEX_RE.test(team.primaryColor) ? team.primaryColor : '#FF6B00',
          secondaryColor: HEX_RE.test(team.secondaryColor) ? team.secondaryColor : '#FFFFFF',
          colorLabels: isD1 ? (d1t.colorLabels || '').slice(0, 60) : '',
          engineSpec: isD1 ? (d1t.engineSpec || '').slice(0, 60) : '',
          base: isD1 ? (d1t.base || '').slice(0, 60) : '',
          teamType: !isD1 ? d2t.type : 'Independent Team',
          description: isD1 ? (d1t.description || '').slice(0, 400) : '',
          logoUrl: isValidLogoUrl(team.logoUrl || '') ? team.logoUrl || '' : '',
          fantasyPrice: Math.min(100, Math.max(0.5, Number(team.fantasyPrice) || 20)),
          active: false,
        });
        setFeedback({ type: 'success', text: `${team.name} hidden from the live grid. You can restore it below anytime.` });
      } else {
        await onDeleteTeamOverride(entryId);
        setFeedback({ type: 'success', text: `${team.name} deleted.` });
      }
      setTeamForm(null);
      setConfirmRemoveId(null);
    } catch {
      setFeedback({ type: 'error', text: 'Could not remove team. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const handleResetTeam = async (teamId: string, name: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      await onDeleteTeamOverride(`${tier}_${teamId}`);
      setTeamForm(null);
      setFeedback({ type: 'success', text: `${name} restored to default.` });
    } catch {
      setFeedback({ type: 'error', text: 'Could not reset team.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDriverSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!driverForm) return;
    setFeedback(null);

    const name = driverForm.name.trim();
    const price = Number(driverForm.fantasyPrice);
    if (name.length < 2 || name.length > 40) {
      setFeedback({ type: 'error', text: 'Driver name must be between 2 and 40 characters.' });
      return;
    }
    if (!driverForm.teamId) {
      setFeedback({ type: 'error', text: 'Choose a team for this driver.' });
      return;
    }
    if (!Number.isFinite(price) || price < 0.5 || price > 100) {
      setFeedback({ type: 'error', text: 'Fantasy value must be between 0.5 and 100.0 ($M).' });
      return;
    }

    const driverId = driverForm.isNew
      ? slugifyRosterId(name, 'driver')
      : driverForm.driverId;
    const entryId = `${tier}_${driverId}`;

    setSaving(true);
    try {
      await onSaveDriver({
        entryId,
        tier,
        driverId,
        teamId: driverForm.teamId,
        name,
        shortCode: (driverForm.shortCode.trim() || name.slice(0, 3)).toUpperCase().slice(0, 6),
        number: (driverForm.number.trim() || 'TBC').slice(0, 6),
        role: tier === 'd2' && driverForm.role === 'Roster Driver' ? 'Main Driver' : driverForm.role,
        fantasyPrice: Number(price.toFixed(1)),
        nationality: driverForm.nationality.trim().slice(0, 40),
        chassis: driverForm.chassis.trim().slice(0, 48),
        academyAffiliation: driverForm.academyAffiliation.trim().slice(0, 48),
        active: true,
      });
      setDriverForm(null);
      setFeedback({ type: 'success', text: `${name} saved live for all visitors.` });
    } catch {
      setFeedback({ type: 'error', text: 'Could not save driver. Check your editor permissions and try again.' });
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveDriver = async (driver: Driver | D2Driver) => {
    const entryId = `${tier}_${driver.id}`;
    setSaving(true);
    setFeedback(null);
    try {
      if (builtInDriverIds.has(driver.id)) {
        const isD1 = tier === 'd1';
        const d1d = driver as Driver;
        const d2d = driver as D2Driver;
        await onSaveDriver({
          entryId,
          tier,
          driverId: driver.id,
          teamId: driver.teamId,
          name: driver.name.slice(0, 40),
          shortCode: isD1 ? (d1d.shortCode || '').slice(0, 6) : '',
          number: (driver.number || 'TBC').slice(0, 6),
          role: driver.role,
          fantasyPrice: Math.min(100, Math.max(0.5, Number(driver.fantasyPrice) || 20)),
          nationality: isD1 ? (d1d.nationality || '').slice(0, 40) : '',
          chassis: isD1 ? (d1d.chassis || 'Dallara SF23').slice(0, 48) : 'Dallara SF23',
          academyAffiliation: !isD1 ? (d2d.academyAffiliation || '').slice(0, 48) : '',
          active: false,
        });
        setFeedback({ type: 'success', text: `${driver.name} hidden from the live grid. You can restore them below anytime.` });
      } else {
        await onDeleteDriverOverride(entryId);
        setFeedback({ type: 'success', text: `${driver.name} deleted.` });
      }
      setDriverForm(null);
      setConfirmRemoveId(null);
    } catch {
      setFeedback({ type: 'error', text: 'Could not remove driver. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const handleResetDriver = async (driverId: string, name: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      await onDeleteDriverOverride(`${tier}_${driverId}`);
      setDriverForm(null);
      setFeedback({ type: 'success', text: `${name} restored to default.` });
    } catch {
      setFeedback({ type: 'error', text: 'Could not reset driver.' });
    } finally {
      setSaving(false);
    }
  };

  const filteredDrivers = activeDrivers.filter((d) =>
    driverTeamFilter === 'all' ? true : d.teamId === driverTeamFilter
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Team and Driver Editor"
      onClick={() => !saving && !logoUploading && onClose()}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-[#12141A] border border-white/12 rounded-lg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-[#12141A] border-b border-white/10 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-[#FF6B00] shrink-0" />
            <div>
              <p className="font-display italic font-bold text-[11px] tracking-[0.12em] uppercase text-[#FF6B00]">
                Editors Only · Live Roster
              </p>
              <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA] leading-none">
                Team &amp; Driver Editor
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#0A0B0E] border border-white/12 rounded-sm">
              {(['d1', 'd2'] as TierMode[]).map((tMode) => (
                <button
                  key={tMode}
                  type="button"
                  onClick={() => {
                    setTier(tMode);
                    setTeamForm(null);
                    setDriverForm(null);
                    setDriverTeamFilter('all');
                    setConfirmRemoveId(null);
                    setFeedback(null);
                  }}
                  className={`px-3 py-1 font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-xs transition-colors cursor-pointer ${
                    tier === tMode
                      ? 'bg-[#FF6B00] text-white'
                      : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                  }`}
                >
                  {tMode === 'd1' ? 'DSS1 (D1)' : 'DSS2 (D2)'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close team editor"
              className="p-2 text-[#9AA3B2] hover:text-white rounded-sm cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Sub-tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#0A0B0E] border border-white/10 rounded-sm">
              <button
                type="button"
                onClick={() => {
                  setSection('teams');
                  setDriverForm(null);
                  setConfirmRemoveId(null);
                }}
                className={`px-4 py-1.5 font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-xs transition-colors cursor-pointer ${
                  section === 'teams'
                    ? 'bg-[#1E222D] text-[#F5F7FA]'
                    : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                }`}
              >
                Teams ({activeTeams.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setSection('drivers');
                  setTeamForm(null);
                  setConfirmRemoveId(null);
                }}
                className={`px-4 py-1.5 font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  section === 'drivers'
                    ? 'bg-[#1E222D] text-[#F5F7FA]'
                    : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Drivers ({activeDrivers.length})
              </button>
            </div>

            {section === 'teams' && !teamForm && (
              <button
                type="button"
                onClick={startNewTeam}
                className="px-4 py-2 bg-[#FF6B00] hover:bg-[#E05E00] text-white font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Team
              </button>
            )}

            {section === 'drivers' && !driverForm && (
              <button
                type="button"
                disabled={activeTeams.length === 0}
                onClick={startNewDriver}
                className="px-4 py-2 bg-[#FF6B00] hover:bg-[#E05E00] disabled:opacity-50 text-white font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Driver
              </button>
            )}
          </div>

          {feedback && (
            <p
              role="alert"
              className={`text-xs font-medium px-3.5 py-2.5 rounded-sm border ${
                feedback.type === 'success'
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                  : 'border-[#FF6B00]/40 bg-[#FF6B00]/10 text-[#FF6B00]'
              }`}
            >
              {feedback.text}
            </p>
          )}

          {/* TEAMS SECTION */}
          {section === 'teams' && (
            teamForm ? (
              <form
                onSubmit={handleTeamSubmit}
                className="border border-white/12 bg-[#0A0B0E] rounded-md p-5 space-y-5"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h3 className="font-display-italic text-2xl uppercase text-[#F5F7FA]">
                    {teamForm.isNew ? 'Add New Team' : `Edit ${teamForm.name}`}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setTeamForm(null)}
                    className="text-xs text-[#9AA3B2] hover:text-white cursor-pointer"
                  >
                    ← Back to list
                  </button>
                </div>

                {/* Logo upload */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-3 flex items-center gap-3">
                    <div
                      data-keep-dark
                      className="w-16 h-16 rounded-sm border border-white/15 overflow-hidden shrink-0 flex items-center justify-center font-display italic font-bold text-sm text-white"
                      style={{
                        backgroundColor:
                          teamForm.logoUrl && isValidLogoUrl(teamForm.logoUrl)
                            ? '#0A0B0E'
                            : teamForm.primaryColor,
                      }}
                    >
                      {teamForm.logoUrl && isValidLogoUrl(teamForm.logoUrl) ? (
                        <img
                          src={teamForm.logoUrl}
                          alt="Team logo preview"
                          className="w-full h-full object-contain p-0.5"
                        />
                      ) : (
                        teamForm.shortName.slice(0, 4) || 'LOGO'
                      )}
                    </div>
                  </div>
                  <div className="sm:col-span-9 space-y-2">
                    <input
                      ref={logoFileRef}
                      type="file"
                      accept="image/*"
                      onChange={handleLogoFileChange}
                      className="sr-only"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={logoUploading}
                        onClick={() => logoFileRef.current?.click()}
                        className="px-3.5 py-2 bg-[#1A1E27] hover:bg-[#232936] border border-white/15 text-xs font-semibold text-[#F5F7FA] rounded-sm inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#FF6B00]" />
                        {logoUploading ? 'Preparing…' : 'Upload from Photos'}
                      </button>
                      {teamForm.logoUrl && (
                        <button
                          type="button"
                          onClick={() => setTeamForm({ ...teamForm, logoUrl: '' })}
                          className="px-3 py-2 text-xs text-[#9AA3B2] hover:text-[#FF6B00] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          Clear Logo
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-[#9AA3B2]">
                      Pick an image from your photos or files to replace the team logo.
                    </p>
                    <input
                      type="text"
                      maxLength={500}
                      value={teamForm.logoUrl.startsWith('data:') ? '' : teamForm.logoUrl}
                      onChange={(e) => setTeamForm({ ...teamForm, logoUrl: e.target.value })}
                      placeholder={
                        teamForm.logoUrl.startsWith('data:')
                          ? 'Uploaded photo attached (paste https:// to replace)'
                          : 'Or paste https:// logo link (optional)'
                      }
                      className="w-full px-3 py-1.5 bg-[#12141A] border border-white/12 rounded-sm text-xs text-[#F5F7FA] placeholder:text-[#6B7485]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-[#9AA3B2] mb-1">Team Name</label>
                    <input
                      type="text"
                      maxLength={48}
                      value={teamForm.name}
                      onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
                      className="w-full px-3 py-2 bg-[#12141A] border border-white/12 rounded-sm text-sm text-[#F5F7FA]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9AA3B2] mb-1">Short Code</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={teamForm.shortName}
                      onChange={(e) => setTeamForm({ ...teamForm, shortName: e.target.value.toUpperCase() })}
                      placeholder="e.g. ENX"
                      className="w-full px-3 py-2 bg-[#12141A] border border-white/12 rounded-sm text-sm font-mono-num uppercase text-[#F5F7FA]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-[#9AA3B2] mb-1">Primary Colour</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={HEX_RE.test(teamForm.primaryColor) ? teamForm.primaryColor : '#FF6B00'}
                        onChange={(e) => setTeamForm({ ...teamForm, primaryColor: e.target.value })}
                        className="w-9 h-9 rounded-sm bg-transparent border border-white/15 cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        maxLength={7}
                        value={teamForm.primaryColor}
                        onChange={(e) => setTeamForm({ ...teamForm, primaryColor: e.target.value })}
                        className="w-full px-3 py-2 bg-[#12141A] border border-white/12 rounded-sm text-xs font-mono-num text-[#F5F7FA]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#9AA3B2] mb-1">Secondary Colour</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={HEX_RE.test(teamForm.secondaryColor) ? teamForm.secondaryColor : '#FFFFFF'}
                        onChange={(e) => setTeamForm({ ...teamForm, secondaryColor: e.target.value })}
                        className="w-9 h-9 rounded-sm bg-transparent border border-white/15 cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        maxLength={7}
                        value={teamForm.secondaryColor}
                        onChange={(e) => setTeamForm({ ...teamForm, secondaryColor: e.target.value })}
                        className="w-full px-3 py-2 bg-[#12141A] border border-white/12 rounded-sm text-xs font-mono-num text-[#F5F7FA]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#9AA3B2] mb-1">Fantasy Value ($M)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="100"
                      value={teamForm.fantasyPrice}
                      onChange={(e) => setTeamForm({ ...teamForm, fantasyPrice: e.target.value })}
                      className="w-full px-3 py-2 bg-[#12141A] border border-white/12 rounded-sm text-sm font-mono-num text-[#F5F7FA]"
                    />
                  </div>
                </div>

                {tier === 'd1' ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs text-[#9AA3B2] mb-1">3rd Colour (optional)</label>
                        <input
                          type="text"
                          maxLength={7}
                          value={teamForm.tertiaryColor}
                          onChange={(e) => setTeamForm({ ...teamForm, tertiaryColor: e.target.value })}
                          placeholder="#FFFFFF"
                          className="w-full px-3 py-2 bg-[#12141A] border border-white/12 rounded-sm text-xs font-mono-num text-[#F5F7FA]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#9AA3B2] mb-1">Colour Label</label>
                        <input
                          type="text"
                          maxLength={60}
                          value={teamForm.colorLabels}
                          onChange={(e) => setTeamForm({ ...teamForm, colorLabels: e.target.value })}
                          placeholder="e.g. Red & White"
                          className="w-full px-3 py-2 bg-[#12141A] border border-white/12 rounded-sm text-sm text-[#F5F7FA]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#9AA3B2] mb-1">Engine / Spec</label>
                        <input
                          type="text"
                          maxLength={60}
                          value={teamForm.engineSpec}
                          onChange={(e) => setTeamForm({ ...teamForm, engineSpec: e.target.value })}
                          placeholder="Honda / Toyota SF23"
                          className="w-full px-3 py-2 bg-[#12141A] border border-white/12 rounded-sm text-sm text-[#F5F7FA]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-[#9AA3B2] mb-1">Description</label>
                      <textarea
                        rows={3}
                        maxLength={400}
                        value={teamForm.description}
                        onChange={(e) => setTeamForm({ ...teamForm, description: e.target.value })}
                        placeholder="Short team profile shown on the Teams page."
                        className="w-full px-3 py-2 bg-[#12141A] border border-white/12 rounded-sm text-sm text-[#F5F7FA]"
                      />
                    </div>
                  </>
                ) : (
                  <div>
                    <label className="block text-xs text-[#9AA3B2] mb-1">Team Type</label>
                    <select
                      value={teamForm.teamType}
                      onChange={(e) =>
                        setTeamForm({
                          ...teamForm,
                          teamType: e.target.value as 'Academy Team' | 'Independent Team',
                        })
                      }
                      className="w-full sm:w-64 px-3 py-2 bg-[#12141A] border border-white/12 rounded-sm text-sm text-[#F5F7FA]"
                    >
                      <option value="Independent Team">Independent Team</option>
                      <option value="Academy Team">Academy Team</option>
                    </select>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
                  <div className="flex flex-wrap items-center gap-2">
                    {!teamForm.isNew && teamForm.isBuiltIn && teamOverrideMap.has(teamForm.teamId) && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleResetTeam(teamForm.teamId, teamForm.name)}
                        className="px-3 py-2 text-xs text-[#9AA3B2] hover:text-[#F5F7FA] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset to Default
                      </button>
                    )}
                    {!teamForm.isNew && (
                      confirmRemoveId === teamForm.teamId ? (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => {
                            const target = activeTeams.find((t) => t.id === teamForm.teamId);
                            if (target) handleRemoveTeam(target);
                          }}
                          className="px-3 py-2 text-xs font-semibold bg-red-600 text-white rounded-sm cursor-pointer"
                        >
                          Confirm Remove
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => setConfirmRemoveId(teamForm.teamId)}
                          className="px-3 py-2 text-xs text-[#FF6B00] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {teamForm.isBuiltIn ? 'Hide Team' : 'Delete Team'}
                        </button>
                      )
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTeamForm(null)}
                      className="px-4 py-2 text-xs text-[#9AA3B2] hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving || logoUploading}
                      className="px-5 py-2 bg-[#FF6B00] hover:bg-[#E05E00] disabled:opacity-60 text-white font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm cursor-pointer"
                    >
                      {saving ? 'Saving…' : 'Save Live'}
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="divide-y divide-white/8 border border-white/10 rounded-md bg-[#0A0B0E]">
                  {activeTeams.map((team) => {
                    const count = activeDrivers.filter((d) => d.teamId === team.id).length;
                    const edited = teamOverrideMap.has(team.id);
                    return (
                      <div
                        key={team.id}
                        className="px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-3 h-8 rounded-[2px] shrink-0 border border-white/15"
                            style={{ backgroundColor: team.primaryColor }}
                          />
                          <div className="min-w-0">
                            <p className="font-display italic font-bold text-lg uppercase text-[#F5F7FA] leading-none truncate">
                              {team.name}{' '}
                              <span className="text-xs font-mono-num text-[#9AA3B2] font-normal">
                                {team.shortName}
                              </span>
                            </p>
                            <p className="text-[11px] text-[#9AA3B2] mt-1">
                              {count} {count === 1 ? 'driver' : 'drivers'} · ${team.fantasyPrice.toFixed(1)}M
                              {edited ? ' · Edited' : ''}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => startEditTeam(team)}
                          className="px-3 py-1.5 border border-white/15 bg-[#12141A] hover:border-[#FF6B00] text-xs font-semibold text-[#F5F7FA] rounded-sm inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5 text-[#FF6B00]" />
                          Edit
                        </button>
                      </div>
                    );
                  })}
                </div>

                {hiddenBuiltInTeams.length > 0 && (
                  <div className="border border-white/10 rounded-md bg-[#0A0B0E] p-4 space-y-2">
                    <p className="text-[11px] font-display italic font-bold uppercase tracking-[0.08em] text-[#9AA3B2]">
                      Hidden Default Teams
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {hiddenBuiltInTeams.map((ov) => (
                        <button
                          key={ov.entryId}
                          type="button"
                          disabled={saving}
                          onClick={() => handleResetTeam(ov.teamId, ov.name)}
                          className="px-3 py-1.5 border border-white/15 bg-[#12141A] hover:border-[#FF6B00] text-xs text-[#D1D7E0] rounded-sm inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3 text-[#FF6B00]" />
                          Restore {ov.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          )}

          {/* DRIVERS SECTION */}
          {section === 'drivers' && (
            driverForm ? (
              <form
                onSubmit={handleDriverSubmit}
                className="border border-white/12 bg-[#0A0B0E] rounded-md p-5 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h3 className="font-display-italic text-2xl uppercase text-[#F5F7FA]">
                    {driverForm.isNew ? 'Add New Driver' : `Edit ${driverForm.name}`}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setDriverForm(null)}
                    className="text-xs text-[#9AA3B2] hover:text-white cursor-pointer"
                  >
                    ← Back to list
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-[#9AA3B2] mb-1">Driver Name</label>
                    <input
                      type="text"
                      maxLength={40}
                      value={driverForm.name}
                      onChange={(e) => setDriverForm({ ...driverForm, name: e.target.value })}
                      className="w-full px-3 py-2 bg-[#12141A] border border-white/12 rounded-sm text-sm text-[#F5F7FA]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9AA3B2] mb-1">Car Number</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={driverForm.number}
                      onChange={(e) => setDriverForm({ ...driverForm, number: e.target.value })}
                      placeholder="e.g. 44"
                      className="w-full px-3 py-2 bg-[#12141A] border border-white/12 rounded-sm text-sm font-mono-num text-[#F5F7FA]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-[#9AA3B2] mb-1">Team</label>
                    <select
                      value={driverForm.teamId}
                      onChange={(e) => setDriverForm({ ...driverForm, teamId: e.target.value })}
                      className="w-full px-3 py-2 bg-[#12141A] border border-white/12 rounded-sm text-sm text-[#F5F7FA]"
                    >
                      {activeTeams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#9AA3B2] mb-1">Role</label>
                    <select
                      value={driverForm.role}
                      onChange={(e) =>
                        setDriverForm({ ...driverForm, role: e.target.value as DriverRole })
                      }
                      className="w-full px-3 py-2 bg-[#12141A] border border-white/12 rounded-sm text-sm text-[#F5F7FA]"
                    >
                      <option value="Main Driver">Main Driver</option>
                      <option value="Reserve">Reserve</option>
                      {tier === 'd1' && <option value="Roster Driver">Roster Driver</option>}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#9AA3B2] mb-1">Fantasy Value ($M)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="100"
                      value={driverForm.fantasyPrice}
                      onChange={(e) => setDriverForm({ ...driverForm, fantasyPrice: e.target.value })}
                      className="w-full px-3 py-2 bg-[#12141A] border border-white/12 rounded-sm text-sm font-mono-num text-[#F5F7FA]"
                    />
                  </div>
                </div>

                {tier === 'd1' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-[#9AA3B2] mb-1">Timing Code</label>
                      <input
                        type="text"
                        maxLength={6}
                        value={driverForm.shortCode}
                        onChange={(e) =>
                          setDriverForm({ ...driverForm, shortCode: e.target.value.toUpperCase() })
                        }
                        placeholder="e.g. VER"
                        className="w-full px-3 py-2 bg-[#12141A] border border-white/12 rounded-sm text-sm font-mono-num uppercase text-[#F5F7FA]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#9AA3B2] mb-1">Nationality</label>
                      <input
                        type="text"
                        maxLength={40}
                        value={driverForm.nationality}
                        onChange={(e) => setDriverForm({ ...driverForm, nationality: e.target.value })}
                        placeholder="e.g. United Kingdom"
                        className="w-full px-3 py-2 bg-[#12141A] border border-white/12 rounded-sm text-sm text-[#F5F7FA]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#9AA3B2] mb-1">Chassis</label>
                      <input
                        type="text"
                        maxLength={48}
                        value={driverForm.chassis}
                        onChange={(e) => setDriverForm({ ...driverForm, chassis: e.target.value })}
                        placeholder="Dallara SF23"
                        className="w-full px-3 py-2 bg-[#12141A] border border-white/12 rounded-sm text-sm text-[#F5F7FA]"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs text-[#9AA3B2] mb-1">
                      Academy Affiliation (optional)
                    </label>
                    <input
                      type="text"
                      maxLength={48}
                      value={driverForm.academyAffiliation}
                      onChange={(e) =>
                        setDriverForm({ ...driverForm, academyAffiliation: e.target.value })
                      }
                      placeholder="e.g. EÔNIX ACADEMY"
                      className="w-full sm:w-72 px-3 py-2 bg-[#12141A] border border-white/12 rounded-sm text-sm text-[#F5F7FA]"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
                  <div className="flex flex-wrap items-center gap-2">
                    {!driverForm.isNew &&
                      driverForm.isBuiltIn &&
                      driverOverrideMap.has(driverForm.driverId) && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleResetDriver(driverForm.driverId, driverForm.name)}
                          className="px-3 py-2 text-xs text-[#9AA3B2] hover:text-[#F5F7FA] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Reset to Default
                        </button>
                      )}
                    {!driverForm.isNew && (
                      confirmRemoveId === driverForm.driverId ? (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => {
                            const target = activeDrivers.find((d) => d.id === driverForm.driverId);
                            if (target) handleRemoveDriver(target);
                          }}
                          className="px-3 py-2 text-xs font-semibold bg-red-600 text-white rounded-sm cursor-pointer"
                        >
                          Confirm Remove
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => setConfirmRemoveId(driverForm.driverId)}
                          className="px-3 py-2 text-xs text-[#FF6B00] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {driverForm.isBuiltIn ? 'Hide Driver' : 'Delete Driver'}
                        </button>
                      )
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDriverForm(null)}
                      className="px-4 py-2 text-xs text-[#9AA3B2] hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-5 py-2 bg-[#FF6B00] hover:bg-[#E05E00] disabled:opacity-60 text-white font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm cursor-pointer"
                    >
                      {saving ? 'Saving…' : 'Save Live'}
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDriverTeamFilter('all')}
                    className={`px-2.5 py-1 text-[11px] font-display italic font-bold uppercase rounded-xs cursor-pointer ${
                      driverTeamFilter === 'all'
                        ? 'bg-[#FF6B00] text-white'
                        : 'bg-[#0A0B0E] border border-white/10 text-[#9AA3B2] hover:text-[#F5F7FA]'
                    }`}
                  >
                    All
                  </button>
                  {activeTeams.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDriverTeamFilter(t.id)}
                      className={`px-2.5 py-1 text-[11px] font-display italic font-bold uppercase rounded-xs cursor-pointer ${
                        driverTeamFilter === t.id
                          ? 'bg-[#FF6B00] text-white'
                          : 'bg-[#0A0B0E] border border-white/10 text-[#9AA3B2] hover:text-[#F5F7FA]'
                      }`}
                    >
                      {t.shortName}
                    </button>
                  ))}
                </div>

                <div className="divide-y divide-white/8 border border-white/10 rounded-md bg-[#0A0B0E]">
                  {filteredDrivers.map((driver) => {
                    const team = activeTeams.find((t) => t.id === driver.teamId);
                    const edited = driverOverrideMap.has(driver.id);
                    return (
                      <div
                        key={driver.id}
                        className="px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono-num text-xs text-[#FF6B00] w-8 shrink-0">
                            {driver.number === 'TBC' ? '—' : `#${driver.number}`}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-sm text-[#F5F7FA] truncate">
                              {driver.name}
                            </p>
                            <p className="text-[11px] text-[#9AA3B2] truncate">
                              {team?.name || 'Unassigned'} · {driver.role} · ${driver.fantasyPrice.toFixed(1)}M
                              {edited ? ' · Edited' : ''}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => startEditDriver(driver)}
                          className="px-3 py-1.5 border border-white/15 bg-[#12141A] hover:border-[#FF6B00] text-xs font-semibold text-[#F5F7FA] rounded-sm inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5 text-[#FF6B00]" />
                          Edit
                        </button>
                      </div>
                    );
                  })}
                </div>

                {hiddenBuiltInDrivers.length > 0 && (
                  <div className="border border-white/10 rounded-md bg-[#0A0B0E] p-4 space-y-2">
                    <p className="text-[11px] font-display italic font-bold uppercase tracking-[0.08em] text-[#9AA3B2]">
                      Hidden Default Drivers
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {hiddenBuiltInDrivers.map((ov) => (
                        <button
                          key={ov.entryId}
                          type="button"
                          disabled={saving}
                          onClick={() => handleResetDriver(ov.driverId, ov.name)}
                          className="px-3 py-1.5 border border-white/15 bg-[#12141A] hover:border-[#FF6B00] text-xs text-[#D1D7E0] rounded-sm inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3 text-[#FF6B00]" />
                          Restore {ov.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
