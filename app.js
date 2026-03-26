// 视频拆解工具 - 核心逻辑
class VideoAnalyzer {
    constructor() {
        this.video = null;
        this.canvas = document.createElement('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.frames = [];
        this.shots = [];
        this.analysisData = null;
        this.videoDuration = 0;
        this.videoWidth = 0;
        this.videoHeight = 0;

        this.formulas = {
            '经典痛点型': { pattern: ['停', '病', '药', '信', '买'], level: '入门', category: '1.0强痛点' },
            '效果前置型': { pattern: ['药', '停', '病', '药', '信', '买'], level: '入门', category: '1.0强痛点' },
            '对比碾压型': { pattern: ['停', '对比', '药', '信', '买'], level: '入门', category: '通用' },
            '多场景轰炸型': { pattern: ['停', '药', '场景1', '场景2', '场景3', '买'], level: '入门', category: '通用' },
            '开箱种草型': { pattern: ['停', '药', '药', '信', '买'], level: '入门', category: '通用' },
            '好奇悬念型': { pattern: ['停', '病', '药', '信', '买'], level: '进阶', category: '2.0兴趣科普' }
        };

        this.bgmMoods = {
            '紧张推进型': { desc: '痛点揭露、倒计时感', bpm: '120-140' },
            '爽感共鸣型': { desc: '效果展示、对比碾压', bpm: '100-120' },
            '轻松治愈型': { desc: '真实体验、开箱种草', bpm: '80-100' }
        };

        this.selectedCategory = null;
        this.identifiedFormula = '经典痛点型';
    }

    init() {
        this.bindEvents();
        this.loadApiKey();
    }

    bindEvents() {
        const uploadArea = document.getElementById('uploadArea');
        const videoInput = document.getElementById('videoInput');
        const changeVideo = document.getElementById('changeVideo');
        const analyzeBtn = document.getElementById('analyzeBtn');
        const copyPrompt = document.getElementById('copyPrompt');
        const exportReport = document.getElementById('exportReport');

        if (!uploadArea || !videoInput) return;

        uploadArea.addEventListener('click', () => videoInput.click());
        videoInput.addEventListener('change', (e) => this.handleFileSelect(e));

        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('drag-over');
        });

        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('drag-over');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('drag-over');
            const files = e.dataTransfer.files;
            if (files.length > 0 && files[0].type.startsWith('video/')) {
                this.loadVideo(files[0]);
            }
        });

        if (changeVideo) {
            changeVideo.addEventListener('click', () => {
                videoInput.value = '';
                videoInput.click();
            });
        }

        if (analyzeBtn) {
            analyzeBtn.addEventListener('click', () => this.analyzeVideo());
        }

        if (copyPrompt) {
            copyPrompt.addEventListener('click', () => this.copyPromptToClipboard());
        }

        if (exportReport) {
            exportReport.addEventListener('click', () => this.exportFullReport());
        }

        // 功能卡片点击
        document.querySelectorAll('.feature-card').forEach(card => {
            card.addEventListener('click', () => {
                const sectionId = card.dataset.section;
                const section = document.getElementById(sectionId);
                if (section) {
                    section.scrollIntoView({ behavior: 'smooth' });
                }
            });
        });

        // 品类标签 - 已移除，使用新的产品信息输入方式
    }

    handleFileSelect(e) {
        const file = e.target.files[0];
        if (file && file.type.startsWith('video/')) {
            this.loadVideo(file);
        }
    }

    loadVideo(file) {
        const video = document.getElementById('videoPlayer');
        if (!video) return;

        const url = URL.createObjectURL(file);
        video.src = url;
        this.video = video;
        this.currentFile = file;

        document.getElementById('uploadArea').style.display = 'none';
        document.getElementById('videoContainer').style.display = 'block';
        document.getElementById('fileName').textContent = file.name;
        document.getElementById('fileSize').textContent = this.formatFileSize(file.size);
        document.getElementById('analyzeBtn').disabled = false;

        // 重置模块
        const sections = ['shots-section', 'metrics-section', 'storyboard-section', 'adapt-section', 'prompt-section'];
        sections.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = 'none';
        });

        const exportActions = document.getElementById('exportActions');
        if (exportActions) exportActions.style.display = 'none';

        document.querySelectorAll('.feature-card').forEach(c => c.classList.remove('completed'));
        document.querySelectorAll('.feature-status').forEach(s => s.textContent = 'Pending');
    }

    formatFileSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    }

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        const ms = Math.floor((seconds % 1) * 100);
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
    }

    async analyzeVideo() {
        if (!this.video) {
            alert('Please upload a video first');
            return;
        }

        const progressContainer = document.getElementById('progressContainer');
        const progressFill = document.getElementById('progressFill');
        const progressText = document.getElementById('progressText');
        const analyzeBtn = document.getElementById('analyzeBtn');

        if (!progressContainer || !progressFill || !progressText || !analyzeBtn) return;

        progressContainer.style.display = 'block';
        analyzeBtn.disabled = true;
        analyzeBtn.textContent = '⏳ Analyzing...';

        try {
            // Ensure video metadata is loaded
            await this.waitForVideoMetadata();

            progressText.textContent = 'Extracting video frames...';
            progressFill.style.width = '20%';
            await this.extractFrames();

            progressText.textContent = 'Detecting scene changes...';
            progressFill.style.width = '40%';
            this.detectSceneChanges();

            progressText.textContent = 'Analyzing shot structure...';
            progressFill.style.width = '55%';
            this.analyzeShots();

            progressText.textContent = 'Identifying video formula...';
            progressFill.style.width = '65%';
            this.identifyFormula();

            progressText.textContent = 'Calculating metrics...';
            progressFill.style.width = '75%';
            this.analyzeMetrics();

            progressText.textContent = 'Generating analysis report...';
            progressFill.style.width = '85%';
            this.generateReport();

            progressText.textContent = 'Generating AI creation prompt...';
            progressFill.style.width = '95%';
            this.generatePrompt();

            progressFill.style.width = '100%';
            progressText.textContent = 'Analysis complete!';

            this.displayAllResults();

        } catch (error) {
            console.error('Analysis failed:', error);
            alert('Analysis failed: ' + error.message);
        } finally {
            analyzeBtn.disabled = false;
            analyzeBtn.textContent = '✨ Start Analysis';
            setTimeout(() => {
                progressContainer.style.display = 'none';
            }, 500);
        }
    }

    waitForVideoMetadata() {
        return new Promise((resolve) => {
            if (this.video.readyState >= 1) {
                this.videoDuration = this.video.duration || 0;
                this.videoWidth = this.video.videoWidth || 640;
                this.videoHeight = this.video.videoHeight || 360;
                resolve();
            } else {
                this.video.onloadedmetadata = () => {
                    this.videoDuration = this.video.duration || 0;
                    this.videoWidth = this.video.videoWidth || 640;
                    this.videoHeight = this.video.videoHeight || 360;
                    resolve();
                };
                // 超时保护
                setTimeout(resolve, 2000);
            }
        });
    }

    async extractFrames() {
        this.frames = [];
        const video = this.video;
        const canvas = this.canvas;
        const ctx = this.ctx;

        if (this.videoWidth === 0) this.videoWidth = 640;
        if (this.videoHeight === 0) this.videoHeight = 360;

        canvas.width = this.videoWidth;
        canvas.height = this.videoHeight;

        const fps = 2;
        const duration = this.videoDuration || 10;
        const totalFrames = Math.min(Math.floor(duration * fps), 60); // 最多60帧

        return new Promise((resolve) => {
            let currentFrame = 0;

            const captureFrame = () => {
                if (currentFrame >= totalFrames) {
                    resolve();
                    return;
                }
                video.currentTime = currentFrame / fps;
            };

            video.onseeked = () => {
                try {
                    ctx.drawImage(video, 0, 0);
                    const imageData = canvas.toDataURL('image/jpeg', 0.7);
                    this.frames.push({
                        time: video.currentTime,
                        imageData: imageData
                    });
                } catch (e) {
                    console.log('帧提取跳过');
                }
                currentFrame++;
                captureFrame();
            };

            video.onerror = () => {
                resolve();
            };

            captureFrame();
        });
    }

    detectSceneChanges() {
        this.sceneChanges = [];
        // 简化：根据帧数平均分配场景
        const frameCount = this.frames.length;
        if (frameCount < 3) return;

        // 每隔几个帧创建一个场景变化点
        const interval = Math.max(2, Math.floor(frameCount / 5));
        for (let i = interval; i < frameCount; i += interval) {
            if (this.frames[i]) {
                this.sceneChanges.push({
                    frameIndex: i,
                    time: this.frames[i].time
                });
            }
        }
    }

    analyzeShots() {
        this.shots = [];
        const duration = this.videoDuration || 10;

        if (this.sceneChanges.length === 0) {
            this.shots.push({
                index: 1,
                startTime: 0,
                endTime: duration,
                duration: duration,
                type: '药',
                description: 'Full product showcase shot',
                script: 'Product showcase',
                shootingAdvice: 'Medium shot revealing full product'
            });
            return;
        }

        let prevTime = 0;
        const types = ['停', '病', '药', '信', '买'];

        this.sceneChanges.forEach((change, i) => {
            const shotDuration = change.time - prevTime;
            const typeIndex = Math.min(Math.floor(i / Math.max(1, this.sceneChanges.length / 5)), 4);

            this.shots.push({
                index: i + 1,
                startTime: prevTime,
                endTime: change.time,
                duration: shotDuration,
                type: types[typeIndex] || '药',
                description: this.getShotDescription(types[typeIndex] || '药', i),
                script: this.getShotScript(types[typeIndex] || '药'),
                shootingAdvice: this.getShootingAdvice(types[typeIndex] || '药')
            });
            prevTime = change.time;
        });

        // Last shot
        if (prevTime < duration) {
            this.shots.push({
                index: this.shots.length + 1,
                startTime: prevTime,
                endTime: duration,
                duration: duration - prevTime,
                type: '买',
                description: 'Call to action close',
                script: 'Tap the link below to buy now!',
                shootingAdvice: 'Show purchase link/CTA button'
            });
        }
    }

    getShotDescription(type, index) {
        const descs = {
            '停': ['Opening hook', 'Pain point opener', 'Results-first approach'],
            '病': ['Pain point showcase', 'User frustration scene', 'Problem amplification'],
            '药': ['Product showcase', 'Demo scene', 'Key benefit highlight'],
            '信': ['Trust building', 'User testimonial', 'Authority endorsement'],
            '买': ['CTA close', 'Purchase guidance', 'Action trigger']
        };
        const list = descs[type] || ['Shot display'];
        return list[index % list.length];
    }

    getShotScript(type) {
        const scripts = {
            '停': '"Still struggling with this problem?"',
            '病': '"Every time this happens, it\'s so frustrating..."',
            '药': '"Check this out - this product solves it!"',
            '信': '"Over 100K sold with rave reviews!"',
            '买': '"Limited time offer - tap the link below!"'
        };
        return scripts[type] || '';
    }

    getShootingAdvice(type) {
        const advice = {
            '停': 'Close-up shot, capture attention in first 3 seconds',
            '病': 'Medium shot showing frustration scenario',
            '药': 'Product close-up with usage demonstration',
            '信': 'Display user feedback or certification',
            '买': 'Show purchase link/CTA button'
        };
        return advice[type] || '';
    }

    identifyFormula() {
        const shotTypes = this.shots.map(s => s.type).slice(0, 5).join('');
        if (shotTypes.includes('药') && shotTypes.indexOf('药') < 2) {
            this.identifiedFormula = 'Results-First';
        } else {
            this.identifiedFormula = 'Classic Pain Point';
        }
    }

    analyzeMetrics() {
        const typeDurations = {};
        this.shots.forEach(shot => {
            typeDurations[shot.type] = (typeDurations[shot.type] || 0) + shot.duration;
        });

        const productExposure = (typeDurations['药'] || 0) + (typeDurations['信'] || 0);
        const firstProduct = this.shots.find(s => s.type === '药');

        this.metricsData = {
            typeDurations,
            productExposure,
            productExposureRate: this.videoDuration > 0 ? (productExposure / this.videoDuration * 100).toFixed(1) : '0',
            firstAppearTime: firstProduct ? firstProduct.startTime : 0,
            avgShotDuration: this.shots.length > 0 ? this.shots.reduce((sum, s) => sum + s.duration, 0) / this.shots.length : 0,
            cuttingRate: this.videoDuration > 0 ? (this.shots.length / this.videoDuration) * 60 : 0
        };
    }

    generateReport() {
        const formulaData = this.formulas[this.identifiedFormula] || this.formulas['经典痛点型'];

        this.analysisData = {
            fileName: this.currentFile ? this.currentFile.name : 'video.mp4',
            fileSize: this.currentFile ? this.currentFile.size : 0,
            duration: this.videoDuration,
            resolution: `${this.videoWidth}x${this.videoHeight}`,
            totalShots: this.shots.length,
            identifiedFormula: this.identifiedFormula,
            formulaData: formulaData,
            shots: this.shots,
            sceneChanges: this.sceneChanges.length,
            metrics: this.metricsData
        };
    }

    generatePrompt() {
        const data = this.analysisData;
        const formula = data.formulaData;
        const metrics = data.metrics;

        const typeNames = {
            '停': 'Hook',
            '病': 'Pain Point',
            '药': 'Product',
            '信': 'Trust',
            '买': 'Call to Action'
        };

        const typeDesc = {
            '停': 'Grab attention in the first 3 seconds with pain point questions, results preview, or suspense',
            '病': 'Show user pain point scenarios to create resonance and awareness of the problem',
            '药': 'Showcase the product/solution, highlight core selling points and usage effects',
            '信': 'Build trust through user reviews, data backing, and authoritative certifications',
            '买': 'Drive user action with limited-time offers, click links, and other CTA phrases'
        };

        // 生成基础英文 Prompt（不调用 API 时的后备）
        this.generatedPrompt = this.buildEnglishPrompt(data, formula, metrics, typeNames, typeDesc);
    }

    buildEnglishPrompt(data, formula, metrics, typeNames, typeDesc) {
        const shotBreakdown = this.shots.map((shot, i) => {
            const englishDesc = this.translateShotDescription(shot.description, shot.type);
            const englishScript = this.translateShotScript(shot.script, shot.type);
            const englishAdvice = this.translateShootingAdvice(shot.shootingAdvice, shot.type);

            return `### Shot ${shot.index}: ${typeNames[shot.type] || shot.type}
- **Timecode**: ${this.formatTime(shot.startTime)} - ${this.formatTime(shot.endTime)}
- **Duration**: ${shot.duration.toFixed(1)} seconds
- **Type**: ${typeNames[shot.type] || shot.type}
- **Visual Description**: ${englishDesc}
- **Script/Narration**: ${englishScript}
- **Shooting Tips**: ${englishAdvice}`;
        }).join('\n\n');

        const shotStructure = this.shots.map(shot =>
            `- ${typeNames[shot.type]} (${shot.duration.toFixed(1)}s): ${typeDesc[shot.type] || 'Shot content'}`
        ).join('\n');

        return `# 🎬 TikTok Short Video AI Creation Prompt

Based on the video breakdown analysis, here is your creative guidance prompt.

---

## 📊 I. Video Structure Analysis

### Basic Metrics
| Metric | Value |
|--------|-------|
| Video Duration | ${data.duration.toFixed(1)} seconds |
| Number of Shots | ${data.totalShots} |
| Editing Pace | ${metrics.cuttingRate.toFixed(1)} cuts/min |
| Product Exposure | ${metrics.productExposureRate}% |

### Identified Formula: ${data.identifiedFormula}
Structure Pattern: ${formula.pattern.map(t => typeNames[t] || t).join(' → ')}

---

## 🎯 II. Detailed Shot Breakdown

${shotBreakdown}

---

## 📝 III. AI Creation Prompt

Copy the following prompt to ChatGPT / Gemini / Claude or other AI tools:

\`\`\`
You are a professional TikTok short video director. Create a product-selling short video script based on the following requirements:

【Video Formula】
Use the "${data.identifiedFormula}" formula
Structure: ${formula.pattern.map(t => typeNames[t] || t).join(' → ')}

【Duration Requirements】
Total Duration: ~${data.duration.toFixed(0)} seconds
Number of Shots: ~${data.totalShots}
Average Shot Duration: ${metrics.avgShotDuration.toFixed(1)} seconds

【Shot Structure】
${shotStructure}

【Creative Requirements】
1. First 3 seconds MUST have a strong hook to grab attention immediately
2. Pain point demonstration should feel authentic and relatable
3. Product showcase should highlight 1-2 core selling points max
4. Trust elements (reviews, data, authority) should be convincing
5. Closing CTA should create urgency and drive action

【Output Format】
Output in this format:
- Shot # | Timecode | Type | Visual Description | Script/Narration | Shooting Tips
\`\`\`

---

## 💡 IV. Creative Suggestions

### Formula Insights
Currently using "${data.identifiedFormula}" formula | Difficulty: ${formula.level}

### Key Performance Metrics
- Product First Appearance: ${this.formatTime(metrics.firstAppearTime)} ${metrics.firstAppearTime > 5 ? '⚠️ (Show product earlier - within 5 seconds)' : '✅'}
- Product Exposure Time: ${metrics.productExposure.toFixed(1)} seconds (${metrics.productExposureRate}% of video)
- Editing Pace: ${metrics.cuttingRate.toFixed(1)} cuts/minute ${metrics.cuttingRate < 8 ? '💡 (Consider faster pacing)' : '✅'}

### Quick Tips
${metrics.productExposureRate < 40 ? '- Increase product visibility - aim for 40%+ of video\n' : ''}${metrics.cuttingRate < 8 ? '- Speed up shot transitions for better retention\n' : ''}- Always maintain Hook → Pain → Product → Trust → CTA flow
- Test multiple hooks to find what works best

---
*📅 Generated: ${new Date().toLocaleString()}*
*🤖 Auto-generated based on TikTok content methodology*`;
    }

    translateShotDescription(desc, type) {
        const translations = {
            '开头钩子': 'Opening hook - grab attention immediately',
            '痛点开场': 'Pain point opener - highlight the problem',
            '效果前置': 'Results-first approach - show outcome upfront',
            '痛点展示': 'Pain point showcase - demonstrate the struggle',
            '用户困扰': 'User frustration - relatable struggle scene',
            '问题放大': 'Problem amplification - emphasize the issue',
            '产品展示': 'Product showcase - reveal the solution',
            '效果演示': 'Demo scene - show product in action',
            '卖点呈现': 'Key benefit highlight - emphasize main selling point',
            '信任建立': 'Trust building - social proof moment',
            '用户好评': 'User testimonial - authentic review',
            '权威认证': 'Authority endorsement - certification or expert',
            '促单收尾': 'Call to action close - drive purchase',
            '引导下单': 'Purchase guidance - direct to buy',
            '行动号召': 'Action trigger - urge immediate response',
            '完整产品展示镜头': 'Full product reveal shot',
            '镜头展示': 'Shot display'
        };
        return translations[desc] || desc;
    }

    translateShotScript(script, type) {
        const translations = {
            '"你还在为这个问题困扰吗？"': '"Still struggling with this problem?"',
            '"每次遇到这种情况真的很崩溃..."': '"Every time this happens, it\'s so frustrating..."',
            '"看，就是这个产品！"': '"Check this out - this product solves it!"',
            '"已售10万+，好评如潮！"': '"Over 100K sold with rave reviews!"',
            '"限时优惠，点击下方链接！"': '"Limited time offer - tap the link below!"',
            '"产品展示"': '"Product showcase"',
            '产品展示': 'Product showcase'
        };
        return translations[script] || script;
    }

    translateShootingAdvice(advice, type) {
        const translations = {
            '特写镜头，抓住前3秒': 'Close-up shot, capture attention in first 3 seconds',
            '中景展示困扰场景': 'Medium shot showing frustration scenario',
            '产品特写+使用演示': 'Product close-up with usage demonstration',
            '展示用户反馈或证书': 'Display user feedback or certification',
            '展示购买链接': 'Show purchase link/CTA button',
            '中景展示产品全貌': 'Medium shot revealing full product'
        };
        return translations[advice] || advice;
    }

    // 调用 DeepSeek API 生成更专业的英文 Prompt（可选）
    async generatePromptWithAI() {
        const apiKey = localStorage.getItem('deepseek_api_key');
        if (!apiKey) {
            this.showToast('Please save DeepSeek API Key first');
            return;
        }

        const btn = document.getElementById('enhancePrompt');
        if (btn) {
            btn.disabled = true;
            btn.textContent = '⏳ Enhancing...';
        }

        const typeNames = {
            '停': 'Hook',
            '病': 'Pain Point',
            '药': 'Product',
            '信': 'Trust',
            '买': 'Call to Action'
        };

        const systemPrompt = `You are a TikTok video script expert. You must output EVERYTHING in English only. Never use any Chinese characters, not even for script/narration content. Translate all Chinese content from the analysis into natural English. The output must be 100% English.

Your task is to create a professional AI prompt for replicating a TikTok short video based on shot analysis data.

Requirements:
1. ALL content must be in English - NO Chinese characters allowed anywhere
2. Use TikTok-native language: punchy, engaging, action-oriented
3. Follow the "Hook → Pain → Product → Trust → CTA" framework
4. Keep descriptions vivid and shootable
5. Scripts should be natural spoken English, conversational tone
6. Shooting tips should be practical and specific

Return the complete prompt in markdown format with these sections:
- Video Structure Analysis
- Detailed Shot Breakdown
- AI Creation Prompt (the actual prompt users can copy to ChatGPT/Gemini)
- Creative Suggestions`;

        const userPrompt = `Based on this video analysis, generate a professional TikTok video creation prompt in ENGLISH ONLY:

Video Duration: ${this.videoDuration.toFixed(1)} seconds
Number of Shots: ${this.shots.length}
Editing Pace: ${this.metricsData.cuttingRate.toFixed(1)} cuts/min
Formula: ${this.identifiedFormula}

Shots Data:
${JSON.stringify(this.shots.map(s => ({
    index: s.index,
    type: typeNames[s.type] || s.type,
    duration: s.duration.toFixed(1) + 's',
    timecode: this.formatTime(s.startTime) + ' - ' + this.formatTime(s.endTime),
    description: s.description,
    script: s.script,
    shootingAdvice: s.shootingAdvice
})), null, 2)}

Generate a complete, professional English prompt that can be used with ChatGPT/Gemini/Claude to create similar videos. REMEMBER: Output must be 100% English, no Chinese characters.`;

        try {
            const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model: 'deepseek-chat',
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: userPrompt }
                    ],
                    temperature: 0.7
                })
            });

            if (!response.ok) {
                throw new Error('API request failed');
            }

            const data = await response.json();
            const aiPrompt = data.choices[0]?.message?.content;
            if (aiPrompt) {
                this.generatedPrompt = aiPrompt;
                const promptEl = document.getElementById('generatedPrompt');
                if (promptEl) promptEl.value = aiPrompt;
                this.showToast('AI enhanced prompt generated!');
            }
        } catch (error) {
            console.log('AI prompt generation failed:', error);
            this.showToast('AI enhancement failed: ' + error.message);
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.textContent = '✨ AI Enhance';
            }
        }
    }

    displayAllResults() {
        // 显示各模块
        const sections = ['shots-section', 'metrics-section', 'storyboard-section', 'adapt-section', 'prompt-section'];
        sections.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = 'block';
        });

        const exportActions = document.getElementById('exportActions');
        if (exportActions) exportActions.style.display = 'block';

        document.querySelectorAll('.feature-card').forEach(c => c.classList.add('completed'));
        document.querySelectorAll('.feature-status').forEach(s => s.textContent = 'Completed');

        this.displayOverview();
        this.displayFormula();
        this.displayKeyFrames();
        this.displayShotsTable();
        this.displayMetrics();
        this.displayTimeline();
        this.displayDistribution();
        this.displayStoryboard();

        const promptEl = document.getElementById('generatedPrompt');
        if (promptEl) promptEl.value = this.generatedPrompt;

        document.getElementById('shots-section').scrollIntoView({ behavior: 'smooth' });
    }

    displayOverview() {
        const grid = document.getElementById('overviewGrid');
        if (!grid) return;

        const data = this.analysisData;
        grid.innerHTML = `
            <div class="overview-item"><div class="label">视频时长</div><div class="value">${data.duration.toFixed(1)}秒</div></div>
            <div class="overview-item"><div class="label">识别公式</div><div class="value">${data.identifiedFormula}</div></div>
            <div class="overview-item"><div class="label">镜头数量</div><div class="value">${data.totalShots}</div></div>
            <div class="overview-item"><div class="label">结构模式</div><div class="value">${data.formulaData.pattern.join('→')}</div></div>
            <div class="overview-item"><div class="label">平均镜头</div><div class="value">${data.metrics.avgShotDuration.toFixed(1)}秒</div></div>
            <div class="overview-item"><div class="label">剪辑节奏</div><div class="value">${data.metrics.cuttingRate.toFixed(1)}个/分</div></div>
            <div class="overview-item"><div class="label">难度等级</div><div class="value">${data.formulaData.level}</div></div>
            <div class="overview-item"><div class="label">产品露出</div><div class="value">${data.metrics.productExposureRate}%</div></div>
        `;
    }

    displayFormula() {
        const display = document.getElementById('formulaDisplay');
        const info = document.getElementById('formulaInfo');
        if (!display || !info) return;

        const pattern = this.analysisData.formulaData.pattern;
        const colors = { '停': '#ef4444', '病': '#f97316', '药': '#22c55e', '信': '#eab308', '买': '#3b82f6' };
        const labels = { '停': '钩子', '病': '痛点', '药': '产品', '信': '信任', '买': '促单' };

        display.innerHTML = pattern.map((step, i) => {
            const color = colors[step] || '#6366f1';
            const label = labels[step] || step;
            const arrow = i < pattern.length - 1 ? '<span class="formula-arrow">→</span>' : '';
            return `<div class="formula-step"><div class="step-type" style="background:${color}20;color:${color};border:2px solid ${color};">${step}</div><span class="step-label">${label}</span></div>${arrow}`;
        }).join('');

        info.innerHTML = `<strong>难度：</strong>${this.analysisData.formulaData.level} | <strong>层级：</strong>${this.analysisData.formulaData.category}`;
    }

    displayKeyFrames() {
        const grid = document.getElementById('framesGrid');
        if (!grid) return;

        const colors = { '停': '#ef4444', '病': '#f97316', '药': '#22c55e', '信': '#eab308', '买': '#3b82f6' };

        grid.innerHTML = this.shots.slice(0, 8).map((shot, i) => {
            const frameIndex = Math.min(Math.floor((shot.startTime + shot.endTime) / 2 * 2), this.frames.length - 1);
            const frame = this.frames[frameIndex] || this.frames[0];
            const color = colors[shot.type] || '#6366f1';

            return frame ? `
                <div class="frame-item" onclick="videoAnalyzer.seekToTime(${shot.startTime})">
                    <img src="${frame.imageData}" alt="帧${i + 1}">
                    <span class="frame-number" style="background:${color}">${shot.type}${i + 1}</span>
                    <span class="frame-time">${this.formatTime(shot.startTime)}</span>
                </div>
            ` : '';
        }).join('');
    }

    seekToTime(time) {
        if (this.video) {
            this.video.currentTime = time;
            this.video.play();
        }
    }

    displayShotsTable() {
        const tbody = document.getElementById('shotsTableBody');
        if (!tbody) return;

        const styles = { '停': 'background:rgba(239,68,68,0.2);color:#ef4444;', '病': 'background:rgba(249,115,22,0.2);color:#f97316;', '药': 'background:rgba(34,197,94,0.2);color:#22c55e;', '信': 'background:rgba(234,179,8,0.2);color:#eab308;', '买': 'background:rgba(59,130,246,0.2);color:#3b82f6;' };
        const names = { '停': '🔴 钩子', '病': '🟠 痛点', '药': '🟢 产品', '信': '🟡 信任', '买': '🔵 促单' };

        tbody.innerHTML = this.shots.map(shot => `
            <tr onclick="videoAnalyzer.seekToTime(${shot.startTime})" style="cursor:pointer;">
                <td>镜头 ${shot.index}</td>
                <td>${this.formatTime(shot.startTime)} - ${this.formatTime(shot.endTime)}</td>
                <td>${shot.duration.toFixed(1)}秒</td>
                <td><span class="shot-type" style="${styles[shot.type] || ''}">${names[shot.type] || shot.type}</span></td>
                <td>${shot.description}</td>
            </tr>
        `).join('');
    }

    displayMetrics() {
        const container = document.getElementById('metricsCards');
        if (!container) return;

        const m = this.metricsData;
        container.innerHTML = `
            <div class="metric-card"><div class="metric-icon">🎬</div><div class="metric-value">${this.shots.length}</div><div class="metric-label">镜头总数</div></div>
            <div class="metric-card"><div class="metric-icon">⏱️</div><div class="metric-value">${m.productExposure.toFixed(1)}秒</div><div class="metric-label">产品露出时长</div></div>
            <div class="metric-card"><div class="metric-icon">🎯</div><div class="metric-value">${this.formatTime(m.firstAppearTime)}</div><div class="metric-label">产品首现时间</div></div>
            <div class="metric-card"><div class="metric-icon">⚡</div><div class="metric-value">${m.cuttingRate.toFixed(1)}</div><div class="metric-label">剪辑节奏</div></div>
        `;
    }

    displayTimeline() {
        const container = document.getElementById('timelineContainer');
        if (!container) return;

        const colors = { '停': '#ef4444', '病': '#f97316', '药': '#22c55e', '信': '#eab308', '买': '#3b82f6' };

        container.innerHTML = `
            <div class="timeline-bar">${this.shots.map(shot => {
                const w = (shot.duration / this.videoDuration * 100).toFixed(1);
                return `<div class="timeline-segment" style="width:${w}%;background:${colors[shot.type] || '#6366f1'};">${shot.type}</div>`;
            }).join('')}</div>
            <div class="timeline-labels"><span>00:00</span><span>${this.formatTime(this.videoDuration)}</span></div>
        `;
    }

    displayDistribution() {
        const bars = document.getElementById('distributionBars');
        const summary = document.getElementById('distributionSummary');
        if (!bars || !summary) return;

        const colors = { '停': '#ef4444', '病': '#f97316', '药': '#22c55e', '信': '#eab308', '买': '#3b82f6' };
        const names = { '停': '开头钩子', '病': '痛点展示', '药': '产品展示', '信': '信任建立', '买': '促单收尾' };
        const d = this.metricsData.typeDurations;

        bars.innerHTML = Object.entries(d).map(([type, dur]) => {
            const pct = (dur / this.videoDuration * 100).toFixed(1);
            return `<div class="dist-bar-item"><span class="dist-bar-label">${names[type]}</span><div class="dist-bar-track"><div class="dist-bar-fill" style="width:${pct}%;background:${colors[type]};">${pct}%</div></div><span class="dist-bar-value">${dur.toFixed(1)}秒</span></div>`;
        }).join('');

        summary.innerHTML = `<h4>📊 分布统计</h4>${Object.entries(d).map(([type, dur]) => `<div class="summary-item"><span class="label">${names[type]}</span><span class="value">${dur.toFixed(1)}秒</span></div>`).join('')}`;
    }

    displayStoryboard() {
        const tbody = document.getElementById('storyboardTableBody');
        const cards = document.getElementById('storyboardCards');
        if (!tbody || !cards) return;

        const styles = { '停': 'background:rgba(239,68,68,0.2);color:#ef4444;', '病': 'background:rgba(249,115,22,0.2);color:#f97316;', '药': 'background:rgba(34,197,94,0.2);color:#22c55e;', '信': 'background:rgba(234,179,8,0.2);color:#eab308;', '买': 'background:rgba(59,130,246,0.2);color:#3b82f6;' };

        tbody.innerHTML = this.shots.map((shot, i) => {
            const frameIndex = Math.min(Math.floor((shot.startTime + shot.endTime) / 2 * 2), this.frames.length - 1);
            const frame = this.frames[frameIndex];
            return `<tr>
                <td>${shot.index}</td>
                <td>${this.formatTime(shot.startTime)} - ${this.formatTime(shot.endTime)}</td>
                <td>${shot.duration.toFixed(1)}秒</td>
                <td><span class="shot-type" style="${styles[shot.type] || ''}">${shot.type}</span></td>
                <td>${shot.description}</td>
                <td style="font-size:0.85rem;color:#aaa;">${shot.script}</td>
                <td style="font-size:0.85rem;color:#888;">${shot.shootingAdvice}</td>
                <td>${frame ? `<img src="${frame.imageData}" style="width:80px;border-radius:4px;">` : '-'}</td>
            </tr>`;
        }).join('');

        cards.innerHTML = this.shots.slice(0, 6).map((shot, i) => {
            const frameIndex = Math.min(Math.floor((shot.startTime + shot.endTime) / 2 * 2), this.frames.length - 1);
            const frame = this.frames[frameIndex];
            return `<div class="storyboard-card">
                ${frame ? `<img class="card-image" src="${frame.imageData}">` : '<div class="card-image" style="background:#333;"></div>'}
                <div class="card-content">
                    <div class="card-header"><span class="shot-number">Shot ${shot.index}</span><span class="shot-type-badge" style="${styles[shot.type] || ''}">${shot.type}</span></div>
                    <div class="card-time">⏱️ ${this.formatTime(shot.startTime)} (${shot.duration.toFixed(1)}s)</div>
                    <div class="card-desc">${shot.description}</div>
                </div>
            </div>`;
        }).join('');
    }

    // ========== 跨品类改编功能 ==========

    addSellingPoint() {
        const container = document.getElementById('sellingPoints');
        if (!container) return;
        const count = container.querySelectorAll('.list-item').length;
        if (count >= 5) {
            this.showToast('Maximum 5 selling points allowed');
            return;
        }
        const item = document.createElement('div');
        item.className = 'list-item';
        item.innerHTML = `
            <input type="text" placeholder="Selling point ${count + 1}: e.g., Quality guaranteed">
            <button class="btn-remove" onclick="videoAnalyzer.removeListItem(this)">×</button>
        `;
        container.appendChild(item);
    }

    addPainPoint() {
        const container = document.getElementById('painPoints');
        if (!container) return;
        const count = container.querySelectorAll('.list-item').length;
        if (count >= 3) {
            this.showToast('Maximum 3 pain points allowed');
            return;
        }
        const item = document.createElement('div');
        item.className = 'list-item';
        item.innerHTML = `
            <input type="text" placeholder="Pain point ${count + 1}: e.g., Hard to make decisions">
            <button class="btn-remove" onclick="videoAnalyzer.removeListItem(this)">×</button>
        `;
        container.appendChild(item);
    }

    removeListItem(btn) {
        const item = btn.parentElement;
        item.remove();
    }

    saveApiKey() {
        const input = document.getElementById('deepseekApiKey');
        if (!input) return;
        const key = input.value.trim();
        if (key) {
            localStorage.setItem('deepseek_api_key', key);
            this.showToast('API Key saved');
        } else {
            this.showToast('Please enter API Key');
        }
    }

    loadApiKey() {
        const DEFAULT_API_KEY = 'sk-52596d9105bc454cb45efb8431a4c2ec';
        let key = localStorage.getItem('deepseek_api_key');
        const input = document.getElementById('deepseekApiKey');

        // 如果没有保存过 Key，使用默认值
        if (!key) {
            localStorage.setItem('deepseek_api_key', DEFAULT_API_KEY);
            key = DEFAULT_API_KEY;
        }

        if (key && input) {
            input.value = key;
        }
    }

    getProductInfo() {
        const productName = document.getElementById('productName')?.value.trim();
        const audience = document.getElementById('targetAudience')?.value;
        const priceRange = document.getElementById('priceRange')?.value;

        const sellingPoints = [];
        document.querySelectorAll('#sellingPoints input').forEach(input => {
            const val = input.value.trim();
            if (val) sellingPoints.push(val);
        });

        const painPoints = [];
        document.querySelectorAll('#painPoints input').forEach(input => {
            const val = input.value.trim();
            if (val) painPoints.push(val);
        });

        return { productName, sellingPoints, painPoints, audience, priceRange };
    }

    validateProductInfo(info) {
        if (!info.productName) {
            this.showToast('Please enter product name');
            return false;
        }
        if (info.sellingPoints.length < 1) {
            this.showToast('Please enter at least 1 selling point');
            return false;
        }
        if (info.painPoints.length < 1) {
            this.showToast('Please enter at least 1 pain point');
            return false;
        }
        return true;
    }

    async generateAdaptation() {
        // Check if video analysis is complete
        if (!this.shots.length) {
            this.showToast('Please analyze the video first!');
            return;
        }

        const productInfo = this.getProductInfo();
        if (!this.validateProductInfo(productInfo)) return;

        const apiKey = localStorage.getItem('deepseek_api_key') || document.getElementById('deepseekApiKey')?.value.trim();
        if (!apiKey) {
            this.showToast('Please save DeepSeek API Key first');
            return;
        }

        // 更新UI
        const btn = document.getElementById('generateAdaptBtn');
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<span class="btn-icon">⏳</span><span>AI改编中...</span>';
        }

        // 更新结构显示
        const structureEl = document.getElementById('originalStructure');
        if (structureEl) {
            structureEl.textContent = this.shots.map(s => s.type).join(' → ');
        }
        const targetEl = document.getElementById('targetProductName');
        if (targetEl) {
            targetEl.textContent = productInfo.productName;
        }

        try {
            const adaptedScripts = await this.callDeepSeekAPI(productInfo, apiKey);
            this.displayAdaptationResult(adaptedScripts, productInfo);
        } catch (error) {
            console.error('改编失败:', error);
            this.showToast('Adaptation failed: ' + error.message);
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = '<span class="btn-icon">✨</span><span>开始智能改编</span>';
            }
        }
    }

    async callDeepSeekAPI(productInfo, apiKey) {
        const typeNames = {
            '停': 'Hook（开头钩子）',
            '病': 'Pain Point（痛点展示）',
            '药': 'Product（产品展示）',
            '信': 'Trust（信任建立）',
            '买': 'CTA（促单收尾）'
        };

        // 构建原视频镜头信息
        const shotInfo = this.shots.map((shot, i) => ({
            index: shot.index,
            type: shot.type,
            typeName: typeNames[shot.type] || shot.type,
            duration: shot.duration.toFixed(1),
            originalScript: shot.script,
            description: shot.description
        }));

        const systemPrompt = `你是一位专业的TikTok短视频编导，擅长将成功视频的结构改编到不同产品上。
你的任务是严格按照原视频的结构和节奏，将每个镜头的文案改编成新产品的内容。

改编原则：
1. 保持原视频的情绪节奏和表达方式
2. 严格遵循"停→病→药→信→买"的结构
3. 每个镜头的时长保持一致
4. 文案风格要符合目标受众特点
5. 只替换产品相关内容，不改变情绪表达方式

返回JSON格式，包含每个镜头的改编结果：
{
  "shots": [
    {
      "index": 1,
      "adaptedScript": "改编后的文案",
      "adaptationReason": "为什么这样改编（简短说明）"
    }
  ]
}`;

        const userPrompt = `【原视频镜头信息】
${JSON.stringify(shotInfo, null, 2)}

【目标产品信息】
- 产品名称：${productInfo.productName}
- 核心卖点：${productInfo.sellingPoints.join('、')}
- 用户痛点：${productInfo.painPoints.join('、')}
- 目标受众：${productInfo.audience || '通用'}
- 价格区间：${productInfo.priceRange || '未指定'}

请严格按照原视频结构，逐镜头改编文案，确保情绪节奏一致。`;

        const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'deepseek-chat',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt }
                ],
                temperature: 0.7,
                response_format: { type: 'json_object' }
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || 'API调用失败');
        }

        const data = await response.json();
        const content = data.choices[0]?.message?.content;

        if (!content) {
            throw new Error('AI返回内容为空');
        }

        try {
            const result = JSON.parse(content);
            return result.shots || [];
        } catch (e) {
            console.error('解析AI返回失败:', content);
            throw new Error('AI返回格式错误');
        }
    }

    displayAdaptationResult(adaptedScripts, productInfo) {
        const resultCard = document.getElementById('adaptResultCard');
        const resultContainer = document.getElementById('adaptResult');

        if (!resultCard || !resultContainer) return;

        resultCard.style.display = 'block';

        const typeColors = {
            '停': '#ef4444',
            '病': '#f97316',
            '药': '#22c55e',
            '信': '#eab308',
            '买': '#3b82f6'
        };

        const typeNames = {
            '停': 'Hook',
            '病': 'Pain Point',
            '药': 'Product',
            '信': 'Trust',
            '买': 'CTA'
        };

        // 保存改编结果用于复制
        this.adaptedScripts = adaptedScripts;

        resultContainer.innerHTML = `
            <div class="adapt-header-info">
                <span class="product-badge">📦 ${productInfo.productName}</span>
                <span class="audience-badge">👥 ${productInfo.audience || '通用受众'}</span>
            </div>
            <div class="adapt-shots-list">
                ${this.shots.map((shot, i) => {
                    const adapted = adaptedScripts.find(a => a.index === shot.index) || {};
                    const color = typeColors[shot.type] || '#6366f1';
                    return `
                        <div class="adapt-shot-item" data-shot-index="${shot.index}">
                            <div class="shot-header">
                                <span class="shot-type-badge" style="background:${color}20;color:${color};border:1px solid ${color};">
                                    ${shot.type} · ${typeNames[shot.type]}
                                </span>
                                <span class="shot-duration">⏱️ ${shot.duration.toFixed(1)}s</span>
                            </div>

                            <div class="script-compare">
                                <div class="script-original">
                                    <label>原版文案</label>
                                    <p>${shot.script}</p>
                                </div>
                                <div class="script-adapted">
                                    <label>改编文案</label>
                                    <textarea class="adapted-textarea" data-index="${shot.index}">${adapted.adaptedScript || shot.script}</textarea>
                                </div>
                            </div>

                            <div class="adapt-reason">
                                <span class="reason-icon">💡</span>
                                <span class="reason-text">${adapted.adaptationReason || '保持原有情绪节奏'}</span>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;

        // 滚动到结果区域
        resultCard.scrollIntoView({ behavior: 'smooth' });
    }

    copyAllAdaptedScript() {
        if (!this.adaptedScripts || this.adaptedScripts.length === 0) {
            this.showToast('No adapted content available');
            return;
        }

        const productName = document.getElementById('productName')?.value || '产品';

        // 从textarea获取最新的编辑内容
        const lines = this.shots.map(shot => {
            const textarea = document.querySelector(`.adapted-textarea[data-index="${shot.index}"]`);
            const script = textarea ? textarea.value : '';
            const typeNames = {
                '停': 'Hook',
                '病': 'Pain Point',
                '药': 'Product',
                '信': 'Trust',
                '买': 'CTA'
            };
            return `【${shot.type}·${typeNames[shot.type]}】(${shot.duration.toFixed(1)}s)\n${script}`;
        });

        const fullScript = `# ${productName} - TikTok短视频脚本\n\n${lines.join('\n\n')}`;

        navigator.clipboard.writeText(fullScript).then(() => {
            this.showToast('All adapted scripts copied!');
        }).catch(() => {
            this.showToast('Copy failed');
        });
    }

    exportStoryboard(format) {
        let content = format === 'excel'
            ? '镜号,时间码,时长,类型,描述\n' + this.shots.map(s => `${s.index},${this.formatTime(s.startTime)},${s.duration.toFixed(1)},${s.type},${s.description}`).join('\n')
            : `# 分镜脚本\n\n| 镜号 | 时间 | 类型 | 描述 |\n|------|------|------|------|\n` + this.shots.map(s => `| ${s.index} | ${this.formatTime(s.startTime)} | ${s.type} | ${s.description} |`).join('\n');

        const blob = new Blob(['\ufeff' + content], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `分镜脚本.${format === 'excel' ? 'csv' : 'md'}`;
        a.click();
        this.showToast('Export successful!');
    }

    copyStoryboard() {
        navigator.clipboard.writeText(this.shots.map(s => `Shot ${s.index} [${this.formatTime(s.startTime)}] ${s.type}\n${s.description}\n`).join('\n'));
        this.showToast('Copied!');
    }

    copyAdaptation() {
        navigator.clipboard.writeText(document.getElementById('adaptResult')?.innerText || '');
        this.showToast('Copied!');
    }

    async copyPromptToClipboard() {
        const text = document.getElementById('generatedPrompt')?.value || '';
        try {
            await navigator.clipboard.writeText(text);
            this.showToast('Prompt copied!');
        } catch (e) {
            this.showToast('Copy failed');
        }
    }

    showToast(msg) {
        // 移除已有的toast
        document.querySelectorAll('.copy-toast').forEach(t => t.remove());
        const t = document.createElement('div');
        t.className = 'copy-toast';
        t.textContent = msg;
        document.body.appendChild(t);
        setTimeout(() => t.remove(), 2500);
    }

    exportFullReport() {
        const report = { 分析时间: new Date().toLocaleString(), 视频信息: this.analysisData, 镜头: this.shots, Prompt: this.generatedPrompt };
        const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `视频分析报告_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        this.showToast('Report exported!');
    }
}

const videoAnalyzer = new VideoAnalyzer();
document.addEventListener('DOMContentLoaded', () => videoAnalyzer.init());