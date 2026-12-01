import type {
  LetterRescueAvatarId,
  LetterRescueEquipmentId,
} from '../../utils/letterRescueEngine';

interface AvatarProps {
  avatarId: LetterRescueAvatarId;
  className?: string;
}

export function LetterRescueAnimalAvatar({
  avatarId,
  className = 'w-12 h-12',
}: AvatarProps) {
  switch (avatarId) {
    case 'leao':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="34" r="24" fill="#B45309" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="15" cy="18" r="7" fill="#D97706" stroke="#1E293B" strokeWidth="2" />
          <circle cx="49" cy="18" r="7" fill="#D97706" stroke="#1E293B" strokeWidth="2" />
          <circle cx="32" cy="34" r="17" fill="#FBBF24" stroke="#1E293B" strokeWidth="2.2" />
          <ellipse cx="32" cy="40" rx="9" ry="6.5" fill="#FEF3C7" />
          <circle cx="25" cy="30" r="3" fill="#0F172A" />
          <circle cx="39" cy="30" r="3" fill="#0F172A" />
          <circle cx="26" cy="29" r="1" fill="#FFFFFF" />
          <circle cx="40" cy="29" r="1" fill="#FFFFFF" />
          <path d="M29 37h6l-3 3.5z" fill="#78350F" />
          <path d="M27 42c2 2.5 8 2.5 10 0" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'tigre':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="16" cy="17" r="7.5" fill="#EA580C" stroke="#1E293B" strokeWidth="2.4" />
          <circle cx="48" cy="17" r="7.5" fill="#EA580C" stroke="#1E293B" strokeWidth="2.4" />
          <circle cx="32" cy="34" r="21" fill="#F97316" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M28 14l4 8 4-8M13 30l7 2-6 4M51 30l-7 2 6 4" stroke="#1E293B" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <ellipse cx="32" cy="42" rx="11" ry="8" fill="#FFF7ED" />
          <circle cx="24.5" cy="31" r="3.1" fill="#0F172A" />
          <circle cx="39.5" cy="31" r="3.1" fill="#0F172A" />
          <circle cx="25.5" cy="30" r="1.1" fill="#FFFFFF" />
          <circle cx="40.5" cy="30" r="1.1" fill="#FFFFFF" />
          <path d="M28.5 38h7l-3.5 3.5z" fill="#9A3412" />
          <path d="M26 44c2.5 2 9.5 2 12 0" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'gato':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon points="14,30 16,10 30,20" fill="#FB923C" stroke="#1E293B" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="50,30 48,10 34,20" fill="#FB923C" stroke="#1E293B" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="17,25 18,15 26,21" fill="#FDA4AF" />
          <polygon points="47,25 46,15 38,21" fill="#FDA4AF" />
          <ellipse cx="32" cy="36" rx="20" ry="18" fill="#FDBA74" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="24" cy="33" r="3.2" fill="#0F172A" />
          <circle cx="40" cy="33" r="3.2" fill="#0F172A" />
          <circle cx="25" cy="32" r="1.1" fill="#FFFFFF" />
          <circle cx="41" cy="32" r="1.1" fill="#FFFFFF" />
          <polygon points="29,39 35,39 32,42" fill="#F43F5E" />
          <path d="M27 44c2 2 5 0 5-1.5 0 1.5 3 3.5 5 1.5" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 37h9M12 41h8M43 37h9M44 41h8" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'cachorro':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="14" cy="33" rx="7" ry="14" transform="rotate(14 14 33)" fill="#92400E" stroke="#1E293B" strokeWidth="2.4" />
          <ellipse cx="50" cy="33" rx="7" ry="14" transform="rotate(-14 50 33)" fill="#92400E" stroke="#1E293B" strokeWidth="2.4" />
          <circle cx="32" cy="34" r="19" fill="#F59E0B" stroke="#1E293B" strokeWidth="2.5" />
          <ellipse cx="32" cy="41" rx="11" ry="8.5" fill="#FEF3C7" />
          <circle cx="24.5" cy="30" r="3.1" fill="#0F172A" />
          <circle cx="39.5" cy="30" r="3.1" fill="#0F172A" />
          <circle cx="25.5" cy="29" r="1.1" fill="#FFFFFF" />
          <circle cx="40.5" cy="29" r="1.1" fill="#FFFFFF" />
          <ellipse cx="32" cy="38" rx="4.5" ry="3" fill="#0F172A" />
          <path d="M29 44c1.5 4 4.5 4 6 0" fill="#FB7185" stroke="#1E293B" strokeWidth="1.8" />
        </svg>
      );

    case 'coelho':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="23" cy="16" rx="5.5" ry="13" transform="rotate(-8 23 16)" fill="#F8FAFC" stroke="#1E293B" strokeWidth="2.4" />
          <ellipse cx="41" cy="16" rx="5.5" ry="13" transform="rotate(8 41 16)" fill="#F8FAFC" stroke="#1E293B" strokeWidth="2.4" />
          <ellipse cx="23" cy="17" rx="2.6" ry="8" transform="rotate(-8 23 17)" fill="#FDA4AF" />
          <ellipse cx="41" cy="17" rx="2.6" ry="8" transform="rotate(8 41 17)" fill="#FDA4AF" />
          <circle cx="32" cy="38" r="18" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="22" cy="40" r="3.5" fill="#FECDD3" />
          <circle cx="42" cy="40" r="3.5" fill="#FECDD3" />
          <circle cx="25" cy="35" r="3" fill="#0F172A" />
          <circle cx="39" cy="35" r="3" fill="#0F172A" />
          <circle cx="26" cy="34" r="1" fill="#FFFFFF" />
          <circle cx="40" cy="34" r="1" fill="#FFFFFF" />
          <polygon points="29.5,40 34.5,40 32,43" fill="#F43F5E" />
          <path d="M28 45c2 2 6 2 8 0" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'raposa':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon points="13,30 17,9 30,22" fill="#EA580C" stroke="#1E293B" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="51,30 47,9 34,22" fill="#EA580C" stroke="#1E293B" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M12 35c0-11 9-18 20-18s20 7 20 18c0 9-10 19-20 19S12 44 12 35z" fill="#F97316" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M15 38c6 0 11 4 17 15 6-11 11-15 17-15-2 9-9 16-17 16s-15-7-17-16z" fill="#FFF7ED" />
          <circle cx="24" cy="34" r="3" fill="#0F172A" />
          <circle cx="40" cy="34" r="3" fill="#0F172A" />
          <circle cx="25" cy="33" r="1" fill="#FFFFFF" />
          <circle cx="41" cy="33" r="1" fill="#FFFFFF" />
          <circle cx="32" cy="44" r="3.5" fill="#0F172A" />
        </svg>
      );

    case 'urso':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="16" cy="18" r="8" fill="#78350F" stroke="#1E293B" strokeWidth="2.4" />
          <circle cx="48" cy="18" r="8" fill="#78350F" stroke="#1E293B" strokeWidth="2.4" />
          <circle cx="16" cy="18" r="4" fill="#D97706" />
          <circle cx="48" cy="18" r="4" fill="#D97706" />
          <circle cx="32" cy="35" r="20" fill="#92400E" stroke="#1E293B" strokeWidth="2.5" />
          <ellipse cx="32" cy="42" rx="11" ry="8.5" fill="#FDE68A" />
          <circle cx="24.5" cy="31" r="3" fill="#0F172A" />
          <circle cx="39.5" cy="31" r="3" fill="#0F172A" />
          <circle cx="25.5" cy="30" r="1" fill="#FFFFFF" />
          <circle cx="40.5" cy="30" r="1" fill="#FFFFFF" />
          <ellipse cx="32" cy="39" rx="4.2" ry="3" fill="#0F172A" />
          <path d="M27 45c2.5 2.5 7.5 2.5 10 0" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'panda':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="16" cy="18" r="8" fill="#0F172A" />
          <circle cx="48" cy="18" r="8" fill="#0F172A" />
          <circle cx="32" cy="35" r="20" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <ellipse cx="23.5" cy="33" rx="6" ry="7.5" transform="rotate(-16 23.5 33)" fill="#0F172A" />
          <ellipse cx="40.5" cy="33" rx="6" ry="7.5" transform="rotate(16 40.5 33)" fill="#0F172A" />
          <circle cx="24" cy="32" r="2.2" fill="#FFFFFF" />
          <circle cx="40" cy="32" r="2.2" fill="#FFFFFF" />
          <ellipse cx="32" cy="40" rx="4" ry="2.6" fill="#0F172A" />
          <path d="M27 45c2.5 2.5 7.5 2.5 10 0" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'macaco':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="11" cy="34" r="7.5" fill="#B45309" stroke="#1E293B" strokeWidth="2.3" />
          <circle cx="53" cy="34" r="7.5" fill="#B45309" stroke="#1E293B" strokeWidth="2.3" />
          <circle cx="11" cy="34" r="3.8" fill="#FDE68A" />
          <circle cx="53" cy="34" r="3.8" fill="#FDE68A" />
          <circle cx="32" cy="34" r="19" fill="#92400E" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M18 33c0-6 5-10 10-8 2 .8 3 2 4 2s2-1.2 4-2c5-2 10 2 10 8 0 10-6 17-14 17s-14-7-14-17z" fill="#FDE68A" />
          <circle cx="25" cy="32" r="3" fill="#0F172A" />
          <circle cx="39" cy="32" r="3" fill="#0F172A" />
          <circle cx="26" cy="31" r="1" fill="#FFFFFF" />
          <circle cx="40" cy="31" r="1" fill="#FFFFFF" />
          <path d="M25 42c3.5 3.5 10.5 3.5 14 0" fill="none" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'elefante':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="12" cy="34" rx="9" ry="14" fill="#94A3B8" stroke="#1E293B" strokeWidth="2.4" />
          <ellipse cx="52" cy="34" rx="9" ry="14" fill="#94A3B8" stroke="#1E293B" strokeWidth="2.4" />
          <ellipse cx="13" cy="35" rx="4.8" ry="8" fill="#FDA4AF" />
          <ellipse cx="51" cy="35" rx="4.8" ry="8" fill="#FDA4AF" />
          <circle cx="32" cy="33" r="18" fill="#94A3B8" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="24.5" cy="30" r="3" fill="#0F172A" />
          <circle cx="39.5" cy="30" r="3" fill="#0F172A" />
          <circle cx="25.5" cy="29" r="1" fill="#FFFFFF" />
          <circle cx="40.5" cy="29" r="1" fill="#FFFFFF" />
          <path d="M29 37v11c0 4 6 4 6 0v-2" fill="#CBD5E1" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'girafa':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <line x1="25" y1="18" x2="22" y2="9" stroke="#92400E" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="39" y1="18" x2="42" y2="9" stroke="#92400E" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="22" cy="8.5" r="3.5" fill="#92400E" />
          <circle cx="42" cy="8.5" r="3.5" fill="#92400E" />
          <ellipse cx="14" cy="25" rx="6" ry="3.5" transform="rotate(-18 14 25)" fill="#FACC15" stroke="#1E293B" strokeWidth="2" />
          <ellipse cx="50" cy="25" rx="6" ry="3.5" transform="rotate(18 50 25)" fill="#FACC15" stroke="#1E293B" strokeWidth="2" />
          <ellipse cx="32" cy="35" rx="17" ry="19" fill="#FDE047" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="22" cy="24" r="3" fill="#B45309" />
          <circle cx="42" cy="26" r="2.6" fill="#B45309" />
          <ellipse cx="32" cy="44" rx="12" ry="8" fill="#FEF9C3" />
          <circle cx="25" cy="33" r="3" fill="#0F172A" />
          <circle cx="39" cy="33" r="3" fill="#0F172A" />
          <circle cx="26" cy="32" r="1" fill="#FFFFFF" />
          <circle cx="40" cy="32" r="1" fill="#FFFFFF" />
          <path d="M27 45c2.5 2.5 7.5 2.5 10 0" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'pinguim':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="34" rx="20" ry="22" fill="#1E293B" stroke="#0F172A" strokeWidth="2.5" />
          <path d="M18 35c0-8 6-12 10-9 2 1.5 3 2.5 4 2.5s2-1 4-2.5c4-3 10 1 10 9 0 11-6 17-14 17s-14-6-14-17z" fill="#FFFFFF" />
          <circle cx="24.5" cy="31" r="3" fill="#0F172A" />
          <circle cx="39.5" cy="31" r="3" fill="#0F172A" />
          <circle cx="25.5" cy="30" r="1" fill="#FFFFFF" />
          <circle cx="40.5" cy="30" r="1" fill="#FFFFFF" />
          <polygon points="27,36 37,36 32,43" fill="#F59E0B" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="20" cy="37" r="2.8" fill="#FDA4AF" />
          <circle cx="44" cy="37" r="2.8" fill="#FDA4AF" />
        </svg>
      );
  }
}

