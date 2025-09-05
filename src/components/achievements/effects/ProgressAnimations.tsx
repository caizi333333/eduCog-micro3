import React, { useState, useEffect } from 'react';
import { motion, useSpring, useTransform, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { TrendingUp, Zap, Target } from 'lucide-react';

interface AnimatedProgressProps {
  value: number;
  max?: number;
  className?: string;
  showPercentage?: boolean;
  color?: 'blue' | 'green' | 'yellow' | 'red';
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
}

export function AnimatedProgress({
  value,
  max = 100,
  className,
  showPercentage = true,
  color = 'blue',
  size = 'md',
  animated = true
}: AnimatedProgressProps) {
  const [displayValue, setDisplayValue] = useState(0);
  const percentage = Math.min((value / max) * 100, 100);

  // 动画弹簧
  const springValue = useSpring(0, { stiffness: 50, damping: 20 });
  const progressWidth = useTransform(springValue, [0, 100], ['0%', '100%']);

  useEffect(() => {
    if (animated) {
      springValue.set(percentage);
      // 数字计数动画
      const duration = 1000;
      const startTime = Date.now();
      const startValue = displayValue;
      const targetValue = percentage;

      const animateValue = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easeOutQuart = 1 - Math.pow(1 - progress, 4);
        const currentValue = startValue + (targetValue - startValue) * easeOutQuart;
        
        setDisplayValue(currentValue);
        
        if (progress < 1) {
          requestAnimationFrame(animateValue);
        }
      };
      
      requestAnimationFrame(animateValue);
    } else {
      setDisplayValue(percentage);
      springValue.set(percentage);
    }
  }, [percentage, animated, springValue]);

  const colorClasses = {
    blue: {
      bg: 'bg-blue-500',
      glow: 'shadow-blue-500/50',
      text: 'text-blue-600'
    },
    green: {
      bg: 'bg-green-500',
      glow: 'shadow-green-500/50',
      text: 'text-green-600'
    },

    yellow: {
      bg: 'bg-yellow-500',
      glow: 'shadow-yellow-500/50',
      text: 'text-yellow-600'
    },
    red: {
      bg: 'bg-red-500',
      glow: 'shadow-red-500/50',
      text: 'text-red-600'
    }
  };

  const sizeClasses = {
    sm: 'h-2',
    md: 'h-3',
    lg: 'h-4'
  };

  const colorClass = colorClasses[color];

  return (
    <div className={cn('space-y-2', className)}>
      {showPercentage && (
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">进度</span>
          <span className={cn('font-bold', colorClass.text)}>
            {Math.round(displayValue)}%
          </span>
        </div>
      )}
      
      <div className={cn(
        'relative bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden',
        sizeClasses[size]
      )}>
        <motion.div
          className={cn(
            'h-full rounded-full transition-shadow duration-300',
            colorClass.bg,
            animated && 'shadow-lg',
            animated && colorClass.glow
          )}
          style={{ width: progressWidth }}
        />
        
        {/* 进度条光效 */}
        {animated && percentage > 0 && (
          <motion.div
            animate={{
              x: ['-100%', '100%'],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              repeatType: 'loop',
              ease: 'linear',
            }}
            className="absolute top-0 h-full w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent"
          />
        )}
      </div>
    </div>
  );
}

interface FloatingNumberProps {
  value: number;
  isVisible: boolean;
  onComplete?: () => void;
  color?: 'green' | 'blue' | 'yellow' | 'red';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
}

export function FloatingNumber({
  value,
  isVisible,
  onComplete,
  color = 'green',
  size = 'md',
  icon
}: FloatingNumberProps) {
  const colorClasses = {
    green: 'text-green-500',
    blue: 'text-blue-500',
    yellow: 'text-yellow-500',
    red: 'text-red-500'
  };

  const sizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg'
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ 
            opacity: 0, 
            y: 0, 
            scale: 0.5 
          }}
          animate={{ 
            opacity: [0, 1, 1, 0], 
            y: -50, 
            scale: [0.5, 1.2, 1, 1] 
          }}
          exit={{ 
            opacity: 0, 
            y: -60 
          }}
          transition={{ 
            duration: 2,
            ease: 'easeOut' 
          }}
          onAnimationComplete={onComplete}
          className={cn(
            'absolute z-10 font-bold flex items-center gap-1 pointer-events-none',
            colorClasses[color],
            sizeClasses[size]
          )}
        >
          {icon}
          +{value}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface PulseEffectProps {
  isActive: boolean;
  color?: 'blue' | 'green' | 'yellow' | 'red';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function PulseEffect({
  isActive,
  color = 'blue',
  size = 'md',
  className
}: PulseEffectProps) {
  const colorClasses = {
    blue: 'bg-blue-400/30',
    green: 'bg-green-400/30',
    yellow: 'bg-yellow-400/30',
    red: 'bg-red-400/30'
  };

  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-16 h-16'
  };

  if (!isActive) return null;

  return (
    <div className={cn('absolute inset-0 flex items-center justify-center', className)}>
      <motion.div
        animate={{
          scale: [1, 2, 1],
          opacity: [0.6, 0, 0.6]
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: 'easeInOut'
        }}
        className={cn(
          'rounded-full',
          colorClasses[color],
          sizeClasses[size]
        )}
      />
    </div>
  );
}

