'use client';

import { useId } from 'react';
import {
  DEFAULT_BASE_AVATAR,
  HAIR_COLOR_PALETTE,
  SKIN_TONE_PALETTE,
  getDefaultAccessoryForEra,
  getDefaultOutfitForEra,
  type DetectiveAvatar as DetectiveAvatarConfig,
} from '@/lib/presentation/detective-avatar';
import type { CaseEra } from '@/lib/presentation/era-presets';

interface DetectiveAvatarProps {
  era: CaseEra;
  avatar?: DetectiveAvatarConfig | null;
  codename?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<DetectiveAvatarProps['size']>, string> = {
  xs: 'h-10 w-10',
  sm: 'h-16 w-14',
  md: 'h-28 w-24',
  lg: 'h-64 w-56 sm:h-72 sm:w-60',
};

function getFacePath(faceShape: DetectiveAvatarConfig['face_shape']): string {
  if (faceShape === 'sharp') {
    return 'M 73 86 C 72 60, 88 46, 110 46 C 132 46, 148 60, 147 86 C 146 112, 134 134, 110 144 C 86 134, 74 112, 73 86 Z';
  }
  if (faceShape === 'rugged') {
    return 'M 70 86 C 70 59, 86 45, 110 45 C 134 45, 150 59, 150 86 L 147 120 C 144 133, 130 142, 110 143 C 90 142, 76 133, 73 120 Z';
  }
  return 'M 72 86 C 72 59, 87 46, 110 46 C 133 46, 148 59, 148 86 C 147 115, 133 139, 110 142 C 87 139, 73 115, 72 86 Z';
}

function renderBackHair(
  style: DetectiveAvatarConfig['hair_style'],
  base: string,
) {
  if (style === 'long') {
    return (
      <path
        d="M 66 78 C 58 106, 56 146, 66 178 L 154 178 C 164 146, 162 106, 154 78 C 148 48, 132 36, 110 36 C 88 36, 72 48, 66 78 Z"
        fill={base}
        stroke="#090a0e"
        strokeWidth="2.4"
      />
    );
  }
  if (style === 'waves') {
    return (
      <path
        d="M 65 82 C 56 102, 62 126, 57 148 C 68 158, 78 160, 86 154 L 134 154 C 142 160, 152 158, 163 148 C 158 126, 164 102, 155 82 C 148 50, 132 36, 110 36 C 88 36, 72 50, 65 82 Z"
        fill={base}
        stroke="#090a0e"
        strokeWidth="2.4"
      />
    );
  }
  if (style === 'tied') {
    return (
      <g>
        <circle cx="110" cy="40" r="17" fill={base} stroke="#090a0e" strokeWidth="2.4" />
        <path
          d="M 96 42 Q 110 32 124 42"
          fill="none"
          stroke="#d49b54"
          strokeWidth="2.4"
        />
      </g>
    );
  }
  return null;
}

function renderFrontHair(
  style: DetectiveAvatarConfig['hair_style'],
  base: string,
  highlight: string,
) {
  if (style === 'shaved') {
    return (
      <path
        d="M 73 76 C 76 52, 92 44, 110 44 C 128 44, 144 52, 147 76 C 138 62, 125 56, 110 56 C 95 56, 82 62, 73 76 Z"
        fill={base}
        fillOpacity="0.42"
      />
    );
  }
  if (style === 'short') {
    return (
      <g>
        <path
          d="M 70 84 C 68 54, 84 37, 110 37 C 136 37, 152 54, 150 84 C 145 70, 137 61, 124 60 C 112 58, 95 62, 76 74 Z"
          fill={base}
          stroke="#090a0e"
          strokeWidth="2.3"
        />
        <path
          d="M 86 48 Q 108 42 132 50"
          fill="none"
          stroke={highlight}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </g>
    );
  }
  if (style === 'parted') {
    return (
      <g>
        <path
          d="M 69 88 C 66 56, 82 36, 110 36 C 138 36, 154 54, 151 86 C 146 72, 136 62, 121 57 C 107 66, 91 71, 74 75 Z"
          fill={base}
          stroke="#090a0e"
          strokeWidth="2.3"
        />
        <path
          d="M 82 54 Q 102 44 126 52"
          fill="none"
          stroke={highlight}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M 124 44 L 135 58"
          fill="none"
          stroke="#090a0e"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>
    );
  }
  if (style === 'waves') {
    return (
      <g>
        <path
          d="M 67 92 C 64 56, 82 35, 110 35 C 138 35, 156 56, 153 92 C 145 72, 132 58, 114 58 C 96 58, 81 69, 67 92 Z"
          fill={base}
          stroke="#090a0e"
          strokeWidth="2.3"
        />
        <path
          d="M 79 58 Q 106 42 136 56"
          fill="none"
          stroke={highlight}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>
    );
  }
  if (style === 'long') {
    return (
      <g>
        <path
          d="M 68 94 C 66 55, 83 36, 110 36 C 137 36, 154 55, 152 94 C 143 68, 128 56, 110 56 C 92 56, 77 68, 68 94 Z"
          fill={base}
          stroke="#090a0e"
          strokeWidth="2.3"
        />
        <path
          d="M 83 54 Q 110 43 136 54"
          fill="none"
          stroke={highlight}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </g>
    );
  }
  // tied
  return (
    <g>
      <path
        d="M 71 84 C 70 54, 86 38, 110 38 C 134 38, 150 54, 149 84 C 140 65, 127 56, 110 56 C 93 56, 80 65, 71 84 Z"
        fill={base}
        stroke="#090a0e"
        strokeWidth="2.3"
      />
      <path
        d="M 88 49 Q 110 43 132 49"
        fill="none"
        stroke={highlight}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </g>
  );
}

function renderOutfit(era: CaseEra, outfitId: string) {
  if (era === 'antiquity') {
    if (outfitId === 'urban_guard_cuirass') {
      return (
        <g>
          <path
            d="M 28 242 C 34 190, 58 164, 88 158 L 132 158 C 162 164, 186 190, 192 242 Z"
            fill="#3a291e"
            stroke="#090a0e"
            strokeWidth="2.6"
          />
          <path
            d="M 48 168 L 78 156 L 86 198 L 42 204 Z"
            fill="#7b5832"
            stroke="#090a0e"
            strokeWidth="2.2"
          />
          <path
            d="M 172 168 L 142 156 L 134 198 L 178 204 Z"
            fill="#664625"
            stroke="#090a0e"
            strokeWidth="2.2"
          />
          <path
            d="M 78 164 L 142 230 M 142 164 L 78 230"
            stroke="#b8894c"
            strokeWidth="5"
            strokeOpacity="0.7"
          />
        </g>
      );
    }
    if (outfitId === 'scribe_tunic') {
      return (
        <g>
          <path
            d="M 30 242 C 36 188, 60 163, 88 157 L 132 157 C 160 163, 184 188, 190 242 Z"
            fill="#473828"
            stroke="#090a0e"
            strokeWidth="2.6"
          />
          <path
            d="M 84 157 L 110 186 L 136 157"
            fill="none"
            stroke="#c69658"
            strokeWidth="4"
          />
          <path
            d="M 62 164 L 144 242 L 166 242 L 82 158 Z"
            fill="#271e16"
            stroke="#090a0e"
            strokeWidth="2"
          />
        </g>
      );
    }
    if (outfitId === 'philosopher_mantle') {
      return (
        <g>
          <path
            d="M 28 242 C 34 186, 58 162, 88 157 L 132 157 C 162 162, 186 186, 192 242 Z"
            fill="#2d2924"
            stroke="#090a0e"
            strokeWidth="2.6"
          />
          <path
            d="M 52 170 C 78 204, 140 202, 174 176 L 184 242 L 42 242 Z"
            fill="#3c352d"
            stroke="#090a0e"
            strokeWidth="2.2"
          />
        </g>
      );
    }
    // toga_magistrate
    return (
      <g>
        <path
          d="M 28 242 C 34 188, 58 163, 88 157 L 132 157 C 162 163, 186 188, 192 242 Z"
          fill="#2d2620"
          stroke="#090a0e"
          strokeWidth="2.6"
        />
        <path
          d="M 56 164 C 82 192, 128 214, 174 242 L 142 242 C 102 218, 68 198, 44 178 Z"
          fill="#7d2e28"
          stroke="#090a0e"
          strokeWidth="2"
        />
        <path
          d="M 60 162 C 88 190, 126 208, 162 232"
          fill="none"
          stroke="#d8a256"
          strokeWidth="2.6"
        />
      </g>
    );
  }

  if (era === 'medieval') {
    if (outfitId === 'monastic_habit') {
      return (
        <g>
          <path
            d="M 26 242 C 34 186, 58 162, 88 157 L 132 157 C 162 162, 186 186, 194 242 Z"
            fill="#2b1e18"
            stroke="#090a0e"
            strokeWidth="2.6"
          />
          <path
            d="M 68 158 C 82 186, 138 186, 152 158 C 164 174, 164 196, 144 206 C 122 214, 98 214, 76 206 C 56 196, 56 174, 68 158 Z"
            fill="#3a281f"
            stroke="#090a0e"
            strokeWidth="2.2"
          />
        </g>
      );
    }
    if (outfitId === 'royal_doublet') {
      return (
        <g>
          <path
            d="M 28 242 C 35 186, 60 162, 88 156 L 132 156 C 160 162, 185 186, 192 242 Z"
            fill="#471d1d"
            stroke="#090a0e"
            strokeWidth="2.6"
          />
          <path
            d="M 110 158 L 110 242"
            stroke="#d99b38"
            strokeWidth="3"
          />
          <path
            d="M 86 156 L 110 174 L 134 156"
            fill="none"
            stroke="#d99b38"
            strokeWidth="3"
          />
          <circle cx="110" cy="186" r="3" fill="#e5b864" />
          <circle cx="110" cy="204" r="3" fill="#e5b864" />
          <circle cx="110" cy="222" r="3" fill="#e5b864" />
        </g>
      );
    }
    if (outfitId === 'court_traveler') {
      return (
        <g>
          <path
            d="M 28 242 C 34 186, 58 162, 88 157 L 132 157 C 162 162, 186 186, 192 242 Z"
            fill="#283029"
            stroke="#090a0e"
            strokeWidth="2.6"
          />
          <path
            d="M 152 160 L 66 242 L 86 242 L 166 168 Z"
            fill="#4d321f"
            stroke="#090a0e"
            strokeWidth="2"
          />
          <rect
            x="105"
            y="194"
            width="16"
            height="14"
            rx="2"
            fill="none"
            stroke="#d99b38"
            strokeWidth="2.4"
          />
        </g>
      );
    }
    // inquisitor_cloak
    return (
      <g>
        <path
          d="M 26 242 C 34 186, 58 160, 88 155 L 132 155 C 162 160, 186 186, 194 242 Z"
          fill="#201a1c"
          stroke="#090a0e"
          strokeWidth="2.6"
        />
        <path
          d="M 76 156 L 94 188 L 110 170 L 126 188 L 144 156"
          fill="#322327"
          stroke="#090a0e"
          strokeWidth="2.2"
        />
        <circle cx="110" cy="176" r="5" fill="#d99b38" stroke="#090a0e" strokeWidth="1.8" />
      </g>
    );
  }

  // Contemporary (90s-2000s)
  if (outfitId === 'precinct_blazer') {
    return (
      <g>
        <path
          d="M 28 242 C 35 186, 60 162, 88 156 L 132 156 C 160 162, 185 186, 192 242 Z"
          fill="#1f2937"
          stroke="#090a0e"
          strokeWidth="2.6"
        />
        <path d="M 92 156 L 110 214 L 128 156 Z" fill="#d8e0eb" stroke="#090a0e" strokeWidth="1.8" />
        <path d="M 106 164 L 114 164 L 116 214 L 110 226 L 104 214 Z" fill="#8b2635" stroke="#090a0e" strokeWidth="1.6" />
        <path d="M 82 157 L 98 206 L 74 196 Z" fill="#2c3a4f" stroke="#090a0e" strokeWidth="2" />
        <path d="M 138 157 L 122 206 L 146 196 Z" fill="#2c3a4f" stroke="#090a0e" strokeWidth="2" />
      </g>
    );
  }
  if (outfitId === 'field_leather') {
    return (
      <g>
        <path
          d="M 26 242 C 34 186, 58 161, 88 156 L 132 156 C 162 161, 186 186, 194 242 Z"
          fill="#1b1c22"
          stroke="#090a0e"
          strokeWidth="2.6"
        />
        <path d="M 96 158 L 110 190 L 124 158 Z" fill="#333c4a" />
        <path d="M 80 158 L 102 198 L 72 190 Z" fill="#2b2e38" stroke="#090a0e" strokeWidth="2" />
        <path d="M 140 158 L 118 198 L 148 190 Z" fill="#2b2e38" stroke="#090a0e" strokeWidth="2" />
        <path d="M 110 190 L 110 242" stroke="#94a3b8" strokeWidth="2" strokeDasharray="3 3" />
      </g>
    );
  }
  if (outfitId === 'holster_shirt') {
    return (
      <g>
        <path
          d="M 28 242 C 35 186, 60 162, 88 156 L 132 156 C 160 162, 185 186, 192 242 Z"
          fill="#cbd5e1"
          stroke="#090a0e"
          strokeWidth="2.6"
        />
        <path d="M 70 160 L 76 242 L 88 242 L 82 158 Z" fill="#3b261d" stroke="#090a0e" strokeWidth="1.8" />
        <path d="M 150 160 L 144 242 L 132 242 L 138 158 Z" fill="#3b261d" stroke="#090a0e" strokeWidth="1.8" />
        <path d="M 94 156 L 110 184 L 126 156" fill="none" stroke="#090a0e" strokeWidth="2" />
      </g>
    );
  }
  // trenchcoat_90s
  return (
    <g>
      <path
        d="M 26 242 C 34 186, 58 160, 88 155 L 132 155 C 162 160, 186 186, 194 242 Z"
        fill="#5c4c3c"
        stroke="#090a0e"
        strokeWidth="2.6"
      />
      <path d="M 94 156 L 110 202 L 126 156 Z" fill="#1e2430" />
      <path d="M 106 164 L 114 164 L 114 200 L 110 206 L 106 200 Z" fill="#7f1d1d" />
      {/* Gola levantada noir */}
      <path d="M 70 144 L 84 154 L 100 198 L 66 182 Z" fill="#73604c" stroke="#090a0e" strokeWidth="2.2" />
      <path d="M 150 144 L 136 154 L 120 198 L 154 182 Z" fill="#473a2d" stroke="#090a0e" strokeWidth="2.2" />
    </g>
  );
}

function renderAccessory(era: CaseEra, accessoryId: string) {
  if (accessoryId === 'none') return null;

  if (era === 'antiquity') {
    if (accessoryId === 'laurel_pin') {
      return (
        <g stroke="#090a0e" strokeWidth="1.2" fill="#dfb05c">
          <ellipse cx="74" cy="65" rx="7" ry="3.2" transform="rotate(-35 74 65)" />
          <ellipse cx="83" cy="54" rx="7" ry="3.2" transform="rotate(-20 83 54)" />
          <ellipse cx="95" cy="48" rx="6.5" ry="3" transform="rotate(-8 95 48)" />
          <ellipse cx="146" cy="65" rx="7" ry="3.2" transform="rotate(35 146 65)" />
          <ellipse cx="137" cy="54" rx="7" ry="3.2" transform="rotate(20 137 54)" />
          <ellipse cx="125" cy="48" rx="6.5" ry="3" transform="rotate(8 125 48)" />
        </g>
      );
    }
    if (accessoryId === 'bronze_fibula') {
      return (
        <g>
          <circle cx="75" cy="174" r="10" fill="#d8a256" stroke="#090a0e" strokeWidth="2" />
          <circle cx="75" cy="174" r="5" fill="#7d2e28" stroke="#090a0e" strokeWidth="1.5" />
        </g>
      );
    }
    if (accessoryId === 'wax_stylus') {
      return (
        <g>
          <rect
            x="146"
            y="176"
            width="24"
            height="32"
            rx="2"
            transform="rotate(10 158 192)"
            fill="#69462a"
            stroke="#090a0e"
            strokeWidth="2"
          />
          <rect
            x="150"
            y="180"
            width="16"
            height="24"
            transform="rotate(10 158 192)"
            fill="#b68d52"
          />
          <line x1="142" y1="166" x2="170" y2="210" stroke="#e5c17c" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    }
  }

  if (era === 'medieval') {
    if (accessoryId === 'order_medallion') {
      return (
        <g>
          <path d="M 94 156 L 110 198 L 126 156" fill="none" stroke="#c8943c" strokeWidth="2" />
          <circle cx="110" cy="202" r="11" fill="#d99b38" stroke="#090a0e" strokeWidth="2" />
          <path d="M 110 195 L 110 209 M 103 202 L 117 202" stroke="#6f1d1b" strokeWidth="2.5" />
        </g>
      );
    }
    if (accessoryId === 'brass_monocle') {
      return (
        <g>
          <circle
            cx="127"
            cy="92"
            r="11"
            fill="rgba(222, 162, 61, 0.14)"
            stroke="#dea23d"
            strokeWidth="2.4"
          />
          <path d="M 138 96 Q 146 130 138 164" fill="none" stroke="#dea23d" strokeWidth="1.5" strokeDasharray="2 2" />
        </g>
      );
    }
    if (accessoryId === 'raised_hood') {
      return (
        <path
          d="M 52 162 C 46 106, 58 26, 110 24 C 162 26, 174 106, 168 162 L 150 158 C 154 114, 152 50, 110 46 C 68 50, 66 114, 70 158 Z"
          fill="#1b1416"
          stroke="#090a0e"
          strokeWidth="2.5"
        />
      );
    }
  }

  if (era === 'contemporary') {
    if (accessoryId === 'aviator_glasses_90s') {
      return (
        <g>
          <rect
            x="79"
            y="84"
            width="25"
            height="16"
            rx="6"
            fill="rgba(56, 189, 248, 0.12)"
            stroke="#d4a34a"
            strokeWidth="2.2"
          />
          <rect
            x="116"
            y="84"
            width="25"
            height="16"
            rx="6"
            fill="rgba(56, 189, 248, 0.12)"
            stroke="#d4a34a"
            strokeWidth="2.2"
          />
          <path d="M 104 90 L 116 90 M 79 88 L 72 86 M 141 88 L 148 86" stroke="#d4a34a" strokeWidth="2.2" />
          <path d="M 84 88 L 91 96 M 121 88 L 128 96" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="1.8" />
        </g>
      );
    }
    if (accessoryId === 'precinct_badge') {
      return (
        <g>
          <path d="M 94 156 L 110 202 L 126 156" fill="none" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="3 2" />
          <path
            d="M 101 198 L 119 198 L 121 214 L 110 223 L 99 214 Z"
            fill="#f59e0b"
            stroke="#090a0e"
            strokeWidth="2"
          />
          <circle cx="110" cy="209" r="3.5" fill="#0f172a" />
        </g>
      );
    }
    if (accessoryId === 'wire_earpiece') {
      return (
        <g>
          <circle cx="149" cy="100" r="3.5" fill="#e2e8f0" stroke="#090a0e" strokeWidth="1.4" />
          <path
            d="M 149 104 C 154 114, 143 122, 148 132 C 152 140, 141 148, 138 164"
            fill="none"
            stroke="#cbd5e1"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      );
    }
  }

  return null;
}

export function DetectiveAvatar({
  era,
  avatar,
  codename,
  size = 'md',
  className = '',
}: DetectiveAvatarProps) {
  const uid = useId().replace(/:/g, '');
  const resolved: DetectiveAvatarConfig = avatar ?? {
    ...DEFAULT_BASE_AVATAR,
    outfit: getDefaultOutfitForEra(era),
    accessory: getDefaultAccessoryForEra(era),
  };

  const skin = SKIN_TONE_PALETTE[resolved.skin_tone];
  const hair = HAIR_COLOR_PALETTE[resolved.hair_color];
  const facePath = getFacePath(resolved.face_shape);
  const bgGradId = `bg-${uid}`;
  const faceClipId = `face-clip-${uid}`;
  const portraitClipId = `portrait-clip-${uid}`;

  const frameLabel =
    era === 'antiquity'
      ? 'MOLDURA CLÁSSICA'
      : era === 'medieval'
        ? 'ILUMINURA REAL'
        : 'ID 98-POL';

  return (
    <div
      className={`relative shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
      aria-label={codename ? `Retrato ilustrado de ${codename}` : 'Retrato do investigador'}
    >
      <svg
        viewBox="0 0 220 260"
        role="img"
        aria-label={codename ? `Retrato de ${codename}` : `Retrato ${frameLabel}`}
        className="h-full w-full drop-shadow-[0_10px_22px_rgba(0,0,0,0.65)]"
      >
        <defs>
          <radialGradient id={bgGradId} cx="38%" cy="32%" r="72%">
            {era === 'antiquity' ? (
              <>
                <stop offset="0%" stopColor="#4c3821" />
                <stop offset="55%" stopColor="#211910" />
                <stop offset="100%" stopColor="#0c0906" />
              </>
            ) : era === 'medieval' ? (
              <>
                <stop offset="0%" stopColor="#542c1c" />
                <stop offset="55%" stopColor="#221310" />
                <stop offset="100%" stopColor="#0d0807" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#1e354d" />
                <stop offset="55%" stopColor="#101a28" />
                <stop offset="100%" stopColor="#070a10" />
              </>
            )}
          </radialGradient>

          <clipPath id={faceClipId}>
            <path d={facePath} />
          </clipPath>

          <clipPath id={portraitClipId}>
            {era === 'antiquity' ? (
              <rect x="14" y="14" width="192" height="232" rx="96" />
            ) : era === 'medieval' ? (
              <path d="M 14 104 C 14 36, 56 14, 110 14 C 164 14, 206 36, 206 104 L 206 246 L 14 246 Z" />
            ) : (
              <rect x="14" y="14" width="192" height="214" rx="4" />
            )}
          </clipPath>
        </defs>

        {/* Base da moldura externa por era */}
        {era === 'contemporary' ? (
          <rect
            x="6"
            y="6"
            width="208"
            height="248"
            rx="8"
            fill="#d9d4c7"
            stroke="#1e293b"
            strokeWidth="2.5"
          />
        ) : era === 'medieval' ? (
          <path
            d="M 6 102 C 6 28, 52 6, 110 6 C 168 6, 214 28, 214 102 L 214 254 L 6 254 Z"
            fill="#281a14"
            stroke="#c68f36"
            strokeWidth="3"
          />
        ) : (
          <rect
            x="6"
            y="6"
            width="208"
            height="248"
            rx="102"
            fill="#271f14"
            stroke="#d8a256"
            strokeWidth="3.5"
          />
        )}

        {/* Conteúdo ilustrado dentro do recorte da moldura */}
        <g clipPath={`url(#${portraitClipId})`}>
          <rect x="0" y="0" width="220" height="260" fill={`url(#${bgGradId})`} />

          {/* Elemento ambiental de fundo da era */}
          {era === 'contemporary' && (
            <g opacity="0.16" stroke="#38bdf8" strokeWidth="5">
              <line x1="0" y1="36" x2="220" y2="12" />
              <line x1="0" y1="68" x2="220" y2="44" />
              <line x1="0" y1="100" x2="220" y2="76" />
              <line x1="0" y1="132" x2="220" y2="108" />
            </g>
          )}
          {era === 'antiquity' && (
            <g opacity="0.18" fill="#d8a256">
              <rect x="28" y="18" width="12" height="220" />
              <rect x="180" y="18" width="12" height="220" />
            </g>
          )}
          {era === 'medieval' && (
            <path
              d="M 46 240 L 46 92 C 46 52, 74 30, 110 26 C 146 30, 174 52, 174 92 L 174 240"
              fill="none"
              stroke="#dea23d"
              strokeOpacity="0.2"
              strokeWidth="4"
            />
          )}

          {/* Cabelo de fundo */}
          {renderBackHair(resolved.hair_style, hair.base)}

          {/* Traje histórico */}
          {renderOutfit(era, resolved.outfit)}

          {/* Pescoço + sombra abaixo do queixo */}
          <path
            d="M 94 134 L 94 166 C 102 174, 118 174, 126 166 L 126 134 Z"
            fill={skin.base}
            stroke="#090a0e"
            strokeWidth="2.2"
          />
          <path
            d="M 95 136 Q 110 156 125 136 L 125 148 Q 110 162 95 148 Z"
            fill={skin.shadow}
          />

          {/* Orelhas */}
          <ellipse cx="71" cy="98" rx="6" ry="11" fill={skin.base} stroke="#090a0e" strokeWidth="2" />
          <ellipse cx="149" cy="98" rx="6" ry="11" fill={skin.shadow} stroke="#090a0e" strokeWidth="2" />

          {/* Rosto principal */}
          <path d={facePath} fill={skin.base} stroke="#090a0e" strokeWidth="2.4" />

          {/* Sombreamento chiaroscuro graphic novel (lado direito do rosto) */}
          <g clipPath={`url(#${faceClipId})`}>
            <path
              d="M 114 44 L 156 44 L 156 148 L 106 148 C 118 124, 122 104, 118 84 C 114 68, 114 54, 114 44 Z"
              fill={skin.shadow}
              fillOpacity="0.58"
            />
            <path
              d="M 78 66 C 84 58, 94 56, 102 58"
              fill="none"
              stroke={skin.highlight}
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.55"
            />

            {/* Marca física: barba curta */}
            {resolved.facial_feature === 'stubble' && (
              <path
                d="M 72 108 C 82 124, 96 126, 110 126 C 124 126, 138 124, 148 108 L 150 148 L 70 148 Z"
                fill="#14131a"
                fillOpacity="0.28"
              />
            )}
          </g>

          {/* Sobrancelhas & Olhos expressivos */}
          {resolved.eyes === 'piercing' ? (
            <g>
              <path d="M 82 83 L 102 86" stroke="#090a0e" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M 138 83 L 118 86" stroke="#090a0e" strokeWidth="3.2" strokeLinecap="round" />
            </g>
          ) : resolved.eyes === 'tired' ? (
            <g>
              <path d="M 82 85 Q 92 81 102 84" fill="none" stroke="#090a0e" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M 118 84 Q 128 81 138 85" fill="none" stroke="#090a0e" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M 85 99 Q 93 102 100 99" fill="none" stroke="#090a0e" strokeOpacity="0.45" strokeWidth="1.5" />
              <path d="M 120 99 Q 127 102 135 99" fill="none" stroke="#090a0e" strokeOpacity="0.45" strokeWidth="1.5" />
            </g>
          ) : (
            <g>
              <path d="M 82 83 Q 92 79 102 83" fill="none" stroke="#090a0e" strokeWidth="2.9" strokeLinecap="round" />
              <path d="M 118 83 Q 128 79 138 83" fill="none" stroke="#090a0e" strokeWidth="2.9" strokeLinecap="round" />
            </g>
          )}

          {/* Olhos */}
          <ellipse cx="92" cy="92" rx="6.5" ry="4" fill="#f8fafc" stroke="#090a0e" strokeWidth="1.7" />
          <circle cx="93" cy="92" r="2.7" fill="#0f172a" />
          <circle cx="94" cy="91" r="0.9" fill="#ffffff" />

          <ellipse cx="128" cy="92" rx="6.5" ry="4" fill="#e2e8f0" stroke="#090a0e" strokeWidth="1.7" />
          <circle cx="127" cy="92" r="2.7" fill="#0f172a" />
          <circle cx="128" cy="91" r="0.9" fill="#ffffff" />

          {/* Nariz estilo HQ noir */}
          <path
            d="M 110 88 L 107 107 L 114 109"
            fill="none"
            stroke="#090a0e"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Boca */}
          <path
            d="M 99 122 Q 110 125 121 121"
            fill="none"
            stroke="#090a0e"
            strokeWidth="2.3"
            strokeLinecap="round"
          />

          {/* Outras marcas físicas */}
          {resolved.facial_feature === 'mustache' && (
            <path
              d="M 94 118 Q 103 111 110 116 Q 117 111 126 118 Q 118 121 110 119 Q 102 121 94 118 Z"
              fill={hair.base}
              stroke="#090a0e"
              strokeWidth="1.4"
            />
          )}
          {resolved.facial_feature === 'scar' && (
            <g stroke="#7f1d1d" strokeWidth="2" strokeLinecap="round">
              <path d="M 85 74 L 99 109" />
              <path d="M 88 84 L 93 82 M 91 93 L 96 91 M 94 102 L 99 100" strokeWidth="1.3" />
            </g>
          )}
          {resolved.facial_feature === 'freckles' && (
            <g fill="#5b341e" opacity="0.65">
              <circle cx="86" cy="105" r="1.2" />
              <circle cx="92" cy="108" r="1.2" />
              <circle cx="98" cy="105" r="1.1" />
              <circle cx="122" cy="105" r="1.1" />
              <circle cx="128" cy="108" r="1.2" />
              <circle cx="134" cy="105" r="1.2" />
            </g>
          )}

          {/* Cabelo frontal */}
          {renderFrontHair(resolved.hair_style, hair.base, hair.highlight)}

          {/* Acessório de época */}
          {renderAccessory(era, resolved.accessory)}
        </g>

        {/* Ornamentos de acabamento da moldura por era */}
        {era === 'antiquity' && (
          <rect
            x="13"
            y="13"
            width="194"
            height="234"
            rx="96"
            fill="none"
            stroke="#e8be78"
            strokeOpacity="0.65"
            strokeWidth="1.6"
            strokeDasharray="6 4"
          />
        )}

        {era === 'medieval' && (
          <g>
            <path
              d="M 14 104 C 14 36, 56 14, 110 14 C 164 14, 206 36, 206 104 L 206 246 L 14 246 Z"
              fill="none"
              stroke="#dea23d"
              strokeOpacity="0.55"
              strokeWidth="1.8"
            />
            {/* Lacre de cera carmesim no canto inferior direito */}
            <circle cx="186" cy="228" r="16" fill="#991b1b" stroke="#090a0e" strokeWidth="2" />
            <circle cx="186" cy="228" r="11" fill="#b91c1c" stroke="#f59e0b" strokeOpacity="0.6" strokeWidth="1.4" />
            <path d="M 186 221 L 186 235 M 180 228 L 192 228" stroke="#fde68a" strokeWidth="1.8" />
          </g>
        )}

        {era === 'contemporary' && (
          <g>
            {/* Clipe metálico de dossiê no topo */}
            <path
              d="M 164 3 L 164 25 C 164 31, 174 31, 174 25 L 174 10 C 174 6, 168 6, 168 10 L 168 22"
              fill="none"
              stroke="#64748b"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Faixa inferior estilo crachá policial anos 90 com código de barras */}
            <g fill="#1e293b">
              <rect x="20" y="236" width="3" height="10" />
              <rect x="25" y="236" width="1.5" height="10" />
              <rect x="29" y="236" width="4" height="10" />
              <rect x="35" y="236" width="2" height="10" />
              <rect x="40" y="236" width="1.5" height="10" />
              <rect x="44" y="236" width="3.5" height="10" />
              <rect x="50" y="236" width="2" height="10" />
              <rect x="55" y="236" width="3" height="10" />
            </g>
            <text
              x="200"
              y="245"
              textAnchor="end"
              fill="#334155"
              fontSize="10"
              fontFamily="monospace"
              fontWeight="700"
            >
              DEPT-98
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
