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
os.environ.setdefault("FASTEMBED_CACHE_PATH", os.path.join(_BACKEND_DIR, ".fastembed_cache"))
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
os.environ.setdefault("DISABLE_MODEL_SOURCE_CHECK", "True")
os.environ.setdefault("GLOG_minloglevel", "3")
os.environ.setdefault("FLAGS_logtostderr", "0")
os.environ.setdefault("PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK", "True")

if os.environ.get("RENDER") == "true":
    os.environ.setdefault("OMP_NUM_THREADS", "1")
    os.environ.setdefault("ORT_NUM_THREADS", "1")
    os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
    os.environ.setdefault("MALLOC_ARENA_MAX", "2")

from PIL import Image, ImageOps  # noqa: E402
import numpy as np  # noqa: E402

try:
    from rapidocr_onnxruntime import RapidOCR  # type: ignore  # noqa: E402
except ImportError:
    RapidOCR = None  # type: ignore

TextEmbedding = None  # type: ignore
PaddleOCR = None  # type: ignore


_LEET_MAP = str.maketrans({"@": "a", "$": "s", "4": "a", "3": "e", "1": "i", "0": "o", "5": "s", "7": "t"})
_FANCY_CHAR_MAP = str.maketrans(
    {
        "ᴀ": "a", "ʙ": "b", "ᴄ": "c", "ᴅ": "d", "ᴇ": "e", "ꜰ": "f",
        "ɢ": "g", "ʜ": "h", "ɪ": "i", "ᴊ": "j", "ᴋ": "k", "ʟ": "l",
        "ᴍ": "m", "ɴ": "n", "ᴏ": "o", "ᴘ": "p", "ʀ": "r", "ꜱ": "s",
        "ᴛ": "t", "ᴜ": "u", "ᴠ": "v", "ᴡ": "w", "ʏ": "y", "ᴢ": "z",
        "ø": "o", "Ø": "o", "ł": "l", "Ł": "l", "đ": "d", "Đ": "d",
    }
)
_SEMANTIC_MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"


def normalize_text(value: str = "") -> str:
    mapped = str(value or "").translate(_FANCY_CHAR_MAP)
    decomposed = unicodedata.normalize("NFKD", mapped)
    stripped = "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")
    return re.sub(r"[^a-z0-9]", "", stripped.lower())


def _normalize_ocr_fuzzy(value: str = "") -> str:
    return normalize_text(value).translate(_LEET_MAP)


def _clean_for_embedding(value: str = "") -> str:
    decomposed = unicodedata.normalize("NFKD", str(value or ""))
    stripped = "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")
    cleaned = re.sub(r"[^A-Za-z0-9\s]", " ", stripped)
    return re.sub(r"\s+", " ", cleaned).strip() or str(value or "").strip()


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


def _is_low_ram_container() -> bool:
    if os.environ.get("ENABLE_SEMANTIC_EMBED") == "true":
        return False
    if os.environ.get("RENDER") == "true" or os.environ.get("FORCE_LOW_RAM") == "1":
        return True
    for cgroup_path in (
        "/sys/fs/cgroup/memory.max",
        "/sys/fs/cgroup/memory/memory.limit_in_bytes",
    ):
        try:
            with open(cgroup_path, "r", encoding="utf-8") as fh:
                raw = fh.read().strip()
            if raw.isdigit() and int(raw) < 1_500_000_000:
                return True
        except OSError:
            pass
    return False


def create_semantic_embedder() -> Any:
    if _is_low_ram_container():
        return None
    try:
        from fastembed import TextEmbedding as _TextEmbedding  # type: ignore
    except ImportError:
        return None
    cache_dir = os.path.join(_BACKEND_DIR, ".fastembed_cache")
    os.makedirs(cache_dir, exist_ok=True)
    with contextlib.redirect_stdout(sys.stderr):
        try:
            return _TextEmbedding(model_name=_SEMANTIC_MODEL_NAME, cache_dir=cache_dir)
        except Exception as exc:  # noqa: BLE001
            sys.stderr.write(f"[semantic] all-MiniLM-L6-v2 init skipped: {exc}\n")
            return None


