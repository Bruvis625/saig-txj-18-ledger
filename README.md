# 陶仙居 语音账本与明日备料 · SAIG 18

## 独立交付入口

[GitHub 仓库](https://github.com/Bruvis625/saig-txj-18-ledger) · [本题公网地址](https://txj.resgaokao.com/saig/18/) · [视频](演示视频.mp4) · [一页说明 PDF](docs/一页说明.pdf) · [交付核对与项目管理](docs/交付核对.md) · [真实 LOG](logs/)

录制旁白使用 Windows 的 [Microsoft 系统语音合成](https://learn.microsoft.com/dotnet/api/system.speech.synthesis.speechsynthesizer)，字幕随片提供。

[在线演示](https://txj.resgaokao.com/saig/18/)　[一页说明](docs/一页说明.md)　[五张实测截图](screenshots/)　[技术与部署](docs/技术与部署.md)　[验收与红线](docs/验收与红线.md)

## 本机运行

安装 [Node.js 24](https://nodejs.org/en/download)，双击“启动.cmd”或在此目录执行 `node start.cjs`，打开[本机页面](http://127.0.0.1:33918/)。数据库自带模拟样本，网页服务无需 npm 安装或点单系统。使用右上角按钮切换明暗主题。

先在“录入收支”导入 tests/语音样例/01.wav，核对 12 碗鱼籽炸酱面为 264 元。也可直接输入“卖了三碗鱼籽炸酱面，买青菜花了二十五元”。确认后刷新，查看日报、周报和明日采购建议。仅使用模拟账目。

等待右上方显示“已保存”后再刷新。每个浏览器有独立演示账户，清除 Cookie 后无法从网页找回。仅使用虚构信息。

## 来源与算法

网页和业务逻辑基于用户提供的陶仙居独立应用第 18 项重构。服务端使用 [Node.js 内置 SQLite](https://nodejs.org/docs/latest-v24.x/api/sqlite.html)，前端使用系统字体和原生 JavaScript。

语音模块使用 [faster-whisper](https://github.com/SYSTRAN/faster-whisper) 的 CPU int8 推理，模型为 [Systran/faster-whisper-medium](https://huggingface.co/Systran/faster-whisper-medium)，源自 [OpenAI Whisper](https://github.com/openai/whisper)。权重没有随仓库分发。10 段 WAV 沿用原应用的 Microsoft Huihui Desktop 合成普通话样例。账目解析、单价核算和备料均为本地规则。

### 配置离线语音

安装 Python 3.12 后，在本项目目录执行 `python -m pip install -r backend/requirements.txt`。在可联网环境预下载模型文件，例如使用 `python -c "from huggingface_hub import snapshot_download; snapshot_download('Systran/faster-whisper-medium')"`。服务启动后不会自动下载。也可将完整模型目录复制到离线设备，在 PowerShell 配置 `$env:TXJ_WHISPER_MODEL='D:\models\faster-whisper-medium'`。如有虚拟环境，可用 TXJ_PYTHON 指定 python.exe 的完整路径。CPU 识别可能需要几十秒。没有权重时仍可文字记账。

运行 `node tests/speech.cjs` 逐段核对识别字符串。与测试时的 [转写留档](tests/transcripts.json) 和 [金额核对表](tests/语音样例/核对表.md) 比较。浏览器测试使用留档检查解析金额，不会重新加载模型。

## 复现验收

1. 执行 `node tests/api.cjs`。验证接口、数据库重启恢复、版本冲突、非法请求与独立账户隔离。
2. 浏览器测试需本机 Chrome 与 Python 3，先运行 `python -m pip install playwright`，再执行 `python tests/browser.py`。测试启动临时端口和数据库，并更新 screenshots 下的五张截图。
