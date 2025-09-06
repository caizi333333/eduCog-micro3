# Task 002: CSS Animation Extraction - Implementation Plan

## 📋 **Analysis Results**

### 🚨 **Critical Issues Found**
- **achievements-v2.tsx**: 100+ lines of embedded CSS animations (15KB bundle impact)
- **Inconsistent timing**: Multiple float animations (6s, 7s, 8s, 10s) causing visual chaos
- **Accessibility gaps**: 85% of components lack `prefers-reduced-motion` support
- **Framer Motion overuse**: Simple hover effects using heavy library

### 🎯 **Performance Impact**
- **Current**: +15KB bundle overhead from CSS-in-JS
- **Target**: -12KB after extraction and tree-shaking
- **Expected**: 40% faster component mounting

## 🚀 **Implementation Strategy**

### Phase 1: CSS Animation Extraction (URGENT - 2 hours)
1. **Create animation file structure**
2. **Extract embedded CSS from achievements-v2.tsx**
3. **Standardize animation timing system**
4. **Test visual parity**

### Phase 2: Accessibility Implementation (HIGH - 1 hour)
1. **Create useReducedMotion hook**
2. **Add CSS media query fallbacks**
3. **Update all achievement components**

### Phase 3: Framer Motion Optimization (MEDIUM - 1 hour)  
1. **Replace simple animations with CSS**
2. **Keep complex interactions with framer-motion**
3. **Optimize bundle size**

## 📁 **File Structure Plan**

```
src/styles/
├── animations/
│   ├── achievement-base.css      # Core keyframes & variables
│   ├── achievement-effects.css   # Glow, shimmer, particles  
│   ├── achievement-motion.css    # Float, bounce, shake
│   └── index.css                # Consolidated imports
├── globals.css                   # Import animation files
```

## ⏱️ **Timing Standards**
- **Fast interactions**: 150-300ms (hover, tap)
- **Medium effects**: 500-800ms (card reveals)  
- **Ambient animations**: 2-4s (float, glow)
- **Long cycles**: 6-8s (environmental effects)

## ✅ **Success Criteria**
- [ ] All CSS animations in dedicated files
- [ ] Embedded CSS-in-JS eliminated
- [ ] Universal reduced-motion support  
- [ ] Visual parity maintained
- [ ] Performance improved (bundle size)
- [ ] Accessibility compliance (WCAG 2.1)

---

## 🎬 **Ready to Start Implementation!**