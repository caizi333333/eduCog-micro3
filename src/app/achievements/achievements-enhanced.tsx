'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from '@/contexts/AuthContext';
import { useAchievements } from '@/hooks/useAchievements';
import { AchievementCardUnified } from '@/components/achievements/AchievementCardUnified';
import { AuthFix } from '@/lib/auth-fix';
import { motion, useReducedMotion } from 'framer-motion';

import { 
  Loader2, 
  RefreshCcw, 
  AlertCircle, 
  Trophy, 
  Search, 
  Filter,
  TrendingUp,
  Award,
  Crown,
  Zap,
  Settings,
  LogIn,
  Eye,
  EyeOff,
  Grid3X3,
  List,
  BarChart3
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import Link from 'next/link';

// Animation variants that respect reduced motion preferences
const containerVariants = {
  hidden: { opacity: 0 },
  visible: { 
    opacity: 1,
    transition: {
      duration: 0.3,
      staggerChildren: 0.05
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.2 }
  }
};

// Filter and display options
const FILTER_OPTIONS = [
  { value: 'all', label: 'All Achievements' },
  { value: 'unlocked', label: 'Unlocked' },
  { value: 'locked', label: 'Locked' },
  { value: 'progress', label: 'In Progress' }
];

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'All Categories' },
  { value: 'progress', label: 'Progress' },
  { value: 'performance', label: 'Performance' },
  { value: 'exploration', label: 'Exploration' },
  { value: 'social', label: 'Social' },
  { value: 'special', label: 'Special' }
];

const RARITY_OPTIONS = [
  { value: 'all', label: 'All Rarities' },
  { value: 'common', label: 'Common' },
  { value: 'uncommon', label: 'Uncommon' },
  { value: 'rare', label: 'Rare' },
  { value: 'epic', label: 'Epic' },
  { value: 'legendary', label: 'Legendary' }
];

const VIEW_MODES = [
  { value: 'grid', label: 'Grid View', icon: Grid3X3 },
  { value: 'list', label: 'List View', icon: List }
] as const;