def create_ocr_engine(lang: str = "en") -> Any:
    if RapidOCR is not None:
        with contextlib.redirect_stdout(sys.stderr):
            try:
                if _is_low_ram_container():
                    return RapidOCR(
                        det_use_cuda=False,
                        rec_use_cuda=False,
                        cls_use_cuda=False,
                        use_cls=False,
                        det_limit_side_len=640,
                        intra_op_num_threads=1,
                        inter_op_num_threads=1,
                    )
                return RapidOCR(use_cls=False)
            except TypeError:
                try:
                    return RapidOCR(use_cls=False)
                except TypeError:
                    return RapidOCR()
    if _is_low_ram_container():
        raise RuntimeError(
            "rapidocr-onnxruntime is required in low-RAM containers; refusing to load heavy PaddleOCR."
        )
    try:
        from paddleocr import PaddleOCR as _PaddleOCR  # type: ignore
    except ImportError as exc:
        raise RuntimeError("Neither rapidocr-onnxruntime nor paddleocr is installed.") from exc
    with contextlib.redirect_stdout(sys.stderr):
        try:
            return _PaddleOCR(
                lang=lang,
                device="cpu",
                enable_mkldnn=False,
                use_doc_orientation_classify=False,
                use_doc_unwarping=False,
                use_textline_orientation=False,
                text_det_limit_side_len=800,
                text_det_thresh=0.20,
                text_det_box_thresh=0.30,
                text_det_unclip_ratio=1.75,
                text_rec_score_thresh=0.35,
            )
        except TypeError:
            return _PaddleOCR(lang=lang, use_angle_cls=False, show_log=False)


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


def _open_rgb(image_path: str) -> Tuple[Image.Image, int, int]:
    im = Image.open(image_path).convert("RGB")
    if _is_low_ram_container() and max(im.size) > 1280:
        im.thumbnail((1280, 1280), Image.Resampling.LANCZOS)
    w, h = im.size
    return im, w, h


def _is_rapid(ocr: Any) -> bool:
    return RapidOCR is not None and isinstance(ocr, RapidOCR)


