import React from 'react';
import { renderHook } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useReducedMotion, useAnimationClasses, useAnimationProps } from '@/hooks/useReducedMotion';

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

describe('useReducedMotion', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns false when user does not prefer reduced motion', () => {
    (window.matchMedia as jest.Mock).mockImplementation(() => ({
      matches: false,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      addListener: jest.fn(),
      removeListener: jest.fn(),
    }));

    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
  });

  it('returns true when user prefers reduced motion', () => {
    (window.matchMedia as jest.Mock).mockImplementation(() => ({
      matches: true,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      addListener: jest.fn(),
      removeListener: jest.fn(),
    }));

    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(true);
  });

  it('handles server-side rendering gracefully', () => {
    // Mock window as undefined
    const originalWindow = global.window;
    delete (global as any).window;

    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);

    // Restore window
    global.window = originalWindow;
  });

  it('sets up event listeners correctly', () => {
    const mockAddEventListener = jest.fn();
    const mockRemoveEventListener = jest.fn();
    
    (window.matchMedia as jest.Mock).mockImplementation(() => ({
      matches: false,
      addEventListener: mockAddEventListener,
      removeEventListener: mockRemoveEventListener,
      addListener: jest.fn(),
      removeListener: jest.fn(),
    }));

    const { unmount } = renderHook(() => useReducedMotion());
    
    expect(mockAddEventListener).toHaveBeenCalledWith('change', expect.any(Function));
    
    unmount();
    expect(mockRemoveEventListener).toHaveBeenCalledWith('change', expect.any(Function));
  });

  it('falls back to addListener for older browsers', () => {
    const mockAddListener = jest.fn();
    const mockRemoveListener = jest.fn();
    
    (window.matchMedia as jest.Mock).mockImplementation(() => ({
      matches: false,
      addEventListener: undefined, // Simulate older browser
      removeEventListener: undefined,
      addListener: mockAddListener,
      removeListener: mockRemoveListener,
    }));

    const { unmount } = renderHook(() => useReducedMotion());
    
    expect(mockAddListener).toHaveBeenCalledWith(expect.any(Function));
    
    unmount();
    expect(mockRemoveListener).toHaveBeenCalledWith(expect.any(Function));
  });
});

describe('useAnimationClasses', () => {
  it('returns empty strings for motion classes when reduced motion is preferred', () => {
    (window.matchMedia as jest.Mock).mockImplementation(() => ({
      matches: true, // User prefers reduced motion
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      addListener: jest.fn(),
      removeListener: jest.fn(),
    }));

    const { result } = renderHook(() => useAnimationClasses());
    
    expect(result.current.prefersReducedMotion).toBe(true);
    expect(result.current.float).toBe('');
    expect(result.current.pulse).toBe('');
    expect(result.current.hover).toBe('');
    expect(result.current.shimmer).toBe('');
    
    // But entry animations should still exist
    expect(result.current.fadeIn).toBe('achievement-animate-fade-in');
    expect(result.current.tapFeedback).toBe('achievement-tap-feedback');
  });

  it('returns animation classes when motion is allowed', () => {
    (window.matchMedia as jest.Mock).mockImplementation(() => ({
      matches: false, // User allows motion
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      addListener: jest.fn(),
      removeListener: jest.fn(),
    }));

    const { result } = renderHook(() => useAnimationClasses());
    
    expect(result.current.prefersReducedMotion).toBe(false);
    expect(result.current.float).toBe('achievement-float');
    expect(result.current.pulse).toBe('achievement-pulse-gentle');
    expect(result.current.hover).toBe('achievement-hover-lift');
    expect(result.current.shimmer).toBe('achievement-shimmer-subtle');
  });
});

describe('useAnimationProps', () => {
  it('returns reduced durations and no stagger when reduced motion is preferred', () => {
    (window.matchMedia as jest.Mock).mockImplementation(() => ({
      matches: true, // User prefers reduced motion
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      addListener: jest.fn(),
      removeListener: jest.fn(),
    }));

    const { result } = renderHook(() => useAnimationProps());
    
    expect(result.current.prefersReducedMotion).toBe(true);
    expect(result.current.getStaggerDelay(5)).toBe(0);
    expect(result.current.getDuration.fast).toBe(100);
    expect(result.current.getDuration.medium).toBe(150);
    expect(result.current.getDuration.slow).toBe(200);
    
    const cardVariants = result.current.getCardVariants();
    expect(cardVariants.initial.y).toBe(0);
    expect(cardVariants.animate.transition.duration).toBe(0.1);
    expect(cardVariants.hover).toEqual({});
  });

  it('returns full animations when motion is allowed', () => {
    (window.matchMedia as jest.Mock).mockImplementation(() => ({
      matches: false, // User allows motion
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      addListener: jest.fn(),
      removeListener: jest.fn(),
    }));

    const { result } = renderHook(() => useAnimationProps());
    
    expect(result.current.prefersReducedMotion).toBe(false);
    expect(result.current.getStaggerDelay(5)).toBe(250); // 5 * 50ms
    expect(result.current.getDuration.fast).toBe(200);
    expect(result.current.getDuration.medium).toBe(300);
    expect(result.current.getDuration.slow).toBe(500);
    
    const cardVariants = result.current.getCardVariants();
    expect(cardVariants.initial.y).toBe(20);
    expect(cardVariants.animate.transition.duration).toBe(0.3);
    expect(cardVariants.hover).toHaveProperty('scale', 1.02);
  });

  it('provides proper container variants', () => {
    (window.matchMedia as jest.Mock).mockImplementation(() => ({
      matches: false,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      addListener: jest.fn(),
      removeListener: jest.fn(),
    }));

    const { result } = renderHook(() => useAnimationProps());
    const containerVariants = result.current.getContainerVariants();
    
    expect(containerVariants.hidden.opacity).toBe(0);
    expect(containerVariants.visible.opacity).toBe(1);
    expect(containerVariants.visible.transition.staggerChildren).toBe(0.05);
  });
});