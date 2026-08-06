import logoLight from '../../assets/logo-light.png';
import logoDark from '../../assets/logo-dark.png';
import { cn } from '../../lib/utils';

interface LogoProps {
  variant?: 'full' | 'mark';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizeMap = {
  sm: { height: 'h-7' },
  md: { height: 'h-9' },
  lg: { height: 'h-12' },
  xl: { height: 'h-16' },
};

export default function Logo({
  size = 'md',
  className = '',
}: LogoProps) {
  const sizes = sizeMap[size] || sizeMap.md;

  return (
    <div className={cn('inline-flex items-center shrink-0 select-none', className)}>
      {/* Light Mode Logo (Dark Navy on Transparent) */}
      <img
        src={logoLight}
        alt="ShopTrack Logo"
        className={cn(
          sizes.height,
          'w-auto object-contain transition-transform duration-200 hover:scale-[1.02] block dark:hidden drop-shadow-sm'
        )}
      />
      {/* Dark Mode Logo (Crisp White/Sky Blue on Transparent) */}
      <img
        src={logoDark}
        alt="ShopTrack Logo"
        className={cn(
          sizes.height,
          'w-auto object-contain transition-transform duration-200 hover:scale-[1.02] hidden dark:block drop-shadow-sm'
        )}
      />
    </div>
  );
}
