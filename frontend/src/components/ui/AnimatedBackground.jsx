import React from 'react';

const PARTICLES = [
  { x: '8%', y: '18%', size: 3, delay: '0s', duration: '9s' },
  { x: '19%', y: '72%', size: 2.5, delay: '1.5s', duration: '11s' },
  { x: '32%', y: '24%', size: 3.5, delay: '0.8s', duration: '10s' },
  { x: '44%', y: '80%', size: 2.5, delay: '2.2s', duration: '12s' },
  { x: '52%', y: '14%', size: 3, delay: '3.1s', duration: '9.5s' },
  { x: '61%', y: '56%', size: 2.5, delay: '1.2s', duration: '13s' },
  { x: '70%', y: '22%', size: 4, delay: '2.7s', duration: '10.5s' },
  { x: '79%', y: '68%', size: 3, delay: '0.4s', duration: '11.5s' },
  { x: '88%', y: '34%', size: 2.5, delay: '1.9s', duration: '12.5s' },
  { x: '93%', y: '78%', size: 3.5, delay: '3.4s', duration: '9.8s' },
];

/**
 * Reusable Calibo ambient animated backdrop.
 * Keeps motion smooth, subtle, and GPU-accelerated across Auth, Landing, Banners, Sidebar, and Dashboard canvas.
 */
