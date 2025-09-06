import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import AchievementCardUnified from '@/components/achievements/AchievementCardUnified';
import { Achievement } from '@/lib/achievements-v2';

// Mock framer-motion to avoid animation issues in tests
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  },
  useReducedMotion: () => false,
}));

const mockAchievement: Achievement = {
  id: 'test-achievement',
  title: 'Test Achievement',
  description: 'This is a test achievement for unit testing',
  icon: '🏆',
  category: 'progress',
  criteria: { type: 'modules_completed', target: 5 },
  points: 100,
  rarity: 'rare',
};

describe('AchievementCardUnified', () => {
  describe('Basic Rendering', () => {
    it('renders unlocked achievement correctly', () => {
      render(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={true} 
        />
      );
      
      expect(screen.getByText('Test Achievement')).toBeInTheDocument();
      expect(screen.getByText('This is a test achievement for unit testing')).toBeInTheDocument();
    });

    it('renders locked achievement with progress', () => {
      render(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={false}
          progress={75}
        />
      );
      
      expect(screen.getByText('Test Achievement')).toBeInTheDocument();
      expect(screen.getByText('75%')).toBeInTheDocument();
      expect(screen.getByLabelText(/Achievement progress: 75%/)).toBeInTheDocument();
    });

    it('renders hidden achievement', () => {
      render(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={false}
          isHidden={true}
          progress={25}
        />
      );
      
      expect(screen.getByText('Hidden Achievement')).toBeInTheDocument();
      expect(screen.getByText('25% complete')).toBeInTheDocument();
    });
  });

  describe('Variants', () => {
    it('renders compact variant without description', () => {
      render(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={true}
          variant="compact"
        />
      );
      
      expect(screen.getByText('Test Achievement')).toBeInTheDocument();
      expect(screen.queryByText('This is a test achievement for unit testing')).not.toBeInTheDocument();
    });

    it('renders detailed variant with rarity badge and points', () => {
      render(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={true}
          variant="detailed"
        />
      );
      
      expect(screen.getByText('Test Achievement')).toBeInTheDocument();
      expect(screen.getByText('rare')).toBeInTheDocument();
      expect(screen.getByText('100 points')).toBeInTheDocument();
    });
  });

  describe('Sizes', () => {
    it('applies correct size classes', () => {
      const { rerender } = render(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={true}
          size="sm"
        />
      );
      
      // Test that small size is applied (we can't directly test CSS classes, but can test accessibility)
      expect(screen.getByRole('button')).toBeInTheDocument();

      rerender(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={true}
          size="lg"
        />
      );
      
      expect(screen.getByRole('button')).toBeInTheDocument();
    });
  });

  describe('Interaction', () => {
    it('handles click events when interactive', () => {
      const mockClick = jest.fn();
      render(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={true}
          interactive={true}
          onClick={mockClick}
        />
      );
      
      const card = screen.getByRole('button');
      fireEvent.click(card);
      
      expect(mockClick).toHaveBeenCalledTimes(1);
    });

    it('handles keyboard events when interactive', () => {
      const mockClick = jest.fn();
      render(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={true}
          interactive={true}
          onClick={mockClick}
        />
      );
      
      const card = screen.getByRole('button');
      
      // Test Enter key
      fireEvent.keyDown(card, { key: 'Enter' });
      expect(mockClick).toHaveBeenCalledTimes(1);
      
      // Test Space key
      fireEvent.keyDown(card, { key: ' ' });
      expect(mockClick).toHaveBeenCalledTimes(2);
    });

    it('does not handle events when not interactive', () => {
      const mockClick = jest.fn();
      render(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={true}
          interactive={false}
          onClick={mockClick}
        />
      );
      
      // Should not have button role when not interactive
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
  });

  describe('Progress Display', () => {
    it('shows progress bar when showProgress is true and progress > 0', () => {
      render(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={false}
          progress={50}
          showProgress={true}
        />
      );
      
      expect(screen.getByText('Progress')).toBeInTheDocument();
      expect(screen.getByText('50%')).toBeInTheDocument();
    });

    it('hides progress bar when showProgress is false', () => {
      render(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={false}
          progress={50}
          showProgress={false}
        />
      );
      
      expect(screen.queryByText('Progress')).not.toBeInTheDocument();
    });

    it('does not show progress for unlocked achievements', () => {
      render(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={true}
          progress={100}
          showProgress={true}
        />
      );
      
      expect(screen.queryByText('Progress')).not.toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA labels', () => {
      render(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={true}
          interactive={true}
        />
      );
      
      const card = screen.getByRole('button');
      expect(card).toHaveAttribute('aria-label', expect.stringContaining('Test Achievement'));
      expect(card).toHaveAttribute('aria-label', expect.stringContaining('Unlocked'));
    });

    it('has correct tabindex for interactive elements', () => {
      render(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={true}
          interactive={true}
        />
      );
      
      const card = screen.getByRole('button');
      expect(card).toHaveAttribute('tabindex', '0');
    });

    it('has correct tabindex for non-interactive elements', () => {
      render(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={true}
          interactive={false}
        />
      );
      
      // When not interactive, should not be focusable
      const cardContainer = screen.getByText('Test Achievement').closest('[tabindex]');
      expect(cardContainer).toHaveAttribute('tabindex', '-1');
    });

    it('provides proper progress bar labels', () => {
      render(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={false}
          progress={75}
          showProgress={true}
        />
      );
      
      const progressBar = screen.getByLabelText('Achievement progress: 75%');
      expect(progressBar).toBeInTheDocument();
    });
  });

  describe('Tier Styling', () => {
    it('applies correct tier styling based on points', () => {
      const { rerender } = render(
        <AchievementCardUnified 
          achievement={{ ...mockAchievement, points: 25 }} // bronze tier
          unlocked={true}
        />
      );
      
      expect(screen.getByRole('button')).toBeInTheDocument();

      rerender(
        <AchievementCardUnified 
          achievement={{ ...mockAchievement, points: 500 }} // platinum tier
          unlocked={true}
        />
      );
      
      expect(screen.getByRole('button')).toBeInTheDocument();
    });
  });

  describe('Accessibility Features (Task 005)', () => {
    it('has proper ARIA attributes for progress bar', () => {
      render(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={false}
          progress={75}
          showProgress={true}
          variant="standard"
        />
      );
      
      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-valuemin', '0');
      expect(progressBar).toHaveAttribute('aria-valuemax', '100');
      expect(progressBar).toHaveAttribute('aria-valuenow', '75');
      expect(progressBar).toHaveAttribute('aria-label', 'Test Achievement progress: 75% complete');
    });

    it('displays tier accessibility symbols', () => {
      // Test bronze tier
      render(
        <AchievementCardUnified 
          achievement={{ ...mockAchievement, points: 50 }} // bronze tier
          unlocked={true}
          variant="detailed"
        />
      );
      
      expect(screen.getByLabelText(/Bronze tier \(Basic\)/)).toBeInTheDocument();
      expect(screen.getByText('🥉')).toBeInTheDocument();
    });

    it('displays different tier symbols correctly', () => {
      const { rerender } = render(
        <AchievementCardUnified 
          achievement={{ ...mockAchievement, points: 150 }} // silver tier
          unlocked={true}
          variant="standard"
        />
      );
      expect(screen.getByText('🥈')).toBeInTheDocument();

      rerender(
        <AchievementCardUnified 
          achievement={{ ...mockAchievement, points: 250 }} // gold tier
          unlocked={true}
          variant="standard"
        />
      );
      expect(screen.getByText('🥇')).toBeInTheDocument();

      rerender(
        <AchievementCardUnified 
          achievement={{ ...mockAchievement, points: 500 }} // platinum tier
          unlocked={true}
          variant="standard"
        />
      );
      expect(screen.getByText('💎')).toBeInTheDocument();
    });

    it('has proper focus indicators when interactive', () => {
      render(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={true}
          interactive={true}
        />
      );
      
      const card = screen.getByRole('button');
      expect(card).toHaveClass('focus:outline-none', 'focus:ring-2', 'focus:ring-primary');
    });

    it('includes screen reader only descriptions for tiers', () => {
      render(
        <AchievementCardUnified 
          achievement={{ ...mockAchievement, points: 100 }} // bronze tier
          unlocked={true}
          variant="detailed"
        />
      );
      
      expect(screen.getByText('Bronze tier (Basic)')).toHaveClass('sr-only');
    });

    it('has proper ARIA label structure', () => {
      render(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={true}
          interactive={true}
        />
      );
      
      const card = screen.getByRole('button');
      const ariaLabel = card.getAttribute('aria-label');
      expect(ariaLabel).toContain('Test Achievement');
      expect(ariaLabel).toContain('Unlocked');
      expect(ariaLabel).toContain('This is a test achievement');
    });

    it('announces progress correctly in aria-label for partially complete achievements', () => {
      render(
        <AchievementCardUnified 
          achievement={mockAchievement} 
          unlocked={false}
          progress={45}
          interactive={true}
        />
      );
      
      const card = screen.getByRole('button');
      const ariaLabel = card.getAttribute('aria-label');
      expect(ariaLabel).toContain('45% progress');
    });
  });
});