import type { MarineCharacterId, MarineWeaponId } from '../../utils/marineRescueEngine';

interface MarineCharacterAvatarProps {
  characterId: MarineCharacterId;
  className?: string;
}

export function MarineCharacterAvatar({
  characterId,
  className = 'w-12 h-12',
}: MarineCharacterAvatarProps) {
  switch (characterId) {
    case 'mergulhador':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="diverBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="30" fill="url(#diverBg)" />
          {/* Oxygen tank */}
          <rect x="44" y="24" width="8" height="20" rx="4" fill="#FACC15" stroke="#0F172A" strokeWidth="2" />
          {/* Head & hood */}
          <circle cx="31" cy="30" r="15" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
          <circle cx="31" cy="31" r="12" fill="#FDBA74" />
          {/* Diving mask */}
          <rect x="19" y="23" width="24" height="11" rx="5.5" fill="#38BDF8" stroke="#0F172A" strokeWidth="2.2" />
          <path d="M23 26.5h7" stroke="#E0F2FE" strokeWidth="2" strokeLinecap="round" />
          {/* Eyes inside mask */}
          <circle cx="26" cy="29" r="2" fill="#0F172A" />
          <circle cx="36" cy="29" r="2" fill="#0F172A" />
          {/* Regulator & bubbles */}
          <rect x="27" y="36" width="8" height="5" rx="2" fill="#F59E0B" stroke="#0F172A" strokeWidth="1.8" />
          <path d="M20 46c3-3 19-3 22 0v6H20v-6z" fill="#0284C7" stroke="#0F172A" strokeWidth="2" />
          <circle cx="15" cy="18" r="3" fill="#BAE6FD" opacity="0.85" />
          <circle cx="19" cy="12" r="2" fill="#E0F2FE" opacity="0.9" />
        </svg>
      );

    case 'tubarao':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="30" fill="#0C4A6E" />
          {/* Dorsal fin */}
          <path d="M28 18L36 8l4 13z" fill="#64748B" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
          {/* Body */}
          <ellipse cx="32" cy="35" rx="21" ry="15" fill="#60A5FA" stroke="#0F172A" strokeWidth="2.2" />
          {/* Belly */}
          <path d="M15 39c6 9 28 9 34 0-7 2-27 2-34 0z" fill="#F1F5F9" />
          {/* Gill slits */}
          <path d="M44 31v6M47 32v5" stroke="#1E3A8A" strokeWidth="1.6" strokeLinecap="round" />
          {/* Friendly grin */}
          <path d="M19 37c4 4 12 4 16 0" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
          {/* Eyes */}
          <circle cx="24" cy="30" r="2.8" fill="#0F172A" />
          <circle cx="23.2" cy="29.2" r="1" fill="#FFFFFF" />
          <circle cx="37" cy="30" r="2.8" fill="#0F172A" />
          <circle cx="36.2" cy="29.2" r="1" fill="#FFFFFF" />
        </svg>
      );

    case 'polvo':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="30" fill="#3B0764" />
          {/* Tentacles */}
          <path
            d="M15 44c-2 5 2 8 6 6 2-1 2-5 4-5s3 7 7 7 4-7 7-7 2 4 5 5c4 1 7-2 5-6"
            fill="none"
            stroke="#C084FC"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M15 44c-2 5 2 8 6 6 2-1 2-5 4-5s3 7 7 7 4-7 7-7 2 4 5 5c4 1 7-2 5-6"
            fill="none"
            stroke="#0F172A"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Mantle head */}
          <ellipse cx="32" cy="27" rx="17" ry="15" fill="#A855F7" stroke="#0F172A" strokeWidth="2.2" />
          <ellipse cx="26" cy="20" rx="5" ry="3" fill="#E9D5FF" opacity="0.55" />
          {/* Eyes */}
          <circle cx="25" cy="30" r="4" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
          <circle cx="25.8" cy="30" r="2" fill="#0F172A" />
          <circle cx="39" cy="30" r="4" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
          <circle cx="38.2" cy="30" r="2" fill="#0F172A" />
          {/* Smile */}
          <path d="M28 36c2 2.5 6 2.5 8 0" fill="none" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'tartaruga':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="30" fill="#064E3B" />
          {/* Flippers */}
          <ellipse cx="15" cy="34" rx="7" ry="4" transform="rotate(-25 15 34)" fill="#4ADE80" stroke="#0F172A" strokeWidth="2" />
          <ellipse cx="49" cy="34" rx="7" ry="4" transform="rotate(25 49 34)" fill="#4ADE80" stroke="#0F172A" strokeWidth="2" />
          <ellipse cx="20" cy="48" rx="5" ry="3.2" transform="rotate(30 20 48)" fill="#4ADE80" stroke="#0F172A" strokeWidth="2" />
          <ellipse cx="44" cy="48" rx="5" ry="3.2" transform="rotate(-30 44 48)" fill="#4ADE80" stroke="#0F172A" strokeWidth="2" />
          {/* Shell */}
          <ellipse cx="32" cy="38" rx="16" ry="14" fill="#15803D" stroke="#0F172A" strokeWidth="2.2" />
          <polygon points="32,28 39,34 36,43 28,43 25,34" fill="#34D399" stroke="#0F172A" strokeWidth="1.5" />
          {/* Head */}
          <circle cx="32" cy="20" r="9" fill="#4ADE80" stroke="#0F172A" strokeWidth="2.2" />
          <circle cx="28.5" cy="19" r="2" fill="#0F172A" />
          <circle cx="35.5" cy="19" r="2" fill="#0F172A" />
          <path d="M29 23.5c1.8 1.5 4.2 1.5 6 0" fill="none" stroke="#0F172A" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );

    case 'golfinho':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="30" fill="#0369A1" />
          {/* Curved leaping body */}
          <path
            d="M14 42c2-16 14-26 28-24 6 1 11 4 14 9-5 1-8 3-10 7-4 8-14 14-26 13-3 0-5-2-6-5z"
            fill="#38BDF8"
            stroke="#0F172A"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Dorsal fin */}
          <path d="M27 19l4-8 6 7z" fill="#0284C7" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
          {/* Belly */}
          <path d="M22 41c8 2 18-1 22-9-5 1-11 2-18 4z" fill="#E0F2FE" />
          {/* Eye & smile */}
          <circle cx="42" cy="26" r="2.3" fill="#0F172A" />
          <circle cx="41.4" cy="25.3" r="0.8" fill="#FFFFFF" />
          <path d="M44 31c3 .8 6 .4 8-1" fill="none" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'peixe-palhaco':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="30" fill="#164E63" />
          {/* Tail */}
          <path d="M16 32l-9-10v20z" fill="#F97316" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
          {/* Top/Bottom fins */}
          <ellipse cx="32" cy="19" rx="10" ry="5" fill="#EA580C" stroke="#0F172A" strokeWidth="2" />
          <ellipse cx="32" cy="45" rx="9" ry="4" fill="#EA580C" stroke="#0F172A" strokeWidth="2" />
          {/* Body */}
          <ellipse cx="34" cy="32" rx="19" ry="13" fill="#FB923C" stroke="#0F172A" strokeWidth="2.2" />
          {/* White clown stripes */}
          <path d="M27 20c2 8 2 16 0 24" fill="none" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M39 20c2 8 2 16 0 24" fill="none" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
          {/* Eye */}
          <circle cx="45" cy="29" r="3.4" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
          <circle cx="46" cy="29" r="1.8" fill="#0F172A" />
          <path d="M46 36c2 1 4 .8 5-.4" fill="none" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'cavalo-marinho':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="30" fill="#1E3A5F" />
          {/* Crown & dorsal fin */}
          <path d="M26 16l4-5 4 4 4-3 1 6" fill="#F59E0B" stroke="#0F172A" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M24 28l-7 3 7 6z" fill="#FDE047" stroke="#0F172A" strokeWidth="1.8" strokeLinejoin="round" />
          {/* S-curve body */}
          <path
            d="M36 20c4 0 9 2 12 3-1 3-5 4-8 4-2 0-3 2-2 5 2 5 4 11-1 17-4 5-12 5-14 0-1-3 2-7 5-6 3 1 2 4 0 4"
            fill="#FBBF24"
            stroke="#0F172A"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="33" cy="21" r="7.5" fill="#FBBF24" stroke="#0F172A" strokeWidth="2.2" />
          {/* Eye */}
          <circle cx="35.5" cy="20" r="2.6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.6" />
          <circle cx="36.2" cy="20" r="1.3" fill="#0F172A" />
        </svg>
      );

    case 'pinguim':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="30" fill="#0F2942" />
          {/* Wings */}
          <ellipse cx="14" cy="38" rx="5" ry="11" transform="rotate(18 14 38)" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
          <ellipse cx="50" cy="38" rx="5" ry="11" transform="rotate(-18 50 38)" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
          {/* Body */}
          <ellipse cx="32" cy="35" rx="17" ry="20" fill="#1E293B" stroke="#0F172A" strokeWidth="2.2" />
          {/* White belly & face */}
          <ellipse cx="32" cy="39" rx="12" ry="14" fill="#F8FAFC" />
          <circle cx="26" cy="25" r="5" fill="#F8FAFC" />
          <circle cx="38" cy="25" r="5" fill="#F8FAFC" />
          {/* Eyes */}
          <circle cx="26.5" cy="25" r="2.2" fill="#0F172A" />
          <circle cx="37.5" cy="25" r="2.2" fill="#0F172A" />
          {/* Orange beak */}
          <polygon points="32,27 27,32 37,32" fill="#FB923C" stroke="#0F172A" strokeWidth="1.8" strokeLinejoin="round" />
          {/* Scarf */}
          <path d="M20 34c7 3 17 3 24 0" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case 'lula':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="30" fill="#4A044E" />
          {/* Side fins */}
          <polygon points="32,8 17,22 47,22" fill="#EC4899" stroke="#0F172A" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Tentacles */}
          <path
            d="M22 41c-1 6-3 10-2 13M28 42c0 6-1 11 0 14M36 42c0 6 1 11 0 14M42 41c1 6 3 10 2 13"
            stroke="#F472B6"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Tube body */}
          <rect x="21" y="18" width="22" height="24" rx="11" fill="#F472B6" stroke="#0F172A" strokeWidth="2.2" />
          {/* Eyes */}
          <circle cx="27" cy="31" r="3.6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
          <circle cx="27.6" cy="31" r="1.8" fill="#0F172A" />
          <circle cx="37" cy="31" r="3.6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
          <circle cx="36.4" cy="31" r="1.8" fill="#0F172A" />
          <path d="M29 37c2 1.8 4 1.8 6 0" fill="none" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'caranguejo':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="30" fill="#450A0A" />
          {/* Claws */}
          <path d="M18 28c-6-4-8-10-4-14 3 1 5 3 5 6 2-3 5-3 6-1 1 4-2 8-7 9z" fill="#EF4444" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
          <path d="M46 28c6-4 8-10 4-14-3 1-5 3-5 6-2-3-5-3-6-1-1 4 2 8 7 9z" fill="#EF4444" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
          {/* Legs */}
          <path d="M17 42l-7 4M18 47l-6 5M47 42l7 4M46 47l6 5" stroke="#DC2626" strokeWidth="3.2" strokeLinecap="round" />
          {/* Eye stalks */}
          <path d="M26 27v-5M38 27v-5" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" />
          <circle cx="26" cy="21" r="3.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
          <circle cx="26" cy="21" r="1.7" fill="#0F172A" />
          <circle cx="38" cy="21" r="3.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
          <circle cx="38" cy="21" r="1.7" fill="#0F172A" />
          {/* Shell body */}
          <ellipse cx="32" cy="37" rx="18" ry="12" fill="#F87171" stroke="#0F172A" strokeWidth="2.2" />
          <path d="M26 39c3 3 9 3 12 0" fill="none" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}