def extract_ocr_tokens(ocr: Any, image_path: str) -> Tuple[List[Dict[str, Any]], Image.Image, int, int]:
    im_rgb, img_w, img_h = _open_rgb(image_path)
    img_bgr = np.array(im_rgb)[:, :, ::-1].copy()
    tokens: List[Dict[str, Any]] = []

    if _is_rapid(ocr):
        with contextlib.redirect_stdout(sys.stderr):
            raw_res, _ = ocr(img_bgr)
        for item in raw_res or []:
            box, txt, score = item[0], str(item[1] or "").strip(), float(item[2] or 0.9)
            if not txt:
                continue
            x1, y1, x2, y2 = _box_bounds(box)
            tokens.append(
                {
                    "text": txt,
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
        return tokens, im_rgb, img_w, img_h

    # PaddleOCR fallback
    with contextlib.redirect_stdout(sys.stderr):
        if hasattr(ocr, "predict"):
            raw_res = list(ocr.predict(img_bgr))
        else:
            raw_res = ocr.ocr(img_bgr, cls=False)

    if raw_res and (isinstance(raw_res[0], dict) or hasattr(raw_res[0], "get")):
        for page in raw_res:
            data = page if isinstance(page, dict) else dict(page)
            texts = data.get("rec_texts") or []
            scores = data.get("rec_scores") or []
            boxes = data.get("rec_polys") or data.get("dt_polys") or data.get("rec_boxes") or []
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
    return tokens, im_rgb, img_w, img_h


def _recognize_digit_batch(ocr: Any, im_rgb: Image.Image, boxes_xyxy: List[Tuple[int, int, int, int]]) -> List[Optional[str]]:
    if not boxes_xyxy:
        return []
    crops = []
    w_img, h_img = im_rgb.size
    for x1, y1, x2, y2 in boxes_xyxy:
        cx1, cy1 = max(0, int(x1)), max(0, int(y1))
        cx2, cy2 = min(w_img, int(x2)), min(h_img, int(y2))
        if cx2 - cx1 < 6 or cy2 - cy1 < 6:
            crops.append(np.zeros((24, 24, 3), dtype=np.uint8))
            continue
        crop = im_rgb.crop((cx1, cy1, cx2, cy2))
        cw, ch = crop.size
        cup = crop.resize((int(cw * 2.5), int(ch * 2.5)), Image.Resampling.BICUBIC)
        cup = ImageOps.expand(cup, border=14, fill=(18, 20, 28))
        crops.append(np.array(cup)[:, :, ::-1].copy())

    if _is_rapid(ocr):
        out: List[Optional[str]] = []
        with contextlib.redirect_stdout(sys.stderr):
            for c in crops:
                rec_out, _ = ocr.text_rec([c])
                item = rec_out[0] if rec_out else None
                out.append(str(item[0] or "").strip() if item else "")
        return out

    pipeline = getattr(ocr, "paddlex_pipeline", None)
    rec_model = getattr(pipeline, "text_rec_model", None) if pipeline else None
    if rec_model is None:
        return [""] * len(crops)
    with contextlib.redirect_stdout(sys.stderr):
        res = list(rec_model(crops))
    out: List[Optional[str]] = []
    for r in res:
        item = r if isinstance(r, dict) else dict(r)
        out.append(str(item.get("rec_text") or "").strip())
    return out


def group_tokens_into_rows(tokens: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    if not tokens:
        return []
    heights = sorted(t["h"] for t in tokens)
    median_h = heights[len(heights) // 2] if heights else 24.0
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


def _parse_kill_cell(token_text: str) -> Optional[int]:
    raw = str(token_text or "").strip()
    if not raw:
        return None
    if raw in ("。", "o", "O", "D", "Q"):
        return 0
    if raw in ("、", "|", "I", "l", "!"):
        return 1
    parsed = _parse_int(raw)
    if parsed is not None and 0 <= parsed <= 40:
        return parsed
    m = re.search(r"\d{1,2}", raw)
    if m:
        val = int(m.group(0))
        if 0 <= val <= 40:
            return val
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

    # Handle RapidOCR reading "/" inside "#2/13" as "7" -> "#2713"
    for tok in tokens:
        if tok["yc"] <= img_h * 0.45:
            m = re.fullmatch(r"#(\d{1,2})7(12|13|16|20|24|48)", tok["text"].strip())
            if m:
                val, total = int(m.group(1)), int(m.group(2))
                if 1 <= val <= total:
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

    m = re.search(r"\b(?:RANK|POS|POSITION|TOP|PLACE)\s*#?:?\s*(\d{1,2})\b", full_upper)
    if m:
        val = int(m.group(1))
        if 1 <= val <= 48:
            return val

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


def detect_column_headers(
    rows: List[Dict[str, Any]],
    ocr: Any = None,
    im_rgb: Optional[Image.Image] = None,
    img_w: int = 1920,
    img_h: int = 1080,
) -> Dict[str, Optional[float]]:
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

        if hits > best_hits and (cand["x_kills"] is not None or cand["x_damage"] is not None or cand["x_name"] is not None):
            best = cand
            best_hits = hits

    # If K header was missed because it's a single letter, zoom into header strip between NAME and DMG (skip on low-RAM containers to avoid det tensor spike)
    if (
        not _is_low_ram_container()
        and best["x_kills"] is None
        and best["header_y"] is not None
        and best["x_damage"] is not None
        and im_rgb is not None
        and _is_rapid(ocr)
    ):
        hy1 = max(0, int(best["header_y"] - img_h * 0.04))
        hy2 = min(img_h, int(best["header_y"] + img_h * 0.04))
        hx1 = max(0, int(best["x_name"] or img_w * 0.24))
        hx2 = min(img_w, int(best["x_damage"]))
        if hx2 - hx1 > 30 and hy2 - hy1 > 8:
            hcrop = im_rgb.crop((hx1, hy1, hx2, hy2))
            hw, hh = hcrop.size
            hup = hcrop.resize((int(hw * 2.5), int(hh * 2.5)), Image.Resampling.BICUBIC)
            with contextlib.redirect_stdout(sys.stderr):
                hres, _ = ocr(np.array(hup)[:, :, ::-1].copy())
            for box, txt, _score in (hres or []):
                up = str(txt or "").strip().upper()
                if up in ("K", "KILL", "KILLS"):
                    best["x_kills"] = hx1 + (sum(pt[0] for pt in box) / 4.0) / 2.5
                elif up in ("A", "ASSIST", "ASSISTS") and best["x_assist"] is None:
                    best["x_assist"] = hx1 + (sum(pt[0] for pt in box) / 4.0) / 2.5

    if best["x_kills"] is None and best["x_damage"] is not None:
        if best["x_name"] is not None and best["x_damage"] > best["x_name"]:
            best["x_kills"] = best["x_name"] + (best["x_damage"] - best["x_name"]) * 0.50
        else:
            best["x_kills"] = best["x_damage"] - img_w * 0.117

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
        if gap <= prev["h"] * 0.35 or len(cur["text"]) == 1:
            out += cur["text"]
        else:
            out += " " + cur["text"]
    return out.strip()


def _extract_player_ign(row_tokens: List[Dict[str, Any]], headers: Dict[str, Optional[float]], img_w: int) -> str:
    x_rating = headers.get("x_rating")
    x_kills = headers.get("x_kills")
    x_damage = headers.get("x_damage")

    name_min_x = (x_rating + img_w * 0.03) if x_rating is not None else -1.0
    right_candidates = [x for x in (x_kills, x_damage) if x is not None]
    name_max_x = (min(right_candidates) - img_w * 0.025) if right_candidates else float("inf")

    name_tokens = []
    for tok in row_tokens:
        raw = tok["text"].strip()
        if IGNORE_ROW_RE.match(raw):
            continue
        if tok["xc"] < name_min_x or tok["xc"] > name_max_x:
            continue
        if re.fullmatch(r"\d{1,2}\.\d", raw):
            continue
        if name_max_x == float("inf") and _parse_int(raw) is not None and not name_tokens:
            continue
        name_tokens.append(tok)

    if not name_tokens:
        return ""

    if len(name_tokens) >= 2:
        min_yc = min(t["yc"] for t in name_tokens)
        max_yc = max(t["yc"] for t in name_tokens)
        median_name_h = sorted(t["h"] for t in name_tokens)[len(name_tokens) // 2]
        if max_yc - min_yc >= max(10.0, median_name_h * 0.48):
            upper_tokens = [t for t in name_tokens if t["yc"] <= min_yc + median_name_h * 0.45]
            upper_text = _join_name_tokens(upper_tokens)
            if upper_text and (re.search(r"[A-Za-z]", upper_text) or any(t["score"] >= 0.65 for t in upper_tokens)):
                return upper_text

    return _join_name_tokens(name_tokens)


def parse_row_stats(
    row: Dict[str, Any],
    headers: Dict[str, Optional[float]],
    img_w: int = 1920,
) -> Optional[Dict[str, Any]]:
    row_tokens = row["tokens"]
    if not row_tokens:
        return None

    x_rating = headers.get("x_rating")
    x_kills = headers.get("x_kills")
    x_assist = headers.get("x_assist")
    x_damage = headers.get("x_damage")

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
        if x_rating is not None and tok["xc"] < x_rating + img_w * 0.025:
            continue
        num = _parse_int(raw)
        if num is not None:
            numeric_items.append((tok, num))

    stat_y = sum(t["yc"] for t, _ in numeric_items) / len(numeric_items) if numeric_items else row["yc"]
    stat_h = sum(t["h"] for t, _ in numeric_items) / len(numeric_items) if numeric_items else row["h"]

    kills: Optional[int] = None
    damage: Optional[int] = None

    if x_kills is not None:
        tol_k = max(22.0, min(img_w * 0.045, (abs(x_assist - x_kills) * 0.48) if x_assist else img_w * 0.04))
        matching_k = [item for item in numeric_items if abs(item[0]["xc"] - x_kills) <= tol_k and 0 <= item[1] <= 40]
        if matching_k:
            kills = min(matching_k, key=lambda item: abs(item[0]["xc"] - x_kills))[1]

    if x_damage is not None and numeric_items:
        tol_d = max(40.0, img_w * 0.065)
        matching_d = [item for item in numeric_items if abs(item[0]["xc"] - x_damage) <= tol_d and 0 <= item[1] <= 30000]
        if matching_d:
            damage = min(matching_d, key=lambda item: abs(item[0]["xc"] - x_damage))[1]

    detected_ign = _extract_player_ign(row_tokens, headers, img_w)

    if x_kills is None and x_damage is None and numeric_items:
        values = [val for _, val in numeric_items]
        small_vals = [v for v in values if 0 <= v <= 35]
        dmg_vals = [v for v in values if 35 < v <= 30000]
        if kills is None and small_vals:
            kills = small_vals[0]
        if damage is None and dmg_vals:
            damage = dmg_vals[0]

    has_survival_or_rating = bool(re.search(r"\b\d{1,2}[':]\d{2}\b|\b\d{1,2}\.\d\b", row["text"]))
    if kills is None and damage is None:
        return None
    if not detected_ign and not has_survival_or_rating:
        return None

    return {
        "ign": detected_ign,
        "kills": kills,
        "damage": max(0, int(damage or 0)),
        "yc": stat_y,
        "h": stat_h,
        "confidence": round(sum(t["score"] for t in row_tokens) / len(row_tokens), 2),
    }


def _compute_semantic_matrix(embedder: Any, roster_igns: List[str], detected_igns: List[str]) -> Optional[np.ndarray]:
    if embedder is None or not roster_igns or not detected_igns:
        return None
    try:
        clean_r = [_clean_for_embedding(x) for x in roster_igns]
        clean_d = [_clean_for_embedding(x) for x in detected_igns]
        vecs = list(embedder.embed(clean_r + clean_d))
        r_mat = np.vstack(vecs[: len(clean_r)])
        d_mat = np.vstack(vecs[len(clean_r) :])
        return r_mat @ d_mat.T
    except Exception:  # noqa: BLE001
        return None


def extract_scoreboard(
    ocr: Any,
    image_path: str,
    roster: Optional[List[Dict[str, Any]]] = None,
    embedder: Any = None,
) -> Dict[str, Any]:
    roster = roster or []
    tokens, im_rgb, img_w, img_h = extract_ocr_tokens(ocr, image_path)
    rows = group_tokens_into_rows(tokens)
    raw_text = "\n".join(r["text"] for r in rows)

    placement = detect_placement(tokens, rows, img_h)
    headers = detect_column_headers(rows, ocr=ocr, im_rgb=im_rgb, img_w=img_w, img_h=img_h)
    header_y = headers.get("header_y")
    x_kills = headers.get("x_kills")

    candidate_rows = []
    for row in rows:
        if header_y is not None and row["yc"] <= header_y + 4:
            continue
        parsed_row = parse_row_stats(row, headers, img_w=img_w)
        if parsed_row:
            candidate_rows.append(parsed_row)

    # Batch-recognize any missed single-digit K cells cleanly in ~40ms
    if x_kills is not None:
        missing_idx = [i for i, c in enumerate(candidate_rows) if c["kills"] is None]
        if missing_idx:
            pad_x = max(16, int(img_w * 0.022))
            pad_y = max(10, int(img_h * 0.025))
            boxes = [
                (
                    int(x_kills - pad_x),
                    int(candidate_rows[i]["yc"] - pad_y),
                    int(x_kills + pad_x),
                    int(candidate_rows[i]["yc"] + pad_y),
                )
                for i in missing_idx
            ]
            rec_texts = _recognize_digit_batch(ocr, im_rgb, boxes)
            for idx_pos, txt in zip(missing_idx, rec_texts):
                parsed_k = _parse_kill_cell(txt or "")
                candidate_rows[idx_pos]["kills"] = parsed_k if parsed_k is not None else 0

    for cand in candidate_rows:
        cand["kills"] = max(0, int(cand["kills"] or 0))

    # Re-read any weak/garbled IGN cells (e.g. "$3000" or <3 letters) with a focused 2.5x crop
    x_name = headers.get("x_name")
    x_rating = headers.get("x_rating")
    if not _is_low_ram_container() and (x_name is not None or x_rating is not None):
        weak_idx = [
            i
            for i, c in enumerate(candidate_rows)
            if len(re.sub(r"[^A-Za-z]", "", str(c.get("ign") or ""))) < 3
        ]
        if weak_idx:
            nx1 = int((x_rating + img_w * 0.045) if x_rating is not None else (x_name - img_w * 0.09))
            nx2 = int((x_kills - img_w * 0.025) if x_kills is not None else (nx1 + img_w * 0.19))
            if nx2 - nx1 > 20:
                name_boxes = [
                    (
                        nx1,
                        int(candidate_rows[i]["yc"] - max(12, img_h * 0.026)),
                        nx2,
                        int(candidate_rows[i]["yc"] + max(12, img_h * 0.026)),
                    )
                    for i in weak_idx
                ]
                rec_names = _recognize_digit_batch(ocr, im_rgb, name_boxes)
                for idx_pos, txt in zip(weak_idx, rec_names):
                    clean_txt = str(txt or "").strip()
                    if len(re.sub(r"[^A-Za-z]", "", clean_txt)) >= 3:
                        candidate_rows[idx_pos]["ign"] = clean_txt

    # Semantic (all-MiniLM-L6-v2) + NFKD/Leet lexical matching against predefined roster
    roster_igns = [str(m.get("ign") or "") for m in roster]
    detected_igns = [str(c.get("ign") or "") for c in candidate_rows]
    sem_matrix = _compute_semantic_matrix(embedder, roster_igns, detected_igns)

    scored_pairs: List[Tuple[float, int, int]] = []
    for r_idx, member_ign in enumerate(roster_igns):
        for c_idx, cand_ign in enumerate(detected_igns):
            str_sim = similarity(member_ign, cand_ign)
            for part in cand_ign.split():
                if len(part) >= 2:
                    str_sim = max(str_sim, similarity(member_ign, part))
            sem_sim = float(sem_matrix[r_idx, c_idx]) if sem_matrix is not None else 0.0
            combined = max(str_sim, 0.58 * sem_sim + 0.42 * str_sim) if (str_sim >= 0.25 or sem_sim >= 0.55) else str_sim
            if combined >= 0.44:
                scored_pairs.append((combined, r_idx, c_idx))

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
    total_damage = sum(p["damage"] for p in player_stats)
    avg_score = sum(t["score"] for t in tokens) / len(tokens) if tokens else 0.0

    engine_name = "PaddleOCR (ONNX) + all-MiniLM-L6-v2" if embedder is not None else "PaddleOCR (ONNX)"

    return {
        "placement": placement or 1,
        "kills": total_kills,
        "damage": total_damage,
        "playerStats": player_stats,
        "confidence": round(avg_score, 2),
        "engine": engine_name,
        "rawText": raw_text,
    }


def run_worker_loop(lang: str = "en") -> None:
    if hasattr(sys.stdin, "reconfigure"):
        sys.stdin.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    ocr = create_ocr_engine(lang=lang)
    embedder = create_semantic_embedder()
    sys.stdout.write(json.dumps({"ready": True, "engine": "PaddleOCR-ONNX", "semantic": embedder is not None}) + "\n")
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
                sys.stdout.write(json.dumps({"id": req_id, "ok": True, "data": {"warmed": True}}) + "\n")
                sys.stdout.flush()
                continue
            image_path = payload["imagePath"]
            roster = payload.get("roster") or []
            result = extract_scoreboard(ocr, image_path, roster=roster, embedder=embedder)
            sys.stdout.write(json.dumps({"id": req_id, "ok": True, "data": result}, ensure_ascii=True) + "\n")
        except Exception as exc:  # noqa: BLE001
            sys.stdout.write(json.dumps({"id": req_id, "ok": False, "error": str(exc)}, ensure_ascii=True) + "\n")
        sys.stdout.flush()


def main() -> None:
    parser = argparse.ArgumentParser(description="Fast PaddleOCR + all-MiniLM-L6-v2 Free Fire Extractor")
    parser.add_argument("--worker", action="store_true", help="Run persistent JSON-line worker")
    parser.add_argument("--image", help="Path to single screenshot image")
    parser.add_argument("--roster", default="[]", help="JSON roster list")
    parser.add_argument("--lang", default="en", help="OCR language code")
    args = parser.parse_args()

    if args.worker:
        run_worker_loop(lang=args.lang)
        return

    if not args.image:
        raise SystemExit("Either --worker or --image <path> is required.")

    ocr = create_ocr_engine(lang=args.lang)
    embedder = create_semantic_embedder()
    roster = json.loads(args.roster)
    result = extract_scoreboard(ocr, args.image, roster=roster, embedder=embedder)
    print(json.dumps(result))


if __name__ == "__main__":
    main()
