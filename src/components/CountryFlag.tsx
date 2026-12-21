interface CountryFlagProps {
  flagCode: string;
  country: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CountryFlagProps['size']>, string> = {
  sm: 'text-[14px]',
  md: 'text-[18px]',
  lg: 'text-[22px]',
};

export function CountryFlag({
  flagCode,
  country,
  size = 'md',
  className = '',
}: CountryFlagProps) {
  return (
    <span
      role="img"
      aria-label={`${country} flag`}
      title={country}
      className={`dss-flag dss-flag-${flagCode} ${SIZE_CLASSES[size]} ${className}`}
    />
  );
}
