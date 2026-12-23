-- Migration: Event-scoped QR scan & entry logs for City Mela / Brahmaputra Winter Carnival
-- Supports:
--   1. One-time competition/activity check-ins (per registered entry)
--   2. Daily Lucky Draw quota per Family Pass based on family member count (resets at 12:00 AM IST via event_day)
--   3. Full audit trail of admitted, denied, not_eligible, and not_found scans

CREATE TABLE IF NOT EXISTS public.scan_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    application_id TEXT,
    ticket_id TEXT NOT NULL,
    festival TEXT,
    event_key TEXT NOT NULL,
    event_day DATE NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
    entry_label TEXT,
    status TEXT NOT NULL DEFAULT 'admitted' CHECK (status IN ('admitted', 'denied', 'not_eligible', 'not_found')),
    note TEXT,
    scanned_by TEXT,
    scanned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Fast lookups for quota checks and dashboard filters
CREATE INDEX IF NOT EXISTS idx_scan_logs_ticket_event_day
    ON public.scan_logs (LOWER(ticket_id), event_key, event_day);

CREATE INDEX IF NOT EXISTS idx_scan_logs_event_day
    ON public.scan_logs (event_day DESC, event_key);

CREATE INDEX IF NOT EXISTS idx_scan_logs_scanned_at
    ON public.scan_logs (scanned_at DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE public.scan_logs ENABLE ROW LEVEL SECURITY;

-- Allow authenticated staff (and service role) to read & insert scan logs
DROP POLICY IF EXISTS "Allow staff read scan logs" ON public.scan_logs;
CREATE POLICY "Allow staff read scan logs" ON public.scan_logs
    FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Allow staff insert scan logs" ON public.scan_logs;
CREATE POLICY "Allow staff insert scan logs" ON public.scan_logs
    FOR INSERT
    TO authenticated
    WITH CHECK (true);

-- Note: For public.applications, make sure authenticated staff can update checked_in:
-- DROP POLICY IF EXISTS "Allow staff update checkin" ON public.applications;
-- CREATE POLICY "Allow staff update checkin" ON public.applications
--     FOR UPDATE
--     TO authenticated
--     USING (true)
--     WITH CHECK (true);
