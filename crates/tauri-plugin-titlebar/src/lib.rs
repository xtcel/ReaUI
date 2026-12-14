use std::sync::Mutex;

use tauri::{
    plugin::{Builder as PluginBuilder, TauriPlugin},
    Manager, Runtime, WebviewWindow, Window,
};

mod commands;
mod error;
mod models;
mod platform;

pub use error::{Error, Result};
pub use models::{
    LogicalRect, PlatformInfo, TitlebarApplyOptions, TitlebarConfig, TrafficLightInset,
    TrafficLightMetrics, WindowStateSnapshot,
};

pub struct TitlebarPluginState {
    config: Mutex<TitlebarConfig>,
}

impl TitlebarPluginState {
    pub fn new(config: TitlebarConfig) -> Self {
        Self {
            config: Mutex::new(config),
        }
    }

    pub fn config(&self) -> TitlebarConfig {
        self.config
            .lock()
            .map(|guard| guard.clone())
            .unwrap_or_default()
    }

    pub fn update_with(&self, opts: TitlebarApplyOptions) -> TitlebarConfig {
        if let Ok(mut guard) = self.config.lock() {
            let merged = opts.merged_with(&guard);
            *guard = merged.clone();
            merged
        } else {
            opts.merged_with(&TitlebarConfig::default())
        }
    }

    pub fn update_traffic_light_inset(&self, inset: TrafficLightInset) -> f64 {
        if let Ok(mut guard) = self.config.lock() {
            guard.macos_traffic_light_inset = inset;
            guard.macos_titlebar_height
        } else {
            TitlebarConfig::default().macos_titlebar_height
        }
    }
}

pub trait TitlebarWindowExt<R: Runtime> {
    fn apply_titlebar(&self) -> Result<()>;
    fn apply_titlebar_with(&self, config: &TitlebarConfig) -> Result<()>;
    fn set_traffic_light_inset(&self, inset: TrafficLightInset) -> Result<()>;
    fn set_snap_layout_rect(&self, rect: Option<LogicalRect>) -> Result<()>;
}

impl<R: Runtime> TitlebarWindowExt<R> for Window<R> {
    fn apply_titlebar(&self) -> Result<()> {
        let config = self
            .try_state::<TitlebarPluginState>()
            .map(|s| s.config())
            .unwrap_or_default();
        platform::apply_titlebar(self, &config)
    }

    fn apply_titlebar_with(&self, config: &TitlebarConfig) -> Result<()> {
        platform::apply_titlebar(self, config)
    }

    fn set_traffic_light_inset(&self, inset: TrafficLightInset) -> Result<()> {
        let height = self
            .try_state::<TitlebarPluginState>()
            .map(|s| s.update_traffic_light_inset(inset))
            .unwrap_or_else(|| TitlebarConfig::default().macos_titlebar_height);
        platform::set_traffic_light_inset(self, inset, height)
    }

    fn set_snap_layout_rect(&self, rect: Option<LogicalRect>) -> Result<()> {
        platform::set_snap_layout_rect(self, rect)
    }
}

impl<R: Runtime> TitlebarWindowExt<R> for WebviewWindow<R> {
    fn apply_titlebar(&self) -> Result<()> {
        self.as_ref().window().apply_titlebar()
    }

    fn apply_titlebar_with(&self, config: &TitlebarConfig) -> Result<()> {
        self.as_ref().window().apply_titlebar_with(config)
    }

    fn set_traffic_light_inset(&self, inset: TrafficLightInset) -> Result<()> {
        self.as_ref().window().set_traffic_light_inset(inset)
    }

    fn set_snap_layout_rect(&self, rect: Option<LogicalRect>) -> Result<()> {
        self.as_ref().window().set_snap_layout_rect(rect)
    }
}

#[derive(Debug, Clone, Default)]
pub struct Builder {
    config: TitlebarConfig,
}

impl Builder {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn auto_apply(mut self, enabled: bool) -> Self {
        self.config.auto_apply = enabled;
        self
    }

    pub fn macos_traffic_light_inset(mut self, x: f64, y: f64) -> Self {
        self.config.macos_traffic_light_inset = TrafficLightInset { x, y };
        self
    }

    pub fn macos_titlebar_height(mut self, height: f64) -> Self {
        self.config.macos_titlebar_height = height;
        self
    }

    pub fn windows_snap_layout(mut self, enabled: bool) -> Self {
        self.config.windows_snap_layout = enabled;
        self
    }

    pub fn windows_rounded_corners(mut self, enabled: bool) -> Self {
        self.config.windows_rounded_corners = enabled;
        self
    }

    pub fn windows_shadow(mut self, enabled: bool) -> Self {
        self.config.windows_shadow = enabled;
        self
    }

    pub fn windows_resize_border(mut self, px: i32) -> Self {
        self.config.windows_resize_border = px;
        self
    }

    pub fn build<R: Runtime>(self) -> TauriPlugin<R> {
        let setup_config = self.config.clone();
        let ready_config = self.config;

        PluginBuilder::new("titlebar")
            .invoke_handler(tauri::generate_handler![
                commands::get_platform_info,
                commands::get_window_state,
                commands::apply_titlebar,
                commands::set_traffic_light_inset,
                commands::set_snap_layout_rect,
                commands::window_minimize,
                commands::window_toggle_maximize,
                commands::window_close,
                commands::window_start_dragging,
            ])
            .setup(move |app, _api| {
                app.manage(TitlebarPluginState::new(setup_config.clone()));
                Ok(())
            })
            .on_window_ready(move |window| {
                if ready_config.auto_apply {
                    let _ = platform::apply_titlebar(&window, &ready_config);
                }
            })
            .build()
    }
}

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new().build()
}
