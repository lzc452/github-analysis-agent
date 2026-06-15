import { useState, useEffect } from 'react';
import { Input, Button, message, Collapse, Space } from 'antd';
import { GithubOutlined, KeyOutlined, LinkOutlined, RobotOutlined, EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons';
import { getItem, setItem, removeItem } from '@/utils/storage';
import { DEFAULT_AI_BASE_URL, DEFAULT_AI_MODEL } from '@/config/constants';

export default function ConfigPanel() {
  const [expanded, setExpanded] = useState(false);
  const [githubToken, setGithubToken] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');
  const [apiBaseUrl, setApiBaseUrl] = useState(DEFAULT_AI_BASE_URL);
  const [model, setModel] = useState(DEFAULT_AI_MODEL);
  const [showGithub, setShowGithub] = useState(false);
  const [showOpenai, setShowOpenai] = useState(false);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    const savedGithub = getItem<string>('githubToken');
    const savedOpenai = getItem<string>('openaiKey');
    const savedBaseUrl = getItem<string>('apiBaseUrl');
    const savedModel = getItem<string>('model');

    if (savedGithub) setGithubToken(savedGithub);
    if (savedOpenai) setOpenaiKey(savedOpenai);
    if (savedBaseUrl) setApiBaseUrl(savedBaseUrl);
    if (savedModel) setModel(savedModel);
  }, []);

  const handleSave = () => {
    setItem('githubToken', githubToken);
    setItem('openaiKey', openaiKey);
    setItem('apiBaseUrl', apiBaseUrl);
    setItem('model', model);
    message.success('配置已保存');
  };

  const handleClear = () => {
    removeItem('githubToken');
    removeItem('openaiKey');
    removeItem('apiBaseUrl');
    removeItem('model');
    setGithubToken('');
    setOpenaiKey('');
    setApiBaseUrl(DEFAULT_AI_BASE_URL);
    setModel(DEFAULT_AI_MODEL);
    message.success('配置已清除');
  };

  const handleTestConnection = async () => {
    if (!openaiKey) {
      message.warning('请先输入 OpenAI API Key');
      return;
    }
    setTesting(true);
    try {
      const response = await fetch(`${apiBaseUrl}/models`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${openaiKey}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(15000),
      });
      if (response.ok) {
        message.success('连接成功！API Key 有效');
      } else if (response.status === 401) {
        message.error('API Key 无效');
      } else {
        message.error(`连接失败 (${response.status})`);
      }
    } catch (err) {
      message.error('连接失败，请检查 API Base URL 配置');
    } finally {
      setTesting(false);
    }
  };

  return (
    <section className="max-w-3xl mx-auto px-6 py-8" id="config-panel">
      <Collapse
        ghost
        expandIconPosition="end"
        onChange={(keys) => setExpanded(keys.length > 0)}
        items={[
          {
            key: 'config',
            label: (
              <div className="flex items-center gap-2 text-gray-700 font-medium">
                <KeyOutlined className="text-blue-500" />
                <span>API 配置 {expanded ? '(点击收起)' : '(点击展开)'}</span>
                {githubToken && openaiKey && (
                  <span className="ml-2 text-xs text-green-500 bg-green-50 px-2 py-0.5 rounded-full">
                    已配置
                  </span>
                )}
              </div>
            ),
            children: (
              <div className="space-y-4 pt-2">
                <div>
                  <label className="text-sm text-gray-500 mb-1 block">
                    <GithubOutlined className="mr-1" /> GitHub Token
                  </label>
                  <Input
                    type={showGithub ? 'text' : 'password'}
                    placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                    value={githubToken}
                    onChange={(e) => setGithubToken(e.target.value)}
                    suffix={
                      <span
                        className="cursor-pointer text-gray-400 hover:text-gray-600"
                        onClick={() => setShowGithub(!showGithub)}
                      >
                        {showGithub ? <EyeInvisibleOutlined /> : <EyeOutlined />}
                      </span>
                    }
                  />
                </div>

                <div>
                  <label className="text-sm text-gray-500 mb-1 block">
                    <RobotOutlined className="mr-1" /> OpenAI Key
                  </label>
                  <Input
                    type={showOpenai ? 'text' : 'password'}
                    placeholder="sk-xxxxxxxxxxxxxxxxxxxx"
                    value={openaiKey}
                    onChange={(e) => setOpenaiKey(e.target.value)}
                    suffix={
                      <span
                        className="cursor-pointer text-gray-400 hover:text-gray-600"
                        onClick={() => setShowOpenai(!showOpenai)}
                      >
                        {showOpenai ? <EyeInvisibleOutlined /> : <EyeOutlined />}
                      </span>
                    }
                  />
                </div>

                <div>
                  <label className="text-sm text-gray-500 mb-1 block">
                    <LinkOutlined className="mr-1" /> API Base URL
                  </label>
                  <Input
                    placeholder={DEFAULT_AI_BASE_URL}
                    value={apiBaseUrl}
                    onChange={(e) => setApiBaseUrl(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-sm text-gray-500 mb-1 block">
                    <RobotOutlined className="mr-1" /> Model
                  </label>
                  <Input
                    placeholder={DEFAULT_AI_MODEL}
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                  />
                </div>

                <Space>
                  <Button type="primary" onClick={handleSave}>
                    保存
                  </Button>
                  <Button onClick={handleClear}>清除</Button>
                  <Button loading={testing} onClick={handleTestConnection}>
                    测试连接
                  </Button>
                </Space>
              </div>
            ),
          },
        ]}
      />
    </section>
  );
}
