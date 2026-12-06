-- =============================================================================
-- Rollback: 20261126000002_curriculum_inventory_and_acquisition_queue_rollback.sql
-- =============================================================================

DROP TABLE IF EXISTS public.curriculum_acquisition_queue CASCADE;
DROP TABLE IF EXISTS public.curriculum_inventory_records CASCADE;
