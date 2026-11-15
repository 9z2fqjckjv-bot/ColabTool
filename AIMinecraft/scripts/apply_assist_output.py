#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
apply_assist_output.py - GCP Gemini Cloud Assist の出力(Markdown/JSON)を下書きWebサイトへ反映するスクリプト

使い方:
  python3 AIMinecraft/scripts/apply_assist_output.py <assist_output.md のパス>

機能:
  1. Gemini Cloud Assist からコピペしたマークダウンファイルを読み込む
  2. 外側の ```markdown ... ``` コードブロックや埋め込み ```json ... ``` ブロックを自動解析する
  3. `AIMinecraft/web/assist_data.js` の `assistMarkdownRaw` および `gcpSpec` / `crowdfundingTiers` を更新する
  4. これにより `AIMinecraft/web/index.html`（情報発信・解説サイト）と
     `AIMinecraft/web/crowdfunding.html`（クラウドファンディングサイト）が最新の内容に改善される。

©︎ ProjectZ Powerd by zuyasi & Nanndemoya
"""

import json
import os
import re
import sys
from datetime import datetime


def extract_outer_markdown(raw_text: str) -> str:
    """外側の ```markdown ... ``` フェンスがあれば中身を取り出す"""
    match = re.match(r"^\s*```(?:markdown|md)?\s*\n([\s\S]*?)\n```\s*$", raw_text, re.IGNORECASE)
    if match:
        return match.group(1)
    return raw_text.strip()


def extract_embedded_json(markdown_text: str):
    """マークダウン内の ```json ... ``` ブロックを抽出・パースする"""
    matches = re.findall(r"```json\s*([\s\S]*?)```", markdown_text, re.IGNORECASE)
    for block in matches:
        try:
            return json.loads(block.strip())
        except Exception:
            continue
    return None


def main():
    if len(sys.argv) < 2:
        print("Usage: python3 apply_assist_output.py <path_to_assist_markdown_file>")
        sys.exit(1)

    input_path = os.path.abspath(sys.argv[1])
    if not os.path.exists(input_path):
        print(f"Error: File not found: {input_path}")
        sys.exit(1)

    with open(input_path, "r", encoding="utf-8") as f:
        raw_content = f.read()

    cleaned_md = extract_outer_markdown(raw_content)
    embedded_json = extract_embedded_json(cleaned_md)

    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    assist_data_path = os.path.join(base_dir, "web", "assist_data.js")

    if not os.path.exists(assist_data_path):
        print(f"Error: assist_data.js not found at {assist_data_path}")
        sys.exit(1)

    with open(assist_data_path, "r", encoding="utf-8") as f:
        js_content = f.read()

    # assistApplied と lastUpdated を更新
    today_str = datetime.now().strftime("%Y-%m-%d")
    js_content = re.sub(
        r'lastUpdated:\s*"[^"]*"',
        f'lastUpdated: "{today_str}"',
        js_content,
    )
    js_content = re.sub(
        r"assistApplied:\s*(?:false|true)",
        "assistApplied: true",
        js_content,
    )

    # assistMarkdownRaw を更新
    escaped_md = json.dumps(cleaned_md, ensure_ascii=False)
    js_content = re.sub(
        r"assistMarkdownRaw:\s*\".*?\"\s*\n\};",
        f"assistMarkdownRaw: {escaped_md}\n}};",
        js_content,
        flags=re.DOTALL,
    )

    # もし embedded_json に projectz_gcp_spec 等が含まれていればオーバーライド追記を生成
    override_snippet = ""
    if embedded_json:
        spec_root = (
            embedded_json.get("projectz_gcp_spec")
            or embedded_json.get("gcpSpec")
            or embedded_json
        )
        override_json_str = json.dumps(spec_root, ensure_ascii=False, indent=2)
        override_snippet = (
            "\n// --- Auto-applied from Gemini Cloud Assist JSON output ---\n"
            f"(function() {{\n"
            f"  const assistSpec = {override_json_str};\n"
            f"  if (assistSpec.llmPrimaryModel) window.PROJECTZ_DATA.gcpSpec.llmPrimaryModel = assistSpec.llmPrimaryModel;\n"
            f"  if (Array.isArray(assistSpec.machines)) window.PROJECTZ_DATA.gcpSpec.machines = assistSpec.machines;\n"
            f"  if (assistSpec.budgetSummary) Object.assign(window.PROJECTZ_DATA.gcpSpec.budgetSummary, assistSpec.budgetSummary);\n"
            f"  if (Array.isArray(assistSpec.crowdfundingTiers)) window.PROJECTZ_DATA.crowdfundingTiers = assistSpec.crowdfundingTiers;\n"
            f"}})();\n"
        )

    with open(assist_data_path, "w", encoding="utf-8") as f:
        f.write(js_content + override_snippet)

    print(f"[OK] Gemini Cloud Assist の出力を反映しました: {assist_data_path}")
    if embedded_json:
        print("[OK] 埋め込み JSON スペック・予算データを検出し、自動適用しました。")
    else:
        print("[INFO] マークダウン全文レポートを Web サイトへ反映しました。")


if __name__ == "__main__":
    main()
