use serde_json::Value;

pub fn compute_arena_cruise_roll_preview(request: &Value) -> Result<String, String> {
    crate::sixdof::arena_blackbox::compute_arena_cruise_roll_preview(request)
}
