import { ArrowRight, Pencil } from 'lucide-react';
import { useEffect, useState } from 'react';
import { LEAGUE_IMAGES } from '../data/leagueData';
import { WelcomeConfig } from '../types/league';
import { RevealLine } from './MotionText';

interface WelcomeSplashPageProps {
  config: WelcomeConfig;
  loading?: boolean;
  isAdmin: boolean;
  exiting: boolean;
  onNext: () => void;
  onEdit: () => void;
}

export function WelcomeSplashPage({
  config,
  loading = false,
  isAdmin,
  exiting,
  onNext,
  onEdit,
}: WelcomeSplashPageProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  const customImageUrl = config.imageUrl?.trim() || '';
  const rawImage =
    customImageUrl ||
    LEAGUE_IMAGES[config.imageKey] ||
    LEAGUE_IMAGES.hero_fuji;
  const imageSrc = imgFailed ? LEAGUE_IMAGES.hero_fuji : rawImage;
  const activeVideoUrl =
    !loading && config.mediaType === 'video' && !videoFailed
      ? config.videoUrl?.trim() || ''
      : '';

  useEffect(() => {
    setImgFailed(false);
  }, [config.imageUrl, config.imageKey]);

  useEffect(() => {
    setVideoFailed(false);
  }, [config.videoUrl, config.mediaType]);

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#0A0B0E] overflow-hidden flex items-center justify-center transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Full-bleed editor-controlled photo or muted looping video (never flash default AI image while loading) */}
      {!loading &&
        (activeVideoUrl ? (
          <video
            key={activeVideoUrl}
            src={activeVideoUrl}
            poster={imageSrc}
            autoPlay
            muted
            loop
            playsInline
            onError={() => setVideoFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <img
            src={imageSrc}
            alt={config.heading || 'Dallara Spec Series'}
            loading="eager"
            decoding="sync"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ))}

      {/* Contrast scrim keeping white typography readable in both Dark and Light Mode */}
      <div className="absolute inset-0 dss-welcome-scrim flex items-center justify-center px-5 sm:px-8">
        <div className="max-w-3xl mx-auto text-center flex flex-col items-center">
          {config.subheading && (
            <RevealLine delayMs={40}>
              <p className="font-mono-num text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-white/80 mb-5">
                {config.subheading}
              </p>
            </RevealLine>
          )}

          <RevealLine delayMs={120}>
            <h1 className="font-display font-extrabold text-5xl sm:text-7xl lg:text-8xl text-white leading-[0.94] tracking-tight text-balance uppercase">
              {config.heading}
            </h1>
          </RevealLine>

          {config.description && (
            <RevealLine delayMs={210}>
              <p className="text-sm sm:text-base lg:text-lg text-white/90 mt-6 max-w-2xl leading-relaxed text-balance">
                {config.description}
              </p>
            </RevealLine>
          )}

          <div className="mt-9">
            <button
              type="button"
              onClick={onNext}
              className="min-w-[210px] px-10 py-4 bg-[#FF6B00] hover:bg-[#E05E00] active:scale-[0.98] text-white font-display font-extrabold text-xl uppercase tracking-[0.14em] rounded-xs transition-all inline-flex items-center justify-center gap-3 shadow-xl shadow-black/40 cursor-pointer"
            >
              <span>{config.nextLabel || 'NEXT'}</span>
              <ArrowRight className="w-5 h-5 shrink-0" />
            </button>
          </div>
        </div>
      </div>

      {/* Subtle editor-only control to change photo/video & wording */}
      {isAdmin && (
        <button
          type="button"
          onClick={onEdit}
          className="absolute bottom-5 right-5 z-10 px-4 py-2.5 bg-black/65 hover:bg-black/85 border border-white/25 hover:border-[#FF6B00] text-white text-xs font-semibold rounded-sm inline-flex items-center gap-2 backdrop-blur-sm transition-colors cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5 text-[#FF6B00]" />
          Edit Cover
        </button>
      )}
    </div>
  );
}
