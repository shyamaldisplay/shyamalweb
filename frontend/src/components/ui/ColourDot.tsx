import { Check } from 'lucide-react';
import { colourToSwatch } from '../../lib/variants';

interface ColourDotProps {
  colour: string;
  size?: 'xs' | 'sm' | 'md';
  selected?: boolean;
  showLabelIfUnknown?: boolean;
}

const SIZE_CLASSES = {
  xs: 'h-3.5 w-3.5',
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
};

export function ColourDot({
  colour,
  size = 'sm',
  selected = false,
  showLabelIfUnknown = false,
}: ColourDotProps) {
  const swatch = colourToSwatch(colour);
  const style = swatch.isSplit
    ? {
        background: `linear-gradient(135deg, ${swatch.hex} 50%, ${swatch.secondaryHex} 50%)`,
      }
    : { backgroundColor: swatch.hex };

  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        role="img"
        aria-label={colour}
        title={colour}
        style={style}
        className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${
          SIZE_CLASSES[size]
        } ${
          swatch.needsBorder ? 'border border-[#CBD5E1]' : 'border border-black/10'
        } ${selected ? 'ring-2 ring-[#EA580C] ring-offset-1' : ''}`}
      >
        {selected && size === 'md' && (
          <Check
            className={`h-3.5 w-3.5 ${
              swatch.needsBorder && !swatch.isSplit ? 'text-[#0F172A]' : 'text-white drop-shadow-sm'
            }`}
          />
        )}
      </span>
      {showLabelIfUnknown && swatch.isUnknown && (
        <span className="text-xs text-[#475569]">{colour}</span>
      )}
    </span>
  );
}
