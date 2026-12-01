import os
import re
import sys
import json
import argparse
import contextlib
import unicodedata
from typing import Any, Dict, List, Optional, Tuple

_BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
_PYDEPS_DIR = os.path.join(_BACKEND_DIR, ".pydeps")
if os.path.isdir(_PYDEPS_DIR) and _PYDEPS_DIR not in sys.path:
    sys.path.insert(0, _PYDEPS_DIR)
os.environ.setdefault("PADDLE_PDX_CACHE_HOME", os.path.join(_BACKEND_DIR, ".paddlex"))

# Keep PaddleOCR / PaddleX startup logs quiet and out of stdout JSON
os.environ.setdefault("DISABLE_MODEL_SOURCE_CHECK", "True")
os.environ.setdefault("GLOG_minloglevel", "3")
os.environ.setdefault("FLAGS_logtostderr", "0")
os.environ.setdefault("PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK", "True")

from PIL import Image  # noqa: E402
import numpy as np  # noqa: E402
from paddleocr import PaddleOCR  # noqa: E402


_LEET_MAP = str.maketrans({"@": "a", "$": "s", "4": "a", "3": "e", "1": "i", "0": "o", "5": "s", "7": "t"})


def normalize_text(value: str = "") -> str:
    decomposed = unicodedata.normalize("NFKD", str(value or ""))
    stripped = "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")
    return re.sub(r"[^a-z0-9]", "", stripped.lower())


def _normalize_ocr_fuzzy(value: str = "") -> str:
    return normalize_text(value).translate(_LEET_MAP)


def levenshtein(a: str, b: str) -> int:
    m, n = len(a), len(b)
    if m == 0:
        return n
    if n == 0:
        return m
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        dp[i][0] = i
    for j in range(n + 1):
        dp[0][j] = j
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            cost = 0 if a[i - 1] == b[j - 1] else 1
            dp[i][j] = min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost)
    return dp[m][n]


def similarity(a: str, b: str) -> float:
    na = normalize_text(a)
    nb = normalize_text(b)
    if not na or not nb:
        return 0.0
    if na == nb:
        return 1.0
    fa = _normalize_ocr_fuzzy(a)
    fb = _normalize_ocr_fuzzy(b)
    if fa == fb and fa:
        return 0.96
    if (len(na) >= 3 and len(nb) >= 3) and (na in nb or nb in na or fa in fb or fb in fa):
        ratio = min(len(na), len(nb)) / max(len(na), len(nb))
        return round(0.75 + 0.2 * ratio, 4)
    max_len = max(len(na), len(nb))
    dist_base = max(0.0, 1.0 - levenshtein(na, nb) / max_len)
    dist_fuzzy = max(0.0, 1.0 - levenshtein(fa, fb) / max(len(fa), len(fb))) * 0.95
    return max(dist_base, dist_fuzzy)


def create_ocr_engine(lang: str = "en") -> PaddleOCR:
    with contextlib.redirect_stdout(sys.stderr):
        try:
            # PaddleOCR 3.x signature (disable MKLDNN on Windows CPU to avoid PIR oneDNN crash)
            return PaddleOCR(
                lang=lang,
                device="cpu",
                enable_mkldnn=False,
                use_doc_orientation_classify=False,
                use_doc_unwarping=False,
                use_textline_orientation=False,
                text_det_limit_side_len=1280,
                text_det_thresh=0.20,
                text_det_box_thresh=0.30,
                text_det_unclip_ratio=1.75,
                text_rec_score_thresh=0.35,
            )
        except TypeError:
            return PaddleOCR(lang=lang, use_angle_cls=False, show_log=False)


def _box_bounds(box: Any) -> Tuple[float, float, float, float]:
    if box is None:
        return 0.0, 0.0, 0.0, 0.0
    if hasattr(box, "tolist"):
        box = box.tolist()
    if isinstance(box, (list, tuple)) and len(box) == 4 and all(isinstance(v, (int, float)) for v in box):
        x1, y1, x2, y2 = map(float, box)
        return min(x1, x2), min(y1, y2), max(x1, x2), max(y1, y2)
    xs = [float(pt[0]) for pt in box]
    ys = [float(pt[1]) for pt in box]
    return min(xs), min(ys), max(xs), max(ys)


