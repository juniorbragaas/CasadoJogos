import { useId } from 'react';

export interface KnightCardTheme {
  orderName: string;
  primary: string;
  secondary: string;
  glow: string;
  surfaceTop: string;
  surfaceBottom: string;
  symbolIndex: number;
}

const ELEMENTAL_ORDERS: Omit<KnightCardTheme, 'symbolIndex'>[] = [
  {
    orderName: 'Chama Solar',
    primary: '#F59E0B',
    secondary: '#DC2626',
    glow: 'rgba(245, 158, 11, 0.34)',
    surfaceTop: '#2B130B',
    surfaceBottom: '#12080A',
  },
  {
    orderName: 'Maré Abissal',
    primary: '#38BDF8',
    secondary: '#0284C7',
    glow: 'rgba(56, 189, 248, 0.32)',
    surfaceTop: '#0A1E30',
    surfaceBottom: '#070F1B',
  },
  {
    orderName: 'Vento Éter',
    primary: '#A5F3FC',
    secondary: '#06B6D4',
    glow: 'rgba(6, 182, 212, 0.32)',
    surfaceTop: '#0B2329',
    surfaceBottom: '#081219',
  },
  {
    orderName: 'Rocha Antiga',
    primary: '#D97706',
    secondary: '#92400E',
    glow: 'rgba(217, 119, 6, 0.3)',
    surfaceTop: '#24180D',
    surfaceBottom: '#100C09',
  },
  {
    orderName: 'Trovão Real',
    primary: '#FACC15',
    secondary: '#CA8A04',
    glow: 'rgba(250, 204, 21, 0.34)',
    surfaceTop: '#241E0A',
    surfaceBottom: '#0F1018',
  },
  {
    orderName: 'Geada Cristal',
    primary: '#93C5FD',
    secondary: '#3B82F6',
    glow: 'rgba(96, 165, 250, 0.32)',
    surfaceTop: '#101F36',
    surfaceBottom: '#080E1B',
  },
  {
    orderName: 'Eclipse Carmim',
    primary: '#FB7185',
    secondary: '#BE123C',
    glow: 'rgba(244, 63, 94, 0.34)',
    surfaceTop: '#2B0D18',
    surfaceBottom: '#120810',
  },
  {
    orderName: 'Bosque Esmeralda',
    primary: '#34D399',
    secondary: '#059669',
    glow: 'rgba(16, 185, 129, 0.32)',
    surfaceTop: '#0A251D',
    surfaceBottom: '#07120F',
  },
  {
    orderName: 'Forja de Aço',
    primary: '#E2E8F0',
    secondary: '#94A3B8',
    glow: 'rgba(203, 213, 225, 0.28)',
    surfaceTop: '#1E2532',
    surfaceBottom: '#0C1018',
  },
  {
    orderName: 'Cosmos Astral',
    primary: '#C084FC',
    secondary: '#7C3AED',
    glow: 'rgba(168, 85, 247, 0.34)',
    surfaceTop: '#1E1133',
    surfaceBottom: '#0B0919',
  },
];

export function getKnightCardTheme(cardNumber: number): KnightCardTheme {
  const zeroBased = Math.max(0, Math.min(99, Math.round(cardNumber) - 1));
  const orderIdx = Math.floor(zeroBased / 10);
  const symbolIndex = zeroBased % 10;
  return {
    ...ELEMENTAL_ORDERS[orderIdx],
    symbolIndex,
  };
}

interface KnightCardArtworkProps {
  cardNumber: number;
  className?: string;
}

/**
 * Deterministic 100-unique heraldic illustration renderer.
 * 10 Elemental Orders x 10 Heraldic Archetypes + unique orbital sigil geometry = 100 unique emblems.
 */
