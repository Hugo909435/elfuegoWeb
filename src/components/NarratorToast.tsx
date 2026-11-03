import React, { useEffect, useState } from 'react';
import narratorImg from '../assets/narrator.png';

export interface NarratorNotificationData {
  text: string;
  timestamp?: number;
  playerName?: string;
  type?: 'info' | 'warning' | 'danger' | 'success';
}

interface NarratorToastProps {
  notification?: NarratorNotificationData | null;
}

/**
 * Nettoie le texte en retirant tous les emojis et symboles superflus.
 */
export function stripEmojis(str: string): string {
  return str
    .replace(
      /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F900}-\u{1F9FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{2B50}\u{231A}-\u{23F3}]/gu,
      ''
    )
    .replace(/\s+/g, ' ')
    .trim();
}

export const NarratorToast: React.FC<NarratorToastProps> = ({ notification }) => {
  const [visible, setVisible] = useState(false);
  const [currentText, setCurrentText] = useState('');

  useEffect(() => {
    if (!notification || !notification.text) {
      setVisible(false);
      return;
    }

    const clean = stripEmojis(notification.text);
    if (!clean) {
      setVisible(false);
      return;
    }

    setCurrentText(clean);
    setVisible(true);

    const timer = setTimeout(() => {
      setVisible(false);
    }, 4500);

    return () => clearTimeout(timer);
  }, [notification?.text, notification?.timestamp]);

  if (!visible || !currentText) return null;

  return (
    <div className="fixed top-[max(3.4rem,calc(env(safe-area-inset-top)+3.1rem))] inset-x-0 z-40 pointer-events-none flex justify-center px-4 animate-fade-in">
      <div className="pointer-events-auto max-w-[92vw] sm:max-w-md bg-[#161412]/95 border border-[#3E3832] text-gray-200 text-xs sm:text-[13px] font-medium pl-1.5 pr-4 py-1.5 rounded-full shadow-[0_8px_30px_rgba(0,0,0,0.6)] backdrop-blur-md flex items-center gap-2.5 transition-all">
        {/* Petit maître narrateur circulaire */}
        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden border border-[#D4AF37]/60 bg-[#282119] shrink-0 shadow-sm flex items-center justify-center">
          <img
            src={narratorImg}
            alt="Maître"
            className="w-full h-full object-cover object-top scale-125"
          />
        </div>
        {/* Phrase courte, sobre, sans emoji */}
        <span className="leading-snug tracking-wide line-clamp-2">
          {currentText}
        </span>
      </div>
    </div>
  );
};
