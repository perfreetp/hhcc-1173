import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { MainLayout, Loading } from '@/components';
import { initMockData } from '@/mock/initData';
import Dashboard from '@/pages/Dashboard';
import Sites from '@/pages/Sites';
import SiteDetail from '@/pages/SiteDetail';
import Rules from '@/pages/Rules';
import Tasks from '@/pages/Tasks';
import DiffView from '@/pages/DiffView';
import Alerts from '@/pages/Alerts';
import Archive from '@/pages/Archive';
import MonthlySummary from '@/pages/MonthlySummary';
import Logs from '@/pages/Logs';

export default function App() {
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    const initialize = async () => {
      try {
        await initMockData();
      } catch (error) {
        console.error('Failed to initialize data:', error);
      } finally {
        setIsInitializing(false);
      }
    };

    initialize();
  }, []);

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loading text="正在初始化数据..." size="lg" />
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/sites" element={<Sites />} />
          <Route path="/sites/:id" element={<SiteDetail />} />
          <Route path="/rules" element={<Rules />} />
          <Route path="/rules/:id" element={<SiteDetail />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/diff" element={<DiffView />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/archive" element={<Archive />} />
          <Route path="/archive/summary" element={<MonthlySummary />} />
          <Route path="/logs" element={<Logs />} />
        </Route>
      </Routes>
    </Router>
  );
}
