import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Play } from 'lucide-react';

interface HomeScreenProps {
  onPlay: () => void;
}

export function HomeScreen({ onPlay }: HomeScreenProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isMuted, setIsMuted] = useState(true);

  // Détection du mode téléphone (écran vertical ou largeur mobile)
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined') return false;
    const isPortrait =
      window.matchMedia('(orientation: portrait)').matches ||
      window.innerHeight > window.innerWidth;
    return isPortrait || window.innerWidth < 768;
  });

  useEffect(() => {
    const handleResize = () => {
      const isPortrait =
        window.matchMedia('(orientation: portrait)').matches ||
        window.innerHeight > window.innerWidth;
      setIsMobile(isPortrait || window.innerWidth < 768);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  const videoSrc = isMobile ? '/intro-video-mobile.mp4' : '/intro-video-desktop.mp4';

  useEffect(() => {
    // Relancer la lecture quand la vidéo change de source (mobile <-> desktop)
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
      videoRef.current.play().catch(() => {});
    }
  }, [videoSrc, isMuted]);

  const toggleSound = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
  };

  return (
    <div className="relative w-screen h-dvh bg-black overflow-hidden flex flex-col items-center justify-center select-none">
      {/* 🎬 VIDÉO PLEIN ÉCRAN IMMERSIF (Mobile & Desktop) */}
      <video
        ref={videoRef}
        key={videoSrc}
        src={videoSrc}
        autoPlay
        loop
        muted={isMuted}
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* Léger dégradé d'ambiance pour la lisibilité */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30 z-20" />

      {/* Petit bouton audio discret en haut à droite */}
      <button
        type="button"
        onClick={toggleSound}
        className="absolute top-4 right-4 z-30 p-2.5 rounded-full bg-black/40 hover:bg-black/70 backdrop-blur-md border border-white/10 hover:border-white/30 text-white/70 hover:text-white transition-all duration-300"
        title={isMuted ? 'Activer le son' : 'Couper le son'}
        aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
      >
        {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      </button>

      {/* 🎮 Bouton Jouer discret centré au milieu en bas */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={onPlay}
          className="group relative px-8 py-3 rounded-full bg-black/45 hover:bg-black/75 backdrop-blur-md border border-white/20 hover:border-white/50 text-white/90 hover:text-white transition-all duration-300 shadow-2xl hover:shadow-[0_0_25px_rgba(255,255,255,0.2)] active:scale-95 cursor-pointer flex items-center justify-center gap-2.5"
        >
          <Play className="w-3.5 h-3.5 fill-current opacity-70 group-hover:opacity-100 transition-opacity" />
          <span className="text-xs font-semibold uppercase tracking-[0.25em] transition-transform duration-300">
            Jouer
          </span>
        </button>
      </div>
    </div>
  );
}
