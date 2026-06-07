-- 1. Branches: column-level UPDATE — block author writes to canon/voting fields
REVOKE UPDATE ON public.branches FROM authenticated;
GRANT UPDATE (text, beat, weight, parent_branch_id) ON public.branches TO authenticated;

-- 2. Stakes: tighten WITH CHECK so users can only insert clean 'pending' rows
DROP POLICY IF EXISTS "stakes: own insert" ON public.stakes;
CREATE POLICY "stakes: own insert"
  ON public.stakes
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'pending'
    AND payout IS NULL
    AND settled_at IS NULL
    AND amount > 0
  );

-- 3. Realtime: lock down broadcast/presence (realtime.messages).
--    postgres_changes streams still respect source-table RLS and keep working.
ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "service role only: select" ON realtime.messages;
DROP POLICY IF EXISTS "service role only: insert" ON realtime.messages;

CREATE POLICY "service role only: select"
  ON realtime.messages
  FOR SELECT
  TO service_role
  USING (true);

CREATE POLICY "service role only: insert"
  ON realtime.messages
  FOR INSERT
  TO service_role
  WITH CHECK (true);
