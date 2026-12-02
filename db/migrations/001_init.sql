-- DeskPilot schema: documents + chunks with pgvector embeddings and a
-- generated full-text column, so vector and keyword search share one table.

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE documents (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id   text NOT NULL,
  source_path text NOT NULL,
  title       text NOT NULL,
  version     text,
  updated_at  date,
  ingested_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, source_path),
  -- Target for the composite FK below.
  UNIQUE (id, tenant_id)
);

CREATE TABLE chunks (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  document_id  bigint NOT NULL,
  tenant_id    text NOT NULL,
  chunk_index  integer NOT NULL,
  heading_path text NOT NULL,
  content      text NOT NULL,
  token_count  integer NOT NULL,
  content_hash text NOT NULL,
  embedding    vector(1024) NOT NULL,
  -- Headings weigh more than body text in ts_rank_cd (A > B).
  tsv tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('english', heading_path), 'A') ||
    setweight(to_tsvector('english', content), 'B')
  ) STORED,
  -- tenant_id is denormalised for filtering; the composite FK guarantees it
  -- always matches the parent document's tenant.
  FOREIGN KEY (document_id, tenant_id)
    REFERENCES documents (id, tenant_id) ON DELETE CASCADE,
  UNIQUE (document_id, content_hash)
);

CREATE INDEX chunks_embedding_hnsw_idx ON chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX chunks_tsv_gin_idx ON chunks USING gin (tsv);
CREATE INDEX chunks_tenant_id_idx ON chunks (tenant_id);

-- HNSW applies the tenant WHERE clause after the index scan. Iterative scans
-- (pgvector >= 0.8) keep scanning until LIMIT rows pass the filter, and a
-- larger ef_search improves recall. Set as database defaults so every pooled
-- connection gets them without an extra round trip per query.
DO $$
BEGIN
  EXECUTE format('ALTER DATABASE %I SET hnsw.ef_search = 100', current_database());
  EXECUTE format('ALTER DATABASE %I SET hnsw.iterative_scan = strict_order', current_database());
END
$$;
