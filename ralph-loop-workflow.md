# Ralph Loop 前端开发 Workflow

## 概述

Ralph Loop 是一种迭代改进技术，通过让 AI 生成多个候选方案，然后评估并选择最佳方案，最终产生高质量输出。

## 架构设计

```
┌─────────────────────────────────────────────────────────┐
│                     Frontend UI                          │
│  (Task Input, Progress Display, Result Visualization)   │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│                 Orchestrator Agent                       │
│  (Task Decomposition, Agent Coordination, Result Merge) │
└────────┬──────────────────────┬─────────────────────────┘
         │                      │
         ▼                      ▼
┌──────────────────┐   ┌──────────────────┐
│ Generator Agent  │   │  Evaluator Agent │
│ (Create N candi- │   │  (Score and rank │
│  date solutions) │   │   candidates)    │
└──────────────────┘   └──────────────────┘
         │                      │
         └──────────┬───────────┘
                    ▼
         ┌──────────────────┐
         │  Selector Agent  │
         │  (Pick best,     │
         │   iterate if needed)
         └──────────────────┘
```

## 核心 Workflow 步骤

1. **任务初始化**: 用户输入任务描述
2. **候选生成**: Generator Agent 创建 N 个不同的解决方案
3. **方案评估**: Evaluator Agent 对每个候选方案进行评分
4. **方案选择**: Selector Agent 选择最佳方案
5. **迭代优化**: 如需改进，返回步骤 2 进行下一轮迭代
6. **结果展示**: 展示最终结果

## 实现代码结构

```
ralph-loop/
├── src/
│   ├── agents/
│   │   ├── orchestrator.ts    # 协调器 Agent
│   │   ├── generator.ts       # 生成器 Agent
│   │   ├── evaluator.ts       # 评估器 Agent
│   │   └── selector.ts        # 选择器 Agent
│   ├── core/
│   │   ├── loop.ts            # Ralph Loop 核心逻辑
│   │   └── types.ts           # 类型定义
│   ├── ui/
│   │   ├── App.tsx            # 主应用组件
│   │   ├── TaskInput.tsx      # 任务输入组件
│   │   ├── ProgressView.tsx   # 进度显示组件
│   │   └── ResultView.tsx     # 结果展示组件
│   └── index.tsx
└── package.json
```