interface ShakeEffectProps {
  isShaking: boolean;
  intensity?: 'light' | 'medium' | 'strong';
  children: React.ReactNode;
  className?: string;
}

export function ShakeEffect({
  isShaking,
  intensity = 'medium',
  children,
  className
}: ShakeEffectProps) {
  const intensityValues = {
    light: 2,
    medium: 5,
    strong: 10
  };

  const shakeValue = intensityValues[intensity];

  return (
    <motion.div
      animate={isShaking ? {
        x: [0, -shakeValue, shakeValue, -shakeValue, shakeValue, 0],
        transition: {
          duration: 0.5,
          repeat: Infinity,
          repeatType: 'reverse'
        }
      } : {}}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface GlowEffectProps {
  isGlowing: boolean;
  color?: 'blue' | 'green' | 'yellow' | 'red';
  intensity?: 'light' | 'medium' | 'strong';
  children: React.ReactNode;
  className?: string;
}

export function GlowEffect({
  isGlowing,
  color = 'blue',
  intensity = 'medium',
  children,
  className
}: GlowEffectProps) {
  const glowClasses = {
    blue: {
      light: 'shadow-blue-400/30',
      medium: 'shadow-blue-400/50',
      strong: 'shadow-blue-400/70'
    },
    green: {
      light: 'shadow-green-400/30',
      medium: 'shadow-green-400/50',
      strong: 'shadow-green-400/70'
    },

    yellow: {
      light: 'shadow-yellow-400/30',
      medium: 'shadow-yellow-400/50',
      strong: 'shadow-yellow-400/70'
    },
    red: {
      light: 'shadow-red-400/30',
      medium: 'shadow-red-400/50',
      strong: 'shadow-red-400/70'
    }
  };

  return (
    <motion.div
      animate={isGlowing ? {
        boxShadow: [
          '0 0 0px rgba(0,0,0,0)',
          '0 0 20px currentColor',
          '0 0 0px rgba(0,0,0,0)'
        ]
      } : {}}
      transition={{
        duration: 2,
        repeat: Infinity,
        ease: 'easeInOut'
      }}
      className={cn(
        'transition-shadow duration-300',
        isGlowing && 'shadow-lg',
        isGlowing && glowClasses[color][intensity],
        className
      )}
    >
      {children}
    </motion.div>
  );
}

// 综合进度指示器组件
interface ProgressIndicatorProps {
  label: string;
  value: number;
  max?: number;
  icon?: React.ReactNode;
  color?: 'blue' | 'green' | 'yellow' | 'red';
  showFloatingNumber?: boolean;
  glowWhenComplete?: boolean;
  className?: string;
}

export function ProgressIndicator({
  label,
  value,
  max = 100,
  icon = <TrendingUp className="h-4 w-4" />,
  color = 'blue',
  showFloatingNumber = true,
  glowWhenComplete = true,
  className
}: ProgressIndicatorProps) {
  const [prevValue, setPrevValue] = useState(value);
  const [showFloat, setShowFloat] = useState(false);
  const isComplete = value >= max;
  const percentage = Math.min((value / max) * 100, 100);

  useEffect(() => {
    if (value > prevValue && showFloatingNumber) {
      setShowFloat(true);
      setTimeout(() => setShowFloat(false), 2000);
    }
    setPrevValue(value);
  }, [value, prevValue, showFloatingNumber]);

  return (
    <GlowEffect
      isGlowing={isComplete && glowWhenComplete}
      color={color}
      className={cn('relative', className)}
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            {icon}
            <span className="font-medium">{label}</span>
          </div>
          <span className="font-bold">
            {value}/{max}
          </span>
        </div>
        
        <AnimatedProgress
          value={value}
          max={max}
          color={color}
          showPercentage={false}
        />

        {/* 浮动数字效果 */}
        <FloatingNumber
          value={value - prevValue}
          isVisible={showFloat && value > prevValue}
          color={color}
          icon={<Zap className="h-3 w-3" />}
          onComplete={() => setShowFloat(false)}
        />
      </div>
    </GlowEffect>
  );
}