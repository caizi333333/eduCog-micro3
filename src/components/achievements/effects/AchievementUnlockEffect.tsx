import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Trophy, X, Sparkles, Star } from 'lucide-react';
import { Achievement } from '@/lib/achievements-v2';
import { AchievementIcon } from '../icons/AchievementIcon';

interface AchievementUnlockEffectProps {
  achievement: Achievement | null;
  isOpen: boolean;
  onClose: () => void;
  onShare?: (achievement: Achievement) => void;
  className?: string;
}

// 粒子效果组件
const Particle = ({ delay = 0 }: { delay?: number }) => (
  <motion.div
    initial={{ 
      opacity: 0, 
      scale: 0, 
      x: 0, 
      y: 0,
      rotate: 0 
    }}
    animate={{
      opacity: [0, 1, 0],
      scale: [0, 1, 0.5],
      x: Math.random() * 400 - 200,
      y: Math.random() * 400 - 200,
      rotate: 360
    }}
    transition={{
      duration: 2,
      delay,
      ease: 'easeOut'
    }}
    className="absolute pointer-events-none"
  >
    <Star className="h-4 w-4 text-yellow-400" fill="currentColor" />
  </motion.div>
);

// 光环效果组件
const Halo = () => (
  <motion.div
    initial={{ opacity: 0, scale: 0 }}
    animate={{ 
      opacity: [0, 0.6, 0],
      scale: [0, 2, 3] 
    }}
    transition={{ 
      duration: 1.5,
      ease: 'easeOut',
      repeat: Infinity,
      repeatDelay: 0.5
    }}
    className="absolute inset-0 rounded-full border-4 border-yellow-400/30 pointer-events-none"
  />
);

export function AchievementUnlockEffect({
  achievement,
  isOpen,
  onClose,
  onShare,
  className
}: AchievementUnlockEffectProps) {
  const [showParticles, setShowParticles] = useState(false);
  const [playSound, setPlaySound] = useState(false);

  useEffect(() => {
    if (isOpen && achievement) {
      setShowParticles(true);
      setPlaySound(true);
      
      // 自动隐藏粒子效果
      const timer = setTimeout(() => {
        setShowParticles(false);
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [isOpen, achievement]);

  if (!achievement) return null;

  const getRarityGradient = () => {
    switch (achievement.rarity) {
      case 'legendary':
        return 'from-yellow-400 via-orange-400 to-red-400';
      case 'epic':
        return 'from-purple-400 via-pink-400 to-indigo-400';
      case 'rare':
        return 'from-blue-400 via-cyan-400 to-teal-400';
      case 'uncommon':
        return 'from-green-400 via-emerald-400 to-lime-400';
      default:
        return 'from-gray-400 via-slate-400 to-zinc-400';
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* 遮罩层 */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          {/* 主效果容器 */}
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
            <motion.div
              initial={{ 
                opacity: 0, 
                scale: 0.3,
                y: 100,
                rotateX: -90
              }}
              animate={{ 
                opacity: 1, 
                scale: 1,
                y: 0,
                rotateX: 0
              }}
              exit={{ 
                opacity: 0, 
                scale: 0.3,
                y: -100,
                rotateX: 90
              }}
              transition={{
                type: 'spring',
                damping: 20,
                stiffness: 300,
                duration: 0.6
              }}
              className={cn('relative pointer-events-auto', className)}
            >
              {/* 粒子效果层 */}
              {showParticles && (
                <div className="absolute inset-0 pointer-events-none">
                  {Array.from({ length: 20 }).map((_, i) => (
                    <Particle key={i} delay={i * 0.1} />
                  ))}
                </div>
              )}

              {/* 主卡片 */}
              <Card className="relative overflow-hidden max-w-md w-full mx-auto">
                {/* 背景渐变效果 */}
                <div 
                  className={cn(
                    'absolute inset-0 opacity-10',
                    `bg-gradient-to-br ${getRarityGradient()}`
                  )}
                />
                
                {/* 动态边框 */}
                <div className="absolute inset-0 p-1">
                  <div 
                    className={cn(
                      'h-full w-full rounded-lg animate-pulse',
                      `bg-gradient-to-r ${getRarityGradient()}`
                    )}
                  />
                </div>

                <div className="relative bg-background rounded-lg m-1 p-8 text-center space-y-6">
                  {/* 关闭按钮 */}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute top-2 right-2 h-8 w-8 p-0"
                    onClick={onClose}
                  >
                    <X className="h-4 w-4" />
                  </Button>

                  {/* 成就解锁标题 */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                  >
                    <div className="flex items-center justify-center gap-2 mb-2">
                      <Trophy className="h-6 w-6 text-yellow-500" />
                      <h2 className="text-2xl font-bold bg-gradient-to-r from-yellow-400 to-orange-400 bg-clip-text text-transparent">
                        成就解锁！
                      </h2>
                      <Trophy className="h-6 w-6 text-yellow-500" />
                    </div>
                    
                    <div className="flex items-center justify-center">
                      <Sparkles className="h-4 w-4 text-yellow-400 animate-pulse" />
                      <span className="mx-2 text-sm text-muted-foreground">
                        恭喜获得新成就
                      </span>
                      <Sparkles className="h-4 w-4 text-yellow-400 animate-pulse" />
                    </div>
                  </motion.div>

                  {/* 成就图标 */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ 
                      delay: 0.5,
                      type: 'spring',
                      damping: 15,
                      stiffness: 300
                    }}
                    className="relative flex justify-center"
                  >
                    <div className="relative">
                      <Halo />
                      <AchievementIcon
                        achievement={achievement}
                        size="xl"
                        unlocked={true}
                        animated={true}
                        className="relative z-10"
                      />
                    </div>
                  </motion.div>

                  {/* 成就信息 */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.7 }}
                    className="space-y-3"
                  >
                    <h3 className="text-xl font-bold">{achievement.title}</h3>
                    <p className="text-muted-foreground leading-relaxed">
                      {achievement.description}
                    </p>

                    {/* 奖励信息 */}
                    <div className="flex items-center justify-center gap-4 pt-2">
                      <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-primary/10">
                        <Trophy className="h-4 w-4 text-primary" />
                        <span className="text-sm font-bold text-primary">
                          +{achievement.points} 积分
                        </span>
                      </div>

                      {achievement.rarity && (
                        <div className="px-3 py-2 rounded-full bg-gradient-to-r from-purple-100 to-pink-100 dark:from-purple-900/20 dark:to-pink-900/20">
                          <span className="text-sm font-medium text-purple-700 dark:text-purple-300">
                            {achievement.rarity === 'legendary' ? '传说' :
                             achievement.rarity === 'epic' ? '史诗' :
                             achievement.rarity === 'rare' ? '稀有' : '普通'}
                          </span>
                        </div>
                      )}
                    </div>
                  </motion.div>

                  {/* 操作按钮 */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.9 }}
                    className="flex gap-3 pt-4"
                  >
                    <Button variant="outline" className="flex-1" onClick={onClose}>
                      继续学习
                    </Button>
                    {onShare && (
                      <Button 
                        className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700" 
                        onClick={() => onShare(achievement)}
                      >
                        分享成就
                      </Button>
                    )}
                  </motion.div>
                </div>
              </Card>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}