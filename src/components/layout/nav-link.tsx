'use client';

import Link from 'next/link';
import { forwardRef } from 'react';

interface NavLinkProps {
  href: string;
  children: React.ReactNode;
  prefetch?: boolean;
  className?: string;
}

export const NavLink = forwardRef<HTMLAnchorElement, NavLinkProps>(
  ({ href, children, prefetch, className, ...props }, ref) => {
    return (
      <Link
        ref={ref}
        href={href}
        prefetch={prefetch}
        className={className}
        {...props}
      >
        {children}
      </Link>
    );
  }
);

NavLink.displayName = 'NavLink';