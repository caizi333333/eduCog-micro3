import React from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  // PieChart,
  // Pie,
  // Cell
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface WeeklyProgress {
  week: string;
  progress: number;
  timeSpent: number;
}

interface QuizScoreTrend {
  quiz: string;
  score: number;
  date: string;
}

interface AnalyticsChartsProps {
  weeklyProgress: WeeklyProgress[];
  quizScoreTrend: QuizScoreTrend[];
  knowledgeMastery: {
    topic: string;
    mastery: number;
    details: Record<string, number>;
  }[];
}

// const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

export const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({
  weeklyProgress,
  quizScoreTrend,
  knowledgeMastery
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 学习进度趋势 */}
      <Card>
        <CardHeader>
          <CardTitle>学习进度趋势</CardTitle>
          <CardDescription>每周学习进度和时间统计</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={weeklyProgress}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="week" />
              <YAxis />
              <Tooltip />
              <Line 
                type="monotone" 
                dataKey="progress" 
                stroke="#8884d8" 
                strokeWidth={2}
                name="进度 (%)"
              />
              <Line 
                type="monotone" 
                dataKey="timeSpent" 
                stroke="#82ca9d" 
                strokeWidth={2}
                name="学习时间 (小时)"
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* 测验分数趋势 */}
      <Card>
        <CardHeader>
          <CardTitle>测验分数趋势</CardTitle>
          <CardDescription>最近测验成绩变化</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={quizScoreTrend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="quiz" />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Bar dataKey="score" fill="#8884d8" name="分数" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* 知识点掌握度分布 */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>知识点掌握度分布</CardTitle>
          <CardDescription>各知识点掌握程度统计</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={knowledgeMastery} layout="horizontal">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" domain={[0, 100]} />
              <YAxis dataKey="topic" type="category" width={120} />
              <Tooltip />
              <Bar dataKey="mastery" fill="#8884d8" name="掌握度 (%)" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
};

export default AnalyticsCharts;