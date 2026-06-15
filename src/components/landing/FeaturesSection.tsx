const features = [
  {
    title: '零克隆语义地图',
    description: '无需下载仓库，输入 URL 即可在浏览器中浏览完整的文件结构树，AI 自动生成每层目录的语义描述。',
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 12a9 9 0 1 1-9-9" />
        <path d="M12 3v6l3 3" />
        <path d="M21 3v6h-6" />
      </svg>
    ),
  },
  {
    title: '多轮对话精准跳转',
    description: '与 AI 进行多轮代码对话，回答中引用的代码路径会自动转为可点击链接，一键跳转到对应文件行号。',
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="9 18 15 12 9 6" />
      </svg>
    ),
  },
  {
    title: '选中代码提问',
    description: '在代码编辑器中选中任意代码片段，浮动按钮即刻出现，一键向 AI 追问代码实现细节。',
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <line x1="8" y1="21" x2="16" y2="21" />
        <line x1="12" y1="17" x2="12" y2="21" />
      </svg>
    ),
  },
  {
    title: '完全本地运行',
    description: '纯前端架构，所有数据存储在浏览器本地 IndexedDB 中，代码内容通过 GitHub API 获取，无需后端服务。',
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
  },
];

export default function FeaturesSection() {
  return (
    <section className="py-16 px-6 bg-gray-50">
      <div className="max-w-5xl mx-auto">
        <h2 className="text-2xl font-bold text-center text-gray-900 mb-12">
          核心特性
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <div
              key={index}
              className="group bg-white rounded-xl p-6 shadow-sm border border-gray-100 transition-all duration-300 hover:-translate-y-1 hover:shadow-md hover:border-blue-200 cursor-default"
            >
              <div className="text-blue-500 mb-4 transition-colors duration-300 group-hover:text-blue-600">
                {feature.icon}
              </div>
              <h3 className="text-base font-semibold text-gray-900 mb-2">
                {feature.title}
              </h3>
              <p className="text-sm text-gray-500 leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
