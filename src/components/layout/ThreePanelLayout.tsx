import { useState, useEffect, useCallback } from 'react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { Tabs } from 'antd';
import { getItem, setItem as saveItem } from '@/utils/storage';
import { DEFAULT_PANEL_RATIO } from '@/config/constants';

interface ThreePanelLayoutProps {
  leftPanel: React.ReactNode;
  centerPanel: React.ReactNode;
  rightPanel: React.ReactNode;
}

const STORAGE_KEY = 'panelRatio';

export default function ThreePanelLayout({
  leftPanel,
  centerPanel,
  rightPanel,
}: ThreePanelLayoutProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [activeTab, setActiveTab] = useState('tree');

  // Check window size
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 800);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Load saved ratios
  const [sizes, setSizes] = useState<number[]>(() => {
    const saved = getItem<string>(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return DEFAULT_PANEL_RATIO;
      }
    }
    return DEFAULT_PANEL_RATIO;
  });

  const handleResize = useCallback((sizes: number[]) => {
    setSizes(sizes);
    saveItem(STORAGE_KEY, JSON.stringify(sizes));
  }, []);

  const handleDoubleClick = useCallback(() => {
    setSizes(DEFAULT_PANEL_RATIO);
    saveItem(STORAGE_KEY, JSON.stringify(DEFAULT_PANEL_RATIO));
  }, []);

  if (isMobile) {
    return (
      <div className="h-full flex flex-col">
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          className="flex-1 flex flex-col [&_.ant-tabs-content]:flex-1 [&_.ant-tabs-content-holder]:flex-1"
          items={[
            { key: 'tree', label: '文件树', children: <div className="h-full overflow-auto">{leftPanel}</div> },
            { key: 'code', label: '代码', children: <div className="h-full overflow-auto">{centerPanel}</div> },
            { key: 'chat', label: '对话', children: <div className="h-full overflow-auto">{rightPanel}</div> },
          ]}
        />
      </div>
    );
  }

  return (
    <PanelGroup direction="horizontal" onLayout={handleResize}>
      <Panel defaultSize={sizes[0]} minSize={20}>
        <div className="h-full overflow-auto bg-white">{leftPanel}</div>
      </Panel>
      <PanelResizeHandle
        onDoubleClick={handleDoubleClick}
        className="w-1 bg-gray-200 hover:bg-blue-400 transition-colors cursor-col-resize"
      />
      <Panel defaultSize={sizes[1]} minSize={30}>
        <div className="h-full overflow-hidden bg-white">{centerPanel}</div>
      </Panel>
      <PanelResizeHandle
        onDoubleClick={handleDoubleClick}
        className="w-1 bg-gray-200 hover:bg-blue-400 transition-colors cursor-col-resize"
      />
      <Panel defaultSize={sizes[2]} minSize={25}>
        <div className="h-full overflow-hidden bg-white">{rightPanel}</div>
      </Panel>
    </PanelGroup>
  );
}