export function KnightCardArtwork({
  cardNumber,
  className = 'w-full h-full',
}: KnightCardArtworkProps) {
  const uid = useId().replace(/:/g, '');
  const theme = getKnightCardTheme(cardNumber);

  // Deterministic geometric variation per card (1..100)
  const spokes = 4 + (cardNumber % 5) * 2; // 4, 6, 8, 10, 12
  const ringRotation = (cardNumber * 17) % 360;
  const starPoints = 3 + ((cardNumber + 2) % 6); // 3..8 outer markers
  const innerRadius = 26 + (cardNumber % 4) * 2;

  const radialLines = Array.from({ length: spokes }, (_, i) => {
    const angle = ((i * 360) / spokes + ringRotation) * (Math.PI / 180);
    const x1 = 60 + Math.cos(angle) * innerRadius;
    const y1 = 60 + Math.sin(angle) * innerRadius;
    const x2 = 60 + Math.cos(angle) * 46;
    const y2 = 60 + Math.sin(angle) * 46;
    return { x1, y1, x2, y2 };
  });

  const orbitNodes = Array.from({ length: starPoints }, (_, i) => {
    const angle = ((i * 360) / starPoints - 90 + ringRotation * 0.5) * (Math.PI / 180);
    return {
      cx: 60 + Math.cos(angle) * 43,
      cy: 60 + Math.sin(angle) * 43,
      r: i % 2 === 0 ? 2.4 : 1.5,
    };
  });

  const renderHeraldicCenterpiece = () => {
    switch (theme.symbolIndex) {
      case 0: // Espada Real (Broad Sword)
        return (
          <g>
            <path
              d="M60 22 L65 34 L63 72 L57 72 L55 34 Z"
              fill={`url(#grad-${uid})`}
              stroke="#FFFBEB"
              strokeWidth="1.2"
            />
            <path d="M60 24 L60 72" stroke="#0B1120" strokeOpacity="0.45" strokeWidth="1.3" />
            <path
              d="M44 72 L76 72 L72 77 L48 77 Z"
              fill={theme.primary}
              stroke="#FFFBEB"
              strokeWidth="1"
            />
            <rect x="57.5" y="77" width="5" height="13" rx="1.5" fill={theme.secondary} />
            <circle cx="60" cy="92" r="4" fill={theme.primary} stroke="#FFFBEB" strokeWidth="1" />
          </g>
        );
      case 1: // Escudo de Cavaleiro (Knight Shield)
        return (
          <g>
            <path
              d="M60 25 L82 33 V56 C82 73 71 84 60 92 C49 84 38 73 38 56 V33 Z"
              fill={`url(#grad-${uid})`}
              stroke="#FFFBEB"
              strokeWidth="1.4"
            />
            <path
              d="M60 32 L74 37 V55 C74 68 67 77 60 83 C53 77 46 68 46 55 V37 Z"
              fill="#0B1120"
              fillOpacity="0.48"
              stroke={theme.primary}
              strokeWidth="1"
            />
            <path d="M60 36 V78 M49 53 H71" stroke="#FFFBEB" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        );
      case 2: // Coroa Soberana (Royal Crown)
        return (
          <g>
            <path
              d="M34 74 L39 42 L51 56 L60 32 L69 56 L81 42 L86 74 Z"
              fill={`url(#grad-${uid})`}
              stroke="#FFFBEB"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <rect
              x="35"
              y="74"
              width="50"
              height="9"
              rx="3"
              fill={theme.secondary}
              stroke="#FFFBEB"
              strokeWidth="1.1"
            />
            <circle cx="60" cy="30" r="3.2" fill="#FFFBEB" />
            <circle cx="39" cy="40" r="2.6" fill={theme.primary} />
            <circle cx="81" cy="40" r="2.6" fill={theme.primary} />
            <polygon points="60,55 64,62 60,69 56,62" fill="#FFFBEB" />
          </g>
        );
      case 3: // Asas de Fênix (Twin Wings)
        return (
          <g>
            <path
              d="M58 64 C44 62 31 50 28 34 C38 39 48 44 57 52 Z"
              fill={`url(#grad-${uid})`}
              stroke="#FFFBEB"
              strokeWidth="1.2"
            />
            <path
              d="M58 72 C42 74 31 66 29 53 C39 56 48 60 57 65 Z"
              fill={theme.secondary}
              stroke="#FFFBEB"
              strokeWidth="1"
            />
            <path
              d="M62 64 C76 62 89 50 92 34 C82 39 72 44 63 52 Z"
              fill={`url(#grad-${uid})`}
              stroke="#FFFBEB"
              strokeWidth="1.2"
            />
            <path
              d="M62 72 C78 74 89 66 91 53 C81 56 72 60 63 65 Z"
              fill={theme.secondary}
              stroke="#FFFBEB"
              strokeWidth="1"
            />
            <polygon points="60,34 66,60 60,86 54,60" fill={theme.primary} stroke="#FFFBEB" strokeWidth="1.2" />
          </g>
        );
      case 4: // Orbe Elemental (Arcane Orb)
        return (
          <g>
            <circle cx="60" cy="60" r="22" fill={`url(#grad-${uid})`} stroke="#FFFBEB" strokeWidth="1.5" />
            <ellipse
              cx="60"
              cy="60"
              rx="32"
              ry="10"
              transform="rotate(-24 60 60)"
              fill="none"
              stroke={theme.primary}
              strokeWidth="1.8"
            />
            <ellipse
              cx="60"
              cy="60"
              rx="32"
              ry="10"
              transform="rotate(24 60 60)"
              fill="none"
              stroke="#FFFBEB"
              strokeOpacity="0.8"
              strokeWidth="1.2"
            />
            <circle cx="53" cy="52" r="5" fill="#FFFBEB" fillOpacity="0.45" />
          </g>
        );
      case 5: // Chave da Fortaleza (Fortress Key)
        return (
          <g>
            <circle
              cx="60"
              cy="39"
              r="14"
              fill="none"
              stroke={`url(#grad-${uid})`}
              strokeWidth="4.5"
            />
            <circle cx="60" cy="39" r="7" fill="none" stroke="#FFFBEB" strokeWidth="1.2" />
            <rect
              x="57"
              y="52"
              width="6"
              height="38"
              rx="2"
              fill={`url(#grad-${uid})`}
              stroke="#FFFBEB"
              strokeWidth="1.1"
            />
            <path d="M63 72 H75 V77 H63 Z M63 81 H72 V86 H63 Z" fill={theme.primary} stroke="#FFFBEB" strokeWidth="1" />
          </g>
        );
      case 6: // Cálice da Ordem (Sacred Chalice)
        return (
          <g>
            <path
              d="M39 31 H81 C80 51 71 61 60 64 C49 61 40 51 39 31 Z"
              fill={`url(#grad-${uid})`}
              stroke="#FFFBEB"
              strokeWidth="1.4"
            />
            <rect x="56.5" y="63" width="7" height="17" fill={theme.secondary} stroke="#FFFBEB" strokeWidth="1" />
            <path
              d="M44 85 C47 79 53 78 60 78 C67 78 73 79 76 85 Z"
              fill={theme.primary}
              stroke="#FFFBEB"
              strokeWidth="1.2"
            />
            <polygon points="60,38 64,46 60,54 56,46" fill="#0B1120" fillOpacity="0.5" stroke="#FFFBEB" strokeWidth="1" />
          </g>
        );
      case 7: // Lâminas Cruzadas (Crossed Blades)
        return (
          <g>
            <g transform="rotate(36 60 60)">
              <path d="M60 22 L64 33 L62.5 76 L57.5 76 L56 33 Z" fill={`url(#grad-${uid})`} stroke="#FFFBEB" strokeWidth="1.1" />
              <rect x="49" y="74" width="22" height="4" rx="1.5" fill={theme.primary} />
              <rect x="58" y="78" width="4" height="11" rx="1.5" fill={theme.secondary} />
            </g>
            <g transform="rotate(-36 60 60)">
              <path d="M60 22 L64 33 L62.5 76 L57.5 76 L56 33 Z" fill={`url(#grad-${uid})`} stroke="#FFFBEB" strokeWidth="1.1" />
              <rect x="49" y="74" width="22" height="4" rx="1.5" fill={theme.primary} />
              <rect x="58" y="78" width="4" height="11" rx="1.5" fill={theme.secondary} />
            </g>
            <circle cx="60" cy="60" r="6" fill="#0B1120" stroke="#FFFBEB" strokeWidth="1.5" />
            <circle cx="60" cy="60" r="2.5" fill={theme.primary} />
          </g>
        );
      case 8: // Estrela Náutica (Compass Rose)
        return (
          <g>
            <polygon
              points="60,21 67,53 99,60 67,67 60,99 53,67 21,60 53,53"
              fill={`url(#grad-${uid})`}
              stroke="#FFFBEB"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <polygon
              points="60,36 64,56 84,60 64,64 60,84 56,64 36,60 56,56"
              fill="#0B1120"
              fillOpacity="0.55"
              stroke={theme.primary}
              strokeWidth="1"
            />
            <circle cx="60" cy="60" r="4.5" fill="#FFFBEB" />
          </g>
        );
      default: // Monólito / Torre (Citadel Tower)
        return (
          <g>
            <path
              d="M44 34 H50 V40 H56 V34 H64 V40 H70 V34 H76 V47 L73 51 V84 H47 V51 L44 47 Z"
              fill={`url(#grad-${uid})`}
              stroke="#FFFBEB"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <path
              d="M54 84 V68 C54 64 56.8 61 60 61 C63.2 61 66 64 66 68 V84 Z"
              fill="#0B1120"
              fillOpacity="0.72"
              stroke={theme.primary}
              strokeWidth="1.1"
            />
            <rect x="42" y="84" width="36" height="5" rx="1.5" fill={theme.secondary} stroke="#FFFBEB" strokeWidth="1" />
            <polygon points="60,22 65,30 55,30" fill={theme.primary} />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label={`Ilustração exclusiva da Carta ${String(cardNumber).padStart(3, '0')} (${theme.orderName})`}
    >
      <defs>
        <radialGradient id={`bg-${uid}`} cx="50%" cy="45%" r="58%">
          <stop offset="0%" stopColor={theme.primary} stopOpacity="0.28" />
          <stop offset="55%" stopColor={theme.surfaceTop} stopOpacity="0.96" />
          <stop offset="100%" stopColor={theme.surfaceBottom} stopOpacity="1" />
        </radialGradient>
        <linearGradient id={`grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF7ED" />
          <stop offset="35%" stopColor={theme.primary} />
          <stop offset="100%" stopColor={theme.secondary} />
        </linearGradient>
      </defs>

      {/* Deep obsidian elemental medallion */}
      <rect x="4" y="4" width="112" height="112" rx="14" fill={`url(#bg-${uid})`} />

      {/* Geometric concentric rings unique to cardNumber */}
      <circle
        cx="60"
        cy="60"
        r="47"
        fill="none"
        stroke={theme.primary}
        strokeOpacity="0.34"
        strokeWidth="1"
        strokeDasharray={cardNumber % 2 === 0 ? '4 3' : '8 2'}
      />
      <circle
        cx="60"
        cy="60"
        r="38"
        fill="none"
        stroke={theme.primary}
        strokeOpacity="0.2"
        strokeWidth="1"
      />

      {/* Radial constellation rays */}
      <g stroke={theme.primary} strokeOpacity="0.28" strokeWidth="1">
        {radialLines.map((line, i) => (
          <line key={i} x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} />
        ))}
      </g>

      {/* Orbital constellation markers */}
      <g>
        {orbitNodes.map((node, i) => (
          <circle
            key={i}
            cx={node.cx}
            cy={node.cy}
            r={node.r}
            fill={i % 2 === 0 ? theme.primary : '#FFFBEB'}
            fillOpacity="0.78"
          />
        ))}
      </g>

      {/* Subtle corner brackets */}
      <path
        d="M12 22 V12 H22 M98 12 H108 V22 M108 98 V108 H98 M22 108 H12 V98"
        fill="none"
        stroke={theme.primary}
        strokeOpacity="0.55"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Exclusive heraldic centerpiece */}
      {renderHeraldicCenterpiece()}
    </svg>
  );
}
