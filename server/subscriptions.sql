-- Run only in the dedicated JeniusPPT subscription database.
CREATE TABLE IF NOT EXISTS jenius_invoices (
 id uuid PRIMARY KEY, uid text NOT NULL, request_id uuid NOT NULL,
 plan text NOT NULL CHECK(plan IN ('plus','pro','business')),
 amount integer NOT NULL CHECK(amount>0), external_id text NOT NULL UNIQUE,
 payment_id text UNIQUE, status text NOT NULL,
 qris_payload text, expires_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 applied_at timestamptz,
 UNIQUE(uid,request_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS jenius_single_open_invoice
 ON jenius_invoices(uid) WHERE status IN ('CREATING','PENDING','PROCESSING','DETECTED','REVIEW');
CREATE INDEX IF NOT EXISTS jenius_invoices_by_uid ON jenius_invoices(uid,created_at DESC);
CREATE TABLE IF NOT EXISTS jenius_entitlements(
 uid text PRIMARY KEY, plan text NOT NULL CHECK(plan IN ('plus','pro','business')),
 expires_at timestamptz NOT NULL
);
