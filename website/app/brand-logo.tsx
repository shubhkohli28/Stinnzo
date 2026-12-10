import Image from 'next/image';

type BrandLogoProps = {
  className?: string;
  variant?: 'onDark' | 'onLight';
};

export default function BrandLogo({ className, variant = 'onDark' }: BrandLogoProps) {
  const src = variant === 'onDark'
    ? '/branding/stinnzo-logo-on-dark.svg'
    : '/branding/stinnzo-logo-on-light.svg';

  return <Image src={src} alt="STINNZO" width={480} height={165} className={className ? `${className} brand-logo` : 'brand-logo'} unoptimized />;
}
