const COMMANDS: &[&str] = &[
    "get_platform_info",
    "get_window_state",
    "apply_titlebar",
    "set_traffic_light_inset",
    "set_snap_layout_rect",
    "window_minimize",
    "window_toggle_maximize",
    "window_close",
    "window_start_dragging",
];

fn main() {
    tauri_plugin::Builder::new(COMMANDS).build();
}
