import { WebVital, CustomMetric, APIPerformanceMetric, ComponentPerformanceMetric, BundleMetrics } from '@/stores/types';

/**
 * IndexedDB-based performance data persistence
 * Stores performance metrics for long-term analysis and offline access
 */
class PerformanceDB {
  private db: IDBDatabase | null = null;
  private dbName = 'EduCogPerformanceDB';
  private version = 1;

  private stores = {
    webVitals: 'webVitals',
    customMetrics: 'customMetrics',
    apiMetrics: 'apiMetrics',
    componentMetrics: 'componentMetrics',
    bundleMetrics: 'bundleMetrics',
    performanceReports: 'performanceReports',
  };

  async init(): Promise<void> {
    if (typeof window === 'undefined' || !window.indexedDB) {
      console.warn('[PerformanceDB] IndexedDB not available');
      return;
    }

    return new Promise((resolve, reject) => {
      const request = window.indexedDB.open(this.dbName, this.version);

      request.onerror = () => {
        console.error('[PerformanceDB] Failed to open database');
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        console.log('[PerformanceDB] Database opened successfully');
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        // Web Vitals store
        if (!db.objectStoreNames.contains(this.stores.webVitals)) {
          const webVitalsStore = db.createObjectStore(this.stores.webVitals, { keyPath: 'id' });
          webVitalsStore.createIndex('name', 'name', { unique: false });
          webVitalsStore.createIndex('timestamp', 'timestamp', { unique: false });
          webVitalsStore.createIndex('rating', 'rating', { unique: false });
        }

        // Custom Metrics store
        if (!db.objectStoreNames.contains(this.stores.customMetrics)) {
          const customMetricsStore = db.createObjectStore(this.stores.customMetrics, { 
            keyPath: 'id', 
            autoIncrement: true 
          });
          customMetricsStore.createIndex('name', 'name', { unique: false });
          customMetricsStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        // API Metrics store
        if (!db.objectStoreNames.contains(this.stores.apiMetrics)) {
          const apiMetricsStore = db.createObjectStore(this.stores.apiMetrics, { 
            keyPath: 'id', 
            autoIncrement: true 
          });
          apiMetricsStore.createIndex('endpoint', 'endpoint', { unique: false });
          apiMetricsStore.createIndex('timestamp', 'timestamp', { unique: false });
          apiMetricsStore.createIndex('method', 'method', { unique: false });
        }

        // Component Metrics store
        if (!db.objectStoreNames.contains(this.stores.componentMetrics)) {
          const componentMetricsStore = db.createObjectStore(this.stores.componentMetrics, { 
            keyPath: 'id', 
            autoIncrement: true 
          });
          componentMetricsStore.createIndex('componentName', 'componentName', { unique: false });
          componentMetricsStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        // Bundle Metrics store
        if (!db.objectStoreNames.contains(this.stores.bundleMetrics)) {
          const bundleMetricsStore = db.createObjectStore(this.stores.bundleMetrics, { 
            keyPath: 'id', 
            autoIncrement: true 
          });
          bundleMetricsStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        // Performance Reports store
        if (!db.objectStoreNames.contains(this.stores.performanceReports)) {
          const reportsStore = db.createObjectStore(this.stores.performanceReports, { 
            keyPath: 'id', 
            autoIncrement: true 
          });
          reportsStore.createIndex('date', 'date', { unique: false });
          reportsStore.createIndex('score', 'score', { unique: false });
        }

        console.log('[PerformanceDB] Database schema updated');
      };
    });
  }

  private async getStore(storeName: string, mode: IDBTransactionMode = 'readonly'): Promise<IDBObjectStore> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const transaction = this.db.transaction([storeName], mode);
    return transaction.objectStore(storeName);
  }

  // Web Vitals persistence
  async storeWebVital(vital: WebVital): Promise<void> {
    try {
      const store = await this.getStore(this.stores.webVitals, 'readwrite');
      await new Promise<void>((resolve, reject) => {
        const request = store.put(vital);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('[PerformanceDB] Failed to store web vital:', error);
    }
  }

  async getWebVitals(
    name?: string, 
    startTime?: number, 
    endTime?: number,
    limit: number = 100
  ): Promise<WebVital[]> {
    try {
      const store = await this.getStore(this.stores.webVitals);
      
      return new Promise<WebVital[]>((resolve, reject) => {
        const results: WebVital[] = [];
        let request: IDBRequest;

        if (name) {
          const index = store.index('name');
          request = index.openCursor(IDBKeyRange.only(name));
        } else {
          request = store.openCursor();
        }

        request.onsuccess = (event) => {
          const cursor = (event.target as IDBRequest).result;
          
          if (cursor && results.length < limit) {
            const vital: WebVital = cursor.value;
            
            const inTimeRange = (!startTime || vital.timestamp >= startTime) && 
                               (!endTime || vital.timestamp <= endTime);
            
            if (inTimeRange) {
              results.push(vital);
            }
            
            cursor.continue();
          } else {
            resolve(results.sort((a, b) => b.timestamp - a.timestamp));
          }
        };

        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('[PerformanceDB] Failed to get web vitals:', error);
      return [];
    }
  }

  // Custom Metrics persistence
  async storeCustomMetric(metric: CustomMetric): Promise<void> {
    try {
      const store = await this.getStore(this.stores.customMetrics, 'readwrite');
      await new Promise<void>((resolve, reject) => {
        const request = store.add(metric);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('[PerformanceDB] Failed to store custom metric:', error);
    }
  }

  async getCustomMetrics(
    name?: string,
    startTime?: number,
    endTime?: number,
    limit: number = 200
  ): Promise<CustomMetric[]> {
    try {
      const store = await this.getStore(this.stores.customMetrics);
      
      return new Promise<CustomMetric[]>((resolve, reject) => {
        const results: CustomMetric[] = [];
        let request: IDBRequest;

        if (name) {
          const index = store.index('name');
          request = index.openCursor(IDBKeyRange.only(name));
        } else {
          request = store.openCursor();
        }

        request.onsuccess = (event) => {
          const cursor = (event.target as IDBRequest).result;
          
          if (cursor && results.length < limit) {
            const metric: CustomMetric = cursor.value;
            
            const inTimeRange = (!startTime || metric.timestamp >= startTime) && 
                               (!endTime || metric.timestamp <= endTime);
            
            if (inTimeRange) {
              results.push(metric);
            }
            
            cursor.continue();
          } else {
            resolve(results.sort((a, b) => b.timestamp - a.timestamp));
          }
        };

        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('[PerformanceDB] Failed to get custom metrics:', error);
      return [];
    }
  }

  // API Metrics persistence
  async storeAPIMetric(metric: APIPerformanceMetric): Promise<void> {
    try {
      const store = await this.getStore(this.stores.apiMetrics, 'readwrite');
      await new Promise<void>((resolve, reject) => {
        const request = store.add(metric);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('[PerformanceDB] Failed to store API metric:', error);
    }
  }

  async getAPIMetrics(
    endpoint?: string,
    startTime?: number,
    endTime?: number,
    limit: number = 500
  ): Promise<APIPerformanceMetric[]> {
    try {
      const store = await this.getStore(this.stores.apiMetrics);
      
      return new Promise<APIPerformanceMetric[]>((resolve, reject) => {
        const results: APIPerformanceMetric[] = [];
        let request: IDBRequest;

        if (endpoint) {
          const index = store.index('endpoint');
          request = index.openCursor(IDBKeyRange.only(endpoint));
        } else {
          request = store.openCursor();
        }

        request.onsuccess = (event) => {
          const cursor = (event.target as IDBRequest).result;
          
          if (cursor && results.length < limit) {
            const metric: APIPerformanceMetric = cursor.value;
            
            const inTimeRange = (!startTime || metric.timestamp >= startTime) && 
                               (!endTime || metric.timestamp <= endTime);
            
            if (inTimeRange) {
              results.push(metric);
            }
            
            cursor.continue();
          } else {
            resolve(results.sort((a, b) => b.timestamp - a.timestamp));
          }
        };

        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('[PerformanceDB] Failed to get API metrics:', error);
      return [];
    }
  }

  // Bundle Metrics persistence
  async storeBundleMetrics(metrics: BundleMetrics): Promise<void> {
    try {
      const store = await this.getStore(this.stores.bundleMetrics, 'readwrite');
      await new Promise<void>((resolve, reject) => {
        const request = store.add(metrics);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('[PerformanceDB] Failed to store bundle metrics:', error);
    }
  }

  async getBundleMetrics(limit: number = 50): Promise<BundleMetrics[]> {
    try {
      const store = await this.getStore(this.stores.bundleMetrics);
      
      return new Promise<BundleMetrics[]>((resolve, reject) => {
        const results: BundleMetrics[] = [];
        const request = store.openCursor(null, 'prev'); // Latest first

        request.onsuccess = (event) => {
          const cursor = (event.target as IDBRequest).result;
          
          if (cursor && results.length < limit) {
            results.push(cursor.value);
            cursor.continue();
          } else {
            resolve(results);
          }
        };

        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('[PerformanceDB] Failed to get bundle metrics:', error);
      return [];
    }
  }

  // Performance Reports
  async storePerformanceReport(report: {
    date: string;
    score: number;
    webVitalsCount: number;
    apiMetricsCount: number;
    bundleSize: number;
    regressions: number;
    summary: Record<string, any>;
  }): Promise<void> {
    try {
      const store = await this.getStore(this.stores.performanceReports, 'readwrite');
      await new Promise<void>((resolve, reject) => {
        const request = store.add({
          ...report,
          timestamp: Date.now(),
        });
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('[PerformanceDB] Failed to store performance report:', error);
    }
  }

  async getPerformanceReports(limit: number = 30): Promise<any[]> {
    try {
      const store = await this.getStore(this.stores.performanceReports);
      
      return new Promise<any[]>((resolve, reject) => {
        const results: any[] = [];
        const request = store.openCursor(null, 'prev'); // Latest first

        request.onsuccess = (event) => {
          const cursor = (event.target as IDBRequest).result;
          
          if (cursor && results.length < limit) {
            results.push(cursor.value);
            cursor.continue();
          } else {
            resolve(results);
          }
        };

        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('[PerformanceDB] Failed to get performance reports:', error);
      return [];
    }
  }

  // Cleanup methods
  async clearOldData(olderThanDays: number = 30): Promise<void> {
    const cutoffTime = Date.now() - (olderThanDays * 24 * 60 * 60 * 1000);
    
    const stores = Object.values(this.stores);
    
    for (const storeName of stores) {
      try {
        const store = await this.getStore(storeName, 'readwrite');
        
        if (store.indexNames.contains('timestamp')) {
          const index = store.index('timestamp');
          const request = index.openCursor(IDBKeyRange.upperBound(cutoffTime));
          
          await new Promise<void>((resolve, reject) => {
            request.onsuccess = (event) => {
              const cursor = (event.target as IDBRequest).result;
              
              if (cursor) {
                cursor.delete();
                cursor.continue();
              } else {
                resolve();
              }
            };
            
            request.onerror = () => reject(request.error);
          });
        }
      } catch (error) {
        console.error(`[PerformanceDB] Failed to clear old data from ${storeName}:`, error);
      }
    }
    
    console.log(`[PerformanceDB] Cleared data older than ${olderThanDays} days`);
  }

  async exportData(): Promise<string> {
    try {
      const data = {
        webVitals: await this.getWebVitals(),
        customMetrics: await this.getCustomMetrics(),
        apiMetrics: await this.getAPIMetrics(),
        bundleMetrics: await this.getBundleMetrics(),
        performanceReports: await this.getPerformanceReports(),
        exportedAt: Date.now(),
      };
      
      return JSON.stringify(data, null, 2);
    } catch (error) {
      console.error('[PerformanceDB] Failed to export data:', error);
      return '';
    }
  }
}

// Singleton instance
export const performanceDB = new PerformanceDB();

// Initialize database on module load
if (typeof window !== 'undefined') {
  performanceDB.init().catch(console.error);
}

/**
 * Hook for using performance database in React components
 */
export function usePerformanceDB() {
  return {
    storeWebVital: (vital: WebVital) => performanceDB.storeWebVital(vital),
    getWebVitals: (name?: string, startTime?: number, endTime?: number) => 
      performanceDB.getWebVitals(name, startTime, endTime),
    storeCustomMetric: (metric: CustomMetric) => performanceDB.storeCustomMetric(metric),
    getCustomMetrics: (name?: string, startTime?: number, endTime?: number) => 
      performanceDB.getCustomMetrics(name, startTime, endTime),
    storeAPIMetric: (metric: APIPerformanceMetric) => performanceDB.storeAPIMetric(metric),
    getAPIMetrics: (endpoint?: string, startTime?: number, endTime?: number) => 
      performanceDB.getAPIMetrics(endpoint, startTime, endTime),
    storeBundleMetrics: (metrics: BundleMetrics) => performanceDB.storeBundleMetrics(metrics),
    getBundleMetrics: () => performanceDB.getBundleMetrics(),
    exportData: () => performanceDB.exportData(),
    clearOldData: (olderThanDays?: number) => performanceDB.clearOldData(olderThanDays),
  };
}