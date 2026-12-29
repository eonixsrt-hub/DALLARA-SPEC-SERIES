import { Team } from '../types/league';

interface TeamLogoProps {
  team: Team;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

const SIZE_MAP = {
  xs: 'w-6 h-6',
  sm: 'w-8 h-8',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
};

function getBadgeTextColor(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '#FFFFFF';
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#0A0B0E' : '#FFFFFF';
}

export function TeamLogo({ team, size = 'md' }: TeamLogoProps) {
  const isWhiteBg = team.id === 'team-czk';
  const dim = SIZE_MAP[size];

  if (!team.logoUrl) {
    return (
      <div
        className={`${dim} rounded-sm border border-white/15 shrink-0 flex items-center justify-center font-display italic font-bold text-xs`}
        style={{
          backgroundColor: team.primaryColor,
          color: getBadgeTextColor(team.primaryColor),
        }}
      >
        {team.shortName}
      </div>
    );
  }

  return (
    <div
      data-keep-dark={!isWhiteBg ? '' : undefined}
      className={`${dim} rounded-sm border border-white/15 overflow-hidden shrink-0 ${
        isWhiteBg ? 'bg-white' : 'bg-[#0A0B0E]'
      }`}
    >
      <img
        src={team.logoUrl}
        alt={`${team.name} logo`}
        className={`w-full h-full ${isWhiteBg ? 'object-contain p-0.5' : 'object-cover'}`}
      />
    </div>
  );
}