def _prepare_bgr_image(image_path: str) -> Tuple[Any, int, int]:
    try:
        with Image.open(image_path) as im:
            rgb = im.convert("RGB")
            w, h = rgb.size
            if w < 1200:
                scale = min(1.85, 1340.0 / float(max(w, 1)))
                rgb = rgb.resize((int(w * scale), int(h * scale)), Image.Resampling.BICUBIC)
            w_out, h_out = rgb.size
            bgr = np.array(rgb)[:, :, ::-1].copy()
            return bgr, w_out, h_out
    except Exception:  # noqa: BLE001
        return image_path, 1920, 1080


def extract_ocr_tokens(ocr: PaddleOCR, image_path: str) -> Tuple[List[Dict[str, Any]], Any, int, int]:
    img_bgr, img_w, img_h = _prepare_bgr_image(image_path)
    with contextlib.redirect_stdout(sys.stderr):
        if hasattr(ocr, "predict"):
            raw_res = list(ocr.predict(img_bgr))
        else:
            raw_res = ocr.ocr(img_bgr, cls=False)

    tokens: List[Dict[str, Any]] = []

    if raw_res and (isinstance(raw_res[0], dict) or hasattr(raw_res[0], "get")):
        for page in raw_res:
            data = page if isinstance(page, dict) else dict(page)
            texts = data.get("rec_texts") or []
            scores = data.get("rec_scores") or []
            boxes = data.get("rec_polys")
            if boxes is None:
                boxes = data.get("dt_polys")
            if boxes is None:
                boxes = data.get("rec_boxes") or []

            for idx, txt in enumerate(texts):
                clean = str(txt or "").strip()
                if not clean:
                    continue
                score = float(scores[idx]) if idx < len(scores) else 0.9
                box = boxes[idx] if idx < len(boxes) else None
                x1, y1, x2, y2 = _box_bounds(box)
                tokens.append(
                    {
                        "text": clean,
                        "score": score,
                        "x1": x1,
                        "y1": y1,
                        "x2": x2,
                        "y2": y2,
                        "xc": (x1 + x2) / 2.0,
                        "yc": (y1 + y2) / 2.0,
                        "h": max(8.0, y2 - y1),
                    }
                )
    elif raw_res:
        for page in raw_res:
            if not page:
                continue
            for entry in page:
                if not entry or len(entry) < 2:
                    continue
                box, text_info = entry[0], entry[1]
                clean = str(text_info[0] or "").strip()
                if not clean:
                    continue
                score = float(text_info[1]) if len(text_info) > 1 else 0.9
                x1, y1, x2, y2 = _box_bounds(box)
                tokens.append(
                    {
                        "text": clean,
                        "score": score,
                        "x1": x1,
                        "y1": y1,
                        "x2": x2,
                        "y2": y2,
                        "xc": (x1 + x2) / 2.0,
                        "yc": (y1 + y2) / 2.0,
                        "h": max(8.0, y2 - y1),
                    }
                )

    return tokens, img_bgr, img_w, img_h


def recognize_crop_text(ocr: PaddleOCR, img_bgr: Any, x1: int, y1: int, x2: int, y2: int) -> Optional[Tuple[str, float]]:
    """Uses PaddleOCR's text recognizer directly on a missed column cell (e.g. bright blue highlight row)."""
    if not isinstance(img_bgr, np.ndarray):
        return None
    h_img, w_img = img_bgr.shape[:2]
    cx1, cy1 = max(0, int(x1)), max(0, int(y1))
    cx2, cy2 = min(w_img, int(x2)), min(h_img, int(y2))
    if cx2 - cx1 < 8 or cy2 - cy1 < 8:
        return None

    crop = img_bgr[cy1:cy2, cx1:cx2]
    pipeline = getattr(ocr, "paddlex_pipeline", None)
    rec_model = getattr(pipeline, "text_rec_model", None) if pipeline else None
    if rec_model is None:
        return None

    with contextlib.redirect_stdout(sys.stderr):
        res = list(rec_model([crop]))
    if not res:
        return None
    item = res[0] if isinstance(res[0], dict) else dict(res[0])
    txt = str(item.get("rec_text") or "").strip()
    score = float(item.get("rec_score") or 0.0)
    if not txt:
        return None
    return txt, score


