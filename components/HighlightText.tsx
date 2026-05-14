'use client';

import type { Violation } from '@/app/api/check/route';

interface HighlightTextProps {
  text: string;
  violations: Violation[];
}

interface Segment {
  text: string;
  isViolation: boolean;
  violation?: Violation;
}

function buildSegments(text: string, violations: Violation[]): Segment[] {
  if (!text || violations.length === 0) {
    return [{ text, isViolation: false }];
  }

  // 构建所有命中区间，按位置排序
  const ranges: Array<{ start: number; end: number; violation: Violation }> = [];

  for (const v of violations) {
    let idx = 0;
    while (idx < text.length) {
      const found = text.indexOf(v.word, idx);
      if (found === -1) break;
      ranges.push({ start: found, end: found + v.word.length, violation: v });
      idx = found + 1;
    }
  }

  if (ranges.length === 0) return [{ text, isViolation: false }];

  // 合并重叠区间并排序
  ranges.sort((a, b) => a.start - b.start);

  const merged: typeof ranges = [];
  for (const r of ranges) {
    if (merged.length > 0 && r.start < merged[merged.length - 1].end) {
      // 重叠，扩展末尾
      merged[merged.length - 1].end = Math.max(merged[merged.length - 1].end, r.end);
    } else {
      merged.push({ ...r });
    }
  }

  // 构建分段
  const segments: Segment[] = [];
  let cursor = 0;

  for (const range of merged) {
    if (cursor < range.start) {
      segments.push({ text: text.slice(cursor, range.start), isViolation: false });
    }
    segments.push({
      text: text.slice(range.start, range.end),
      isViolation: true,
      violation: range.violation,
    });
    cursor = range.end;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), isViolation: false });
  }

  return segments;
}

export default function HighlightText({ text, violations }: HighlightTextProps) {
  const segments = buildSegments(text, violations);

  return (
    <div className="text-sm leading-relaxed text-gray-800 whitespace-pre-wrap break-words">
      {segments.map((seg, i) =>
        seg.isViolation ? (
          <mark
            key={i}
            title={seg.violation ? `${seg.violation.category}：${seg.violation.suggestion}` : ''}
            className="bg-red-100 text-red-700 rounded px-0.5 cursor-help border-b-2 border-red-400 not-italic"
          >
            {seg.text}
          </mark>
        ) : (
          <span key={i}>{seg.text}</span>
        )
      )}
    </div>
  );
}
