const steps = [
  {
    number: '1',
    title: '配置 API Keys',
    description: '在下方配置面板中输入 GitHub Token 和 OpenAI API Key。',
  },
  {
    number: '2',
    title: '输入仓库地址',
    description: '输入 GitHub 仓库 URL（如 https://github.com/facebook/react）或 owner/repo 格式。',
  },
  {
    number: '3',
    title: '浏览代码结构',
    description: '自动加载仓库文件树，展开目录查看文件，点击文件在编辑器中预览。',
  },
  {
    number: '4',
    title: 'AI 对话探索',
    description: '在对话面板中提问，AI 会基于代码内容回答并生成可点击的跳转链接。',
  },
];

export default function QuickStartGuide() {
  return (
    <section className="py-16 px-6 bg-white">
      <div className="max-w-3xl mx-auto">
        <h2 className="text-2xl font-bold text-center text-gray-900 mb-12">
          快速开始
        </h2>
        <div className="space-y-8">
          {steps.map((step, index) => (
            <div key={index} className="flex items-start gap-4 group">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-bold transition-transform duration-300 group-hover:scale-110">
                {step.number}
              </div>
              <div className="flex-1 pt-1">
                <h3 className="text-base font-semibold text-gray-900 mb-1">
                  {step.title}
                </h3>
                <p className="text-sm text-gray-500">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
