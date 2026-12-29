FROM node:22-slim AS web
WORKDIR /web
COPY frontend/package*.json ./
RUN npm ci
COPY frontend .
RUN npm run build

FROM python:3.13-slim
WORKDIR /app
ENV PYTHONPATH=/app/backend NUMBA_CPU_NAME=generic NUMBA_CACHE_DIR=/app/cache PYTHONDONTWRITEBYTECODE=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend backend
COPY data data
# Compile now, so that the server starts in seconds.
RUN python -c "from pasand import api; api.state()"
COPY --from=web /web/dist frontend/dist
EXPOSE 8000
CMD ["sh", "-c", "uvicorn pasand.api:app --host 0.0.0.0 --port ${PORT:-8000}"]
