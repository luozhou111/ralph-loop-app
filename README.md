# Ralph Loop - Multi-Agent Frontend Workflow

一个基于 Ralph Loop 技术的多 Agent 前端开发工作流，通过生成-评估-选择的迭代过程来提高 AI 输出质量。

## 核心概念

**Ralph Loop** 是一种迭代改进技术：
1. **生成 (Generate)**: 创建多个候选解决方案
2. **评估 (Evaluate)**: 对每个候选方案进行评分
3. **选择 (Select)**: 选择最佳方案
4. **迭代 (Iterate)**: 如需改进，重复上述过程

## 架构设计

```
┌─────────────────────────────────────────────────────┐
│                   Frontend UI                       │
│  (Task Input → Progress Display → Result Visualize) │
└──────────────────────┬──────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────┐
│              Orchestrator Agent                     │
│         (协调、分解、合并任务)                        │
└────────┬──────────────────────┬─────────────────────┘
         │                      │
         ▼                      ▼
┌──────────────────┐   ┌──────────────────┐
│ Generator Agent  │   │  Evaluator Agent │
│ (生成 N 个候选)   │   │  (评分和排名)     │
└──────────────────┘   └──────────────────┘
         │                      │
         └──────────┬───────────┘
                    ▼
         ┌──────────────────┐
         │  Selector Agent  │
         │  (选择最佳方案)   │
         └──────────────────┘
```

## 项目结构

```
ralph-loop/
├── src/
│   ├── core/
│   │   ├── types.ts        # 类型定义
│   │   └── loop.ts         # Ralph Loop 核心逻辑
│   ├── agents/
│   │   ├── orchestrator.ts # 协调器 Agent
│   │   ├── generator.ts    # 生成器 Agent
│   │   ├── evaluator.ts    # 评估器 Agent
│   │   └── selector.ts     # 选择器 Agent
│   ├── ui/
│   │   ├── App.tsx         # 主应用组件
│   │   ├── TaskInput.tsx   # 任务输入
│   │   ├── ProgressView.tsx # 进度显示
│   │   ├── ResultView.tsx  # 结果展示
│   │   └── types.ts        # UI 类型
│   └── index.tsx           # 入口文件
├── ralph-loop-workflow.md   # 工作流设计文档
├── package.json
├── tsconfig.json
├── vite.config.ts
└── index.html
```

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build
```

## 配置选项

| 配置项 | 说明 | 默认值 |
|--------|------|--------|
| numCandidates | 每轮生成的候选数量 | 3 |
| maxIterations | 最大迭代次数 | 3 |
| targetScore | 目标分数 (0-100) | 90 |
| temperature | 生成多样性参数 | 0.8 |

## 使用示例

1. 在任务输入框中描述你想要完成的任务
2. 可选：添加上下文信息和高级配置
3. 点击 "Start Ralph Loop"
4. 观察迭代过程
5. 查看最终结果和历史记录

## 扩展 LLM 集成

当前 `callLLM` 方法是模拟的。要集成真实的 LLM：

```typescript
// 在 src/core/loop.ts 或各 Agent 中替换 callLLM
private async callLLM(prompt: string, options: { temperature: number }): Promise<string> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': YOUR_API_KEY,
    },
    body: JSON.stringify({
      model: 'claude-3-sonnet-20240229',
      max_tokens: 1024,
      temperature: options.temperature,
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  const data = await response.json();
  return data.content[0].text;
}
```

## License

MIT
