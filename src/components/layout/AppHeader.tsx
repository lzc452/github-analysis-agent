import { Button, Modal, Space, Tooltip } from 'antd';
import {
  ArrowLeftOutlined,
  ReloadOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import ConfigPanel from '@/components/landing/ConfigPanel';

interface AppHeaderProps {
  repoName: string;
  onRefresh?: () => void;
}

export default function AppHeader({ repoName, onRefresh }: AppHeaderProps) {
  const navigate = useNavigate();
  const [configOpen, setConfigOpen] = useState(false);

  return (
    <>
      <header className="flex items-center justify-between h-12 px-4 bg-white border-b border-gray-200">
        <div className="flex items-center gap-3">
          <Tooltip title="返回首页">
            <Button
              type="text"
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/landing')}
            />
          </Tooltip>
          <span className="text-sm font-medium text-gray-700 truncate max-w-[300px]">
            {repoName}
          </span>
        </div>

        <Space size="small">
          {onRefresh && (
            <Tooltip title="刷新文件树">
              <Button
                type="text"
                icon={<ReloadOutlined />}
                onClick={onRefresh}
              />
            </Tooltip>
          )}
          <Tooltip title="配置">
            <Button
              type="text"
              icon={<SettingOutlined />}
              onClick={() => setConfigOpen(true)}
            />
          </Tooltip>
        </Space>
      </header>

      <Modal
        title="API 配置"
        open={configOpen}
        onCancel={() => setConfigOpen(false)}
        footer={null}
        width={480}
      >
        <ConfigPanel />
      </Modal>
    </>
  );
}
