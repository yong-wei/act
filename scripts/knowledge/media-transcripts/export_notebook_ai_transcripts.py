#!/usr/bin/env python3
"""Batch-export transcripts and AI context packages for all 38 2026 Notebook media lessons.

Run with the isolated local FunASR runtime (CPU SeACo-Paraformer + FSMN-VAD, ~27x realtime):

  /Users/YW/LocalLLM/funasr-runtime/bin/python \
      scripts/knowledge/media-transcripts/export_notebook_ai_transcripts.py

Outputs per lesson:
  1. course-content/runtime/lessons/<id>/media/<id>-{audio,course}.transcript.json (if missing/stale)
  2. course-content/authoring/lessons/<id>/media/processed/<id>-notebook-transcripts.md
  3. course-content/runtime/lessons/<id>/media-ai-context.json
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[3]
VOLUMES_TS = REPO_ROOT / 'src/lib/interactive-handout/volumes.ts'
AUTHORING_LESSONS = REPO_ROOT / 'course-content/authoring/lessons'
RUNTIME_LESSONS = REPO_ROOT / 'course-content/runtime/lessons'

MODELSCOPE_MODELS_DIR = Path('/Users/YW/.cache/modelscope/models')
ASR_MODEL_DIR = (
    MODELSCOPE_MODELS_DIR
    / 'iic--speech_seaco_paraformer_large_asr_nat-zh-cn-16k-common-vocab8404-pytorch'
    / 'snapshots'
    / 'v2.0.4'
)
VAD_MODEL_DIR = (
    MODELSCOPE_MODELS_DIR
    / 'iic--speech_fsmn_vad_zh-cn-16k-common-pytorch'
    / 'snapshots'
    / 'v2.0.4'
)

PROCESSOR_IDENTITY = 'seaco-paraformer-large-zh-cn-v2.0.4+fsmn-vad-v2.0.4 (cpu)'
TRANSCRIPT_CONTRACT = 'act-media-transcript/v1'
AI_CONTEXT_SCHEMA = 'act-lesson-media-ai-context.v1'
INTRO_VIDEO_LESSONS = {
    '1-1', '1-2', '1-3',
    '2-1', '2-2', '2-3', '2-4', '2-5',
    '3-1', '3-2', '3-3', '3-4', '3-5', '3-6', '3-7', '3-8', '3-9', '3-10',
}

CORE_HOTWORDS = [
    '自动控制', '负反馈', '正反馈', '开环', '闭环', '前馈控制', '复合控制',
    '传递函数', '拉普拉斯变换', '微分方程', '典型环节', '方框图', '信号流图', '梅森公式',
    '时间常数', '阻尼比', '自然频率', '超调量', '调节时间', '上升时间', '峰值时间',
    '稳态误差', '系统型别', '终值定理', '静态误差系数', '动态误差系数',
    '劳斯判据', '赫尔维茨', '根轨迹', '分离点', '渐近线', '主导极点', '偶极子',
    '频率特性', '伯德图', '波德图', '奈奎斯特', '截止频率', '穿越频率', '相角裕度', '幅值裕度',
    '最小相位', '纯滞后', '帕德近似', '超前校正', '滞后校正', 'PID', '积分饱和',
    '灵敏度函数', '互补灵敏度', '水床效应', '二自由度', '鲁棒稳定', '卡里托诺夫',
    '内模控制', '小增益', '描述函数', '相平面', '极限环', '状态空间', '能控性', '能观性',
    '李雅普诺夫', '极点配置', '观测器', 'LQR', 'MPC', 'z变换', '零阶保持器', '朱利判据',
    '爱达魔都号', '洛嘉', '思稳', '闲聊自控',
]


def load_catalog() -> list[dict[str, Any]]:
    raw = VOLUMES_TS.read_text('utf-8')
    entries: list[dict[str, Any]] = []
    pat = re.compile(
        r"\{\s*lessonId:\s*'([^']+)',\s*routeSegment:\s*'([^']+)',\s*volumeId:\s*'([^']+)',\s*defaultTitle:\s*'([^']+)',\s*keywords:\s*\[([^\]]*)\]",
        re.S,
    )
    for m in pat.finditer(raw):
        lid, route_seg, vol_id, title, kw_raw = m.groups()
        keywords = re.findall(r"'([^']+)'", kw_raw)
        entries.append({
            'lessonId': lid,
            'routeSegment': route_seg,
            'volumeId': vol_id,
            'title': title,
            'keywords': keywords,
        })
    if not entries:
        raise RuntimeError(f'Failed to parse lesson catalog from {VOLUMES_TS}')
    return entries


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def ffprobe_duration(path: Path) -> float:
    out = subprocess.run(
        ['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(path)],
        check=True,
        capture_output=True,
        text=True,
    ).stdout.strip()
    return round(float(out), 3)


def format_mmss(seconds: float) -> str:
    total = max(0, int(round(seconds)))
    return f'{total // 60:02d}:{total % 60:02d}'


def extract_wav(src: Path, dst: Path) -> None:
    subprocess.run(
        ['ffmpeg', '-y', '-v', 'error', '-i', str(src), '-vn', '-ac', '1', '-ar', '16000', '-f', 'wav', str(dst)],
        check=True,
    )


def tokens_and_segments_from_paraformer(
    raw_text: str,
    timestamps: list[list[int]],
    duration_sec: float,
) -> tuple[str, list[dict[str, Any]]]:
    tokens = [tok for tok in raw_text.strip().split() if tok]
    if not tokens:
        return '', []

    # Fallback if token count and timestamp count differ slightly.
    if len(tokens) != len(timestamps):
        joined = ''.join(
            f' {tok}' if (i > 0 and re.match(r'^[A-Za-z0-9]', tok) and re.match(r'[A-Za-z0-9]$', tokens[i - 1])) else tok
            for i, tok in enumerate(tokens)
        )
        return joined, [{'startSeconds': 0.0, 'endSeconds': round(duration_sec, 2), 'text': joined}]

    segments: list[dict[str, Any]] = []
    full_parts: list[str] = []
    buf: list[str] = []
    seg_start = timestamps[0][0] / 1000.0

    def append_token(target: list[str], tok: str) -> None:
        if target and re.match(r'^[A-Za-z0-9]', tok) and re.match(r'[A-Za-z0-9]$', target[-1]):
            target.append(' ' + tok)
        else:
            target.append(tok)

    def flush(end_sec: float, terminal: str) -> None:
        nonlocal buf, seg_start
        if not buf:
            return
        seg_text = ''.join(buf).strip()
        if seg_text and seg_text[-1] not in '。！？，；,.!?':
            seg_text += terminal
        segments.append({
            'startSeconds': round(seg_start, 2),
            'endSeconds': round(max(seg_start, end_sec), 2),
            'text': seg_text,
        })
        full_parts.append(seg_text)
        buf = []

    for i, tok in enumerate(tokens):
        s_sec = timestamps[i][0] / 1000.0
        e_sec = timestamps[i][1] / 1000.0
        if not buf:
            seg_start = s_sec
        append_token(buf, tok)
        elapsed = e_sec - seg_start
        gap_ms = (timestamps[i + 1][0] - timestamps[i][1]) if i + 1 < len(timestamps) else 9999
        if i + 1 == len(tokens):
            flush(e_sec, '。')
        elif (gap_ms >= 800 and elapsed >= 5.0) or elapsed >= 22.0 or (gap_ms >= 550 and elapsed >= 12.0):
            flush(e_sec, '。')
        elif gap_ms >= 350 and buf[-1] and buf[-1][-1] not in '。！？，；':
            buf.append('，')

    return ''.join(full_parts), segments


def load_existing_valid_transcript(path: Path, actual_sha: str) -> dict[str, Any] | None:
    if not path.exists():
        return None
    try:
        data = json.loads(path.read_text('utf-8'))
    except Exception:
        return None
    if data.get('sha256') != actual_sha:
        return None
    segments = data.get('segments') or []
    cues = data.get('cues') or []
    if not segments and cues:
        segments = [
            {'startSeconds': c['start'], 'endSeconds': c['end'], 'text': c['text']}
            for c in cues
            if isinstance(c, dict) and c.get('text')
        ]
    text = str(data.get('text') or '').strip()
    if not text and segments:
        text = ''.join(str(s.get('text') or '') for s in segments).strip()
    if not text or not segments:
        return None
    data['text'] = text
    data['segments'] = segments
    return data


def normalize_segments_for_context(data: dict[str, Any]) -> list[dict[str, Any]]:
    raw_segments = data.get('segments') or []
    if not raw_segments and data.get('cues'):
        raw_segments = [
            {'startSeconds': c['start'], 'endSeconds': c['end'], 'text': c['text']}
            for c in data['cues']
            if isinstance(c, dict) and c.get('text')
        ]
    out: list[dict[str, Any]] = []
    for seg in raw_segments:
        if not isinstance(seg, dict):
            continue
        text = str(seg.get('text') or '').strip()
        if not text:
            continue
        s = float(seg.get('startSeconds', seg.get('start', 0.0)))
        e = float(seg.get('endSeconds', seg.get('end', s)))
        out.append({
            'startSeconds': round(s, 2),
            'endSeconds': round(max(s, e), 2),
            'text': text,
        })
    return out


def render_notebook_markdown(
    entry: dict[str, Any],
    media_sections: dict[str, dict[str, Any]],
) -> str:
    lid = entry['lessonId']
    lines = [
        f"# {lid} 音视频讲稿与 AI 上下文存档",
        "",
        f"> 课次标题：{entry['title']}",
        "> 说明：本文件由本地语音识别与核验字幕导出，供 AI 助教检索引用及教学复盘使用；每段均绑定对应音视频 SHA-256 与 `[MM:SS]` 时间戳。",
        "",
    ]
    labels = [
        ('course', '一、图解板书串讲微课讲稿（NotebookLM 视频）'),
        ('podcast', '二、《闲聊自控》伴读播客讲稿（NotebookLM 音频）'),
        ('introVideo', '三、数字人叙事导学主片讲稿'),
    ]
    for key, heading in labels:
        sec = media_sections.get(key)
        if not sec:
            continue
        dur = format_mmss(float(sec.get('durationSeconds') or 0.0))
        sha_short = str(sec.get('sha256') or '')[:12]
        lines.extend([
            f"## {heading}",
            "",
            f"- 时长：`{dur}` ｜ 媒体指纹：`{sha_short}` ｜ 分段数：`{len(sec['segments'])}`",
            "",
        ])
        for seg in sec['segments']:
            stamp = format_mmss(float(seg['startSeconds']))
            lines.append(f"- **[{stamp}]** {seg['text']}")
        lines.append("")
    return '\n'.join(lines).rstrip() + '\n'


def atomic_write_text(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(
        mode='w',
        encoding='utf-8',
        dir=str(path.parent),
        prefix=f'.{path.name}.',
        suffix='.tmp',
        delete=False,
    ) as tmp:
        tmp.write(content)
        tmp_path = Path(tmp.name)
    os.chmod(tmp_path, 0o644)
    tmp_path.replace(path)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument('--lessons', nargs='*', help='optional subset of lesson ids')
    parser.add_argument('--device', choices=['cpu', 'mps'], default='cpu', help='inference device (cpu or mps)')
    parser.add_argument('--force', action='store_true', help='re-transcribe even if sha256 matches')
    parser.add_argument('--pack-only', action='store_true', help='only rebuild markdown and ai context json from existing transcripts')
    args = parser.parse_args()

    if not args.pack_only:
        if not ASR_MODEL_DIR.exists() or not VAD_MODEL_DIR.exists():
            print(f'ERROR: missing local ModelScope ASR/VAD models under {MODELSCOPE_MODELS_DIR}', file=sys.stderr)
            return 1

    catalog = load_catalog()
    if args.lessons:
        wanted = set(args.lessons)
        catalog = [e for e in catalog if e['lessonId'] in wanted]

    model: Any = None
    reused = 0
    transcribed = 0
    t_all = time.time()

    def get_model() -> Any:
        nonlocal model
        if model is None:
            from funasr import AutoModel
            print(f'[init] loading local SeACo-Paraformer + FSMN-VAD on {args.device}...', flush=True)
            t0 = time.time()
            model = AutoModel(
                model=str(ASR_MODEL_DIR),
                vad_model=str(VAD_MODEL_DIR),
                device=args.device,
                disable_update=True,
            )
            print(f'[init] loaded in {time.time() - t0:.2f}s', flush=True)
        return model

    with tempfile.TemporaryDirectory(prefix='act-notebook-asr-') as tmp_root:
        tmp_dir = Path(tmp_root)
        for idx, entry in enumerate(catalog, 1):
            lid = entry['lessonId']
            runtime_dir = RUNTIME_LESSONS / lid
            media_dir = runtime_dir / 'media'
            if not media_dir.is_dir():
                print(f'[{idx}/{len(catalog)}] {lid}: skip (no media dir)', flush=True)
                continue

            hotwords = list(dict.fromkeys([*entry['keywords'], *CORE_HOTWORDS]))[:80]
            hotword_str = ' '.join(hotwords)

            context_media: dict[str, dict[str, Any]] = {}
            plan = [
                ('course', 'course', media_dir / f'{lid}-course.mp4'),
                ('audio', 'podcast', media_dir / f'{lid}-audio.m4a'),
            ]

            for file_kind, ctx_key, media_path in plan:
                if not media_path.exists():
                    continue
                actual_sha = sha256_file(media_path)
                tr_path = media_dir / f'{lid}-{file_kind}.transcript.json'
                existing = None if args.force else load_existing_valid_transcript(tr_path, actual_sha)
                if existing is not None:
                    reused += 1
                    segs = normalize_segments_for_context(existing)
                    context_media[ctx_key] = {
                        'runtimePath': f'lessons/{lid}/media/{media_path.name}',
                        'sha256': actual_sha,
                        'durationSeconds': existing.get('durationSeconds') or ffprobe_duration(media_path),
                        'processorIdentity': existing.get('processorIdentity') or PROCESSOR_IDENTITY,
                        'fullText': existing['text'],
                        'segments': segs,
                    }
                    continue

                if args.pack_only:
                    continue

                dur = ffprobe_duration(media_path)
                wav_path = tmp_dir / f'{lid}-{file_kind}.wav'
                t0 = time.time()
                extract_wav(media_path, wav_path)
                res = get_model().generate(input=str(wav_path), hotword=hotword_str, batch_size_s=600)
                wav_path.unlink(missing_ok=True)
                r0 = res[0] if res else {}
                raw_text = str(r0.get('text') or '').strip()
                timestamps = r0.get('timestamp') or []
                clean_text, segs = tokens_and_segments_from_paraformer(raw_text, timestamps, dur)
                if not clean_text:
                    raise RuntimeError(f'Empty ASR output for {lid}-{file_kind}')

                payload = {
                    'contract': TRANSCRIPT_CONTRACT,
                    'unit': lid,
                    'mediaId': f'{lid}-{file_kind}',
                    'kind': 'audio' if file_kind == 'audio' else 'video',
                    'runtimePath': f'lessons/{lid}/media/{media_path.name}',
                    'sha256': actual_sha,
                    'durationSeconds': dur,
                    'language': 'zh-CN',
                    'processorIdentity': PROCESSOR_IDENTITY,
                    'source': {
                        'kind': 'local-asr',
                        'asrModel': 'iic/speech_seaco_paraformer_large_asr_nat-zh-cn-16k-common-vocab8404-pytorch@v2.0.4',
                        'vadModel': 'iic/speech_fsmn_vad_zh-cn-16k-common-pytorch@v2.0.4',
                        'hotwordCount': len(hotwords),
                    },
                    'hotwords': hotwords,
                    'text': clean_text,
                    'segments': segs,
                }
                atomic_write_text(tr_path, json.dumps(payload, ensure_ascii=False) + '\n')
                transcribed += 1
                elapsed = time.time() - t0
                print(
                    f'[{idx}/{len(catalog)}] transcribed {lid}-{file_kind}: '
                    f'dur={format_mmss(dur)} chars={len(clean_text)} segs={len(segs)} in {elapsed:.1f}s',
                    flush=True,
                )
                context_media[ctx_key] = {
                    'runtimePath': payload['runtimePath'],
                    'sha256': actual_sha,
                    'durationSeconds': dur,
                    'processorIdentity': PROCESSOR_IDENTITY,
                    'fullText': clean_text,
                    'segments': segs,
                }

            # Include verified intro video transcript for remade digital-human units (Units 1-3)
            if lid in INTRO_VIDEO_LESSONS:
                intro_mp4 = media_dir / f'{lid}-intro-video.mp4'
                intro_tr = media_dir / f'{lid}-intro-video.transcript.json'
                if intro_mp4.exists() and intro_tr.exists():
                    intro_sha = sha256_file(intro_mp4)
                    intro_data = load_existing_valid_transcript(intro_tr, intro_sha)
                    if intro_data is not None:
                        context_media['introVideo'] = {
                            'runtimePath': f'lessons/{lid}/media/{intro_mp4.name}',
                            'sha256': intro_sha,
                            'durationSeconds': intro_data.get('durationSeconds') or ffprobe_duration(intro_mp4),
                            'processorIdentity': intro_data.get('processorIdentity') or 'sibling srt subtitle file',
                            'fullText': intro_data['text'],
                            'segments': normalize_segments_for_context(intro_data),
                        }

            if context_media:
                ai_ctx = {
                    'schemaVersion': AI_CONTEXT_SCHEMA,
                    'lessonId': lid,
                    'title': entry['title'],
                    'updatedAt': datetime.now(timezone.utc).isoformat(),
                    'media': context_media,
                }
                atomic_write_text(
                    runtime_dir / 'media-ai-context.json',
                    json.dumps(ai_ctx, ensure_ascii=False, indent=2) + '\n',
                )
                auth_md_path = AUTHORING_LESSONS / lid / 'media' / 'processed' / f'{lid}-notebook-transcripts.md'
                atomic_write_text(auth_md_path, render_notebook_markdown(entry, context_media))
                print(
                    f'[{idx}/{len(catalog)}] packed {lid}: keys={sorted(context_media.keys())}',
                    flush=True,
                )

    print(
        f'[done] transcribed={transcribed} reused={reused} total_elapsed={time.time() - t_all:.1f}s',
        flush=True,
    )
    return 0


if __name__ == '__main__':
    sys.exit(main())
