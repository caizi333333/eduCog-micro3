import React, { useState, useCallback } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Lock, Trophy, Crown, Award, Star, Eye, EyeOff } from 'lucide-react';
import { Achievement } from '@/lib/achievements-v2';

interface AchievementCardUnifiedProps {
  achievement: Achievement;
  unlocked: boolean;
  progress?: number;
  variant?: 'compact' | 'standard' | 'detailed';
  size?: 'sm' | 'md' | 'lg';
  showProgress?: boolean;
  interactive?: boolean;
  isHidden?: boolean;
  onClick?: () => void;
  className?: string;
  'aria-label'?: string;
}

// Tier styles with consistent design tokens
const tierStyles = {
  bronze: {
    bgColor: 'bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30',
    borderColor: 'border-amber-200 dark:border-amber-700',
    textColor: 'text-amber-700 dark:text-amber-300',
    iconColor: 'text-amber-600 dark:text-amber-400',
    shadowColor: 'shadow-amber-100 dark:shadow-amber-900/50'
  },
  silver: {
    bgColor: 'bg-gradient-to-br from-gray-50 to-slate-50 dark:from-gray-950/30 dark:to-slate-950/30',
    borderColor: 'border-gray-200 dark:border-gray-700',
    textColor: 'text-gray-700 dark:text-gray-300',
    iconColor: 'text-gray-600 dark:text-gray-400',
    shadowColor: 'shadow-gray-100 dark:shadow-gray-900/50'
  },
  gold: {
    bgColor: 'bg-gradient-to-br from-yellow-50 to-amber-50 dark:from-yellow-950/30 dark:to-amber-950/30',
    borderColor: 'border-yellow-200 dark:border-yellow-700',
    textColor: 'text-yellow-700 dark:text-yellow-300',
    iconColor: 'text-yellow-600 dark:text-yellow-400',
    shadowColor: 'shadow-yellow-100 dark:shadow-yellow-900/50'
  },
  platinum: {
    bgColor: 'bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-950/30 dark:to-indigo-950/30',
    borderColor: 'border-purple-200 dark:border-purple-700',
    textColor: 'text-purple-700 dark:text-purple-300',
    iconColor: 'text-purple-600 dark:text-purple-400',
    shadowColor: 'shadow-purple-100 dark:shadow-purple-900/50'
  }
} as const;

// Rarity color system
const rarityColors = {
  common: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  uncommon: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  rare: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  epic: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  legendary: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
} as const;

// Tier accessibility helpers
const getTierAccessibilityInfo = (tier: string) => {
  const tierInfo = {
    bronze: { symbol: '🥉', description: 'Bronze tier (Basic)' },
    silver: { symbol: '🥈', description: 'Silver tier (Intermediate)' }, 
    gold: { symbol: '🥇', description: 'Gold tier (Advanced)' },
    platinum: { symbol: '💎', description: 'Platinum tier (Expert)' }
  };
  return tierInfo[tier as keyof typeof tierInfo] || { symbol: '🏆', description: 'Achievement' };
};

// Size configurations
const sizeConfig = {
  sm: {
    card: 'p-3',
    icon: 'w-11 h-11 min-w-[44px] min-h-[44px]',
    title: 'text-sm sm:text-base font-medium',
    description: 'text-xs sm:text-sm',
    badge: 'text-xs px-2 py-1 min-h-[32px] flex items-center',
    progress: 'h-1.5'
  },
  md: {
    card: 'p-3 sm:p-4',
    icon: 'w-12 h-12 min-w-[48px] min-h-[48px]',
    title: 'text-sm sm:text-base lg:text-lg font-medium',
    description: 'text-xs sm:text-sm',
    badge: 'text-xs px-2 py-1 min-h-[36px] flex items-center',
    progress: 'h-2'
  },
  lg: {
    card: 'p-4 sm:p-6',
    icon: 'w-14 sm:w-16 h-14 sm:h-16 min-w-[56px] min-h-[56px]',
    title: 'text-base sm:text-lg lg:text-xl font-semibold',
    description: 'text-sm sm:text-base',
    badge: 'text-sm px-3 py-1.5 min-h-[40px] flex items-center',
    progress: 'h-3'
  }
} as const;

