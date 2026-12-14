use tauri::Runtime;

use crate::error::Result;
use crate::models::{
    LogicalRect, PlatformInfo, TitlebarConfig, TrafficLightInset, TrafficLightMetrics,
};

#[cfg(target_os = "macos")]
mod macos;
#[cfg(target_os = "windows")]
mod windows;

pub fn apply_titlebar<R: Runtime>(
    window: &tauri::Window<R>,
    config: &TitlebarConfig,
) -> Result<()> {
    #[cfg(target_os = "macos")]
    {
        macos::apply_titlebar(window, config)
    }
    #[cfg(target_os = "windows")]
    {
        windows::apply_titlebar(window, config)
    }
    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    {
        let _ = (window, config);
        Ok(())
    }
}

pub fn set_traffic_light_inset<R: Runtime>(
    window: &tauri::Window<R>,
    inset: TrafficLightInset,
    titlebar_height: f64,
) -> Result<()> {
    #[cfg(target_os = "macos")]
    {
        macos::set_traffic_light_inset(window, inset, titlebar_height)
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = (window, inset, titlebar_height);
        Ok(())
    }
}

pub fn set_snap_layout_rect<R: Runtime>(
    window: &tauri::Window<R>,
    rect: Option<LogicalRect>,
) -> Result<()> {
    #[cfg(target_os = "windows")]
    {
        windows::set_snap_layout_rect(window, rect)
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = (window, rect);
        Ok(())
    }
}

pub fn platform_info(config: &TitlebarConfig) -> PlatformInfo {
    #[cfg(target_os = "macos")]
    {
        PlatformInfo {
            os: "macos".to_string(),
            traffic_light_inset: Some(TrafficLightMetrics::from_inset(
                config.macos_traffic_light_inset,
            )),
            supports_snap_layout: false,
            uses_native_controls: true,
        }
    }
    #[cfg(target_os = "windows")]
    {
        let _ = TrafficLightMetrics::from_inset;
        PlatformInfo {
            os: "windows".to_string(),
            traffic_light_inset: None,
            supports_snap_layout: config.windows_snap_layout,
            uses_native_controls: false,
        }
    }
    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    {
        let _ = (config, TrafficLightMetrics::from_inset);
        PlatformInfo {
            os: std::env::consts::OS.to_string(),
            traffic_light_inset: None,
            supports_snap_layout: false,
            uses_native_controls: false,
        }
    }
}
