import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GeoMood } from '../types';
import { speakAz } from '../utils/soundEngine';

interface GeoAssistantProps {
  message: string;
  mood?: GeoMood;
  voiceEnabled?: boolean;
  compact?: boolean;
  onToggleVoice?: () => void;
}

/**
 * "Geo" — expressive animated 3D-shaded cartoon robot-architect companion.
 * Displays blinking eyes, animated speaking mouth, head-tilt, compass/ruler arm gestures,
 * mood-driven facial expressions, and tap-to-cheer responsiveness.
 */
export const GeoAssistant: React.FC<GeoAssistantProps> = ({
  message,
  mood = 'happy',
  voiceEnabled = false,
  compact = false,
  onToggleVoice,
}) => {
  const [isTalking, setIsTalking] = useState(false);
  const [cheerPulse, setCheerPulse] = useState(false);

  // Trigger lively speaking mouth & gesture animation whenever Geo says something new
  useEffect(() => {
    setIsTalking(true);
    const t = window.setTimeout(() => setIsTalking(false), 2400);
    return () => window.clearTimeout(t);
  }, [message]);

  const effectiveMood: GeoMood = cheerPulse ? 'celebrating' : mood;
  const isCelebrating = effectiveMood === 'celebrating';
  const isThinking = effectiveMood === 'thinking' || effectiveMood === 'encouraging';
  const isExplaining = effectiveMood === 'explaining';

  const handleSpeak = () => {
    setIsTalking(true);
    speakAz(message, true);
    window.setTimeout(() => setIsTalking(false), 2600);
  };

  const handleTapGeo = () => {
    setCheerPulse(true);
    setIsTalking(true);
    window.setTimeout(() => {
      setCheerPulse(false);
      setIsTalking(false);
    }, 1300);
  };

  return (
    <div
      className={`flex items-start gap-3 rounded-2xl border border-sky-200 bg-white ${
        compact ? 'p-3' : 'p-4'
      } shadow-sm`}
    >
      {/* Interactive Expressive 3D-Styled Cartoon Robot Architect */}
      <button
        type="button"
        onClick={handleTapGeo}
        title="Geo-ya toxun!"
        className={`shrink-0 ${compact ? 'w-16 h-16' : 'w-20 h-20'} focus:outline-none ${
          isCelebrating ? 'animate-geo-cheer' : 'animate-geo-float'
        }`}
      >
        <svg viewBox="0 0 110 112" className="w-full h-full drop-shadow-sm" aria-label="Geo robot-memar">
          <defs>
            <linearGradient id="geoBody3d" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#7dd3fc" />
              <stop offset="45%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>
            <linearGradient id="geoHelmet3d" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="55%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
            <linearGradient id="geoScreen3d" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
          </defs>

          {/* Soft hover thruster shadow beneath Geo */}
          <ellipse cx="55" cy="105" rx="22" ry="4.5" fill="rgba(14, 165, 233, 0.28)" />
          <ellipse cx="55" cy="101" rx="11" ry="3" fill="#38bdf8" opacity="0.65" />

          {/* Left Arm (holds mini drafting triangle when explaining, raises when celebrating) */}
          <g className={isCelebrating || isExplaining ? 'animate-geo-wave-left' : ''}>
            <path
              d={
                isCelebrating
                  ? 'M 25 74 Q 10 52 19 34'
                  : isExplaining
                  ? 'M 25 74 Q 10 64 16 50'
                  : 'M 25 74 Q 14 80 18 90'
              }
              fill="none"
              stroke="#0284c7"
              strokeWidth="7.5"
              strokeLinecap="round"
            />
            <circle
              cx={isCelebrating ? 19 : isExplaining ? 16 : 18}
              cy={isCelebrating ? 32 : isExplaining ? 48 : 90}
              r="5.5"
              fill="#fbbf24"
            />
            {isExplaining && (
              <polygon
                points="6,46 22,46 14,32"
                fill="#fef08a"
                stroke="#d97706"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            )}
          </g>

          {/* Right Arm (waves warmly or taps chin when thinking) */}
          <g className={isTalking || isCelebrating || effectiveMood === 'happy' ? 'animate-geo-wave' : ''}>
            <path
              d={
                isThinking
                  ? 'M 85 74 Q 95 62 80 56'
                  : 'M 85 74 Q 99 54 91 35'
              }
              fill="none"
              stroke="#0284c7"
              strokeWidth="7.5"
              strokeLinecap="round"
            />
            <circle
              cx={isThinking ? 79 : 91}
              cy={isThinking ? 55 : 33}
              r="5.5"
              fill="#fbbf24"
            />
          </g>

          {/* 3D Torso */}
          <rect x="30" y="68" width="50" height="30" rx="13" fill="url(#geoBody3d)" />
          {/* Glossy highlight on torso */}
          <rect x="36" y="72" width="12" height="5" rx="2.5" fill="rgba(255,255,255,0.35)" />
          {/* Architect compass emblem */}
          <polygon
            points="55,74 47,89 63,89"
            fill="none"
            stroke="#fef08a"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="55" cy="79" r="2.2" fill="#fef08a" />

          {/* Tilting Animated Head Group */}
          <g className="animate-geo-head">
            {/* Antenna */}
            <line x1="55" y1="14" x2="55" y2="6" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" />
            <circle cx="55" cy="5.5" r="3.5" fill={isCelebrating ? '#f43f5e' : '#38bdf8'} />

            {/* Head shell */}
            <rect x="23" y="25" width="64" height="44" rx="17" fill="url(#geoBody3d)" />
            {/* Face visor screen */}
            <rect x="30" y="33" width="50" height="29" rx="11" fill="url(#geoScreen3d)" />
            {/* Visor glass glint */}
            <path d="M 35 37 L 48 37" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" strokeLinecap="round" />

            {/* Architect Hard Hat */}
            <path d="M 24 29 C 24 11, 86 11, 86 29 Z" fill="url(#geoHelmet3d)" />
            <rect x="19" y="26" width="72" height="6.5" rx="3.2" fill="#d97706" />
            <rect x="50" y="13" width="10" height="14" rx="4" fill="#fef9c3" />

            {/* Expressive Blinking Eyes & Eyebrows */}
            <g className={isCelebrating ? '' : 'animate-geo-blink'}>
              {isCelebrating ? (
                <>
                  <path d="M 38 46 Q 43 39 48 46" fill="none" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
                  <path d="M 62 46 Q 67 39 72 46" fill="none" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
                  {/* Rosy holographic cheeks */}
                  <ellipse cx="37" cy="52" rx="4" ry="2.2" fill="#f472b6" opacity="0.65" />
                  <ellipse cx="73" cy="52" rx="4" ry="2.2" fill="#f472b6" opacity="0.65" />
                </>
              ) : isThinking ? (
                <>
                  <circle cx="43" cy="44" r="4.5" fill="#38bdf8" />
                  <circle cx="44.5" cy="42.5" r="1.5" fill="#ffffff" />
                  <circle cx="67" cy="43" r="4.5" fill="#38bdf8" />
                  <circle cx="68.5" cy="41.5" r="1.5" fill="#ffffff" />
                  <line x1="37" y1="36.5" x2="48" y2="38.5" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" />
                  <line x1="62" y1="38.5" x2="73" y2="35.5" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <circle cx="43" cy="44" r="4.8" fill="#38bdf8" />
                  <circle cx="44.8" cy="42.2" r="1.7" fill="#ffffff" />
                  <circle cx="67" cy="44" r="4.8" fill="#38bdf8" />
                  <circle cx="68.8" cy="42.2" r="1.7" fill="#ffffff" />
                  {isExplaining && (
                    <>
                      <path d="M 38 36 Q 43 34 48 36" fill="none" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
                      <path d="M 62 36 Q 67 34 72 36" fill="none" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
                    </>
                  )}
                </>
              )}
            </g>

            {/* Expressive Talking / Smiling Mouth */}
            <g className={isTalking ? 'animate-geo-talk' : ''}>
              {isCelebrating ? (
                <path d="M 46 51 Q 55 60 64 51 Z" fill="#fde047" />
              ) : isTalking ? (
                <rect x="46" y="51" width="18" height="6" rx="3" fill="#38bdf8" />
              ) : isThinking ? (
                <path d="M 48 54 Q 55 52 62 54" fill="none" stroke="#38bdf8" strokeWidth="2.6" strokeLinecap="round" />
              ) : (
                <path d="M 46 51 Q 55 58 64 51" fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
              )}
            </g>
          </g>
        </svg>
      </button>

      {/* Speech Bubble Content & Voice Controls */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-bold text-sky-700">Geo</span>
            <span aria-hidden="true">·</span>
            <span>Robot-memar</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleSpeak}
              title="Mətni səsləndir"
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-sky-700 hover:bg-sky-50 transition-colors"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dinlə</span>
            </button>
            {onToggleVoice && (
              <button
                type="button"
                onClick={onToggleVoice}
                title={voiceEnabled ? 'Avto-səsi söndür' : 'Avto-səsi aç'}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
              >
                {voiceEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-600" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>
        </div>
        <p className={`mt-1 text-slate-800 leading-relaxed ${compact ? 'text-xs sm:text-sm' : 'text-sm'}`}>
          “{message}”
        </p>
      </div>
    </div>
  );
};
