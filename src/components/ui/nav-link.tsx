'use client';

import Link from 'next/link';
import { useCallback } from 'react';
import { preloadCriticalRoutes } from '@/lib/lazy-components';

/**
 * Task 005: Code Splitting - Navigation Link with Route Preloading
 * Enhanced Link component that preloads routes on hover/focus
 */

interface NavLinkProps {
  href: string;
  children: React.ReactNode;
  className?: string;
  prefetch?: boolean;
  [key: string]: any;
}

// Route preloading mapping
const routePreloadMap: Record<string, keyof typeof preloadCriticalRoutes> = {
  '/simulation': 'simulation',
  '/knowledge-graph': 'knowledgeGraph',
  '/ai-assistant': 'aiAssistant',
  '/analytics': 'analytics',
};

export function NavLink({ 
  href, 
  children, 
  className, 
  prefetch, 
  ...props 
}: NavLinkProps) {
  const preloadRoute = useCallback(() => {
    const preloadKey = routePreloadMap[href];
    if (preloadKey) {
      preloadCriticalRoutes[preloadKey]();
    }
  }, [href]);

  const handleMouseEnter = useCallback(() => {
    preloadRoute();
    props.onMouseEnter?.();
  }, [preloadRoute, props.onMouseEnter]);

  const handleFocus = useCallback(() => {
    preloadRoute();
    props.onFocus?.();
  }, [preloadRoute, props.onFocus]);

  return (
    <Link
      href={href}
      className={className}
      prefetch={prefetch}
      {...props}
      onMouseEnter={handleMouseEnter}
      onFocus={handleFocus}
    >
      {children}
    </Link>
  );
}