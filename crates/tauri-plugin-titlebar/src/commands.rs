use tauri::{Runtime, State, Window};

use crate::error::Result;
use crate::models::{
    LogicalRect, PlatformInfo, TitlebarApplyOptions, TrafficLightInset, WindowStateSnapshot,
};
use crate::{platform, TitlebarPluginState};

#[tauri::command]
pub fn get_platform_info(state: State<'_, TitlebarPluginState>) -> Result<PlatformInfo> {
    let config = state.config();
    Ok(platform::platform_info(&config))
}

#[tauri::command]
pub fn get_window_state<R: Runtime>(window: Window<R>) -> Result<WindowStateSnapshot> {
    Ok(WindowStateSnapshot {
        is_maximized: window.is_maximized().unwrap_or(false),
        is_fullscreen: window.is_fullscreen().unwrap_or(false),
        is_focused: window.is_focused().unwrap_or(true),
        is_minimized: window.is_minimized().unwrap_or(false),
        is_decorated: window.is_decorated().unwrap_or(false),
        scale_factor: window.scale_factor().unwrap_or(1.0),
    })
}

#[tauri::command]
pub fn apply_titlebar<R: Runtime>(
    window: Window<R>,
    state: State<'_, TitlebarPluginState>,
    options: Option<TitlebarApplyOptions>,
) -> Result<()> {
    let config = match options {
        Some(opts) => state.update_with(opts),
        None => state.config(),
    };
    platform::apply_titlebar(&window, &config)
}

#[tauri::command]
pub fn set_traffic_light_inset<R: Runtime>(
    window: Window<R>,
    state: State<'_, TitlebarPluginState>,
    x: f64,
    y: f64,
) -> Result<()> {
    let inset = TrafficLightInset { x, y };
    let height = state.update_traffic_light_inset(inset);
    platform::set_traffic_light_inset(&window, inset, height)
}

#[tauri::command]
pub fn set_snap_layout_rect<R: Runtime>(
    window: Window<R>,
    rect: Option<LogicalRect>,
) -> Result<()> {
    platform::set_snap_layout_rect(&window, rect)
}

#[tauri::command]
pub fn window_minimize<R: Runtime>(window: Window<R>) -> Result<()> {
    window.minimize()?;
    Ok(())
}

#[tauri::command]
pub fn window_toggle_maximize<R: Runtime>(window: Window<R>) -> Result<()> {
    if window.is_maximized().unwrap_or(false) {
        window.unmaximize()?;
    } else {
        window.maximize()?;
    }
    Ok(())
}

#[tauri::command]
pub fn window_close<R: Runtime>(window: Window<R>) -> Result<()> {
    window.close()?;
    Ok(())
}

#[tauri::command]
pub fn window_start_dragging<R: Runtime>(window: Window<R>) -> Result<()> {
    window.start_dragging()?;
    Ok(())
}