// Get achievement tier based on points
const getAchievementTier = (points: number): keyof typeof tierStyles => {
  if (points >= 500) return 'platinum';
  if (points >= 100) return 'gold';
  if (points >= 50) return 'silver';
  return 'bronze';
};

// Get appropriate icon for achievement
const getAchievementIcon = (category: string, tier: keyof typeof tierStyles) => {
  const iconProps = { className: cn('transition-colors duration-200', sizeConfig.md.icon) };
  
  switch (category) {
    case 'progress':
      return tier === 'platinum' ? <Crown {...iconProps} /> : <Trophy {...iconProps} />;
    case 'performance':
      return <Star {...iconProps} />;
    case 'exploration':
      return <Award {...iconProps} />;
    default:
      return <Trophy {...iconProps} />;
  }
};

const AchievementCardUnified: React.FC<AchievementCardUnifiedProps> = ({
  achievement,
  unlocked,
  progress = 0,
  variant = 'standard',
  size = 'md',
  showProgress = true,
  interactive = true,
  isHidden = false,
  onClick,
  className,
  'aria-label': ariaLabel,
  ...props
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  
  const tier = getAchievementTier(achievement.points);
  const tierStyle = tierStyles[tier];
  const sizeStyle = sizeConfig[size];
  const rarityColor = rarityColors[achievement.rarity as keyof typeof rarityColors] || rarityColors.common;
  
  // Handle click with keyboard support
  const handleInteraction = useCallback((event: React.MouseEvent | React.KeyboardEvent) => {
    if (!interactive || !onClick) return;
    
    if (event.type === 'click' || (event as React.KeyboardEvent).key === 'Enter' || (event as React.KeyboardEvent).key === ' ') {
      event.preventDefault();
      onClick();
    }
  }, [interactive, onClick]);

  // Animation variants (respects prefers-reduced-motion)
  const cardVariants = {
    initial: { scale: 1, opacity: unlocked ? 1 : 0.7 },
    hover: prefersReducedMotion ? { scale: 1 } : { 
      scale: interactive ? 1.02 : 1,
      transition: { duration: 0.2, ease: 'easeOut' }
    },
    tap: prefersReducedMotion ? { scale: 1 } : { 
      scale: interactive ? 0.98 : 1,
      transition: { duration: 0.1 }
    }
  };

  // Hidden achievement rendering
  if (isHidden && !unlocked) {
    return (
      <motion.div
        variants={cardVariants}
        initial="initial"
        whileHover="hover"
        whileTap="tap"
        className={className}
      >
        <Card 
          className={cn(
            'border-dashed border-2 opacity-50 cursor-help',
            'border-gray-300 dark:border-gray-600',
            'bg-gray-50 dark:bg-gray-800/50',
            interactive && 'hover:opacity-70 transition-opacity',
            sizeStyle.card
          )}
          tabIndex={interactive ? 0 : -1}
          role={interactive ? 'button' : undefined}
          aria-label={ariaLabel || `Hidden achievement. ${progress > 0 ? `Progress: ${progress}%` : 'Not started'}`}
          onClick={handleInteraction}
          onKeyDown={handleInteraction}
        >
          <CardContent className="flex items-center space-x-4">
            <div className={cn('flex-shrink-0 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center', sizeStyle.icon)}>
              <EyeOff className={cn('text-gray-400 dark:text-gray-500', size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-8 h-8' : 'w-6 h-6')} />
            </div>
            
            <div className="flex-1 min-w-0">
              <div className={cn('font-medium text-gray-500 dark:text-gray-400', sizeStyle.title)}>
                Hidden Achievement
              </div>
              <div className={cn('text-gray-400 dark:text-gray-500', sizeStyle.description)}>
                {progress > 0 ? `${progress}% complete` : 'Requirements not met'}
              </div>
              
              {showProgress && progress > 0 && (
                <div className="mt-2">
                  <Progress value={progress} className={cn('bg-gray-200 dark:bg-gray-700', sizeStyle.progress)} />
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  // Regular achievement rendering
  const cardContent = (
    <>
      {/* Icon */}
      <div className={cn(
        'flex-shrink-0 rounded-full flex items-center justify-center transition-all duration-200',
        tierStyle.bgColor,
        tierStyle.borderColor,
        'border-2',
        sizeStyle.icon,
        !unlocked && 'grayscale opacity-50',
        interactive && isHovered && 'shadow-md'
      )}>
        {unlocked ? (
          <div className={tierStyle.iconColor}>
            {getAchievementIcon(achievement.category, tier)}
          </div>
        ) : (
          <Lock className={cn('text-gray-400', size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-8 h-8' : 'w-6 h-6')} />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <div className={cn(
              'truncate transition-colors duration-200',
              sizeStyle.title,
              unlocked ? 'text-gray-900 dark:text-gray-100' : 'text-gray-500 dark:text-gray-400'
            )}>
              {achievement.title}
            </div>
            
            {variant !== 'compact' && (
              <div className={cn(
                'line-clamp-2 transition-colors duration-200 mt-1',
                sizeStyle.description,
                unlocked ? 'text-gray-600 dark:text-gray-300' : 'text-gray-400 dark:text-gray-500'
              )}>
                {achievement.description}
              </div>
            )}
          </div>

          {/* Rarity Badge */}
          {variant === 'detailed' && (
            <Badge className={cn('ml-2 flex-shrink-0 capitalize', sizeStyle.badge, rarityColor)}>
              {achievement.rarity}
            </Badge>
          )}
        </div>

        {/* Progress Bar */}
        {showProgress && !unlocked && progress > 0 && (
          <div className="mt-3">
            <div className="flex justify-between items-center mb-1">
              <span className={cn('text-gray-500 dark:text-gray-400', size === 'sm' ? 'text-xs' : 'text-sm')}>
                Progress
              </span>
              <span className={cn('font-medium text-gray-700 dark:text-gray-300', size === 'sm' ? 'text-xs' : 'text-sm')}>
                {Math.round(progress)}%
              </span>
            </div>
            <Progress 
              value={progress} 
              className={cn('transition-all duration-300', sizeStyle.progress)}
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress)}
              aria-label={`${achievement.title} progress: ${Math.round(progress)}% complete`}
            />
          </div>
        )}

        {/* Points Display */}
        {variant === 'detailed' && (
          <div className={cn('mt-2 flex items-center text-gray-500 dark:text-gray-400', size === 'sm' ? 'text-xs' : 'text-sm')}>
            <Trophy className={cn('mr-1', size === 'sm' ? 'w-4 h-4' : 'w-5 h-5')} />
            {achievement.points} points
          </div>
        )}

        {/* Tier Badge with Accessibility */}
        {(variant === 'detailed' || variant === 'standard') && (
          <div className={cn('mt-2 inline-flex items-center gap-1.5 px-2 py-1 rounded-full border text-xs font-medium', tierStyle.bgColor, tierStyle.borderColor, tierStyle.textColor)}>
            <span role="img" aria-label={getTierAccessibilityInfo(tier).description}>
              {getTierAccessibilityInfo(tier).symbol}
            </span>
            <span className="capitalize">{tier}</span>
            <span className="sr-only">{getTierAccessibilityInfo(tier).description}</span>
          </div>
        )}
      </div>
    </>
  );

  return (
    <motion.div
      variants={cardVariants}
      initial="initial"
      whileHover="hover"
      whileTap="tap"
      className={className}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
    >
      <Card 
        className={cn(
          'transition-all duration-200 border-2',
          unlocked ? tierStyle.borderColor : 'border-gray-200 dark:border-gray-700',
          unlocked ? tierStyle.bgColor : 'bg-white dark:bg-gray-800',
          interactive && 'cursor-pointer hover:shadow-lg',
          interactive && unlocked && tierStyle.shadowColor,
          interactive && 'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 dark:focus:ring-offset-gray-800',
          !unlocked && 'opacity-75',
          sizeStyle.card
        )}
        tabIndex={interactive ? 0 : -1}
        role={interactive ? 'button' : undefined}
        aria-label={ariaLabel || `${achievement.title}. ${unlocked ? 'Unlocked' : progress > 0 ? `${progress}% progress` : 'Locked'}.${achievement.description}`}
        onClick={handleInteraction}
        onKeyDown={handleInteraction}
        {...props}
      >
        <CardContent className={cn(
          'flex items-center',
          variant === 'compact' ? 'space-x-3' : 'space-x-4'
        )}>
          {cardContent}
        </CardContent>
      </Card>
    </motion.div>
  );
};

// Memoize component for performance
export default React.memo(AchievementCardUnified);