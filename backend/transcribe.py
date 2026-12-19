"""Read one line of base64 mono PCM per request. Audio stays in memory."""
import base64
import json
import os
import sys
import numpy as np
from faster_whisper import WhisperModel

model = WhisperModel(os.environ.get("TXJ_WHISPER_MODEL", "medium"),
                     device="cpu", compute_type="int8", cpu_threads=6,
                     local_files_only=True)
for line in sys.stdin.buffer:
    try:
        pcm = np.frombuffer(base64.b64decode(line.strip(), validate=True), dtype="<i2").astype(np.float32) / 32768
        if len(pcm) < 4800 or len(pcm) > 16000*45 or np.max(np.abs(pcm)) < 0.009:
            raise ValueError("silence")
        segments, _ = model.transcribe(pcm, language="zh", beam_size=2,
            initial_prompt="门店流水，鱼籽炸酱面、番茄鸡蛋面、红烧牛肉面、红油拌面、卤蛋、酸梅汤。销售数量，采购金额。",
            condition_on_previous_text=False, max_new_tokens=140)
        text = "".join(s.text for s in segments if s.no_speech_prob < .7).strip()
        result = {"text": text}
    except Exception:
        result = {"text": ""}
    print(json.dumps(result), flush=True)

