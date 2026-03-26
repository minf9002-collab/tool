# n8n 短视频拆解工作流 - 部署指南

## 📋 工作流概述

这个 n8n 工作流实现了短视频拆解分析的完整流程：

```
Webhook上传 → 视频下载 → 视频分析 → AI深度分析 → 报告生成 → 跨品类改编 → 输出
```

## 🚀 快速开始

### 1. 安装 n8n

```bash
# 使用 npm 安装
npm install n8n -g

# 或使用 Docker
docker run -it --rm \
  --name n8n \
  -p 5678:5678 \
  -v ~/.n8n:/home/node/.n8n \
  n8nio/n8n
```

### 2. 导入工作流

1. 启动 n8n: `n8n start`
2. 打开浏览器访问: http://localhost:5678
3. 点击右上角菜单 → Import from File
4. 选择 `n8n-workflow.json` 文件

### 3. 配置凭证

需要配置以下凭证：

| 凭证类型 | 用途 | 获取方式 |
|---------|------|---------|
| OpenAI API | AI分析/改编 | https://platform.openai.com/api-keys |
| Notion API | 导出报告 | https://www.notion.so/my-integrations |
| SMTP | 邮件发送 | 你的邮箱SMTP配置 |

### 4. 激活工作流

点击右上角的 **Active** 开关激活工作流

## 📡 API 使用

### 发送分析请求

```bash
curl -X POST http://localhost:5678/webhook/video-analyze \
  -H "Content-Type: application/json" \
  -d '{
    "video_url": "https://example.com/video.mp4",
    "target_category": "护肤品"
  }'
```

### 响应格式

```json
{
  "success": true,
  "data": {
    "storyboard": "# 分镜脚本...",
    "prompt": "# AI创作Prompt...",
    "ai_report": "深度分析报告...",
    "adaptation": "跨品类改编脚本..."
  }
}
```

## 🔧 工作流节点说明

### 核心节点

| 节点名称 | 功能 | 输入 | 输出 |
|---------|------|------|------|
| 视频上传入口 | Webhook接收请求 | video_url | 触发工作流 |
| 下载视频 | 获取视频文件 | URL | 视频buffer |
| 视频分析 | 提取镜头信息 | 视频数据 | 镜头数组 |
| AI深度分析 | GPT-4分析内容 | 镜头数据 | 分析报告 |
| 生成报告 | 生成脚本/Prompt | 分析结果 | 格式化报告 |
| 跨品类改编 | 改编为其他品类 | 脚本+目标品类 | 改编脚本 |

### 可选输出节点

- **导出到Notion**: 将分镜脚本保存到Notion数据库
- **邮件发送**: 通过邮件发送分析报告

## 🎯 扩展建议

### 1. 添加视频处理服务

当前工作流使用模拟数据，实际使用需要集成真实的视频分析服务：

```javascript
// 可选方案：
// - 阿里云视频AI: https://ai.aliyun.com/viapi
// - 腾讯云视频分析: https://cloud.tencent.com/product/vca
// - 自建FFmpeg服务
```

### 2. 添加飞书通知

```json
{
  "parameters": {
    "url": "https://open.feishu.cn/open-apis/bot/v2/hook/YOUR_WEBHOOK",
    "method": "POST",
    "body": {
      "msg_type": "text",
      "content": {
        "text": "视频分析完成！\n{{ $json.storyboard }}"
      }
    }
  }
}
```

### 3. 添加数据库存储

使用 PostgreSQL/MySQL 节点保存分析历史：

```sql
INSERT INTO video_analysis (video_url, storyboard, created_at)
VALUES ('{{ $json.video_url }}', '{{ $json.storyboard }}', NOW());
```

## 📊 工作流监控

### 添加错误处理

在每个关键节点后添加 Error Trigger 节点：

```json
{
  "parameters": {
    "triggerOn": "specificError",
    "errorCodes": ["*"]
  },
  "name": "错误捕获",
  "type": "n8n-nodes-base.errorTrigger"
}
```

### 添加执行日志

使用 Code 节点记录执行状态：

```javascript
console.log(`[${new Date().toISOString()}] 分析完成: ${$json.video_url}`);
```

## 🔐 安全建议

1. **Webhook 鉴权**: 添加 Header 验证
2. **API Key 加密**: 使用 n8n 的凭证管理
3. **请求限流**: 添加 Rate Limit 节点

## 📞 常见问题

**Q: 视频分析返回空结果？**
A: 检查视频URL是否可访问，确保视频格式为 MP4/WebM

**Q: OpenAI 调用失败？**
A: 检查 API Key 是否有效，账户余额是否充足

**Q: 如何处理大文件？**
A: 建议使用对象存储(如OSS/S3)，传递URL而非文件本身