def group_tokens_into_rows(tokens: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    if not tokens:
        return []
    heights = sorted(t["h"] for t in tokens)
    median_h = heights[len(heights) // 2] if heights else 24.0
    # Wide enough to group a player's IGN + stats + guild tag in one band, narrow enough not to merge adjacent players
    y_thresh = max(14.0, median_h * 0.95)

    sorted_tokens = sorted(tokens, key=lambda t: (t["yc"], t["x1"]))
    rows: List[List[Dict[str, Any]]] = []

    for tok in sorted_tokens:
        best_row = None
        best_dist = float("inf")
        for row in rows:
            anchor_y = sum(r["yc"] for r in row) / len(row)
            dist = abs(tok["yc"] - anchor_y)
            if dist <= y_thresh and dist < best_dist:
                best_dist = dist
                best_row = row
        if best_row is not None:
            best_row.append(tok)
        else:
            rows.append([tok])

    formatted_rows = []
    for row in rows:
        row.sort(key=lambda t: t["x1"])
        formatted_rows.append(
            {
                "tokens": row,
                "yc": sum(t["yc"] for t in row) / len(row),
                "h": sum(t["h"] for t in row) / len(row),
                "text": " ".join(t["text"] for t in row),
            }
        )
    formatted_rows.sort(key=lambda r: r["yc"])
    return formatted_rows


def _parse_int(token_text: str) -> Optional[int]:
    cleaned = token_text.strip().replace(",", "").replace(" ", "")
    if re.fullmatch(r"\d{1,5}", cleaned):
        return int(cleaned)
    return None


def detect_placement(tokens: List[Dict[str, Any]], rows: List[Dict[str, Any]], img_h: float) -> Optional[int]:
    full_upper = " \n ".join(r["text"].upper() for r in rows)

    if re.search(r"\bBOOYAH\b", full_upper):
        return 1

    # #2/13, #13/13, 1/12, RANK 3/24, etc.
    for m in re.finditer(r"(?:#|RANK\s*|POS\s*)?(\d{1,2})\s*/\s*(\d{1,2})\b", full_upper):
        val, total = int(m.group(1)), int(m.group(2))
        if total >= 4 and 1 <= val <= total:
            return val

    # Split tokens where "#2" and "/13" are adjacent
    sorted_top = sorted((t for t in tokens if t["yc"] <= img_h * 0.45), key=lambda t: (t["yc"], t["x1"]))
    for idx, tok in enumerate(sorted_top[:-1]):
        nxt = sorted_top[idx + 1]
        if abs(tok["yc"] - nxt["yc"]) <= tok["h"] and nxt["x1"] - tok["x2"] <= tok["h"] * 1.5:
            pair = f"{tok['text'].strip()}{nxt['text'].strip()}"
            pm = re.fullmatch(r"#?(\d{1,2})/(\d{1,2})", pair)
            if pm:
                val, total = int(pm.group(1)), int(pm.group(2))
                if total >= 4 and 1 <= val <= total:
                    return val

    # Explicit RANK #3 / POS 4 / TOP 2
    m = re.search(r"\b(?:RANK|POS|POSITION|TOP|PLACE)\s*#?:?\s*(\d{1,2})\b", full_upper)
    if m:
        val = int(m.group(1))
        if 1 <= val <= 48:
            return val

    # #1..#48 standalone token in upper half of screenshot
    for tok in sorted_top:
        hm = re.fullmatch(r"#(\d{1,2})", tok["text"].strip())
        if hm:
            val = int(hm.group(1))
            if 1 <= val <= 48:
                return val

    m = re.search(r"\b(\d{1,2})(?:ST|ND|RD|TH)\b", full_upper)
    if m:
        val = int(m.group(1))
        if 1 <= val <= 48:
            return val

    return None


def detect_column_headers(rows: List[Dict[str, Any]]) -> Dict[str, Optional[float]]:
    best: Dict[str, Optional[float]] = {
        "header_y": None,
        "x_rating": None,
        "x_name": None,
        "x_kills": None,
        "x_assist": None,
        "x_damage": None,
        "x_revival": None,
    }
    best_hits = 0

    for row in rows:
        hits = 0
        cand: Dict[str, Optional[float]] = {
            "header_y": row["yc"],
            "x_rating": None,
            "x_name": None,
            "x_kills": None,
            "x_assist": None,
            "x_damage": None,
            "x_revival": None,
        }
        for tok in row["tokens"]:
            up = tok["text"].strip().upper()
            if re.fullmatch(r"RATING", up):
                cand["x_rating"] = tok["xc"]
                hits += 1
            elif re.fullmatch(r"(PLAYER|NAME|IGN|MEMBER|SQUAD)", up):
                cand["x_name"] = tok["xc"]
                hits += 1
            elif re.fullmatch(r"(K|KILL|KILLS|ELIM|ELIMS|ELIMINATIONS)", up):
                cand["x_kills"] = tok["xc"]
                hits += 1
            elif re.fullmatch(r"(A|ASSIST|ASSISTS)", up):
                cand["x_assist"] = tok["xc"]
                hits += 1
            elif re.fullmatch(r"(DMG|DAMAGE)", up):
                cand["x_damage"] = tok["xc"]
                hits += 1
            elif re.fullmatch(r"(REVIVAL|REVIVES)", up):
                cand["x_revival"] = tok["xc"]
                hits += 1

        if hits > best_hits and (cand["x_kills"] is not None or cand["x_damage"] is not None):
            best = cand
            best_hits = hits

    return best


IGNORE_ROW_RE = re.compile(
    r"^(?:BOOYAH!?|VICTORY|RANK|POS|RATING|NAME|TEAM|SQUAD|ELIMINATIONS|KILLS?|DMG|DAMAGE|ASSISTS?|REVIVAL|REVIVES|PLAYER|TOTAL|MATCH|BERMUDA|PURGATORY|KALAHARI|ALPINE|BR-?RANKED|CLASSIC|MVP|CONFIRM|BACK|SHARE|NEXT|STATS)$",
    re.I,
)


def _join_name_tokens(tokens: List[Dict[str, Any]]) -> str:
    if not tokens:
        return ""
    tokens_sorted = sorted(tokens, key=lambda t: t["x1"])
    out = tokens_sorted[0]["text"]
    for idx in range(1, len(tokens_sorted)):
        prev = tokens_sorted[idx - 1]
        cur = tokens_sorted[idx]
        gap = cur["x1"] - prev["x2"]
        # Merge split single-letter tokens inside a styled IGN (e.g. "AYUS" + "H" -> "AYUSH")
        if gap <= prev["h"] * 0.35 or len(cur["text"]) == 1:
            out += cur["text"]
        else:
            out += " " + cur["text"]
    return out.strip()


def _extract_player_ign(
    row_tokens: List[Dict[str, Any]],
    headers: Dict[str, Optional[float]],
    stat_y: float,
) -> str:
    x_rating = headers.get("x_rating")
    x_kills = headers.get("x_kills")
    x_damage = headers.get("x_damage")

    # Left boundary excludes Rating column if present
    name_min_x = (x_rating + 55.0) if x_rating is not None else -1.0
    right_candidates = [x for x in (x_kills, x_damage) if x is not None]
    name_max_x = (min(right_candidates) - 35.0) if right_candidates else float("inf")

    name_tokens = []
    for tok in row_tokens:
        raw = tok["text"].strip()
        if IGNORE_ROW_RE.match(raw):
            continue
        if tok["xc"] < name_min_x or tok["xc"] > name_max_x:
            continue
        # Skip decimal ratings (e.g. "12.1", "9.9") even if headers didn't match Rating
        if re.fullmatch(r"\d{1,2}\.\d", raw):
            continue
        # When headers are unknown, skip stat integers to the right
        if name_max_x == float("inf") and _parse_int(raw) is not None and not name_tokens:
            continue
        name_tokens.append(tok)

    if not name_tokens:
        return ""

    # Free Fire banners show Player Name on the UPPER sub-line and Guild Name on the LOWER sub-line.
    if len(name_tokens) >= 2:
        min_yc = min(t["yc"] for t in name_tokens)
        max_yc = max(t["yc"] for t in name_tokens)
        median_name_h = sorted(t["h"] for t in name_tokens)[len(name_tokens) // 2]
        if max_yc - min_yc >= max(10.0, median_name_h * 0.48):
            upper_tokens = [t for t in name_tokens if t["yc"] <= min_yc + median_name_h * 0.45]
            upper_text = _join_name_tokens(upper_tokens)
            # Only use upper line if it looks like an actual IGN (has letters or score >= 0.6)
            if upper_text and (re.search(r"[A-Za-z]", upper_text) or any(t["score"] >= 0.65 for t in upper_tokens)):
                return upper_text
            # Otherwise fall back to lower readable tokens if upper was pure stylized noise
            lower_tokens = [t for t in name_tokens if t not in upper_tokens]
            lower_text = _join_name_tokens(lower_tokens)
            if lower_text and not upper_text:
                return lower_text

    return _join_name_tokens(name_tokens)


def parse_row_stats(
    row: Dict[str, Any],
    headers: Dict[str, Optional[float]],
    ocr: Optional[PaddleOCR] = None,
    img_bgr: Any = None,
    img_w: int = 1920,
) -> Optional[Dict[str, Any]]:
    row_tokens = row["tokens"]
    if not row_tokens:
        return None

    x_rating = headers.get("x_rating")
    x_kills = headers.get("x_kills")
    x_assist = headers.get("x_assist")
    x_damage = headers.get("x_damage")

    # Skip UI footer / header lines
    full_up = row["text"].upper()
    if any(k in full_up for k in ("BR-RANKED", "YOU SURPASSED", "TRY AGAIN", "SURVIVAL TIME", "START REMINDER")):
        return None
    if re.search(r"\b\d{10,}#", row["text"]):
        return None

    numeric_items: List[Tuple[Dict[str, Any], int]] = []
    for tok in row_tokens:
        raw = tok["text"].strip()
        if IGNORE_ROW_RE.match(raw):
            continue
        if x_rating is not None and tok["xc"] < x_rating + 45.0:
            continue
        num = _parse_int(raw)
        if num is not None:
            numeric_items.append((tok, num))

    if not numeric_items and not row_tokens:
        return None

    # Estimate vertical center of numeric stat row (excludes guild line offset)
    stat_y = (
        sum(t["yc"] for t, _ in numeric_items) / len(numeric_items)
        if numeric_items
        else row["yc"]
    )
    stat_h = (
        sum(t["h"] for t, _ in numeric_items) / len(numeric_items)
        if numeric_items
        else row["h"]
    )

    kills: Optional[int] = None
    damage: Optional[int] = None

    if x_kills is not None:
        tol_k = max(35.0, min(80.0, (abs(x_assist - x_kills) * 0.48) if x_assist else row["h"] * 3.0))
        matching_k = [item for item in numeric_items if abs(item[0]["xc"] - x_kills) <= tol_k and 0 <= item[1] <= 40]
        if matching_k:
            kills = min(matching_k, key=lambda item: abs(item[0]["xc"] - x_kills))[1]
        elif ocr is not None and img_bgr is not None and len(numeric_items) >= 2:
            # Recover single missed digit cell (e.g. white '1' on blue highlight bar) via direct PaddleOCR recognizer
            pad_x = max(24.0, stat_h * 0.85)
            pad_y = max(18.0, stat_h * 0.72)
            rec = recognize_crop_text(
                ocr,
                img_bgr,
                x_kills - pad_x,
                stat_y - pad_y,
                x_kills + pad_x,
                stat_y + pad_y,
            )
            if rec is not None:
                parsed_k = _parse_int(rec[0])
                if parsed_k is not None and 0 <= parsed_k <= 40:
                    kills = parsed_k

    if x_damage is not None and numeric_items:
        tol_d = max(55.0, row["h"] * 4.5)
        matching_d = [item for item in numeric_items if abs(item[0]["xc"] - x_damage) <= tol_d and 0 <= item[1] <= 30000]
        if matching_d:
            damage = min(matching_d, key=lambda item: abs(item[0]["xc"] - x_damage))[1]
        elif ocr is not None and img_bgr is not None and len(numeric_items) >= 2:
            pad_x = max(45.0, stat_h * 1.6)
            pad_y = max(18.0, stat_h * 0.72)
            rec = recognize_crop_text(
                ocr,
                img_bgr,
                x_damage - pad_x,
                stat_y - pad_y,
                x_damage + pad_x,
                stat_y + pad_y,
            )
            if rec is not None:
                parsed_d = _parse_int(rec[0])
                if parsed_d is not None and 0 <= parsed_d <= 30000:
                    damage = parsed_d

    detected_ign = _extract_player_ign(row_tokens, headers, stat_y)

    # Fallback when explicit column headers weren't matched
    if x_kills is None and x_damage is None and numeric_items:
        values = [val for _, val in numeric_items]
        small_vals = [v for v in values if 0 <= v <= 35]
        dmg_vals = [v for v in values if v > 35 and v <= 30000]
        if kills is None and small_vals:
            kills = small_vals[0]
        if damage is None and dmg_vals:
            damage = dmg_vals[0]

    # Must look like a real scoreboard row (has damage, kills, or survival time / rating)
    has_survival_or_rating = bool(re.search(r"\b\d{1,2}[':]\d{2}\b|\b\d{1,2}\.\d\b", row["text"]))
    if kills is None and damage is None:
        return None
    if not detected_ign and not has_survival_or_rating:
        return None

    return {
        "ign": detected_ign,
        "kills": max(0, int(kills or 0)),
        "damage": max(0, int(damage or 0)),
        "yc": stat_y,
        "confidence": round(sum(t["score"] for t in row_tokens) / len(row_tokens), 2),
    }


def extract_scoreboard(
    ocr: PaddleOCR,
    image_path: str,
    roster: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    roster = roster or []
    tokens, img_bgr, img_w, img_h = extract_ocr_tokens(ocr, image_path)
    rows = group_tokens_into_rows(tokens)
    raw_text = "\n".join(r["text"] for r in rows)

    placement = detect_placement(tokens, rows, img_h)
    headers = detect_column_headers(rows)
    header_y = headers.get("header_y")

    candidate_rows = []
    for row in rows:
        if header_y is not None and row["yc"] <= header_y + 4:
            continue
        parsed_row = parse_row_stats(row, headers, ocr=ocr, img_bgr=img_bgr, img_w=img_w)
        if parsed_row:
            candidate_rows.append(parsed_row)

    # Global optimal matching: evaluate all (roster_idx, cand_idx) pairs sorted descending
    scored_pairs: List[Tuple[float, int, int]] = []
    for r_idx, member in enumerate(roster):
        member_ign = str(member.get("ign") or "")
        for c_idx, cand in enumerate(candidate_rows):
            sim = similarity(member_ign, cand["ign"])
            for part in cand["ign"].split():
                if len(part) >= 2:
                    sim = max(sim, similarity(member_ign, part))
            if sim >= 0.42:
                scored_pairs.append((sim, r_idx, c_idx))

    scored_pairs.sort(key=lambda item: item[0], reverse=True)
    matched_roster_map: Dict[int, Tuple[int, float]] = {}
    used_indices = set()

    for sim, r_idx, c_idx in scored_pairs:
        if r_idx in matched_roster_map or c_idx in used_indices:
            continue
        matched_roster_map[r_idx] = (c_idx, sim)
        used_indices.add(c_idx)

    player_stats: List[Dict[str, Any]] = []
    for r_idx, member in enumerate(roster):
        member_ign = str(member.get("ign") or "")
        if r_idx in matched_roster_map:
            c_idx, sim = matched_roster_map[r_idx]
            matched = candidate_rows[c_idx]
            player_stats.append(
                {
                    "playerId": member.get("id") or member.get("_id") or None,
                    "ign": member_ign,
                    "detectedIgn": matched["ign"],
                    "ffUid": member.get("ffUid") or "",
                    "role": member.get("role") or "Flex",
                    "kills": matched["kills"],
                    "damage": matched["damage"],
                    "matchedConfidence": round(sim, 2),
                    "matchedSource": "name",
                }
            )
        else:
            player_stats.append(
                {
                    "playerId": member.get("id") or member.get("_id") or None,
                    "ign": member_ign,
                    "detectedIgn": "",
                    "ffUid": member.get("ffUid") or "",
                    "role": member.get("role") or "Flex",
                    "kills": 0,
                    "damage": 0,
                    "matchedConfidence": 0.0,
                    "matchedSource": "unmatched",
                }
            )

    # Positional fallback for remaining saved roster slots when OCR read stylized fonts differently
    unmatched_cand_indices = [idx for idx in range(len(candidate_rows)) if idx not in used_indices]
    if roster and unmatched_cand_indices:
        unfilled_indices = [i for i, ps in enumerate(player_stats) if ps["matchedConfidence"] == 0.0]
        for slot_i, c_idx in zip(unfilled_indices, unmatched_cand_indices):
            cand = candidate_rows[c_idx]
            used_indices.add(c_idx)
            player_stats[slot_i]["kills"] = cand["kills"]
            player_stats[slot_i]["damage"] = cand["damage"]
            player_stats[slot_i]["detectedIgn"] = cand["ign"]
            player_stats[slot_i]["matchedConfidence"] = 0.35
            player_stats[slot_i]["matchedSource"] = "position"

    # Keep any extra detected scoreboard rows if DB roster had fewer players than played in match
    extra_cands = [candidate_rows[idx] for idx in range(len(candidate_rows)) if idx not in used_indices]
    if roster and extra_cands:
        for cand in extra_cands:
            player_stats.append(
                {
                    "playerId": None,
                    "ign": cand["ign"] or f"Player {len(player_stats) + 1}",
                    "detectedIgn": cand["ign"],
                    "ffUid": "",
                    "role": "Flex",
                    "kills": cand["kills"],
                    "damage": cand["damage"],
                    "matchedConfidence": cand["confidence"],
                    "matchedSource": "detected",
                }
            )

    if not roster:
        player_stats = [
            {
                "playerId": None,
                "ign": cand["ign"] or f"Player {i + 1}",
                "detectedIgn": cand["ign"],
                "ffUid": "",
                "role": "IGL" if i == 0 else "Flex",
                "kills": cand["kills"],
                "damage": cand["damage"],
                "matchedConfidence": cand["confidence"],
                "matchedSource": "detected",
            }
            for i, cand in enumerate(candidate_rows[:6])
        ]

    total_kills = sum(p["kills"] for p in player_stats)
    if total_kills == 0:
        m = re.search(
            r"(?:TOTAL\s*)?(?:KILLS|ELIMINATIONS|ELIMS)\s*[:\-]?\s*(\d{1,2})\b",
            raw_text.upper(),
        )
        if m:
            total_kills = int(m.group(1))

    total_damage = sum(p["damage"] for p in player_stats)
    avg_score = sum(t["score"] for t in tokens) / len(tokens) if tokens else 0.0

    return {
        "placement": placement or 1,
        "kills": total_kills,
        "damage": total_damage,
        "playerStats": player_stats,
        "confidence": round(avg_score, 2),
        "engine": "PaddleOCR (Python)",
        "rawText": raw_text,
    }


def run_worker_loop(lang: str = "en") -> None:
    ocr = create_ocr_engine(lang=lang)
    sys.stdout.write(json.dumps({"ready": True, "engine": "PaddleOCR"}) + "\n")
    sys.stdout.flush()

    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        req_id = None
        try:
            payload = json.loads(line)
            req_id = payload.get("id")
            if payload.get("warmup"):
                with contextlib.redirect_stdout(sys.stderr):
                    dummy = np.zeros((96, 320, 3), dtype=np.uint8)
                    if hasattr(ocr, "predict"):
                        list(ocr.predict(dummy))
                    else:
                        ocr.ocr(dummy, cls=False)
                sys.stdout.write(json.dumps({"id": req_id, "ok": True, "data": {"warmed": True}}) + "\n")
                sys.stdout.flush()
                continue
            image_path = payload["imagePath"]
            roster = payload.get("roster") or []
            result = extract_scoreboard(ocr, image_path, roster=roster)
            sys.stdout.write(json.dumps({"id": req_id, "ok": True, "data": result}) + "\n")
        except Exception as exc:  # noqa: BLE001
            sys.stdout.write(json.dumps({"id": req_id, "ok": False, "error": str(exc)}) + "\n")
        sys.stdout.flush()


def main() -> None:
    parser = argparse.ArgumentParser(description="PaddleOCR Free Fire Scoreboard Extractor")
    parser.add_argument("--worker", action="store_true", help="Run persistent JSON-line worker")
    parser.add_argument("--image", help="Path to single screenshot image")
    parser.add_argument("--roster", default="[]", help="JSON roster list")
    parser.add_argument("--lang", default="en", help="PaddleOCR language code")
    args = parser.parse_args()

    if args.worker:
        run_worker_loop(lang=args.lang)
        return

    if not args.image:
        raise SystemExit("Either --worker or --image <path> is required.")

    ocr = create_ocr_engine(lang=args.lang)
    roster = json.loads(args.roster)
    result = extract_scoreboard(ocr, args.image, roster=roster)
    print(json.dumps(result))


if __name__ == "__main__":
    main()