export default function AchievementsEnhanced() {
  const { user, loading: authLoading } = useAuth();
  const {
    loading,
    refreshing,
    userProgress,
    unlockedAchievements,
    userAchievements,
    refreshAchievements,
  } = useAchievements();

  const { toast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  // State management
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [rarityFilter, setRarityFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showHidden, setShowHidden] = useState(false);
  const [selectedAchievement, setSelectedAchievement] = useState<string | null>(null);

  // Memoized filtered achievements
  const filteredAchievements = useMemo(() => {
    let filtered = userAchievements || [];

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(achievement => 
        achievement.title.toLowerCase().includes(query) ||
        achievement.description.toLowerCase().includes(query) ||
        achievement.category.toLowerCase().includes(query)
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(achievement => {
        const isUnlocked = unlockedAchievements?.includes(achievement.id);
        const progress = userProgress?.[achievement.id]?.progress || 0;
        
        switch (statusFilter) {
          case 'unlocked':
            return isUnlocked;
          case 'locked':
            return !isUnlocked;
          case 'progress':
            return !isUnlocked && progress > 0;
          default:
            return true;
        }
      });
    }

    // Category filter
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(achievement => achievement.category === categoryFilter);
    }

    // Rarity filter
    if (rarityFilter !== 'all') {
      filtered = filtered.filter(achievement => achievement.rarity === rarityFilter);
    }

    // Sort achievements: unlocked first, then by points descending
    return filtered.sort((a, b) => {
      const aUnlocked = unlockedAchievements?.includes(a.id) || false;
      const bUnlocked = unlockedAchievements?.includes(b.id) || false;
      
      if (aUnlocked && !bUnlocked) return -1;
      if (!aUnlocked && bUnlocked) return 1;
      
      return b.points - a.points;
    });
  }, [userAchievements, searchQuery, statusFilter, categoryFilter, rarityFilter, unlockedAchievements, userProgress]);

  // Statistics
  const stats = useMemo(() => {
    if (!userAchievements || !unlockedAchievements) return null;

    const totalAchievements = userAchievements.length;
    const unlockedCount = unlockedAchievements.length;
    const totalPoints = userAchievements
      .filter(a => unlockedAchievements.includes(a.id))
      .reduce((sum, a) => sum + a.points, 0);
    const inProgressCount = userAchievements.filter(a => {
      const progress = userProgress?.[a.id]?.progress || 0;
      return !unlockedAchievements.includes(a.id) && progress > 0;
    }).length;

    return {
      total: totalAchievements,
      unlocked: unlockedCount,
      points: totalPoints,
      inProgress: inProgressCount,
      completion: Math.round((unlockedCount / totalAchievements) * 100)
    };
  }, [userAchievements, unlockedAchievements, userProgress]);

  // Handle achievement click
  const handleAchievementClick = useCallback((achievementId: string) => {
    setSelectedAchievement(prev => prev === achievementId ? null : achievementId);
  }, []);

  // Handle refresh
  const handleRefresh = useCallback(async () => {
    try {
      await refreshAchievements();
      toast({
        title: "Achievements refreshed",
        description: "Your achievements have been updated successfully.",
      });
    } catch (error) {
      toast({
        title: "Refresh failed",
        description: "Failed to refresh achievements. Please try again.",
        variant: "destructive",
      });
    }
  }, [refreshAchievements, toast]);

  // Loading state
  if (authLoading || loading) {
    return (
      <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <Loader2 className="animate-spin h-12 w-12 mx-auto mb-4 text-primary" />
            <p className="text-lg font-medium text-muted-foreground">Loading achievements...</p>
          </div>
        </div>
      </div>
    );
  }

  // Authentication check with diagnostics
  if (!user) {
    return (
      <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8">
        <Card className="max-w-md mx-auto">
          <CardHeader className="text-center">
            <LogIn className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <CardTitle>Authentication Required</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Please log in to view your achievements.
              </AlertDescription>
            </Alert>
            
            <div className="flex flex-col gap-2">
              <Link href="/login">
                <Button className="w-full">
                  Go to Login
                </Button>
              </Link>
              
              <AuthFix />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8 max-w-7xl">
      {/* Skip Navigation Links */}
      <div className="sr-only focus-within:not-sr-only">
        <a 
          href="#main-content" 
          className="absolute top-4 left-4 z-50 px-4 py-2 bg-primary text-primary-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-primary-foreground"
        >
          Skip to main content
        </a>
        <a 
          href="#achievement-filters" 
          className="absolute top-4 left-32 z-50 px-4 py-2 bg-primary text-primary-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-primary-foreground"
        >
          Skip to filters
        </a>
      </div>
      
      {/* Screen reader announcements for dynamic content */}
      <div aria-live="polite" aria-atomic="false" className="sr-only">
        {loading && "Loading achievements..."}
        {error && `Error: ${error}`}
      </div>
      
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-8"
      >
        {/* Header */}
        <motion.div variants={itemVariants} className="text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Trophy className="h-8 w-8 text-primary" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              Achievements
            </h1>
          </div>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Track your progress and unlock rewards as you master 8051 microcontroller programming
          </p>
        </motion.div>

        {/* Statistics Cards */}
        {stats && (
          <motion.div variants={itemVariants}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <Card className="text-center">
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold text-primary">{stats.unlocked}</div>
                  <p className="text-sm text-muted-foreground">Unlocked</p>
                </CardContent>
              </Card>
              
              <Card className="text-center">
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
                  <p className="text-sm text-muted-foreground">Total</p>
                </CardContent>
              </Card>
              
              <Card className="text-center">
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold text-purple-600">{stats.points}</div>
                  <p className="text-sm text-muted-foreground">Points</p>
                </CardContent>
              </Card>
              
              <Card className="text-center">
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold text-green-600">{stats.completion}%</div>
                  <p className="text-sm text-muted-foreground">Complete</p>
                </CardContent>
              </Card>
            </div>
          </motion.div>
        )}

        {/* Filters and Controls */}
        <motion.div variants={itemVariants} id="achievement-filters">
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Filter className="h-5 w-5" />
                  Filters & View
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRefresh}
                  disabled={refreshing}
                >
                  <RefreshCcw className={cn("h-4 w-4 mr-2", refreshing && "animate-spin")} />
                  Refresh
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <fieldset>
                <legend className="sr-only">Achievement filters and search</legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search achievements..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>

                {/* Status Filter */}
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    {FILTER_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Category Filter */}
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORY_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Rarity Filter */}
                <Select value={rarityFilter} onValueChange={setRarityFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by rarity" />
                  </SelectTrigger>
                  <SelectContent>
                    {RARITY_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* View Controls */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Button
                    variant={showHidden ? "default" : "outline"}
                    size="sm"
                    onClick={() => setShowHidden(!showHidden)}
                  >
                    {showHidden ? <Eye className="h-4 w-4 mr-2" /> : <EyeOff className="h-4 w-4 mr-2" />}
                    {showHidden ? 'Hide' : 'Show'} Hidden
                  </Button>
                </div>

                <div className="flex items-center gap-1 border rounded-md p-1">
                  {VIEW_MODES.map((mode) => {
                    const Icon = mode.icon;
                    return (
                      <Button
                        key={mode.value}
                        variant={viewMode === mode.value ? "default" : "ghost"}
                        size="sm"
                        onClick={() => setViewMode(mode.value)}
                      >
                        <Icon className="h-4 w-4" />
                      </Button>
                    );
                  })}
                </div>
              </div>
              </fieldset>
            </CardContent>
          </Card>
        </motion.div>

        {/* Achievement Results */}
        <motion.div variants={itemVariants} id="main-content">
          {filteredAchievements.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <Trophy className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-lg font-medium text-muted-foreground mb-2">No achievements found</p>
                <p className="text-sm text-muted-foreground">
                  Try adjusting your filters or search terms
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className={cn(
              "gap-4",
              viewMode === 'grid' 
                ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" 
                : "flex flex-col space-y-4"
            )}>
              {filteredAchievements.map((achievement, index) => {
                const isUnlocked = unlockedAchievements?.includes(achievement.id) || false;
                const progress = userProgress?.[achievement.id]?.progress || 0;
                const isHidden = achievement.rarity === 'legendary' && !isUnlocked && progress < 25;

                return (
                  <motion.div
                    key={achievement.id}
                    variants={prefersReducedMotion ? {} : itemVariants}
                    transition={prefersReducedMotion ? {} : { delay: index * 0.02 }}
                  >
                    <AchievementCardUnified
                      achievement={achievement}
                      unlocked={isUnlocked}
                      progress={progress}
                      variant={viewMode === 'list' ? 'detailed' : 'standard'}
                      size="md"
                      showProgress={true}
                      interactive={true}
                      isHidden={isHidden && !showHidden}
                      onClick={() => handleAchievementClick(achievement.id)}
                      className="h-full"
                    />
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}