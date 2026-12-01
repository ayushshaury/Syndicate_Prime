FROM node:20-bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive
WORKDIR /app

# System libraries required by Python PaddlePaddle / PaddleOCR / OpenCV on Linux
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    python3-pip \
    python3-venv \
    libgl1 \
    libglib2.0-0 \
    libgomp1 \
    libstdc++6 \
  && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
ENV SKIP_OCR_INSTALL=true
RUN npm ci --omit=dev

COPY requirements.txt ./
RUN python3 -m venv /app/.venv \
  && /app/.venv/bin/pip install --no-cache-dir -r requirements.txt

COPY . .

ENV PADDLE_PDX_CACHE_HOME=/app/.paddlex \
    DISABLE_MODEL_SOURCE_CHECK=True \
    PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK=True

# Pre-cache PaddleOCR models inside image so runtime uploads don't download on first request
RUN /app/.venv/bin/python -c 'from python.paddle_ocr_worker import create_ocr_engine; create_ocr_engine("en")' || true

ENV NODE_ENV=production
EXPOSE 5000

CMD ["npm", "start"]
