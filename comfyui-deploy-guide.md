# ComfyUI 本地部署指南

## 📋 系统要求

| 项目 | 最低配置 | 推荐配置 |
|------|---------|---------|
| GPU | GTX 1060 6GB | RTX 3060 12GB+ |
| 内存 | 16GB | 32GB+ |
| 硬盘 | 20GB SSD | 50GB+ SSD |
| Python | 3.9+ | 3.10 |

## 🚀 方式一：一键安装包（推荐新手）

### 1. 下载整合包

```
选择一个下载：

◆ B站UP主秋叶整合包（最简单）
  链接：https://www.bilibili.com/read/cv27103185/

◆ ComfyUI_windows_portable（官方便携版）
  链接：https://github.com/comfyanonymous/ComfyUI/releases
```

### 2. 解压运行

```
1. 解压到非中文路径（如 D:\ComfyUI）

2. 双击运行 run_nvidia_gpu.bat（N卡）
   或 run_cpu.bat（无显卡）

3. 浏览器打开 http://127.0.0.1:8188
```

---

## 🔧 方式二：手动安装（推荐进阶）

### Step 1: 安装 Python

```powershell
# 下载 Python 3.10
# https://www.python.org/ftp/python/3.10.11/python-3.10.11-amd64.exe

# 安装时勾选 "Add Python to PATH"
```

### Step 2: 克隆 ComfyUI

```bash
# 进入你想安装的目录
cd D:\

# 克隆仓库
git clone https://github.com/comfyanonymous/ComfyUI.git

# 进入目录
cd ComfyUI
```

### Step 3: 创建虚拟环境

```bash
# 创建虚拟环境
python -m venv venv

# 激活虚拟环境
.\venv\Scripts\activate

# 升级pip
python -m pip install --upgrade pip
```

### Step 4: 安装依赖

```bash
# 安装PyTorch（N卡）
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu121

# 安装ComfyUI依赖
pip install -r requirements.txt
```

### Step 5: 下载模型

```bash
# 创建模型目录
mkdir models\checkpoints
mkdir models\vae
mkdir models\loras

# 下载SD模型到 models\checkpoints
# 推荐模型：
# - SD1.5: https://huggingface.co/runwayml/stable-diffusion-v1-5
# - SDXL: https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0
# - Flux: https://huggingface.co/black-forest-labs/FLUX.1-schnell
```

### Step 6: 启动

```bash
# 启动ComfyUI
python main.py

# 或指定显卡
python main.py --cuda-device 0
```

---

## 🧩 安装常用插件

### 方式1：ComfyUI Manager（强烈推荐）

```bash
# 进入 ComfyUI 目录
cd D:\ComfyUI\custom_nodes

# 克隆 ComfyUI Manager
git clone https://github.com/ltdrdata/ComfyUI-Manager.git

# 重启 ComfyUI
# 访问 http://127.0.0.1:8188
# 点击右侧 "Manager" 按钮即可安装插件
```

### 方式2：手动安装插件

```bash
cd D:\ComfyUI\custom_nodes

# 常用插件
git clone https://github.com/cubiq/ComfyUI_IPAdapter_plus.git
git clone https://github.com/Kosinkadink/ComfyUI-AnimateDiff-Evolved.git
git clone https://github.com/pythongosssss/ComfyUI-Custom-Scripts.git
git clone https://github.com/ltdrdata/ComfyUI-Impact-Pack.git
```

---

## 📁 目录结构

```
D:\ComfyUI\
├── models/
│   ├── checkpoints/     # 主模型 (SD1.5/SDXL/Flux)
│   ├── vae/             # VAE模型
│   ├── loras/           # LoRA模型
│   ├── controlnet/      # ControlNet模型
│   ├── embeddings/      # Textual Inversion
│   └── upscale_models/  # 放大模型
├── custom_nodes/        # 插件目录
├── output/              # 生成图片输出
├── input/               # 输入图片
└── web/                 # Web界面
```

---

## 🌐 安装 ComfyUI Desktop（最新官方桌面版）

```
官方桌面客户端（2024年新出，推荐）：

下载地址：https://www.comfy.org/

特点：
✅ 一键安装
✅ 自动管理模型
✅ 内置模型下载器
✅ 云端同步工作流
```

---

## ⚡ 常见问题

### Q: CUDA out of memory
```bash
# 降低显存占用
python main.py --lowvram

# 或使用 --normalvram
python main.py --normalvram
```

### Q: 模型下载太慢
```bash
# 使用镜像站
set HF_ENDPOINT=https://hf-mirror.com

# 或手动下载后放入 models/checkpoints
```

### Q: 端口被占用
```bash
# 更改端口
python main.py --port 8189
```

### Q: 如何查看显卡信息
```bash
nvidia-smi
```

---

## 🎨 快速测试工作流

启动后，浏览器访问 http://127.0.0.1:8188

1. 点击右侧 **Load Default** 加载默认工作流
2. 选择模型
3. 点击 **Queue Prompt** 生成图片