interface MarineWeaponIconProps {
  weaponId: MarineWeaponId;
  className?: string;
}

export function MarineWeaponIcon({
  weaponId,
  className = 'w-12 h-12',
}: MarineWeaponIconProps) {
  if (weaponId === 'water') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <circle cx="32" cy="32" r="30" fill="#0C4A6E" />
        {/* Water spray droplets */}
        <circle cx="49" cy="17" r="3.2" fill="#7DD3FC" />
        <circle cx="54" cy="23" r="2.2" fill="#BAE6FD" />
        <path d="M40 24l10-8" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
        {/* Compact pressurized hydro-nozzle */}
        <g transform="rotate(-38 32 34)">
          <rect x="24" y="20" width="16" height="24" rx="7" fill="#0284C7" stroke="#0F172A" strokeWidth="2.2" />
          <rect x="27" y="12" width="10" height="10" rx="3" fill="#38BDF8" stroke="#0F172A" strokeWidth="2" />
          <rect x="28" y="25" width="8" height="10" rx="3" fill="#BAE6FD" />
          <rect x="22" y="42" width="20" height="6" rx="3" fill="#FACC15" stroke="#0F172A" strokeWidth="2" />
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="#451A03" />
      {/* Aquatic arrow launcher & bolt */}
      <g transform="rotate(-40 32 32)">
        {/* Bow limbs */}
        <path
          d="M14 34c4-12 32-12 36 0"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path d="M16 34l16 8 16-8" fill="none" stroke="#FDE68A" strokeWidth="1.8" />
        {/* Center rail */}
        <rect x="29" y="20" width="6" height="26" rx="3" fill="#0284C7" stroke="#0F172A" strokeWidth="2" />
        {/* Arrow head */}
        <polygon points="32,8 25,21 39,21" fill="#38BDF8" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