export function LetterRescueEquipmentIcon({
  equipmentId,
  className = 'w-11 h-11',
}: {
  equipmentId: LetterRescueEquipmentId;
  className?: string;
}) {
  if (equipmentId === 'garra') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="6" y="6" width="52" height="52" rx="14" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
        <line x1="32" y1="54" x2="32" y2="32" stroke="#475569" strokeWidth="4" strokeDasharray="4 2" />
        <circle cx="32" cy="30" r="6" fill="#0284C7" stroke="#0F172A" strokeWidth="2.2" />
        <path d="M27 28L16 19l6-8M37 28l11-9-6-8" fill="none" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M27 28L16 19l6-8M37 28l11-9-6-8" fill="none" stroke="#FACC15" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (equipmentId === 'lanca') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="6" y="6" width="52" height="52" rx="14" fill="#FFEDD5" stroke="#EA580C" strokeWidth="2.5" />
        <line x1="16" y1="48" x2="42" y2="22" stroke="#9A3412" strokeWidth="5" strokeLinecap="round" />
        <polygon points="48,16 34,20 44,30" fill="#F97316" stroke="#0F172A" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M16 48l-4-8 8 4M16 48l8 4-4-8" fill="#FACC15" stroke="#0F172A" strokeWidth="1.6" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="6" y="6" width="52" height="52" rx="14" fill="#D1FAE5" stroke="#059669" strokeWidth="2.5" />
      <path d="M16 26h32l-4 22H20z" fill="#F59E0B" stroke="#0F172A" strokeWidth="2.4" strokeLinejoin="round" />
      <ellipse cx="32" cy="26" rx="16" ry="5" fill="#FDE68A" stroke="#0F172A" strokeWidth="2.4" />
      <path d="M21 34h22M22 41h20M28 28l1 20M36 28l-1 20" stroke="#92400E" strokeWidth="1.8" />
    </svg>
  );
}
