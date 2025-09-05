'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AuthFix } from '@/lib/auth-fix';

export default function TestAchievementsPage() {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 设置测试用的Token - 使用当前有效的token
  const setupTestUser = () => {
    const testToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWY0dDJydWEwMDAwZDc1OGx1dGNyaTA1IiwiZW1haWwiOiJ0ZXN0QGV4YW1wbGUuY29tIiwicm9sZSI6IlNUVURFTlQiLCJpYXQiOjE3NTY5NTUzMjUsImV4cCI6MTc1NzU2MDEyNX0.xZSKsKv_5QVjWKkcM-uZFn8sfw10W1LSEKvR2Ow9JIs";
    const testUser = {
      "id": "cmf4t2rua0000d7w8lutcri05",
      "email": "test@example.com",
      "username": "testuser",
      "name": "测试用户",
      "role": "STUDENT"
    };
    
    localStorage.setItem('accessToken', testToken);
    localStorage.setItem('user', JSON.stringify(testUser));
    
    alert('测试用户已设置，Token长度: ' + testToken.length);
  };

  // 测试成就API
  const testAchievementsAPI = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        throw new Error('没有Token，请先设置测试用户');
      }

      const response = await fetch('/api/achievements', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API错误 ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      console.error('API测试错误:', err);
      setError(err instanceof Error ? err.message : '未知错误');
    } finally {
      setLoading(false);
    }
  };

  // 诊断认证问题
  const diagnoseAuth = async () => {
    const diagnosis = await AuthFix.diagnoseAuthIssue();
    setResult({
      type: 'diagnosis',
      data: diagnosis
    });
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <Card>
        <CardHeader>
          <CardTitle>成就系统测试</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          
          <div className="flex gap-2">
            <Button onClick={setupTestUser} variant="outline">
              设置测试用户
            </Button>
            <Button onClick={diagnoseAuth} variant="outline">
              诊断认证
            </Button>
            <Button 
              onClick={testAchievementsAPI} 
              disabled={loading}
            >
              {loading ? '测试中...' : '测试成就API'}
            </Button>
            <Button 
              onClick={() => AuthFix.clearAuthStorage()} 
              variant="destructive"
            >
              清理认证
            </Button>
          </div>

          {error && (
            <Alert className="border-red-200 bg-red-50">
              <AlertDescription className="text-red-800">
                <strong>错误:</strong> {error}
              </AlertDescription>
            </Alert>
          )}

          {result && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">
                  {result.type === 'diagnosis' ? '诊断结果' : 'API响应'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="text-xs bg-gray-100 p-4 rounded overflow-auto max-h-96">
                  {JSON.stringify(result, null, 2)}
                </pre>
              </CardContent>
            </Card>
          )}

        </CardContent>
      </Card>
    </div>
  );
}