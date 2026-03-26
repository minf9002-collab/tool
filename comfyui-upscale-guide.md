# ComfyUI 图片放大工作流 - 本地部署指南

## 🖥️ 你的配置
- **显卡**: NVIDIA RTX 3050 (8GB)
- **状态**: ✅ 完全支持图片放大工作流

---

## 🚀 快速部署（3步完成）

### Step 1: 安装 ComfyUI

**推荐方式：官方便携版（最简单）**

```powershell
# 1. 下载 ComfyUI_windows_portable
# https://github.com/comfyanonymous/ComfyUI/releases

# 2. 解压到 D:\ComfyUI（避免中文路径）

# 3. 双击运行 run_nvidia_gpu.bat
```

**或使用整合包（适合新手）**：
- 秋叶整合包：https://www.bilibili.com/read/cv27103185/

---

### Step 2: 下载放大模型

**推荐模型（选1-2个即可）**：

| 模型名称 | 大小 | 特点 | 下载链接 |
|---------|------|------|---------|
| **4x-UltraSharp** | 64MB | 通用型，效果稳定 | [下载](https://huggingface.co/lokCX/4x-Ultrasharp) |
| **4x_NMKD-Siax_200k** | 64MB | 细节增强 | [下载](https://huggingface.co/gemasai/4x_NMKD-Siax_200k) |
| **RealESRGAN_x4plus** | 64MB | 真实照片 | [下载](https://huggingface.co/ai-forever/RealESRGAN_x4plus) |
| **4x-AnimeSharp** | 64MB | 动漫图片 | [下载](https://huggingface.co/lokCX/4x-AnimeSharp) |

**下载后放到**：
```
D:\ComfyUI\models\upscale_models\
```

> 如果没有 `upscale_models` 文件夹，手动创建即可。

---

### Step 3: 导入工作流

1. 启动 ComfyUI（双击 `run_nvidia_gpu.bat`）
2. 浏览器打开 http://127.0.0.1:8188
3. 点击右侧 **Load** 按钮
4. 选择 `comfyui-upscale-workflow.json`

---

## 📁 目录结构

```
D:\ComfyUI\
├── models\
│   ├── upscale_models\     ← 放大模型放这里
│   │   ├── 4x-UltraSharp.pth
│   │   └── RealESRGAN_x4plus.pth
│   ├── checkpoints\        ← SD主模型（可选）
│   └── vae\                ← VAE模型（可选）
├── input\                  ← 输入图片
├── output\                 ← 输出图片
│   └── upscaled\           ← 放大后的图片
├── run_nvidia_gpu.bat      ← 启动文件
└── comfyui-upscale-workflow.json
```

---

## 🎯 使用方法

### 方式1：模型放大（推荐，质量最好）

```
Load Image → Upscale Model Loader → Image Upscale With Model → Save Image
```

**优点**：使用AI模型智能放大，细节更清晰
**缺点**：速度较慢（RTX 3050 约10-30秒/张）

### 方式2：直接缩放（快速预览）

```
Load Image → Image Scale → Save Image
```

**优点**：速度快
**缺点**：质量一般

---

## ⚙️ 工作流节点说明

| 节点 | 功能 | 参数说明 |
|------|------|---------|
| LoadImage | 加载图片 | 支持PNG/JPG/WebP |
| UpscaleModelLoader | 加载放大模型 | 选择下载的模型 |
| ImageUpscaleWithModel | AI放大 | 自动4x放大 |
| ImageScale | 直接缩放 | 可自定义尺寸 |
| SaveImage | 保存图片 | 输出到output文件夹 |

---

## 🔧 常见问题

### Q: 显存不足 (CUDA out of memory)
```bash
# 降低显存占用
python main.py --lowvram
```

### Q: 模型下载太慢
```powershell
# 使用镜像站
set HF_ENDPOINT=https://hf-mirror.com
```

### Q: 找不到模型
确保模型文件放在 `models\upscale_models\` 目录下，且文件名正确（`.pth` 后缀）

### Q: 如何处理大图
RTX 3050 8GB 可以处理：
- 输入：最大约 2048x2048
- 输出：最大约 8192x8192（4x放大）

---

## 📊 性能参考（RTX 3050 8GB）

| 输入尺寸 | 放大倍数 | 输出尺寸 | 耗时 |
|---------|---------|---------|------|
| 512x512 | 4x | 2048x2048 | ~5秒 |
| 1024x1024 | 4x | 4096x4096 | ~15秒 |
| 2048x2048 | 4x | 8192x8192 | ~45秒 |

---

## 🚀 下一步：安装 ComfyUI Manager（可选）

方便后续安装其他插件和模型：

```bash
cd D:\ComfyUI\custom_nodes
git clone https://github.com/ltdrdata/ComfyUI-Manager.git
```

重启 ComfyUI 后，右侧会出现 Manager 按钮。

---

## ✅ 完成清单

- [ ] 下载安装 ComfyUI
- [ ] 下载放大模型到 `models\upscale_models\`
- [ ] 导入 `comfyui-upscale-workflow.json`
- [ ] 测试放大效果