export default function AnimatedBackground({ variant = 'hero' }) {
  if (variant === 'auth') {
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none select-none" aria-hidden="true">
        {/* Moving dotted-mesh overlay (subtle parallax drift over stationary HD Calibo/AI Academy artwork) */}
        <div
          className="absolute inset-0 opacity-25 animate-calibo-dots"
          style={{
            backgroundImage: 'radial-gradient(rgba(125, 211, 252, 0.55) 1.15px, transparent 1.15px)',
            backgroundSize: '28px 28px',
          }}
        />

        {/* Soft ambient glowing orbs */}
        <div
          className="absolute -top-24 left-[18%] w-[440px] h-[440px] rounded-full blur-[95px] animate-calibo-orb-1"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.42) 0%, rgba(20,184,196,0) 70%)' }}
        />
        <div
          className="absolute -bottom-28 right-[8%] w-[520px] h-[520px] rounded-full blur-[110px] animate-calibo-orb-2"
          style={{ background: 'radial-gradient(circle, rgba(20,184,196,0.45) 0%, rgba(30,58,138,0) 72%)' }}
        />

        {/* Flowing ribbon waves with luminous traveling pulses */}
        <svg
          className="absolute inset-0 w-full h-full animate-calibo-wave opacity-85"
          viewBox="0 0 1440 820"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <defs>
            <linearGradient id="caliboAuthRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.1" />
              <stop offset="45%" stopColor="#5EEAF4" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.12" />
            </linearGradient>
            <linearGradient id="caliboAuthPulse" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="50%" stopColor="#99F6E4" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Soft translucent sweeping curves */}
          <path
            d="M160 -60 C 430 210, 860 150, 1490 670"
            stroke="url(#caliboAuthRibbon)"
            strokeWidth="1.6"
            opacity="0.45"
          />
          <path
            d="M210 -60 C 490 250, 910 210, 1490 730"
            stroke="url(#caliboAuthRibbon)"
            strokeWidth="1.2"
            opacity="0.35"
          />
          <path
            d="M-60 660 C 380 510, 880 710, 1500 320"
            stroke="url(#caliboAuthRibbon)"
            strokeWidth="1.5"
            opacity="0.4"
          />

          {/* Traveling light pulses along curves */}
          <path
            d="M160 -60 C 430 210, 860 150, 1490 670"
            stroke="url(#caliboAuthPulse)"
            strokeWidth="2.4"
            strokeLinecap="round"
            className="animate-calibo-flow"
          />
          <path
            d="M210 -60 C 490 250, 910 210, 1490 730"
            stroke="url(#caliboAuthPulse)"
            strokeWidth="2"
            strokeLinecap="round"
            className="animate-calibo-flow-alt"
          />
          <path
            d="M-60 660 C 380 510, 880 710, 1500 320"
            stroke="url(#caliboAuthPulse)"
            strokeWidth="2.2"
            strokeLinecap="round"
            className="animate-calibo-flow"
            style={{ animationDelay: '-5s' }}
          />
        </svg>

        {/* Secondary counter-drifting fine wave layer */}
        <svg
          className="absolute inset-0 w-full h-full animate-calibo-wave-reverse opacity-60"
          viewBox="0 0 1440 820"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <path
            d="M340 -40 C 660 320, 1020 80, 1500 440"
            stroke="#5EEAF4"
            strokeOpacity="0.22"
            strokeWidth="1.2"
          />
          <path
            d="M-40 160 C 360 340, 820 580, 1480 860"
            stroke="#93C5FD"
            strokeOpacity="0.18"
            strokeWidth="1.1"
          />
          <circle cx="965" cy="245" r="3" fill="#99F6E4" className="animate-calibo-node" />
          <circle cx="1145" cy="490" r="3.5" fill="#7DD3FC" className="animate-calibo-node" style={{ animationDelay: '-1.5s' }} />
          <circle cx="710" cy="180" r="2.5" fill="#5EEAF4" className="animate-calibo-node" style={{ animationDelay: '-2.6s' }} />
        </svg>

        {/* Subtle floating particles */}
        {PARTICLES.map((p, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-cyan-200/75 animate-calibo-particle"
            style={{
              left: p.x,
              top: p.y,
              width: p.size,
              height: p.size,
              animationDelay: p.delay,
              animationDuration: p.duration,
              boxShadow: '0 0 8px rgba(94, 234, 244, 0.6)',
            }}
          />
        ))}
      </div>
    );
  }

  if (variant === 'hero') {
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none select-none" aria-hidden="true">
        {/* Animated dot grid */}
        <div
          className="absolute inset-0 opacity-[0.18] animate-calibo-dots"
          style={{
            backgroundImage: 'radial-gradient(rgba(125, 211, 252, 0.65) 1.15px, transparent 1.15px)',
            backgroundSize: '30px 30px',
          }}
        />

        {/* Ambient gradient orbs */}
        <div
          className="absolute -top-32 -left-24 w-[480px] h-[480px] rounded-full blur-[110px] animate-calibo-orb-1"
          style={{ background: 'radial-gradient(circle, rgba(36,70,200,0.55) 0%, rgba(16,36,72,0) 70%)' }}
        />
        <div
          className="absolute -bottom-32 right-[4%] w-[520px] h-[520px] rounded-full blur-[115px] animate-calibo-orb-2"
          style={{ background: 'radial-gradient(circle, rgba(20,184,196,0.42) 0%, rgba(16,36,72,0) 72%)' }}
        />

        {/* Flowing ribbon waves */}
        <svg
          className="absolute inset-0 w-full h-full animate-calibo-wave opacity-85"
          viewBox="0 0 1440 620"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <defs>
            <linearGradient id="caliboHeroPulse" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
              <stop offset="50%" stopColor="#5EEAF4" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M-40 480 C 320 260, 760 540, 1480 120" stroke="#60A5FA" strokeOpacity="0.18" strokeWidth="1.4" />
          <path d="M-40 525 C 340 305, 790 585, 1480 165" stroke="#5EEAF4" strokeOpacity="0.15" strokeWidth="1.2" />
          <path d="M120 -40 C 480 260, 920 120, 1480 490" stroke="#38BDF8" strokeOpacity="0.14" strokeWidth="1.3" />
          <path d="M-40 480 C 320 260, 760 540, 1480 120" stroke="url(#caliboHeroPulse)" strokeWidth="2.2" strokeLinecap="round" className="animate-calibo-flow" />
          <path d="M120 -40 C 480 260, 920 120, 1480 490" stroke="url(#caliboHeroPulse)" strokeWidth="1.8" strokeLinecap="round" className="animate-calibo-flow-alt" />
        </svg>

        {PARTICLES.slice(0, 7).map((p, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-cyan-300/70 animate-calibo-particle"
            style={{
              left: p.x,
              top: p.y,
              width: p.size,
              height: p.size,
              animationDelay: p.delay,
              animationDuration: p.duration,
            }}
          />
        ))}
      </div>
    );
  }

  if (variant === 'banner') {
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none select-none" aria-hidden="true">
        <div
          className="absolute inset-0 opacity-[0.16] animate-calibo-dots"
          style={{
            backgroundImage: 'radial-gradient(rgba(125, 211, 252, 0.7) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />
        <div
          className="absolute -top-16 right-[18%] w-72 h-72 rounded-full blur-[64px] animate-calibo-orb-1"
          style={{ background: 'radial-gradient(circle, rgba(20,184,196,0.42) 0%, rgba(0,24,143,0) 70%)' }}
        />
        <svg
          className="absolute inset-0 w-full h-full animate-calibo-wave opacity-75"
          viewBox="0 0 1200 180"
          preserveAspectRatio="xMaxYMid slice"
          fill="none"
        >
          <defs>
            <linearGradient id="caliboBannerPulse" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#5EEAF4" stopOpacity="0" />
              <stop offset="50%" stopColor="#99F6E4" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#5EEAF4" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M420 -25 C 660 45, 820 140, 1240 165" stroke="#38BDF8" strokeOpacity="0.28" strokeWidth="1.4" />
          <path d="M480 -25 C 720 55, 880 155, 1240 185" stroke="#14B8C4" strokeOpacity="0.24" strokeWidth="1.1" />
          <path d="M420 -25 C 660 45, 820 140, 1240 165" stroke="url(#caliboBannerPulse)" strokeWidth="2" strokeLinecap="round" className="animate-calibo-flow" />
          <circle cx="1110" cy="85" r="95" stroke="#38BDF8" strokeOpacity="0.16" strokeWidth="1" />
          <g stroke="#60A5FA" strokeOpacity="0.3" strokeWidth="0.9">
            <line x1="1030" y1="35" x2="1115" y2="55" />
            <line x1="1115" y1="55" x2="1165" y2="115" />
            <line x1="1165" y1="115" x2="1085" y2="145" />
            <line x1="1085" y1="145" x2="1030" y2="35" />
            <line x1="1115" y1="55" x2="1085" y2="145" />
          </g>
          <g fill="#5EEAF4">
            <circle cx="1030" cy="35" r="2.6" className="animate-calibo-node" />
            <circle cx="1115" cy="55" r="3.1" className="animate-calibo-node" style={{ animationDelay: '-1.2s' }} />
            <circle cx="1165" cy="115" r="2.6" className="animate-calibo-node" style={{ animationDelay: '-2.3s' }} />
            <circle cx="1085" cy="145" r="2.6" className="animate-calibo-node" style={{ animationDelay: '-3.1s' }} />
          </g>
        </svg>
      </div>
    );
  }

  if (variant === 'sidebar') {
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none select-none" aria-hidden="true">
        {/* Subtle panning cyan dot pattern */}
        <div
          className="absolute inset-0 opacity-[0.22] animate-calibo-dots"
          style={{
            backgroundImage: 'radial-gradient(rgba(125, 211, 252, 0.7) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
        />
        {/* Drifting royal-blue & teal glows */}
        <div
          className="absolute -top-16 -left-16 w-64 h-64 rounded-full blur-[60px] animate-calibo-orb-1"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.46) 0%, rgba(0,24,143,0) 70%)' }}
        />
        <div
          className="absolute bottom-6 -right-20 w-64 h-64 rounded-full blur-[65px] animate-calibo-orb-2"
          style={{ background: 'radial-gradient(circle, rgba(20,184,196,0.44) 0%, rgba(0,24,143,0) 70%)' }}
        />
        <div
          className="absolute top-[42%] -left-20 w-52 h-52 rounded-full blur-[60px] animate-calibo-orb-3"
          style={{ background: 'radial-gradient(circle, rgba(94,234,244,0.28) 0%, rgba(0,24,143,0) 70%)' }}
        />
        {/* Flowing ribbon waves with traveling light pulses */}
        <svg
          className="absolute inset-0 w-full h-full animate-calibo-wave opacity-85"
          viewBox="0 0 260 800"
          preserveAspectRatio="none"
          fill="none"
        >
          <defs>
            <linearGradient id="caliboSidebarPulse" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#5EEAF4" stopOpacity="0" />
              <stop offset="50%" stopColor="#99F6E4" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#5EEAF4" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M-24 110 C 120 190, 140 340, 284 410" stroke="#5EEAF4" strokeOpacity="0.32" strokeWidth="1.3" />
          <path d="M-24 150 C 126 230, 148 380, 284 450" stroke="#93C5FD" strokeOpacity="0.22" strokeWidth="1" />
          <path d="M-24 460 C 100 540, 165 650, 284 720" stroke="#5EEAF4" strokeOpacity="0.3" strokeWidth="1.3" />
          <path d="M275 40 C 130 220, 110 520, -20 760" stroke="#38BDF8" strokeOpacity="0.2" strokeWidth="1.1" />

          {/* Traveling light streaks */}
          <path
            d="M-24 110 C 120 190, 140 340, 284 410"
            stroke="url(#caliboSidebarPulse)"
            strokeWidth="2.2"
            strokeLinecap="round"
            className="animate-calibo-flow"
          />
          <path
            d="M-24 460 C 100 540, 165 650, 284 720"
            stroke="url(#caliboSidebarPulse)"
            strokeWidth="2"
            strokeLinecap="round"
            className="animate-calibo-flow-alt"
          />
          <path
            d="M275 40 C 130 220, 110 520, -20 760"
            stroke="url(#caliboSidebarPulse)"
            strokeWidth="1.8"
            strokeLinecap="round"
            className="animate-calibo-flow"
            style={{ animationDelay: '-6s' }}
          />
          <circle cx="145" cy="285" r="2.6" fill="#99F6E4" className="animate-calibo-node" />
          <circle cx="178" cy="610" r="2.8" fill="#7DD3FC" className="animate-calibo-node" style={{ animationDelay: '-1.8s' }} />
          <circle cx="62" cy="515" r="2.2" fill="#5EEAF4" className="animate-calibo-node" style={{ animationDelay: '-3.2s' }} />
        </svg>
        {/* Subtle floating particles */}
        {PARTICLES.slice(0, 6).map((p, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-cyan-200/75 animate-calibo-particle"
            style={{
              left: `${(i * 19 + 11) % 88}%`,
              top: `${(i * 17 + 9) % 86}%`,
              width: i % 2 === 0 ? 3 : 2.5,
              height: i % 2 === 0 ? 3 : 2.5,
              animationDelay: `${i * 1.1}s`,
              animationDuration: `${9 + (i % 3) * 1.8}s`,
              boxShadow: '0 0 8px rgba(94, 234, 244, 0.7)',
            }}
          />
        ))}
      </div>
    );
  }

  // 'subtle' — polished cool blue-indigo-to-teal enterprise backdrop behind white dashboard cards
  return (
    <div
      className="fixed inset-0 lg:left-60 overflow-hidden pointer-events-none select-none z-0 animate-calibo-mesh"
      aria-hidden="true"
      style={{
        background: 'linear-gradient(135deg, #DCE7F9 0%, #E6EEF9 38%, #E1F2F6 72%, #D7E6FA 100%)',
      }}
    >
      {/* Crisp subtle blueprint dot pattern */}
      <div
        className="absolute inset-0 opacity-60 animate-calibo-dots"
        style={{
          backgroundImage: 'radial-gradient(rgba(23, 47, 135, 0.14) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }}
      />
      {/* Rich floating royal-blue & teal ambient glows */}
      <div
        className="absolute -top-28 right-[-4%] w-[520px] h-[520px] rounded-full blur-[110px] animate-calibo-orb-1"
        style={{ background: 'radial-gradient(circle, rgba(20,184,196,0.34) 0%, rgba(220,231,249,0) 70%)' }}
      />
      <div
        className="absolute bottom-[-140px] left-[4%] w-[580px] h-[580px] rounded-full blur-[120px] animate-calibo-orb-2"
        style={{ background: 'radial-gradient(circle, rgba(23,47,135,0.22) 0%, rgba(220,231,249,0) 72%)' }}
      />
      <div
        className="absolute top-[38%] left-[42%] w-[380px] h-[380px] rounded-full blur-[100px] animate-calibo-orb-3"
        style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.24) 0%, rgba(220,231,249,0) 72%)' }}
      />
      {/* Subtle diagonal flowing ribbon lines */}
      <svg
        className="absolute inset-0 w-full h-full animate-calibo-wave opacity-55"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <path d="M-40 620 C 320 420, 860 720, 1480 340" stroke="#172F87" strokeOpacity="0.1" strokeWidth="1.5" />
        <path d="M-40 675 C 340 475, 890 775, 1480 395" stroke="#0EA5B7" strokeOpacity="0.12" strokeWidth="1.2" />
        <path d="M220 -40 C 560 280, 980 120, 1480 480" stroke="#2563EB" strokeOpacity="0.09" strokeWidth="1.3" />
      </svg>
    </div>
  );
}
