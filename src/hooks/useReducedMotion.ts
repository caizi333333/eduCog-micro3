import { useState, useEffect } from 'react';

/**
 * Hook to detect user's reduced motion preferences
 * Respects system settings and provides fallback for older browsers
 */
export function useReducedMotion(): boolean {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    // Check if the browser supports matchMedia
    if (typeof window === 'undefined' || !window.matchMedia) {
      // Default to no reduced motion if not supported
      setPrefersReducedMotion(false);
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    
    // Set initial value
    setPrefersReducedMotion(mediaQuery.matches);

    // Handler for changes
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    // Listen for changes (modern browsers)
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleChange);
    } else {
      // Fallback for older browsers
      mediaQuery.addListener(handleChange);
    }

    // Cleanup
    return () => {
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener('change', handleChange);
      } else {
        // Fallback cleanup
        mediaQuery.removeListener(handleChange);
      }
    };
  }, []);

  return prefersReducedMotion;
}

/**
 * Hook that provides animation-safe class names based on reduced motion preference
 * Returns different classes based on user's motion preferences
 */
export function useAnimationClasses() {
  const prefersReducedMotion = useReducedMotion();

  return {
    prefersReducedMotion,
    // Float animations
    float: prefersReducedMotion ? '' : 'achievement-float',
    floatGentle: prefersReducedMotion ? '' : 'achievement-float-gentle',
    floatSubtle: prefersReducedMotion ? '' : 'achievement-float-subtle',
    
    // Motion effects
    pulse: prefersReducedMotion ? '' : 'achievement-pulse-gentle',
    hover: prefersReducedMotion ? '' : 'achievement-hover-lift',
    
    // Visual effects (less intrusive, keep some for feedback)
    shimmer: prefersReducedMotion ? '' : 'achievement-shimmer-subtle',
    glow: prefersReducedMotion ? '' : 'achievement-glow',
    
    // Entry animations (always keep but shortened)
    fadeIn: 'achievement-animate-fade-in',
    slideUp: 'achievement-animate-slide-up',
    scaleIn: 'achievement-animate-scale-in',
    
    // Interactive feedback (important for accessibility)
    tapFeedback: 'achievement-tap-feedback',
    interactive: 'achievement-interactive',
    
    // Staggered animations
    staggerContainer: 'achievement-stagger-container',
    staggerItem: 'achievement-stagger-item',
  };
}

/**
 * Hook for conditional animation properties
 * Returns animation properties that respect user preferences
 */
export function useAnimationProps() {
  const prefersReducedMotion = useReducedMotion();
  
  return {
    prefersReducedMotion,
    
    // Framer Motion variants that respect reduced motion
    getCardVariants: () => ({
      initial: { 
        opacity: 0, 
        y: prefersReducedMotion ? 0 : 20 
      },
      animate: { 
        opacity: 1, 
        y: 0,
        transition: {
          duration: prefersReducedMotion ? 0.1 : 0.3,
          ease: "easeOut"
        }
      },
      hover: prefersReducedMotion ? {} : {
        scale: 1.02,
        transition: { duration: 0.2 }
      },
      tap: prefersReducedMotion ? {} : {
        scale: 0.98,
        transition: { duration: 0.1 }
      }
    }),
    
    // Container animation variants
    getContainerVariants: () => ({
      hidden: { opacity: 0 },
      visible: {
        opacity: 1,
        transition: {
          duration: prefersReducedMotion ? 0.1 : 0.3,
          staggerChildren: prefersReducedMotion ? 0 : 0.05
        }
      }
    }),
    
    // Stagger timing
    getStaggerDelay: (index: number) => 
      prefersReducedMotion ? 0 : index * 50, // 50ms per item, or 0 for reduced motion
      
    // Animation durations
    getDuration: {
      fast: prefersReducedMotion ? 100 : 200,
      medium: prefersReducedMotion ? 150 : 300,
      slow: prefersReducedMotion ? 200 : 500,
    }
  };
}

export default useReducedMotion;